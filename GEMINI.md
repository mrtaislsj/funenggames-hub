# GEMINI.md — Repository Token-Saving Rules

## Stack & Key Directories
- **Runtime & Tooling**: Cloudflare Workers (`worker.js`, `wrangler.jsonc`), Node/ESM (`package.json`), and Vitest (`vitest.config.js`, `test/`).
- **Backend Modules**: `lib/` (catalogs, database, sessions, multiplayer, POH, and feature logic) and `scripts/`.
- **Frontend & Games**: `public/` (`index.html`, `hub/`, `poh/`, `sprites/`, and standalone game subfolders).

## Strict Context Rules
- Read **only** explicitly named files (`@filename`) or targeted line ranges.
- **Never** run full-repo scans, recursive file listings, or broad greps unless explicitly requested.
- Do not open binary/media assets, lockfiles, or SQL dumps.

## Browser Rule
- **NEVER** launch automated browser QA, headless browsers, browser subagents, or DOM/visual screenshots.
- All UI and visual testing is performed manually by the user in a local browser.

## Terminal Rule
- Keep terminal commands quiet (`--silent`, `-q`, or stderr-only redirection) so verbose build/test logs do not enter context.
- Only surface concise error output or final pass/fail summaries.

## Output Rule
- Provide targeted function replacements or concise diffs instead of rewriting entire files.
- Keep responses brief and focused on the requested change.
- Once a feature or fix is verified, remind the user to run `/clear` to reset context.
