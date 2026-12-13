# Tizen AI Extension

A VS Code extension that installs and syncs **Tizen SDK Skills** (skills, agents, hooks) for **Claude Code**, **Cline** and **Codex CLI** — replacing the manual `setup.sh` / `setup.ps1` install flow with a one-click Marketplace-driven install.

## What it does

Installing this extension produces **exactly the same on-disk layout** as running the setup scripts:

| Target | Path | Semantics |
|---|---|---|
| Claude cache | `~/.claude/plugins/cache/tizen-platform/tizen-sdk-skills/<version>/{skills,agents,scripts,lib,assets,docs}` | clean mirror |
| Claude personal skills | `~/.claude/skills/<skill-name>/` | mirror per skill folder (30 skills) |
| Claude personal agents | `~/.claude/agents/*.md` | per-file copy (24 agents) |
| Claude hooks | `~/.claude/settings.json` → 3 entries under `hooks.PreToolUse` | JSON merge |
| Cline cache | `~/.cline/plugins/cache/tizen-platform/tizen-sdk-skills/<version>/{scripts,lib,assets,docs}` | clean mirror (no skills/agents) |
| Cline skills | `~/.cline/skills/<skill-name>/` | mirror per skill folder |
| Cline hooks | `~/Documents/Cline/Hooks/PreToolUse` (+ `tizen-sdk-skills/check-*.sh`) | non-clobber |
| Cline rules | `~/Documents/Cline/Rules/tizen-sdk-skills-guard.md` | Windows fallback |
| Codex cache | `~/.codex/plugins/cache/tizen-platform/tizen-sdk-skills/<version>/{skills,agents,scripts,lib,assets}` | clean mirror (`~/.codex` honours `CODEX_HOME`) |
| Codex skills | `~/.agents/skills/<skill-name>/` | mirror per skill folder — a cross-tool directory (Codex reads it; so may other agents such as Gemini CLI) that also holds your own skills, so removal deletes only the folders recorded in the install manifest |
| Codex agents | `~/.codex/agents/<name>.toml` | converted from the `.md` agents with the bundled `agent-convert.js` (`tools`/`model`/`maxTurns` drop) |
| Codex hooks | `~/.codex/hooks.json` + `~/.codex/hooks/tizen-sdk-skills/check-*.sh` | written only when missing or tagged `_source: tizen-sdk-skills`; otherwise the snippet is logged |
| Codex context | `~/.codex/AGENTS.md` → guard section between `<!-- tizen-sdk-skills:begin/end -->` | your own instructions are kept; a begin with no end, or an indented/quoted marker, is treated as your text and logged; CRLF files stay CRLF |

## Commands

For a step-by-step description of every command, see the [Command Palette guide](https://github.com/Samsung/tizen-agent-skills/blob/main/tizen-sdk-skills/vscode/docs/command-palette-guide.md) ([한국어](https://github.com/Samsung/tizen-agent-skills/blob/main/tizen-sdk-skills/vscode/docs/command-palette-guide.ko.md)).

| Command | Description |
|---|---|
| **Tizen AI: Install / Re-sync Skills** | Manually re-run the installation (idempotent) |
| **Tizen AI: Show Skill Install Status** | Validate installed files against bundled assets |
| **Tizen AI: Remove Installed Skills** | Remove the files this extension installed (see *Clean uninstall* below) |
| **Tizen AI: Show Skill Install Log** | Open the OutputChannel with install/validation logs |

### Tizen SDK commands

The extension bundles the `tizen-sdk` CLI (`tizen-cli/`) and runs it from the
Command Palette with VS Code's own Node, so no separate Node.js install is
needed. The options of every command come from `tizen-sdk --schema`: required
options are asked first, then **More options** lists the rest (press Enter
to run with the defaults). Enum options are a pick list, path options open a
file or folder dialog, and password options are masked.

| Command | Runs |
|---|---|
| **Tizen AI: Run SDK Command...** | Any of the `tizen-sdk` commands, picked from a list |
| **Tizen AI: Build Project** | `build-project` on the workspace folder; More options offers `--build-type`, `--arch`, `--sign-profile` and `--clean` |
| **Tizen AI: Install App** | `install-app` (`--package` from a file dialog, optional `--serial`, `--run`) |
| **Tizen AI: List Devices** | `device-manager --action list` |
| **Tizen AI: Launch Emulator** | `launch-emulator` |
| **Tizen AI: List Templates** | `list-templates` |
| **Tizen AI: Create Project** | `create-project`: pick the type, then an installed platform version (newest first, marked as recommended; **Other version...** takes one the list does not show; with no recorded platform install it offers **Newest installed platform**, the CLI's default), then a template from what `list-templates` returns for that type and version, the parent folder and a name (checked for 10 letters/digits); offers **Open Project** when done |
| **Tizen AI: Install SDK** | `sdk-install`: installs the Tizen SDK (10-15 minutes); More options offers `--tizen-version`, `--path`, `--force` and `--repo-url` |
| **Tizen AI: Install TV SDK** | Installs the TV SDK extension on top of the Tizen SDK. Pick **From the Tizen package repository** (default, `tv-sdk-install`; More options offers `--force` and `--download-jobs`) or **From a local ZIP file...** (`tv-sdk-install-from-zip`: the ZIP from a file dialog that shows `.zip` files; More options offers `--tv-version` and `--force`) |

Progress shows in a notification with a **Cancel** button, which stops the
CLI and every script, `tz` and download it started. The CLI's log goes
to the **Tizen AI: SDK** output channel together with the full JSON result; the
notification shows the result message and the first warning, or the error and
its suggested fix. When an install leaves steps that need administrator rights
(Ubuntu host packages, emulator networking, KVM, HAXM), the notification is a
warning that counts them and offers **Open in Terminal**: pick a step when
there are several, and its command is typed into a new **Tizen SDK setup**
terminal without running, so you read it and press Enter yourself. The steps
left are offered again until none remain or you dismiss the offer. On Windows
the button is **Copy Admin Command**, for a PowerShell opened with **Run as
administrator**. **List Devices** and **List Templates** open the output
channel so the list is visible. Installer commands (`sdk-install`,
`platform-install`, `tv-sdk-install`, `update-package` and the others) run the
installer themselves and report the installed result; an installer may run
for up to an hour (`TIZEN_TOOL_TIMEOUT`, unless you set it yourself). The `--prompt-*` options of
`certificate-manager` need a terminal and are not offered; the password
options use masked input instead.
These commands build and run workspace code, so they run only in a trusted
workspace.

## Settings

| Setting | Default | Description |
|---|---|---|
| `tizenAiExtension.targets` | `"auto"` | Which AI host(s) to install for: `"auto"`, `"claude"`, `"cline"`, `"codex"`, `"both"` (Claude Code + Cline) or `"all"` |
| `tizenAiExtension.installHooks` | `true` | Whether to install Claude Code hooks, Cline hooks/rules, and Codex `hooks.json` + the `AGENTS.md` guard section |
| `tizenAiExtension.autoSyncOnUpdate` | `true` | Automatically re-install when the extension is updated |

## How it works

1. **Auto-install on activation** — On first install, on update, and whenever the files are missing from disk, the extension automatically syncs everything to your home directory. You'll see a notification when it's done. The check consults the on-disk install manifest rather than trusting only the version recorded in `globalState`, because VS Code keeps `globalState` across an uninstall — so a uninstall/re-install of the same version still re-syncs correctly.
2. **Host detection** — In `auto` mode, the extension detects Claude Code (`~/.claude`), Cline (`~/.cline`) and Codex CLI (`~/.codex`, or `CODEX_HOME`), or the corresponding VS Code extension, and installs only for the hosts that are present. `~/.agents/skills` alone is not taken as a Codex signal, because Gemini CLI shares that directory.
3. **Hook installation** — The extension automatically merges hook entries into `~/.claude/settings.json` (the shell scripts only printed a snippet). All three hooks are installed, including `check-skill-routing.sh` which was missing from the scripts. Your original file is backed up once to `settings.json.tizen-backup`, and only entries pointing into our own hook directory are ever replaced — hooks you added yourself are left alone.
4. **Version-independent hooks** — Hook scripts are copied to `~/.claude/hooks/tizen-sdk-skills/` (a fixed path) so they survive extension updates without breaking `settings.json`.
5. **Clean uninstall** — Uninstalling the extension triggers `vscode:uninstall`. The plugin cache and the `tizen-sdk-skills/` hook directories are removed outright, our entries are stripped from `settings.json`, Codex's `hooks.json` goes only if its `_source` is ours, and our section is cut out of `~/.codex/AGENTS.md` (the file itself is removed only when nothing else was in it). `~/.claude/skills`, `~/.claude/agents`, `~/.cline/skills`, `~/.agents/skills` and `~/.codex/agents` are shared with your own definitions (and, for `~/.agents/skills`, with Gemini CLI), so only the entries recorded in `.tizen-sdk-skills-manifest.json` at install time are removed there — a skill you wrote yourself, or one installed by `setup.sh`, is never touched. If no manifest is present those directories are left alone and the log says so.

## Development

### Build and package

Once `node_modules/` is present, these need nothing on your PATH beyond `node` and `npm`:

```bash
cd vscode
npm run typecheck        # tsc --noEmit (esbuild does not typecheck)
npm test                 # build + unit tests for the vscode-free install logic
npm run build            # bundle + copy assets → dist/
npm run package          # produce .vsix
code --install-extension tizen-ai-extension-*.vsix
```

The build writes only to `dist/` — `git status` should stay clean after it.

`vsce` does **not** need a global install — it is a devDependency, and the package manager puts `node_modules/.bin` on PATH for the script. `pnpm build` / `pnpm package` are equivalent if you have pnpm on PATH; `npx vsce package` and `./node_modules/.bin/vsce package` also work.

### Installing dependencies

⚠️ **Use pnpm, not `npm install`.** This package is pnpm-managed (`pnpm-lock.yaml` + `pnpm-workspace.yaml`, no `package-lock.json`). `npm install` has no lockfile to follow, so it re-resolves the entire tree and tries to build the `keytar` / `@vscode/vsce-sign` native dependencies — extremely slow, and it may hang indefinitely behind a corporate proxy.

```bash
pnpm install
# The build also bundles the tizen-sdk CLI from ../tizen-cli, so install its
# dependencies too (once):
pnpm --dir ../tizen-cli install --frozen-lockfile
```

If `pnpm` is not on your PATH (a common case — the pnpm standalone installer does not always set it), pick one:

```powershell
# One-off, current shell only
$env:Path += ";$env:LOCALAPPDATA\pnpm\bin"

# Persistent, per-user (reopen the shell afterwards)
[Environment]::SetEnvironmentVariable('PNPM_HOME', "$env:LOCALAPPDATA\pnpm", 'User')
[Environment]::SetEnvironmentVariable('Path', "$([Environment]::GetEnvironmentVariable('Path','User'));$env:LOCALAPPDATA\pnpm\bin", 'User')

# Or let Node's bundled corepack provide the shim
corepack enable pnpm
```

> **Note:** `npm run <script>` is fine and fast — it only executes a script and installs nothing. The problem is specifically `npm install`. Relatedly, `vscode:prepublish` invokes `tsc` and `node` directly rather than delegating to another package manager: `vsce` always runs the prepublish hook through **npm**, so referencing pnpm there would break packaging in any shell where pnpm is not on PATH (Git Bash, CI). For the same reason `package` / `publish` are just `vsce package` / `vsce publish` — the prepublish hook performs the typecheck and build.

### Build verification

```bash
ls dist/assets/skills | wc -l        # 26
ls dist/assets/agents/*.md | wc -l   # 21
```

## Troubleshooting

- **No host detected**: If none of `~/.claude`, `~/.cline` or `~/.codex` exists, set `tizenAiExtension.targets` to `"claude"`, `"cline"`, `"codex"`, `"both"` or `"all"` to force installation.
- **bash not found on Windows**: Claude Code and Codex CLI hooks require bash on PATH. Install Git Bash or WSL and add it to your PATH. Installation proceeds without hook enforcement if bash is missing.
- **Codex hooks never fire**: Codex skips hooks it has not been told to trust — run `/hooks` once inside Codex after installing. If they stay inert, add `[features]` / `hooks = true` to `~/.codex/config.toml`. If `~/.codex/hooks.json` already existed and was not ours, the extension leaves it alone and logs the `PreToolUse` block to merge by hand; **Show Skill Install Status** reports whether the file references the guard.
- **Cline hooks on Windows**: Cline hooks do not run on Windows. The guard rule (`tizen-sdk-skills-guard.md`) is installed as an always-on global rule as a fallback.
- **Settings.json merge fails**: If your `settings.json` has a syntax error — or a `hooks` section of the wrong type, such as `"PreToolUse": {}` instead of an array — the extension skips the automated merge, leaves the file untouched, and prints the reason plus the hook snippet to the OutputChannel for manual merging. Fix the file and re-run **Install / Re-sync Skills**.
- **My settings.json got reformatted**: The merge re-serialises the document, reusing your indentation (2-space, 4-space or tabs) but expanding inline arrays such as `"allow": ["Bash"]` onto separate lines. The content is unchanged; `settings.json.tizen-backup` holds the original.
- **"Another VS Code window is installing or removing Tizen SDK Skills"**: Only one window installs or removes at a time; it holds `~/.tizen-sdk-skills-install.lock` while it works. Wait for it to finish and run the command again. A lock left by a window that crashed mid-install is taken over after 10 minutes, or delete the folder yourself once no window is installing.
- **Hooks never fire**: Run **Show Skill Install Status**. It reports both whether each hook script is on disk *and* whether `settings.json` actually references it — a script present but unregistered is the usual cause.
- **Remove left files behind**: Removal only deletes skills/agents listed in `.tizen-sdk-skills-manifest.json`. Files installed by `setup.sh` / `setup.ps1` predate that manifest, so remove them with those scripts or by hand; the log names the directories it skipped.
- **A skill disappeared after an update**: Updating prunes skills and agents the new version no longer ships, so a renamed or retired one is removed. Local edits to a `tizen-*` skill are also lost on every sync — the mirror is destructive by design. Keep customisations as your own separately-named skill.

## License

ISC
