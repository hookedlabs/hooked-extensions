# hooked extension store

The list of extensions that [hooked](https://github.com/hookedlabs/hooked) shows in the Store tab
of its Extensions page. Each entry points at the git repository of an extension. hooked installs
the latest release of that repository, after it shows what the extension adds.

The store is `index.json`. hooked reads it from this repository's `main` branch when the Store tab
opens, at most once an hour.

## Add your extension

1. Build the extension in its own repository, from
   [hooked-extension-template](https://github.com/hookedlabs/hooked-extension-template).
2. Publish a release: a tag `vX.Y.Z`, with the same version in `extension.json`.
3. Open a pull request on this repository that adds an entry to `index.json`. Keep the entries
   sorted by `id`:

   ```json
   {
     "id": "my-extension",
     "label": "My extension",
     "description": "What it does, in one or two sentences.",
     "icon": "zap",
     "repo": "https://github.com/me/hooked-ext-my-extension",
     "publisher": "me",
     "tags": ["ops"]
   }
   ```

4. The `validate` check runs on the pull request. It reads your repository, finds the latest
   release, and makes sure that `extension.json` at that tag has the same `id`, `api: 1` and the
   same version.

A maintainer of hookedlabs then reviews the extension's code. An extension runs inside hooked, with
access to every session and to the machine's files: the review reads what it does before it is
listed, and again when a new release changes a lot.

## Fields

| Field | Required | What it is |
|---|---|---|
| `id` | yes | The id in `extension.json`: lowercase letters, digits and dashes |
| `label` | yes | The name shown in the store |
| `description` | yes | One or two sentences |
| `repo` | yes | The https URL of the git repository |
| `path` | no | The folder of the extension in the repository, when it is not the root |
| `publisher` | yes | Who maintains it |
| `icon` | no | An icon name of hooked (`warning`, `zap`, `clock`…) |
| `homepage` | no | An https link to its documentation |
| `tags` | no | Up to 6 words to search it by |
| `verified` | no | `true` only for repositories of hookedlabs: hooked shows a hookedlabs badge |

## Check the index locally

```bash
node scripts/validate.mjs            # every entry, reads each repository
node scripts/validate.mjs --offline  # the index only
```

To try a changed index in hooked before it is merged, start the service with
`HOOKED_EXTENSION_STORE_URL=file:///path/to/index.json`.
