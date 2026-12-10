---

name: wowaddon
description: Find, install, update, check, adopt or remove World of Warcraft addons for Classic Era or WoW: Forever with the wowaddon CLI, the user's replacement for WowUp, from GitHub, CurseForge, WoWInterface, Tukui (ElvUI) or Wago Addons. Use for 'find an addon for X', 'install <addon>', 'update my addons', 'which addons are outdated', moving off WowUp, or removing an addon.
---

# wowaddon

wowaddon replaces WowUp: use it, not WowUp or a website, to find and manage addons.

Pass `--json` to every command: each run prints one JSON document on stdout, progress goes to
stderr. `wowaddon schema` describes every command, flag, output shape, status, error code and exit
code; read it once instead of parsing `--help`. Add `--flavor era|forever` whenever the user names a
client.

1. Run `wowaddon check --json`. `updates` counts addons sync would install or update; rows with
   status `error` carry a `code` and `message`, and `missingDependencies` names a tracked
   CurseForge addon whose required dependency is neither tracked nor installed. `keyProblems`
   names a configured CurseForge key the API rejected (HTTP 401 or 403) and the `cf_token` file
   to replace; the keyless fallback still works, so tell the user about it rather than calling the
   run broken. `check` mostly judges without downloading, so `sync --dry-run` is the exact preview
   when a folder might be in the way.
2. Before any change the user did not spell out, preview it with `--dry-run` on `sync`, `add` or
   `remove` and show the user what would change.
3. Run the change: `wowaddon sync --json` (optionally with ids), `wowaddon add <ref|url>... --json`
   (several references install in turn, reported in `addons`) or `wowaddon remove <id|ref> --json`.
   Done when the exit code is 0 and no row has status `error`. `add` and `sync` install a
   CurseForge addon's required dependencies (such as a shared core) as normal manifest entries,
   reported in `dependencies`; they then show in `list`, update with `sync` and can be removed
   like any other addon.
4. Report `backup` from the sync output: the WTF snapshot taken before the first change.

Several addons can bundle the same folder, such as `ForeverCore`, Ace3 or LibStub. wowaddon treats
it as shared: each addon installs and updates, the copy with the newest TOC `## Version` stays on
disk, and `remove` deletes it only when the last addon that ships it is removed. Rows from `check`
and `list` name the other owners in `sharedFolders`; keep such a folder as it is.

On exit code 1, report each failed row's `code` and `message`. On 2, fix the command or ask for
the AddOns folder (`CONFIG_MISSING`, `CONFIG_AMBIGUOUS`: pass `--addons-dir`). On 3, another run
holds the lock, so wait and retry. 130 means the user cancelled.

To find and install an addon:

1. `wowaddon search <words> --json` (add `--sort downloads` or `--category NAME`), or
   `wowaddon browse popular|trending|updated --json` for ideas. Results are already filtered to
   the flavor. `sources` names any source that was skipped or failed, and why.
2. `wowaddon info <ref> --json` on the likely ones: summary, authors, downloads, last update,
   game versions, categories, links, folders and the latest changelog. Show the user the choice.
3. `wowaddon add <ref> --json` with the `ref` exactly as search gave it, then check its row. A
   failed add leaves the manifest alone, so rerun it once the cause is fixed.

To take over addons installed by WowUp or by hand: `wowaddon adopt --dry-run --json`, show the
`matches` (each with `matchedBy` and any `conflicts`) and `unmatched`, then `wowaddon adopt --json`
once the user agrees. `check` lists folders still `untracked`. Add an unmatched one by URL.

Safety rules:

- A `dev` row is a symlink, git checkout or worktree under development. wowaddon leaves it
  alone, except a symlinked build whose TOC names `<tag>-dev+<sha>`: once a newer release exists,
  `sync` replaces the build's links (never their targets) and reports `updated`. Neither do you
  delete, replace or edit those folders by hand.
- `unmanaged` means a folder installed outside wowaddon. Pass `--adopt` only after the user
  agrees it may be replaced.
- Keep `--no-backup` for when the user asks for it; the snapshot protects their SavedVariables.
- `WAGO_KEY_MISSING`: Wago Addons needs the user's own API key (a paid Wago Patreon feature).
  Tell them to set `WAGO_ADDONS_API_KEY` or write `~/.config/wowaddon/wago_token`; never ask
  them to paste the key into the chat or a tracked file.
- `keyProblems` in `check` with source `curseforge`: `api.curseforge.com` rejected the configured
  key. Tell the user to replace `cf_token` (the reported `file`) or unset `CF_API_KEY`, and that
  the keyless fallback still works in the meantime. Never ask for the key itself.
