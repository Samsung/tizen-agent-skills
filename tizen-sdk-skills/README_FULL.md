# tizen-sdk-skills

English | [한국어](README_FULL.ko.md)

A Tizen app development automation skill set for AI coding agents.

Supports **Claude Code**, **Cline**, **Codex CLI**, **Gemini CLI** and **VS Code**,
and ships a standalone **tizen-sdk** CLI that works without an AI host — automates SDK
installation, project creation, building, device management, app installation, remote
debugging (GDB / netcoredbg / CDP), certificate management, and Playwright testing.

New here? Start with the one-page summary in [README.md](README.md).

## Quick Start

### Prerequisites

- **Node.js 22+** on `PATH` — the CLI runners behind every skill need it
  (`check-node` verifies this).
- **Git** to clone the repository.
- One of the supported hosts: Claude Code, Cline, Codex CLI, Gemini CLI or VS Code —
  or no host at all with the standalone `tizen-sdk` CLI.
- Windows, Linux or macOS. WSL is supported for the emulator — see the
  [WSL Emulator Guide](docs/wsl/WSL_EMULATOR_GUIDE.en.md).
- **pnpm** (standalone `tizen-sdk` CLI only).

The Tizen SDK itself does **not** need to be pre-installed — the `tizen-sdk-install`
skill installs it for you.

### Setup scripts

Two scripts in `common/setup/` install the plugin from a local checkout. They work from
any directory; the examples assume you are in `tizen-sdk-skills/`:

| Script | What it does | Example |
|---|---|---|
| `setup-all.sh` / `setup-all.ps1` / `setup-all.bat` | Installs for all four hosts (Claude Code, Cline, Codex CLI, Gemini CLI) in one run. No options needed. | `bash common/setup/setup-all.sh` |
| `setup.sh` / `setup.ps1` | Installs for one host. `--harness` is required. | `bash common/setup/setup.sh --harness gemini` |

`setup-all` and `common/setup/setup.sh` / `.ps1` both take `--repo <path>`,
`--skip-validation` and `--no-restart` (`-RepoPath`, `-SkipValidation`, `-NoRestart` in
PowerShell); the per-host wrappers differ, see below. `--no-restart` only hides the notes printed
at the end: the scripts never restart a host, so restart each host yourself after
installing. `setup-all` keeps going when one host fails and ends with a summary that
names the failed hosts.

The per-host wrappers below (`claude/setup/setup.sh`, `.ps1`, `.bat`, and the same for
`cline/`, `codex/`, `gemini/`) run the same setup for one host. The bash wrappers take the
`--repo` spelling; the PowerShell and cmd wrappers take only `-RepoPath`, `-SkipValidation`
and `-NoRestart` (given `--repo`, they take the word itself as the path and fail).

```bash
git clone https://github.com/Samsung/tizen-agent-skills.git
cd tizen-agent-skills/tizen-sdk-skills

# All hosts
bash common/setup/setup-all.sh                # Windows: common\setup\setup-all.bat
# One host
bash common/setup/setup.sh --harness claude   # Windows: <host>\setup\setup.bat, e.g. claude\setup\setup.bat
```

On Windows the `.bat` files start PowerShell with `-ExecutionPolicy Bypass`. Running a
`.ps1` directly needs an execution policy that allows local scripts.

### Setup without cloning (download-and-install)

`common/setup/setup-remote.sh` / `setup-remote.ps1` install the plugin without a local
checkout. They download the tizen-agent-skills source zip from GitHub, run the regular
setup scripts from the extracted copy, and delete the download when the setup succeeds
(a failed setup keeps it for debugging, as does `--keep`).

```bash
# All hosts (macOS/Linux) — straight from the download, no clone needed
bash <(curl -fsSL https://raw.githubusercontent.com/Samsung/tizen-agent-skills/main/tizen-sdk-skills/common/setup/setup-remote.sh)
# One host
bash <(curl -fsSL https://raw.githubusercontent.com/Samsung/tizen-agent-skills/main/tizen-sdk-skills/common/setup/setup-remote.sh) --harness claude
```

On Windows (cmd or PowerShell — `curl.exe` ships with Windows 10+), download the
self-contained `.ps1` and run it with an execution-policy bypass:

```bat
curl -fsSL -o setup-remote.ps1 https://raw.githubusercontent.com/Samsung/tizen-agent-skills/main/tizen-sdk-skills/common/setup/setup-remote.ps1
powershell -ExecutionPolicy Bypass -File setup-remote.ps1
```

That installs all four hosts; add `-Harness claude` (or `cline`, `codex`, `gemini`) for a
single host, and `-Ref tizen-agent-skills-v1.6.0` to pin a release instead of `main`. The
downloaded `setup-remote.ps1` is self-contained — the repo's `setup-remote.bat` is only a
wrapper that needs the `.ps1` beside it. Options:

| Option | Meaning |
|---|---|
| `--harness <name>` | Install for one host (`claude`, `cline`, `codex`, `gemini`); omitted installs all four |
| `--ref <branch\|tag>` | Source to download — a branch (`main`, the default) or a release tag (`tizen-agent-skills-v1.6.0`) |
| `--keep` | Keep the downloaded source after a successful setup |
| `--skip-validation`, `--no-restart` | Forwarded to the setup script |

(PowerShell uses `-Harness`, `-Ref`, `-Keep`, `-SkipValidation`, `-NoRestart`.)

### Claude Code

```bash
git clone https://github.com/Samsung/tizen-agent-skills.git
cd tizen-agent-skills/tizen-sdk-skills

# Windows
claude\setup\setup.bat
# Linux/macOS
bash claude/setup/setup.sh
```

The setup script installs the plugin from the local checkout as **user-level components**:

- Syncs skills, agents, lib, scripts, docs to `~/.claude/plugins/cache/tizen-platform/tizen-sdk-skills/<version>/`
- Creates personal copies in `~/.claude/skills/`, `~/.claude/agents/` (the loading path for user-level components)
- Prints a hooks JSON snippet to register in `settings.json`

Restart your Claude Code session afterwards. For details, see the
[Deployment & Sync Guide](docs/deployment/PLUGIN_DEPLOYMENT_SYNC.en.md).

### Cline

```bash
git clone https://github.com/Samsung/tizen-agent-skills.git
cd tizen-agent-skills/tizen-sdk-skills

# Windows
cline\setup\setup.bat
# Linux/macOS
bash cline/setup/setup.sh
```

Restart Cline (or reload the VS Code window) afterwards.

### Codex CLI / Gemini CLI

Use the wrappers in `codex/setup/` and `gemini/setup/` the same way, then restart the
host. See [HARNESS_SETUP.en.md](docs/deployment/HARNESS_SETUP.en.md) for what each host
installs and where.

### VS Code extension

The **Tizen AI Extension** installs and syncs the plugin for Claude Code, Cline and Codex CLI
from inside the editor, with no scripts to run. Download `tizen-ai-extension-vX.Y.Z.vsix` from
the [GitHub Releases](https://github.com/Samsung/tizen-agent-skills/releases) page and
install it:

```bash
code --install-extension tizen-ai-extension-vX.Y.Z.vsix
```

The extension auto-installs on activation and merges the Claude Code hooks into
`settings.json` for you. See [vscode/README.md](vscode/README.md) for settings,
commands and building from source.

### tizen-sdk standalone tool

`tizen-sdk` is a standalone command-line tool that runs every command in this
repository without any AI host: no Claude Code, Cline or other agent required. It
executes the same runners the skills use and prints a single Standard JSON
Envelope on stdout, so it works from a terminal, a shell script or CI.

```bash
cd tizen-cli
pnpm install && pnpm run build   # -> dist/tizen-sdk.js + bin/tizen-sdk.js launcher

node bin/tizen-sdk.js --doctor           # SDK path, cache and runner status
node bin/tizen-sdk.js --capabilities     # which of the 38 commands are usable right now
node bin/tizen-sdk.js check-node
node bin/tizen-sdk.js build-project --project ~/tizen-apps/MyApp

pnpm add -g .                            # optional: put `tizen-sdk` on PATH
tizen-sdk --doctor
```

- `--help` lists every command; `<command> --help` shows its options.
- Without a build the launcher prints a `PLUGIN_NOT_BUILT` envelope with the build command.
- The source, plugin manifest and host-integration details live under `tizen-cli/`.

**No build?** `common/setup/setup-tizen-sdk.sh` / `.ps1` installs the CLI straight from a
release zip — no clone, no pnpm build:

```bash
# All platforms (macOS/Linux)
bash <(curl -fsSL https://raw.githubusercontent.com/Samsung/tizen-agent-skills/main/tizen-sdk-skills/common/setup/setup-tizen-sdk.sh)
```

```bat
:: Windows (cmd or PowerShell)
curl -fsSL -o setup-tizen-sdk.ps1 https://raw.githubusercontent.com/Samsung/tizen-agent-skills/main/tizen-sdk-skills/common/setup/setup-tizen-sdk.ps1
powershell -ExecutionPolicy Bypass -File setup-tizen-sdk.ps1
```

The script resolves the `tizen-sdk-v<version>.zip` asset of the latest release
(`--release <tag>` / `-Release <tag>` to pin one), installs the bundle into `~/.tizen-sdk-cli`,
creates a `tizen-sdk` shim, verifies with `--capabilities`, and deletes the download when
done. `--tizen-cli` / `-TizenCli` also registers the plugin with a `tizen-cli` host.
Only Node.js 22+ is required.

See [tizen-cli/README.md](tizen-cli/README.md#standalone-use-without-the-tizen-cli-host) and
[docs/tizen-cli/build-and-install.en.md](docs/tizen-cli/build-and-install.en.md).

### First step: install the Tizen SDK

After setup, **start by installing the Tizen SDK**. Project creation, building, emulators,
app installation and debugging all run the SDK's tools, so they need the SDK in place first.

```
Install the Tizen SDK
```

This request runs the `tizen-sdk-install` skill. With the standalone tool, run
`tizen-sdk sdk-install` — it checks first and, when the SDK is missing, returns the installer
command to run. If the SDK is already installed somewhere other than the default `~/tizen-sdk`,
register that path instead: ask "Set the Tizen SDK path to …" (`tizen-sdk-init` skill) or run
`tizen-sdk sdk-init --sdk-path <path>`.

### Using natural language

Once installed, no commands need to be memorised — just describe what you want in
your AI coding assistant, in English or Korean, and the matching skill or agent
runs the right Tizen SDK tool for you:

```
Install the Tizen SDK
Create a Tizen web app called HelloTizen
Build this project and install it on the emulator
Launch the emulator and show me the connected devices
Debug this native app with GDB
The app crashed — analyse the dlog
웹앱 만들어서 에뮬레이터에 설치해줘
```

Each request is routed to a skill (for example `tizen-sdk-install`, `tizen-create-project`,
`tizen-build-project`, `tizen-install-app`, `tizen-gdb-debug`, `tizen-dlog-analyzer`) that
locates the installed SDK, runs the underlying `tz` / `sdb` / `em-cli` commands and
returns the result as a Standard JSON Envelope. See the
[Usage Scenarios & Walkthrough Guide](usage/usage.en.md) for end-to-end examples and the
[Skills Reference](docs/SKILLS_REFERENCE.en.md) for the full list of trigger phrases.

### When an app does not start or crashes

If an app fails to launch, exits right after starting, freezes or misbehaves, describe the
symptom and the `tizen-dlog-analyzer` skill collects the device logs, relaunches the app while
you reproduce the problem, and reports the crash or error with a suggested cause:

```
The app closes right after it starts — find out why
org.example.myapp crashes when I press OK, analyse the logs
앱이 실행되자마자 꺼져요, 원인 분석해줘
```

After `install-app --run` or a `launch` request, the assistant offers this log analysis on its
own when the launch failed or the app did not keep running.

### DALi desktop development (no emulator)

`tizen-dali-desktop` builds the DALi3 libraries (dalihub `dali-core`, `dali-adaptor`,
`dali-ui`) on your own machine and creates, builds and runs DALi C++ apps in a desktop
window. No Tizen SDK, emulator or signing is needed, so the edit-build-run loop takes seconds.
Verified on macOS (Apple Silicon), Ubuntu and Windows; lldb and VS Code debugging work on all
three.

```
Set up a DALi development environment on my Mac
Create a DALi app called HelloDali and run it
DALi 앱 만들어서 데스크톱에서 실행해줘
```

The first `setup` installs the host build tools (Homebrew + vcpkg, apt packages, or `winget`
on Windows) and builds DALi into `~/dali-workspace/dali-env`. See the
[DALi Desktop Development Guide](docs/dali-desktop/dali-desktop-guide.en.md) for what is
installed, how long it takes and debugging.

### Updating to a new release

When a new session starts, the setup-installed hook checks GitHub for a newer
release (at most once a day) and, if one exists, shows a one-line notice (the same
notice at most once a day). Where the
host UI does not display it (for example the Claude Code VS Code extension), the
assistant is asked to mention it in its first reply. For release announcements as
well, open the
[repository](https://github.com/Samsung/tizen-agent-skills) and choose
**Watch → Custom → Releases**, or subscribe to the
[releases feed](https://github.com/Samsung/tizen-agent-skills/releases.atom). Each
release lists its changes in [CHANGELOG.md](CHANGELOG.md). If no notice ever
arrives behind a corporate proxy, see *No update notice* under
[Troubleshooting](#troubleshooting--uninstall).

To update a script install, pull the clone you installed from (not a working branch
of another checkout) and re-run the same setup script, then restart the host:

```bash
cd tizen-agent-skills
git pull
cd tizen-sdk-skills
bash claude/setup/setup.sh        # Windows: claude\setup\setup.bat (use cline/, codex/, gemini/ for other hosts,
                                  # or common/setup/setup-all.sh for all four)
```

The VS Code extension does not install the session-start check; watch the releases
instead. To update it, download the new `.vsix` from
[GitHub Releases](https://github.com/Samsung/tizen-agent-skills/releases) and install it
over the old one with `code --install-extension`.

## Commands (38)

Every command below is exposed as a skill named `tizen-<command>` in the AI hosts
(for example `tizen-build-project`) and as `tizen-sdk <command>` in the standalone CLI.
See [Skills ↔ Commands Mapping](docs/SKILLS_COMMANDS_MAPPING.en.md) for the exact
correspondence.

| Command | Domain | Purpose |
|---------|--------|---------|
| `sdk-init` | SDK | Configure the Tizen SDK installation path |
| `sdk-install` | SDK | Install the Tizen SDK (two-phase: pre-check + background install) |
| `sdk-install-custom-repo` | SDK | Install from a custom package repository URL |
| `validate-repo-url` | SDK | Validate a repository URL (read-only) |
| `tv-sdk-install` | SDK | Install the TV SDK extension (TV-SAMSUNG-Public) |
| `tv-sdk-install-from-zip` | SDK | Install the TV SDK extension from a local ZIP (offline, no download) |
| `update-package` | SDK | Update installed Tizen SDK packages |
| `sdk-repo-info` | SDK | Show SDK package repository information |
| `download-emulator-package` | SDK | Download and install the Tizen emulator package |
| `platform-install` | SDK | Download and install a Tizen platform package |
| `platform-list` | SDK | List the installed Tizen platform versions (read-only) |
| `download-mobile-platform` | SDK | Download and install a Tizen Mobile platform package |
| `install-rootstrap` | SDK | Install a custom rootstrap ZIP into the SDK |
| `dotnet-setup` | SDK | Verify .NET SDK + install Tizen .NET workload |
| `dali-desktop` | SDK | Build DALi3 on the host and create, build, run and debug DALi C++ apps in a desktop window |
| `check-node` | Check | Verify Node.js is installed and on PATH |
| `check-disk-space` | Check | Verify free disk space before SDK install |
| `create-project` | Project | Scaffold a Native/DotNET/WebApp/TV/Platform project (Platform produces .rpm via GBS) |
| `project-delete` | Project | Delete a Tizen project directory |
| `list-templates` | Project | List available project templates |
| `import-wgt` | Project | Import a `.wgt` archive as an SDK-generated Web project |
| `build-project` | Project | Build + package a project (.tpk/.wgt/.rpm) |
| `create-emulator` | Device | Create a custom Tizen emulator VM |
| `launch-emulator` | Device | Launch an existing emulator VM |
| `emulator-manager` | Device | Full em-cli surface (create/delete/launch/list/modify/reset/capture) |
| `device-manager` | Device | Find a connected device or stop emulators (problem reports go to `dlog-analyzer`) |
| `install-app` | Device | Install (and optionally run) a .tpk/.wgt/.rpm |
| `sdb-helper` | Device | Run sdb commands from natural-language requests |
| `ecp` | Device | Run Emulator Control Panel (ecp-cli) requests — list devices per platform version, battery and other device commands — against a running emulator |
| `screenshot` | Device | Capture a screenshot from an emulator or device |
| `file-transfer` | Device | Push/pull files via sdb |
| `remote-device` | Device | Scan, connect, disconnect, manage remote devices |
| `gdb-debug` | Debug | Set up remote GDB debugging (Native apps) |
| `dotnet-debug` | Debug | Set up remote netcoredbg debugging (.NET apps) |
| `webapp-debug` | Debug | Set up remote Web app debugging via RWI/CDP |
| `dlog-analyzer` | Debug | View/save/clear device logs (`log-dump`, `log-clear`), investigate symptoms (`investigate`, `probe`, `kernel`), collect dlog, detect crashes/exceptions, suggest root causes |
| `playwright-test` | Test | Run/scaffold Playwright tests against a Tizen Web app |
| `certificate-manager` | Certificate | Manage Tizen certificates and signing profiles |

## Architecture

### Repository Structure

```
tizen-sdk-skills/           # lives at tizen-agent-skills/tizen-sdk-skills/ in the public repository
├── _repo-root/             # Staging copy of the tizen-agent-skills repository-ROOT files
│                           #   (.claude-plugin/marketplace.json → ./tizen-sdk-skills/common, .github/, LICENSE, ...
│                           #   see _repo-root/UPLOAD.md)
├── common/                 # Shared by all harnesses (single source of truth)
│   ├── .claude-plugin/     #   Claude Code plugin metadata (plugin.json)
│   ├── agents/             #   30 agent .md files (runner lookup covers .claude/.cline/.codex/.gemini)
│   ├── skills/             #   36 SKILL.md directories (runner lookup covers .claude/.cline/.codex/.gemini)
│   ├── lib/                #   CommonJS domain logic — CLI runners, core, envelope, tests
│   │   ├── cli/            #     CLI entry points (one per command, run via `node <file>`)
│   │   ├── core/           #     sdk-commands.js, plugin-cache.js, certificate, device, emulator, debug, ...
│   │   ├── envelope/       #     Standard JSON Envelope (envelope.js, envelope-wrapper.js, response-formatter.js)
│   │   └── tests/          #     Unit tests
│   ├── scripts/            #   Platform .ps1/.sh feature scripts, templates, T-CLI.md
│   ├── hooks/              #   check-tizen-commands.sh, check-project-writes.sh, check-skill-routing.sh,
│   │                       #   hooks.json, tizen-sdk-skills-guard.md (host-neutral rules for AGENTS.md / GEMINI.md)
│   ├── setup/              #   ONE setup implementation for every harness:
│   │   ├── setup.sh/.ps1   #     --harness <claude|cline|codex|gemini>
│   │   ├── setup-all.*     #     all four hosts in one run (.sh / .ps1 / .bat)
│   │   ├── setup-lib.*     #     mirror copy, compare, version, guard-section helpers
│   │   └── hosts/          #     <harness>.sh/.ps1 — paths, agent format, hooks/instructions steps
│   ├── tools/              #   Prebuilt tizen-dlog-analyzer binaries (linux/macos x86_64+arm64/windows)
│   └── assets/             #   Shared assets
├── claude/setup/           # Claude Code — 2-line wrappers: setup.sh, setup.ps1, setup.bat
├── cline/                  # Cline
│   ├── hooks/              #   PreToolUse adapter, tizen-sdk-skills-guard.md (Korean, Cline-specific rules)
│   └── setup/              #   wrappers
├── codex/setup/            # OpenAI Codex CLI — wrappers (~/.codex, ~/.agents/skills)
├── gemini/                 # Google Gemini CLI
│   ├── hooks/              #   BeforeTool adapter (Gemini hook protocol -> shared guards)
│   └── setup/              #   wrappers
├── tizen-cli/              # standalone tizen-sdk CLI (canonical source)
│   ├── src/                #   TypeScript shell (36 flat commands, envelope adapter, --schema/--doctor)
│   │   └── command-specs/  #   Per-domain declarative specs (sdk, check, project, device, debug, test, certificate)
│   ├── skills/             #   33 SKILL.md files for agents driving the CLI (31 + umbrella router + tizen-list-templates)
│   ├── esbuild.config.js   #   Build config
│   ├── plugin.json         #   CLI manifest (commands auto-updated on build)
│   └── package.json        #   npm/pnpm package
├── vscode/                 # VS Code extension — installs/syncs the plugin for Claude Code, Cline and Codex CLI
├── docs/                   # Documentation (architecture, walkthroughs, deployment, envelope, ...)
├── usage/                  # Usage scenarios and real-world examples
├── tests/                  # Self-contained test suite (TC YAMLs, runner, fixtures)
└── scripts/                # Repo maintenance scripts (rewrite-runner-snippets.js, add-spdx-headers.js)
```

### Harness Separation Principle

| Directory | Role |
|-----------|------|
| **common/** | All shared logic — agents, skills, lib (CLI runners + core + envelope), scripts, hooks, Claude Code plugin metadata. The single source of truth. |
| **claude/** | Claude Code: cache + `~/.claude/{skills,agents}`; PreToolUse hooks via a `settings.json` snippet. |
| **cline/** | Cline: cache (lib/scripts/assets) + `~/.cline/skills`; PreToolUse adapter in `Documents/Cline/Hooks`, always-on rule in `Documents/Cline/Rules`. |
| **codex/** | Codex CLI: cache under `~/.codex`; skills → `~/.agents/skills`; agents → `~/.codex/agents/*.toml`; guards → `~/.codex/hooks.json` (trust once with `/hooks`); rules → `~/.codex/AGENTS.md`. |
| **gemini/** | Gemini CLI: cache under `~/.gemini`; skills → `~/.agents/skills` (shared with Codex); agents → `~/.gemini/agents/*.md`; `BeforeTool` adapter + `settings.json` snippet; rules → `~/.gemini/GEMINI.md`. |
| **tizen-cli/** | Standalone `tizen-sdk` CLI — bundles `common/lib` + `common/scripts` into a single executable bundle via esbuild. |
| **vscode/** | VS Code extension — bundles `common/` and installs it into `~/.claude` / `~/.cline` from the editor. |

Every harness mirrors the same `common/` into
`~/<dot-dir>/plugins/cache/tizen-platform/tizen-sdk-skills/<version>/`, and the runner
lookup in every agent/skill knows all four dot-dirs, preferring the running host's own
cache. Hosts differ only in where skills, agents and hooks are loaded from and in the
agent file format; the one intentional behavioural difference is that long-running
installs run in the background in Claude Code but in the foreground in Cline, which has
no background-completion notification. Host detection, the runner-lookup snippets and
the steps for adding a new harness are documented in
[HARNESS_SETUP.en.md](docs/deployment/HARNESS_SETUP.en.md).

### Standard JSON Envelope

All commands return a single Standard JSON Envelope on stdout; diagnostics go
to stderr only. See the [Envelope Library README](common/lib/README.md) and the
[Envelope Usage Guide](docs/envelope/ENVELOPE_USAGE_GUIDE.en.md) for details.

## Troubleshooting & Uninstall

- **A skill is not picked up** — make sure the host was restarted after setup, then
  re-run the setup script. The setup is idempotent: the cache is a clean mirror and
  personal skill/agent files are replaced in place.
- **`node` not found** — the runners need Node.js 22+ on `PATH`; ask the assistant to
  "check node" (`check-node`) or run `node --version`.
- **No update notice** — the session-start check stays silent on failure; its last result
  is in `~/.tizen.agent.update.json`. `"failed": false` with a `latest` list means the
  check works: you are up to date, or the same notice was already shown in the last 24
  hours (`notifiedAt`; it shows again a day later). `"failed": true` carries an `error` code:
  - a certificate code such as `UNABLE_TO_VERIFY_LEAF_SIGNATURE` or
    `SELF_SIGNED_CERT_IN_CHAIN` — a proxy re-signs HTTPS with a root certificate the OS
    trusts but Node's bundled list does not. Behind `HTTPS_PROXY` on Node 22.21+ / 24+
    the check already adds the OS certificate store. Otherwise set
    `NODE_USE_SYSTEM_CA=1` (Node 22.19+ / 24.6+; Windows: `setx NODE_USE_SYSTEM_CA 1`),
    or on any Node point `NODE_EXTRA_CA_CERTS` at the company root certificate in PEM
    form, and restart the host. Either setting also applies to every other Node tool.
  - `PROXY_NEEDS_NODE_22_21` — `HTTPS_PROXY` is set but Node is older than 22.21; upgrade
    Node.
  - `RERUN_ETIMEDOUT` — the proxy re-run did not finish within 13 s. That leaves room
    for a `node` startup of several seconds, so it usually means a stalled network; the
    check retries by itself. If it persists, time `node -e 0`: tens of seconds point to
    on-access virus scanning of `node.exe`, which your IT team can exclude.
  - `RERUN_SIG<NAME>`, `RERUN_EXIT_<n>` — the proxy re-run was killed or crashed; run the
    hook command from the host settings by hand to see its error.
  - `TIMEOUT`, `ECONNREFUSED`, `ENOTFOUND`, `HTTP_<status>` — network or GitHub
    unreachable.

  A failed check is retried after 4 hours; delete the file to retry at the next session.
- **Standalone CLI** — `tizen-sdk --doctor` (or `node bin/tizen-sdk.js --doctor` from
  `tizen-cli/`) reports the SDK path, cache and runner status.
- **Uninstall** — the VS Code extension removes everything it installed when
  uninstalled. For script installs, delete the cache root
  `~/<dot-dir>/plugins/cache/tizen-platform/tizen-sdk-skills`, the `tizen-*` skill
  folders and agent files, and the hook/instruction entries. Codex CLI and Gemini CLI
  share `~/.agents/skills/tizen-*`, so keep those folders while the other host is
  still installed. The exact paths per host
  are listed under *Re-running and removing* in
  [HARNESS_SETUP.en.md](docs/deployment/HARNESS_SETUP.en.md).

## Development

### Local checks

```bash
pnpm install --frozen-lockfile && pnpm run lint && pnpm run format:check   # repo-wide ESLint + Prettier
node common/lib/tests/run-all.js                                          # common/lib unit tests
bash common/hooks/hooks.test.sh                                           # hook guard tests
node scripts/rewrite-runner-snippets.js --check                           # runner-lookup snippets in sync
node scripts/add-spdx-headers.js --check                                  # SPDX license headers present
cd tizen-cli && pnpm install --frozen-lockfile && pnpm exec tsc --noEmit && pnpm run build   # standalone tizen-sdk CLI
cd tests && npm ci && node runner.mjs --dry-run                           # TC schema lint
```

### Project at a Glance

Measured on 2026-12-26 against v1.16.0. Every row can be re-measured with the
command in the last column; update this table whenever a skill, agent, command
or test suite is added.

| Area | Count | How to re-measure |
|------|-------|-------------------|
| Harnesses | 6 — Claude Code, Cline, Codex CLI, Gemini CLI, standalone tizen-sdk CLI, VS Code extension | `ls common/setup/hosts` (4 dot-dir hosts × sh/ps1) + `tizen-cli/` + `vscode/` |
| Skills (`common/skills/`) | 36 (`tizen-cli/skills/` has 33: 31 of these — all but `tizen-handoff`, `tizen-guide`, `tizen-gtest`, `tizen-sanitizer` and `tizen-gbs-env` — plus 2 CLI-only) | `ls -d common/skills/*/ \| wc -l` |
| Agents (`common/agents/`) | 30 | `ls common/agents/*.md \| wc -l` |
| tizen-sdk CLI commands | 38 across 8 command-spec domains | `node -e "console.log(require('./tizen-cli/plugin.json').commands.length)"` |
| Error codes | 69 in the envelope registry | `node -e "console.log(Object.keys(require('./common/lib/envelope/envelope.js').ERROR_CODES).length)"` |
| Hooks | 3 PreToolUse guard scripts with 15 guard rules, plus the session-start update check (`check-update.js`) | `common/hooks/` |
| Unit tests (`common/lib/tests/`) | 114 files | `node common/lib/tests/run-all.js` |
| VS Code extension tests | 145 cases in 3 files | `cd vscode && npm test` |
| Hook tests | 261 cases | `bash common/hooks/hooks.test.sh` |
| Integration TCs (`tests/tc/`) | 301 TCs in 294 YAML files — safe 76 / mutating 79 / device 146; approved 291 | `cd tests && node scripts/verify-doc-stats.mjs` |
| Documentation | 250 Markdown files (`docs/` 111 in en/ko pairs), 69 SKILL.md | `git ls-files \| grep -c '\.md$'` |

### Releases

Tagging `tizen-agent-skills-vA.B.C` (the repository release version) runs
[release.yml](../.github/workflows/release.yml), which builds and attaches
`tizen-sdk-vX.Y.Z.zip` (standalone tizen-sdk CLI `dist/`) and
`tizen-ai-extension-vX.Y.Z.vsix` (VS Code extension) to the GitHub Release.
Changes per version are recorded in [CHANGELOG.md](CHANGELOG.md). Releases made
before the plugin moved to this repository are not republished here.

## Documentation

**Getting started**

- [README (quick guide)](README.md) — one-page summary of the architecture, development flow, setup and troubleshooting
- [Usage Scenarios & Walkthrough Guide](usage/usage.en.md) — end-to-end scenario guides and real-world examples
- [SDK Installation Guide](docs/sdk-install/INSTALLATION_FLOW.en.md)
- [Custom Repository Install](docs/sdk-install/CUSTOM_REPOSITORY_INSTALL.en.md)
- [.NET Setup E2E](docs/sdk-install/DOTNET_SETUP_E2E.en.md)
- [Development Environments](docs/DEVELOPMENT_ENVIRONMENTS.en.md) — the six app development environments (DotNET, Web, Native, TV, GBS, DALi desktop) compared
- [DALi Desktop Development Guide](docs/dali-desktop/dali-desktop-guide.en.md) — DALi3 C++ apps in a desktop window on macOS, Ubuntu or Windows
- [DALi Desktop App UI Test Guide](docs/dali-desktop/dali-desktop-uitest-guide.en.md) — UI test scripts for DALi desktop apps, step by step, and what each failure means
- [DALi3 API Lookup Guide](docs/dali-desktop/dali-desktop-api-guide.en.md) — check a DALi3 API in the installed headers before writing code (`api --query`), and read deleted or missing APIs
- [DALi Layers and the Tizen API](docs/dali-desktop/dali-desktop-architecture.en.md) — how dali-core, dali-adaptor and dali-ui are layered, where the Tizen API is used, and when an app needs it
- [TV SDK Setup](docs/tv-setup/TV_SDK_SETUP.en.md)
- [WSL Emulator Guide](docs/wsl/WSL_EMULATOR_GUIDE.en.md)
- [RDS / Fast Deploy Plan](docs/rds/RDS_FAST_DEPLOY_PLAN.en.md)

**Walkthroughs**

- [Native App Scenario](docs/project/scenario-native-app-walkthrough.en.md)
- [WebApp Debugging (RWI/CDP)](docs/debug/scenario-webapp-debug-walkthrough.en.md)
- [Native App Debugging (GDB)](docs/debug/scenario-native-debug-walkthrough.en.md)
- [.NET App Debugging (netcoredbg)](docs/debug/scenario-dotnet-debug-walkthrough.en.md)
- [DLog Analyzer](docs/debug/scenario-dlog-analyzer-walkthrough.en.md)
- [Memory Errors and Leaks (ASan/LSan)](docs/debug/scenario-sanitizer-walkthrough.en.md)
- [Certificate Manager Guide](docs/certificate/certificate-manager-guide.en.md)
- [Emulator Manager](docs/emulator/emulator-manager-walkthrough.en.md)
- [Playwright Test](docs/test/scenario-playwright-test-walkthrough.en.md)
- [Platform GBS Build](docs/platform-gbs-build.en.md)
- [GBS on macOS](docs/platform-gbs-macos-guide.en.md) — set up the Ubuntu container once, then build Platform projects on a Mac

**Architecture & reference**

- [Tizen SDK Skills Detailed Documentation](docs/README.en.md)
- [Architecture Diagrams](docs/ARCHITECTURE_DIAGRAMS.en.md) — the whole repository in 10 Mermaid diagrams
- [Skills Reference](docs/SKILLS_REFERENCE.en.md)
- [Skills ↔ Commands Mapping](docs/SKILLS_COMMANDS_MAPPING.en.md)
- [SDK Commands Architecture](docs/SDK_COMMANDS_ARCHITECTURE.en.md)
- [SDK Layers Overview](docs/SDK_LAYERS_OVERVIEW.en.md)
- [Envelope Usage Guide](docs/envelope/ENVELOPE_USAGE_GUIDE.en.md)

**Harness setup & deployment**

- [Harness Setup](docs/deployment/HARNESS_SETUP.en.md)
- [Deployment & Sync Guide](docs/deployment/PLUGIN_DEPLOYMENT_SYNC.en.md)
- [Integrated Setup & Sync Script](docs/deployment/CLINE_SETUP_AND_SYNC.en.md)
- [tizen-sdk CLI Build & Install](docs/tizen-cli/build-and-install.en.md)
- [VS Code extension](vscode/README.md)

## Contributing

- [CONTRIBUTING.md](CONTRIBUTING.md) — branch flow, commit style, test tiers, documentation pair rule
- [GOVERNANCE.md](GOVERNANCE.md) — roles, modules, decision-making, code review rules

## License

Copyright 2026 Samsung Electronics Co., Ltd.

Licensed under the [Apache License, Version 2.0](LICENSE). Third-party components
bundled in this project are listed in [NOTICE](NOTICE).
