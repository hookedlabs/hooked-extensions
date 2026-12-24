#!/usr/bin/env node
/*
 * Checks index.json the way hooked reads it, then each extension against its repository: a release
 * tag vX.Y.Z exists, and at that tag extension.json has the same id, api 1 and the same version.
 *   node scripts/validate.mjs            every entry
 *   node scripts/validate.mjs --offline  the index only, no network
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ID = /^[a-z][a-z0-9-]{1,39}$/;
const VERIFIED_PREFIX = 'https://github.com/hookedlabs/';
const offline = process.argv.includes('--offline');
const problems = [];
const bad = (id, msg) => problems.push(`${id}: ${msg}`);
const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });

const index = JSON.parse(fs.readFileSync(new URL('../index.json', import.meta.url), 'utf8'));
if (index.version !== 1) problems.push('index: "version" must be 1');
const list = Array.isArray(index.extensions) ? index.extensions : [];
const seen = new Set();
for (const e of list) {
  const id = e?.id || '?';
  if (!ID.test(String(e?.id))) bad(id, 'id: lowercase letters, digits and dashes, 2 to 40');
  if (seen.has(id)) bad(id, 'listed twice');
  seen.add(id);
  if (typeof e.label !== 'string' || !e.label) bad(id, 'label missing');
  if (typeof e.description !== 'string' || e.description.length < 20) bad(id, 'description: one or two sentences');
  if (typeof e.repo !== 'string' || !/^https:\/\/\S+$/.test(e.repo)) bad(id, 'repo: an https git URL');
  if (e.path && (path.isAbsolute(e.path) || e.path.split('/').includes('..'))) bad(id, 'path: a folder inside the repository');
  if (typeof e.publisher !== 'string' || !e.publisher) bad(id, 'publisher missing');
  if (e.verified === true && !String(e.repo).startsWith(VERIFIED_PREFIX)) bad(id, 'verified: only repositories of hookedlabs');
}
const ids = list.map((e) => e.id);
if (ids.join() !== [...ids].sort().join()) problems.push('index: keep the entries sorted by id');

if (!offline) {
  for (const e of list) {
    const id = e.id;
    try {
      const tags = git(['ls-remote', '--tags', '--refs', '--', e.repo]).split('\n')
        .map((l) => l.split('\trefs/tags/')[1]).filter((t) => /^v\d+\.\d+\.\d+$/.test(t || ''));
      if (!tags.length) { bad(id, 'no release tag vX.Y.Z'); continue; }
      const latest = tags.sort((a, b) => b.slice(1).localeCompare(a.slice(1), undefined, { numeric: true }))[0];
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), `store-${id}-`));
      try {
        git(['clone', '--quiet', '--depth', '1', '--branch', latest, '--', e.repo, dir]);
        const m = JSON.parse(fs.readFileSync(path.join(dir, e.path || '.', 'extension.json'), 'utf8'));
        if (m.id !== id) bad(id, `extension.json at ${latest} has id "${m.id}"`);
        if (m.api !== 1) bad(id, `extension.json at ${latest} has api ${m.api}`);
        if (`v${m.version}` !== latest) bad(id, `extension.json at ${latest} has version ${m.version}`);
        if (m.desktop?.rust === true) bad(id, 'a native desktop page cannot be installed from the store');
        console.log(`✓ ${id} ${latest}`);
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    } catch (err) {
      bad(id, String(err.stderr || err.message).trim().split('\n')[0]);
    }
  }
}

if (problems.length) {
  for (const p of problems) console.error(`✗ ${p}`);
  process.exit(1);
}
console.log(`✓ ${list.length} extension(s), index OK`);
