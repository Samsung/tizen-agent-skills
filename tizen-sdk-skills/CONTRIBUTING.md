# Contributing to tizen-sdk-skills

English | [한국어](CONTRIBUTING.ko.md)

Thanks for helping improve the plugin. This guide covers the mechanics of a
contribution; roles, approval rules and decision-making are in
[GOVERNANCE.md](GOVERNANCE.md).

## 1. Before you start

- Read [GOVERNANCE.md](GOVERNANCE.md) — in particular 2.2 (code review).
- Prerequisites: Node.js 22 or later; `pnpm` at the repository root; `npm` in
  `tizen-cli/` and `tests/`. Running cli-lane test cases additionally needs
  tizen-cli with the built plugin installed.
- To use the plugin rather than develop it, follow
  [Quick Start](README_FULL.md#quick-start).

## 2. Where changes go (Harness Separation)

`common/` is the single source of truth — agents, skills, `lib/`, `scripts/`,
`hooks/`, `setup/`. Every harness mirrors it at install time.

- Put logic in `common/`. The `claude/`, `cline/`, `codex/` and `gemini/`
  directories hold thin wrappers and hook adapters only; do not duplicate
  logic into them.
- Never edit the mirrored copies under `~/.claude`, `~/.cline`, `~/.codex` or
  `~/.gemini`; re-run the setup script instead.
- After changing a runner-lookup snippet or `HOST_DOT_DIRS` in
  `common/lib/core/plugin-cache.js`, run
  `node scripts/rewrite-runner-snippets.js` and then `--check`.
- `tizen-cli/` and `vscode/` bundle `common/` at build time — do not vendor
  copies into them.
- Adding a harness = one `common/setup/hosts/<name>.{sh,ps1}`, one
  `HOST_DOT_DIRS` entry, and the rewrite script. See
  [Harness Separation Principle](README_FULL.md#harness-separation-principle).

## 3. Branch flow

- Branch from `dev`, named `<type>/<topic>` (for example `fix/sdb-stderr`,
  `docs/governance`).
- Open your pull request against **`dev`**.
- Maintainers periodically open a `dev` → `main` PR. `main` is release-only;
  `tizen-agent-skills-v*` tags on `main` trigger the repository-root `release.yml`.
  The one exception is a release's version-bump PR, which goes to `main`
  directly (section 9).
- **CI (the repository-root `ci.yml`) runs only on pull requests to `main`** that
  touch `tizen-sdk-skills/**`, so run the local checks in section 6 before opening
  a PR to `dev`.

## 4. Commit messages

Conventional Commits, as used throughout this repository:

```
<type>(<scope>)?: <imperative, lowercase subject, ≤ 72 chars>

<body: why, not what — the diff shows what>

Refs #NNN
```

- Types: `feat` `fix` `docs` `test` `refactor` `chore` `ci` `style` `build`
  `perf` `revert`.
- Scope is the module or sub-area: `lib` `setup` `scripts` `docs` `vscode`
  `tizen-cli` `tests` `agents` `skills` `hooks`. Omit it when the change is
  repo-wide.
- Real examples from the history:
  - `fix(build): empty dist/ before each tizen-cli build`
  - `fix(docs): replace example passwords with placeholders`
  - `chore: bump version to 1.1.0`

## 5. Pull requests

- Fill in every section of the template (Summary / Changes / Commits /
  Testing). It is loaded automatically from
  the repository-root `.github/PULL_REQUEST_TEMPLATE.md`.
- Discussion belongs in the PR review thread. Open a separate Issue only when a
  topic outgrows the PR and link it from the PR description.
- Reviewers are auto-requested from the repository-root `.github/CODEOWNERS`. Approval rules are in
  GOVERNANCE.md 2.2.1.
- One topic per PR. Update the branch by rebasing on `dev` rather than by
  merge commits.

## 6. Local checks

Run the command block in [README → Development](README_FULL.md#development) before
every PR. In addition, for the test suite:

```bash
cd tests && npm ci
npm run lint        # TC schema dry-run + doc-stats + runner helper tests (same as CI)
npm run test:safe   # safe-tier TCs, no SDK or device required
```

Then check the rules on the files your change touches (same as CI):

```bash
node scripts/check-pr.js --base origin/main
```

## 7. Test tiers

Tiers are defined in
[tests/README.md → Tier Classification](tests/README.md#tier-classification).

| Tier     | Needs                          | Run it when you touch                                                                                                |
| -------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| safe     | nothing                        | anything — always run `npm run test:safe`                                                                            |
| mutating | a real Tizen SDK on the host   | SDK install/update, certificate, project create/delete/build, rootstrap, dotnet-setup                                |
| device   | a running emulator or a device | device-manager, emulator, install-app, screenshot, file-transfer, remote-device, gdb/dotnet/webapp debug, playwright |

Record which tiers you ran in the PR's "Testing" section.

Adding a TC: follow
[tests/README.md → Adding a New TC](tests/README.md#adding-a-new-tc) — file
naming, YAML schema, updating the counts in `tests/README.md` and
`CSV-YAML-MAPPING.md`, `${NAME}` placeholders instead of real credentials. New
TCs start with `status: draft`.

## 8. Documentation

- Documents ship in pairs and both files change in the same PR:
  - repository root: `X.md` (English) + `X.ko.md` (Korean);
  - `docs/`: `X.md` (Korean) + `X.en.md` (English);
  - `tizen-cli/README.md` + `tizen-cli/README.ko.md`.
- Every paired file carries a language switch line directly under its H1 —
  `English | [한국어](X.ko.md)` in the English file and
  `[English](X.en.md) | 한국어` in the Korean file, linking to its counterpart.
- Keep the command and skill counts ("37 commands", "32 skills") consistent
  across `README*.md`, `docs/SKILLS_REFERENCE*.md`, `tests/README.md` and the
  "Project at a Glance" table in `README*.md`.
- New Markdown follows the repository Prettier settings (80 columns, LF line
  endings; `.gitattributes` enforces LF for `*.md`). Among Markdown files, CI
  checks only `CHANGELOG.md` and `CHANGELOG.ko.md` (`pnpm run format:check`),
  so run `npx prettier --check <file>` yourself on other Markdown. Keep an
  inline code span on one line: Prettier strips the list indentation from a
  line that continues a span broken across lines.

### Internal-only content

Some features depend on services that only exist inside Samsung and are not
part of the public repository. Three rules keep them out of the published
tree (`_repo-root/UPLOAD.md` applies them; CI verifies them with
`node scripts/publication/internal-only.js --check`):

1. **Files** that belong to such a feature are listed in
   `scripts/publication/internal-only-paths.txt`. Put new internal command
   specs under `tizen-cli/src/command-specs/internal/` and register the core
   module's functions through its `sdkCommands` export — the aggregators
   (`sdk-commands.js`, `envelope.js`, `command-specs/internal-specs.ts`) load
   internal modules optionally and never name them.
2. **Prose** about the feature inside a file that _is_ published (a shared
   skill, `CHANGELOG.md`) sits between `<!-- internal-only:begin -->` and
   `<!-- internal-only:end -->` lines.
3. **Terms** that only the feature uses (its command names, service names)
   are listed in `scripts/publication/internal-only.js`; the check fails when
   one appears outside a listed path or a fence, so add the fence first.

## 9. Versioning and releases (Maintainers)

The plugin version (X.Y.Z) and the repository release version (A.B.C) are
separate; see the repository-root `CONTRIBUTING.md`.

1. Bump the plugin version in one `chore: bump unified release to A.B.C` commit.
   It lives in seven files: `package.json`, `tests/package.json` (and its
   `package-lock.json`), `tizen-cli/package.json`, `tizen-cli/plugin.json`,
   `vscode/package.json`, `common/.claude-plugin/plugin.json` and the
   repository-root `.claude-plugin/marketplace.json` (catalog and plugin entry).
   The same commit sets the root `package.json` to A.B.C, turns `[Unreleased]`
   into `[X.Y.Z]` in `CHANGELOG(.ko).md` and `vscode/CHANGELOG.md`, records the
   release in the root `CHANGELOG.md`, and updates the version in the root
   README plugin table and the Project at a Glance table.
2. Open the bump PR against `main` with the repository PR template, filling in
   every section, including the test tiers run under Testing. Merge it.
3. Tag `tizen-agent-skills-vA.B.C` on `main`. The repository-root `release.yml`
   builds `tizen-sdk-vX.Y.Z.zip`, `tizen-ai-extension-vX.Y.Z.vsix` and the
   source archives `tizen-sdk-skills-source-vX.Y.Z.zip` and
   `tizen-action-skills-source-v<version>.zip`, and attaches them to the GitHub
   Release — see [Releases](README_FULL.md#releases).
4. Announce the release in an Issue titled `Release tizen-sdk-skills vX.Y.Z`
   linking the bump PR.

**DALi pinned commits.** `tizen-dali-desktop` clones `dali-core`,
`dali-adaptor` and `dali-ui` at the commits in `DALI_PINS`
(`common/lib/core/dali-desktop.js`). The DALi Desktop Nightly workflow
(`.github/workflows/dali-desktop-nightly.yml`) builds the branch tips every
night on Ubuntu, builds and tests the counter sample, and uploads the commits
it built as the `dali-revisions` artifact only when every step passed. Before
the bump commit, a maintainer runs `node scripts/bump-dali-pins.js` (needs `gh`
signed in): it takes the newest passed run on `main` (`--run <id>` for another),
rewrites the commits in `DALI_PINS` and prints the `CHANGELOG(.ko).md` lines to
add. When no recent run passed, keep the current pins. The nightly covers Ubuntu
only; running `dali-desktop setup` and `run` with the new pins on macOS before
the release is recommended. A workspace cloned at older pins is not moved:
`check` and `setup` report it in `pin_drift` with a warning.

## 10. Becoming a Reviewer or Maintainer

Roles follow contribution. After roughly ten merged, non-trivial pull requests
in a module you (or any Reviewer/Maintainer) can open a `governance` Issue to
nominate you as a Reviewer of that module; the Maintainers accept by Lazy
Consensus. Details, including the Maintainer path and revocation, are in
GOVERNANCE.md 2.1.1.

## 11. Reporting bugs and security issues

- Bugs and feature requests: open a GitHub Issue in this
  repository with reproduction steps, host (Claude Code / Cline / Codex /
  Gemini / tizen-cli), OS, and the JSON envelope or log output.
- Leaked credentials, certificate material, or anything security-sensitive:
  **do not** open a public Issue. Follow the private reporting process in
  [SECURITY.md](../SECURITY.md) at the repository root.
