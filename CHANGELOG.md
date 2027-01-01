# Changelog

All notable changes to the **tizen-agent-skills** unified release are documented
here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and the project uses [Semantic Versioning](https://semver.org/).

This changelog tracks the repository-wide release version (`tizen-agent-skills-vX.Y.Z`).
Each plugin also keeps its own `CHANGELOG.md` with its independent version history:

- [tizen-sdk-skills/CHANGELOG.md](tizen-sdk-skills/CHANGELOG.md)
- [tizen-action-skills/CHANGELOG.md](tizen-action-skills/CHANGELOG.md)

## [Unreleased]

## [1.14.0] — 2027-01-01

Repository-wide release that ships `tizen-sdk-skills` 1.17.0 and `tizen-action-skills` 1.0.0.
The plugin moved by a minor version, so the release does too.

### Changed

- `tizen-sdk-skills` plugin advanced from 1.16.0 to 1.17.0. Highlights:
  - `tizen-create-emulator` changes a powered-off VM's CPU count (`modify --cpu-count N`, 1 to the
    host's logical CPUs) by editing the VM's `vm_config.xml` and `vm_launch.conf`, and selects
    virgl or YaGL as the GL backend (`--virgl yes|no` on `create` and `modify`).
  - An em-cli without `--virgl` is reported with a `tizen-update-package` fix, and other actions
    refuse `--cpu-count`, `--virgl`, `--hw-gl-acceleration` and `--hw-virtualization` instead of
    dropping them.
  - A tv-samsung VM booted through emulator-v2 on Apple Silicon boots with its own CPU count
    instead of always 2.
  - The DALi pinned commits move to the commits the DALi desktop nightly tested on 2026-12-31.
  - A new guide covers the emulator CPU count and GL backend (English and Korean).

  See [tizen-sdk-skills/CHANGELOG.md](tizen-sdk-skills/CHANGELOG.md) for details. The release
  assets stamped with the plugin version are therefore `tizen-sdk-v1.17.0.zip`,
  `tizen-ai-extension-v1.17.0.vsix` and `tizen-sdk-skills-source-v1.17.0.zip`, plus
  `tizen-action-skills-source-v1.0.0.zip` for the unchanged action plugin.
- The marketplace catalog version follows `tizen-sdk-skills` and is now 1.17.0.

## [1.13.0] — 2026-12-26

Repository-wide release that ships `tizen-sdk-skills` 1.16.0 and `tizen-action-skills` 1.0.0.
The plugin moved by a minor version, so the release does too.

### Changed

- `tizen-sdk-skills` plugin advanced from 1.15.0 to 1.16.0. Highlights:
  - A nightly CI run builds the newest DALi every day and tests the DALi desktop runner with it
    (build, unit test, UI test, API lookup); a failed scheduled run opens an issue.
  - `scripts/bump-dali-pins.js` moves the DALi pinned commits to the commits of the last passed
    nightly before a release (this release pins the commits the nightly tested on 2026-12-26), and
    DALi desktop `check` and `setup` report a workspace that is not at the pinned commits
    (`pin_drift`).
  - The native `BasicUI` template is no longer shipped; use a template the SDK ships, such as
    `ServiceApp`.
  - An empty template list in a sandbox is reported as one, so Codex re-runs with escalated
    permissions.
  - The DALi layers document is expanded, and a new guide covers the DALi desktop nightly CI and
    pinned commits (English and Korean).

  See [tizen-sdk-skills/CHANGELOG.md](tizen-sdk-skills/CHANGELOG.md) for details. The release
  assets stamped with the plugin version are therefore `tizen-sdk-v1.16.0.zip`,
  `tizen-ai-extension-v1.16.0.vsix` and `tizen-sdk-skills-source-v1.16.0.zip`, plus
  `tizen-action-skills-source-v1.0.0.zip` for the unchanged action plugin.
- The marketplace catalog version follows `tizen-sdk-skills` and is now 1.16.0.

## [1.12.0] — 2026-12-21

Repository-wide release that ships `tizen-sdk-skills` 1.15.0 and `tizen-action-skills` 1.0.0.
The plugin moved by a minor version, so the release does too.

### Changed

- `tizen-sdk-skills` plugin advanced from 1.14.0 to 1.15.0. Highlights:
  - DALi desktop UI tests gain a `capture <filename>` step that saves the window at any point of
    a script as `build-uitest/<filename>`, and `uitest` returns the paths of the saved PNGs.
  - DALi desktop `setup` on Ubuntu now installs the apt packages itself when it runs as root or
    with passwordless sudo, and its package list installs on Ubuntu 24.04
    (`libcurl4-openssl-dev`, `libfreetype-dev`, `lldb`).
  - New DALi layers document (English and Korean): how dali-core, dali-adaptor and dali-ui are
    layered, where the Tizen API is used, and when a DALi app needs it.

  See [tizen-sdk-skills/CHANGELOG.md](tizen-sdk-skills/CHANGELOG.md) for details. The release
  assets stamped with the plugin version are therefore `tizen-sdk-v1.15.0.zip`,
  `tizen-ai-extension-v1.15.0.vsix` and `tizen-sdk-skills-source-v1.15.0.zip`, plus
  `tizen-action-skills-source-v1.0.0.zip` for the unchanged action plugin.
- The marketplace catalog version follows `tizen-sdk-skills` and is now 1.15.0.

## [1.11.0] — 2026-12-20

Repository-wide release that ships `tizen-sdk-skills` 1.14.0 and `tizen-action-skills` 1.0.0.
The plugin moved by a minor version, so the release does too.

### Changed

- `tizen-sdk-skills` plugin advanced from 1.13.0 to 1.14.0. Highlights:
  - New `tizen-dali-desktop` skill and agent. It builds DALi3 on macOS, Ubuntu or Windows, then
    creates, builds, unit-tests, UI-tests, runs and debugs (lldb) DALi C++ apps in a desktop
    window, and packages them as Tizen RPMs. `dali-desktop api` looks DALi3 APIs up in the
    installed headers.
  - New `tizen-gbs-env` skill and agent. It sets up a Colima VM with an x86_64 Ubuntu
    container, so Platform (GBS) projects build to RPMs on a Mac.
  - The Tizen AI Extension adds DALi Desktop commands to the Command Palette: Check
    Environment, Set Up, Create App, Run App, Run Tests, Run UI Tests, Package as RPM and
    Debug App.
  - A timed-out build no longer leaves compilers running, and it says that it timed out. A GBS
    build on a Mac stops the VM it started.
  - Emulator screenshots no longer stay black when the window holds GL content.
  - `tizen-sdk-skills/README.md` is now a one-page summary; the full README is
    `README_FULL.md`.

  See [tizen-sdk-skills/CHANGELOG.md](tizen-sdk-skills/CHANGELOG.md) for details. The release
  assets stamped with the plugin version are therefore `tizen-sdk-v1.14.0.zip`,
  `tizen-ai-extension-v1.14.0.vsix` and `tizen-sdk-skills-source-v1.14.0.zip`, plus
  `tizen-action-skills-source-v1.0.0.zip` for the unchanged action plugin.
- The marketplace catalog version follows `tizen-sdk-skills` and is now 1.14.0.

## [1.10.0] — 2026-12-14

Repository-wide release that ships `tizen-sdk-skills` 1.13.0 and `tizen-action-skills` 1.0.0.
The plugin moved by a minor version, so the release does too.

### Changed

- `tizen-sdk-skills` plugin advanced from 1.12.0 to 1.13.0. Highlights:
  - `launch-emulator` without `--vm-name` (and the VS Code **Launch Emulator** command) creates
    a 1080 VM on the newest installed platform and boots it when no VM exists at all.
  - On Windows a failed emulator launch says why: the envelope reads this launch's part of
    `emulator.log` and returns the cause and a fix (missing skin, missing emulator-v2, a VM
    made by another SDK, a VM already booting).
  - The Tizen AI Extension runs the `tizen-sdk` CLI from the Command Palette: **Run SDK
    Command...** plus Build Project, Install App, List Devices, Launch Emulator, List
    Templates, Create Project, Install SDK and Install TV SDK. Administrator steps an install
    leaves open in a terminal, and a Command Palette guide describes each command.
  - SDK install runs the packages' own install scripts, and on Ubuntu also installs the host
    packages the SDK lists.
  - Script installs keep one plugin cache version, and only one VS Code window installs at a
    time.

  See [tizen-sdk-skills/CHANGELOG.md](tizen-sdk-skills/CHANGELOG.md) for details. The release
  assets stamped with the plugin version are therefore `tizen-sdk-v1.13.0.zip`,
  `tizen-ai-extension-v1.13.0.vsix` and `tizen-sdk-skills-source-v1.13.0.zip`, plus
  `tizen-action-skills-source-v1.0.0.zip` for the unchanged action plugin.
- The marketplace catalog version follows `tizen-sdk-skills` and is now 1.13.0.

## [1.9.0] — 2026-12-07

Repository-wide release that ships `tizen-sdk-skills` 1.12.0 and `tizen-action-skills` 1.0.0.
The plugin moved by a minor version, so the release does too.

### Changed

- `tizen-sdk-skills` plugin advanced from 1.11.0 to 1.12.0. Highlights:
  - New `tizen-sanitizer` skill and agent: ASan/LSan memory-error profiling for native apps
    on a device — sanitizer flags are injected into `tizen_native_project.yaml` for one
    instrumented build and reverted (also after an interrupted run), the app is launched
    with `ASAN_OPTIONS`, and the parsed report (errors, stack frames, user-code
    `file:line:column`) comes back in the envelope (#180).
  - `build-project --arch` now builds Native `.tpk` projects for that architecture: the value
    is written into `tizen_native_project.yaml` with `tz set -A` (`armv7l` → `arm`,
    `i586` → `x86`), and a failed build restores the previous `arch:` (#179).
  - On an Apple Silicon Mac, a Native build checks the SDK's Intel gcc toolchain first and
    stops with the new `toolchain_host_libs_missing` (`TIZEN_SDK_BUILD_E003`) instead of
    `internal compiler error: Abort trap: 6`.
  - `list-templates` runs `tz list templates` once instead of up to seven times (51 s → 21 s
    on a Windows PC) (#178).
  - Every `common/skills/` SKILL.md starts with an H1 title (#180), and the `tizen-gtest`
    docs explain how to review the test results (#172).

  See [tizen-sdk-skills/CHANGELOG.md](tizen-sdk-skills/CHANGELOG.md) for details. The release
  assets stamped with the plugin version are therefore `tizen-sdk-v1.12.0.zip`,
  `tizen-ai-extension-v1.12.0.vsix` and `tizen-sdk-skills-source-v1.12.0.zip`, plus
  `tizen-action-skills-source-v1.0.0.zip` for the unchanged action plugin.
- The marketplace catalog version follows `tizen-sdk-skills` and is now 1.12.0.

## [1.8.0] — 2026-11-27

Repository-wide release that ships `tizen-sdk-skills` 1.11.0 and `tizen-action-skills` 1.0.0.
The plugin moved by a minor version, so the release does too.

### Changed

- `tizen-sdk-skills` plugin advanced from 1.10.0 to 1.11.0. Highlights:
  - New `tizen-ecp` skill and agent: run one Emulator Control Panel (ecp-cli) request
    against a running emulator — list the devices a platform version supports, or control
    a device such as the battery (`battery level <n>`, `battery charger on|off`,
    `battery status`). New `tizen-sdk ecp` command in the standalone CLI.
  - New `tizen-gtest` skill and agent: create, build, install and run Google Test apps for
    native Tizen projects through the existing runners.
  - New `tizen-guide` skill: answers how-to questions from the published guides indexed by
    `llms.txt` and cites each document used; `llms.txt` now also lists the
    `tizen-action-skills` documents.
  - Emulator creation accepts `--default` to create the SDK's own default VM by its
    canonical dotted name (`T-10.0-x86_64`), and `tizen-download-emulator-package` /
    `tizen-tv-sdk-install` create the installed platform's default VM when it is missing.
  - `tizen-sdk --doctor` no longer prints a Node.js `DEP0190` DeprecationWarning.
  - `TIZEN_SDK_PATH` follows `~/.tizen.sdk.path.config`: `sdk-init` and the SDK installers
    sync the user `TIZEN_SDK_PATH` (and, on Windows, the previous SDK's entries in the user
    `Path`) to the configured SDK, so shells and a hand-typed `sdb` agree with the runners
    (#169).

  See [tizen-sdk-skills/CHANGELOG.md](tizen-sdk-skills/CHANGELOG.md) for details. The release
  assets stamped with the plugin version are therefore `tizen-sdk-v1.11.0.zip`,
  `tizen-ai-extension-v1.11.0.vsix` and `tizen-sdk-skills-source-v1.11.0.zip`, plus
  `tizen-action-skills-source-v1.0.0.zip` for the unchanged action plugin.
- The marketplace catalog version follows `tizen-sdk-skills` and is now 1.11.0.

## [1.7.0] — 2026-11-20

Repository-wide release that ships `tizen-sdk-skills` 1.10.0 and `tizen-action-skills` 1.0.0.
The plugin moved by a minor version, so the release does too.

### Changed

- `tizen-sdk-skills` plugin advanced from 1.9.0 to 1.10.0. Highlights:
  - `device-manager --action list` lists every device `sdb devices` reports, with its state
    and type plus `device_count` / `online_count`, and every device command now reads
    `sdb devices` with the same shared parser, so a message is no longer taken for a device
    and `no permissions` devices are listed.
  - New `tizen-handoff` skill: Claude Code, Codex CLI and Cline record per-project handoff
    notes outside the project and can continue each other's Tizen work.
  - No-clone setup (`common/setup/setup-remote.sh` / `.ps1` / `.bat`) and a `tizen-sdk` CLI
    install from a release zip (`common/setup/setup-tizen-sdk.sh` / `.ps1` / `.bat`).
  - Bundled `tizen-dlog-analyzer` updated to 0.3.0 with one macOS bundle per CPU
    architecture; the dlog-analyzer runner accepts `--full` to opt out of the token budget.
  - The SDK install runner and `tizen-cli tizen-sdk sdk-install` accept `--path <dir>` to
    install somewhere other than the configured path, and the pre-check measures free space
    on the install drive instead of the home drive.

  See [tizen-sdk-skills/CHANGELOG.md](tizen-sdk-skills/CHANGELOG.md) for details. The release
  assets stamped with the plugin version are therefore `tizen-sdk-v1.10.0.zip`,
  `tizen-ai-extension-v1.10.0.vsix` and `tizen-sdk-skills-source-v1.10.0.zip`, plus
  `tizen-action-skills-source-v1.0.0.zip` for the unchanged action plugin.
- The marketplace catalog version follows `tizen-sdk-skills` and is now 1.10.0.

## [1.6.0] — 2026-11-16

Repository-wide release that ships `tizen-sdk-skills` 1.9.0 and `tizen-action-skills` 1.0.0.
The plugin moved by a minor version, so the release does too.

### Changed

- `tizen-sdk-skills` plugin advanced from 1.8.0 to 1.9.0. Highlights:
  - `common/setup/setup-all.sh` (`.ps1`, `.bat`) installs Claude Code, Cline, Codex CLI and
    Gemini CLI in one run with the same options. A failed host does not stop the others, the
    summary names the failed hosts, and the exit code is 1 if any failed.
  - The Gemini setup installs skills to `~/.agents/skills`, the folder Codex CLI already uses,
    so Gemini CLI no longer warns `Skill conflict detected` for every skill when both are
    installed. Gemini CLI older than 0.28.0 keeps `~/.gemini/skills`.
  - Gemini CLI loads every converted agent again: `name` and `description` are written as YAML
    single-quoted strings. Agent conversion now stops with an error, naming the file, when
    `name` or `description` is missing or empty, or is a double-quoted value with an escape
    YAML rejects (`"C:\Tizen"`).
  - Cline lists the `tizen-device-manager` skill again, and a new test checks that every skill
    and agent frontmatter is strict YAML.
  - Every Bash runner lookup is built from shell builtins, so Gemini CLI no longer blocks it as
    "Command injection detected".

  See [tizen-sdk-skills/CHANGELOG.md](tizen-sdk-skills/CHANGELOG.md) for details. The release
  assets stamped with the plugin version are therefore `tizen-sdk-v1.9.0.zip`,
  `tizen-ai-extension-v1.9.0.vsix` and `tizen-sdk-skills-source-v1.9.0.zip`, plus
  `tizen-action-skills-source-v1.0.0.zip` for the unchanged action plugin.
- The marketplace catalog version follows `tizen-sdk-skills` and is now 1.9.0.

## [1.5.0] — 2026-11-14

Repository-wide release that ships `tizen-sdk-skills` 1.8.0 and `tizen-action-skills` 1.0.0.
The plugin moved by a minor version, so the release does too.

### Changed

- `tizen-sdk-skills` plugin advanced from 1.7.0 to 1.8.0. Highlights:
  - Pre-check installer hand-offs (SDK, TV SDK, custom repository, emulator, platform, mobile
    platform and rootstrap) report `status: "needs_action"` with the new `install_required`
    category instead of `failure` / `execution_error`. The exit code is still `1`, but a caller
    that compares the status string with `"failure"` now sees `"needs_action"`.
  - TV emulators boot on Apple Silicon Macs: the runner starts the platform's emulator-v2 QEMU
    with VirGL by itself (`launch_method: "emulator-v2"`), asking for consent before it recreates
    a disk or clears macOS's quarantine, and `tizen-launch-emulator` documents the path.
  - TV SDK ZIP installs detect the TV version from current bundle names again and keep the
    execute bit on the TV emulator binaries.
  - GBS builds find their RPMs under a custom `buildroot` (`TIZEN_BUILD_ROOT` or `.gbs.conf`),
    and Platform projects with a nested `CMakeLists.txt` (DALi's `build/tizen/`) are detected.
    A Platform build on a host without GBS reports the new `gbs_not_found` category
    (`TIZEN_SDK_BUILD_E002`, previously `build_failed`) with the Tizen tools apt repository and
    `apt-get install gbs` in `suggested_fix.command`.
  - When `install-app --run` cannot launch the app, or the app exits right after starting, the
    envelope `warnings` point to `tizen-dlog-analyzer` and its startup flow, a failed
    `sdb-helper` `launch` does the same, and the agent offers the log analysis unasked.
  - `list-templates` no longer lists the native `BasicUI` template (`result.templates.native`
    drops it); it can still be created by name with `--template BasicUI`.
  - The bash installers that need bash 4 re-run themselves with a bash 4+ on macOS's bash 3.2,
    or stop with a `brew install bash` hint (issue #127).
  - `sdb-helper` hands Korean device-list requests and `sdb devices` to
    `tizen-device-manager`.
  - `remote-device scan --connected-only` / `--saved-only` probe only the user's sdb-connected
    or bookmarked devices instead of every address on the local /24 subnet.

  See [tizen-sdk-skills/CHANGELOG.md](tizen-sdk-skills/CHANGELOG.md) for details. The release
  assets stamped with the plugin version are therefore `tizen-sdk-v1.8.0.zip`,
  `tizen-ai-extension-v1.8.0.vsix` and `tizen-sdk-skills-source-v1.8.0.zip`, plus
  `tizen-action-skills-source-v1.0.0.zip` for the unchanged action plugin.
- The marketplace catalog version follows `tizen-sdk-skills` and is now 1.8.0.

## [1.4.0] — 2026-11-03

Repository-wide release that ships `tizen-sdk-skills` 1.7.0 and `tizen-action-skills` 1.0.0.
The plugin moved by a minor version, so the release does too.

### Changed

- `tizen-sdk-skills` plugin advanced from 1.6.1 to 1.7.0. Highlights: `sdk-install` and
  `platform-install --list` report the platforms the user installed, read from
  `<sdk>/.platform-installed` — one `Tizen SDK X.Y` entry per version, and no more
  `Tizen SDK Tools` entry — instead of every `platforms/tizen-X.Y`, so the `tv` /
  `tv-samsung` folders the TV extension bundles for older versions no longer read as
  installed. TV SDK ZIPs of different versions install side by side
  (`tv-sdk-install-from-zip --tv-version`); linked platform directories count; Cline in a
  mode that cannot run commands (Ask / Plan) asks for Act mode instead of handing the runner
  commands to the user; Node.js 22 or later is required. See [tizen-sdk-skills/CHANGELOG.md](tizen-sdk-skills/CHANGELOG.md)
  for details. The release assets stamped with the plugin version are therefore
  `tizen-sdk-v1.7.0.zip` and `tizen-ai-extension-v1.7.0.vsix`.
- The marketplace catalog version follows `tizen-sdk-skills` and is now 1.7.0.
- The root READMEs name Node.js 22 as the prerequisite, and Dependabot keeps `@types/node`
  on the Node 22 line (it must not run ahead of the runtime the code targets).
- CI packages the VS Code extension with `vsce package` after its build, as `release.yml`
  does on a release tag, so a packaging break shows up before the release.

## [1.3.1] — 2026-10-26

Repository-wide release that ships `tizen-sdk-skills` 1.6.1 and `tizen-action-skills` 1.0.0.

### Added

- **Codex and Cline entrypoints for the pull request review skill**
  (`.agents/skills/tizen-sdk-skills-review/SKILL.md`,
  `.cline/skills/tizen-sdk-skills-review/SKILL.md`). Each is a thin file that
  points to the canonical procedure in `.claude/skills/`, so the procedure is
  maintained in one place. `.gitignore` now tracks `.cline/skills/` while still
  ignoring the rest of `.cline/`.

### Changed

- **Review comments name the model that wrote them**
  (`.claude/skills/tizen-sdk-skills-review/SKILL.md`, plus the Codex and Cline
  entrypoints). Every review comment, re-reviews included, now ends with a line such as
  `Reviewed with Opus 5.5 (claude-opus-5-5) in Claude Code`, so readers can tell which
  model produced each pass. The agent fills it from what it was told about itself and
  writes `unknown` instead of guessing.
- `tizen-sdk-skills` plugin advanced from 1.6.0 to 1.6.1 (patch). Highlights: the update
  check records why a check failed and readable timestamps in `~/.tizen.agent.update.json`,
  works behind proxies that re-sign HTTPS and on slow machines, and is no longer killed by
  its own hook timeout; the bundled dlog analyzer moves to 0.2.9a0; a one-page quick guide
  (EN + KO) is added. See [tizen-sdk-skills/CHANGELOG.md](tizen-sdk-skills/CHANGELOG.md)
  for details. The release assets stamped with the plugin version are therefore
  `tizen-sdk-v1.6.1.zip` and `tizen-ai-extension-v1.6.1.vsix`.
- The marketplace catalog version follows `tizen-sdk-skills` and is now 1.6.1.

## [1.3.0] — 2026-10-25

Repository-wide release that ships `tizen-sdk-skills` 1.6.0 and `tizen-action-skills` 1.0.0.

### Changed

- `tizen-sdk-skills` plugin advanced from 1.5.0 to 1.6.0. Highlight: the setup scripts now
  register a session-start hook for Claude Code, Codex CLI, Gemini CLI and Cline that tells
  the user when a newer release is out. It checks `.claude-plugin/marketplace.json` on
  `main` at most once a day, shows the same notice at most once a day, works behind
  `HTTPS_PROXY` on Node 22.21+ / 24+, and stays silent on any failure. The VS Code
  extension's uninstall also removes these entries. See
  [tizen-sdk-skills/CHANGELOG.md](tizen-sdk-skills/CHANGELOG.md) for details. The release
  assets stamped with the plugin version are therefore `tizen-sdk-v1.6.0.zip` and
  `tizen-ai-extension-v1.6.0.vsix`.
- The marketplace catalog version follows `tizen-sdk-skills` and is now 1.6.0.

## [1.2.0] — 2026-10-25

Repository-wide release that ships `tizen-sdk-skills` 1.5.0 and `tizen-action-skills` 1.0.0.

### Changed

- `tizen-sdk-skills` plugin advanced from 1.4.5 to 1.5.0. Highlights: several Tizen
  platform versions can be managed side by side (`platform-install --list`, and
  `--platform-version` on `create` / `list-templates`), screenshots fall back for
  Wayland/HWC targets, dlog-analyzer gains a `crash-report` action, TV SDK hints offer
  the ZIP installer for any version, and `--force` reinstalls an installed SDK. See
  [tizen-sdk-skills/CHANGELOG.md](tizen-sdk-skills/CHANGELOG.md) for the full list. The
  release assets stamped with the plugin version are therefore `tizen-sdk-v1.5.0.zip`
  and `tizen-ai-extension-v1.5.0.vsix`.
- Root `.claude-plugin/marketplace.json` catalog version follows the `tizen-sdk-skills`
  plugin (1.5.0). `AGENTS.md` and `CONTRIBUTING.md` now state this rule instead of
  "bump only when the catalog itself changes".

## [1.1.2] — 2026-10-21

Repository-wide release that ships `tizen-sdk-skills` 1.4.5 and `tizen-action-skills` 1.0.0.

### Added

- **Pull request review skill** (`.claude/skills/tizen-sdk-skills-review/SKILL.md`). A
  reviewer asks their coding agent to review a `tizen-sdk-skills` pull request; the agent
  runs `check-pr.js` and the matching safe-tier checks, rechecks earlier findings, and
  posts one English review comment after the reviewer confirms. `.gitignore` now tracks
  `.claude/skills/` while still ignoring the rest of `.claude/`.

### Changed

- `tizen-sdk-skills` plugin advanced from 1.4.4 to 1.4.5 (#47). Highlights: the command
  guard hook is scoped to Tizen work — its Tizen tooling rules apply only once an SDK is
  configured through the plugin (`~/.tizen.sdk.path.config`), it no longer forbids the
  `tizen` CLI or looking up where sdb is, and a hand-typed sdb must be the configured
  SDK's `tools/sdb`. See [tizen-sdk-skills/CHANGELOG.md](tizen-sdk-skills/CHANGELOG.md)
  for the full list. The release assets stamped with the plugin version are therefore
  `tizen-sdk-v1.4.5.zip` and `tizen-ai-extension-v1.4.5.vsix`.
- Root `.claude-plugin/marketplace.json` catalog version follows the `tizen-sdk-skills`
  plugin (1.4.5).

## [1.1.1] — 2026-10-16

Repository-wide release that ships `tizen-sdk-skills` 1.4.4 and `tizen-action-skills` 1.0.0.

### Changed

- `tizen-sdk-skills` plugin advanced from 1.4.3 to 1.4.4 (#45, sync of internal main
  `d11bef68`). Highlights: the test runner executes the locally built `tizen-sdk` launcher
  exclusively instead of looking up global `tizen-cli` / `tizen-sdk` binaries on PATH
  (fixes #282); the "list the available emulators" ask routes to `emulator-manager list-vm`
  and each VM's `profile` is reported on `list-vm --detail`; the bundled `tizen-dlog-analyzer`
  runner exposes the 0.2.8a0 feature set (`rules`, the expanded `investigate` options and
  conclusions, consent-gated `probe run` options, file mode for offline analysis); every
  CLI-runner lookup section carries a "run the node line as-is" note; launch-emulator VM
  auto-selection compares platform versions segment-wise and filters by profile, and the WSL
  home-screen fix also covers headless Linux hosts. See
  [tizen-sdk-skills/CHANGELOG.md](tizen-sdk-skills/CHANGELOG.md) for the full list. The
  release assets stamped with the plugin version are therefore `tizen-sdk-v1.4.4.zip` and
  `tizen-ai-extension-v1.4.4.vsix`.
- Root `.claude-plugin/marketplace.json` catalog version follows the `tizen-sdk-skills` plugin
  (1.4.4).
- `.github/workflows/ci.yml` runs the standalone launcher directly
  (`node tizen-sdk-skills/tizen-cli/bin/tizen-sdk.js --capabilities`) instead of symlinking it
  onto PATH, matching the new test-runner executor resolution.

## [1.1.0] — 2026-10-14

Repository-wide release that ships `tizen-sdk-skills` 1.4.3 and `tizen-action-skills` 1.0.0.

### Changed

- `tizen-sdk-skills` plugin advanced from 1.4.2 to 1.4.3 (#40, #41, and the direct sync of
  internal PR #260). Highlights: the standalone `tizen-sdk` CLI becomes the sole usage mode
  (the `tizen-cli` host commands are gone from the READMEs and every `suggested_fix.command`),
  the PowerShell CLI-runner lookup gains a `, FullName` secondary sort key as a mitigation for
  `$_` expansion when the block is wrapped in `powershell -Command "…"`, and the guard hooks
  document the limits of that fallback. See [tizen-sdk-skills/CHANGELOG.md](tizen-sdk-skills/CHANGELOG.md)
  for the full list. The release assets stamped with the plugin version are therefore
  `tizen-sdk-v1.4.3.zip` and `tizen-ai-extension-v1.4.3.vsix`.
- Root `.claude-plugin/marketplace.json` catalog version follows the `tizen-sdk-skills` plugin
  (1.4.3).

### Added

- Repository-level `AGENTS.md` (#39): a concise summary of the technical rules for AI coding
  agents (plugin structure, versioning model, documentation conventions, security, commit/PR
  style, validation commands per plugin), cross-linked from the READMEs, `CONTRIBUTING.md` and
  `llms.txt`.

## [1.0.0]

### Added

- Unified release model: the repository now releases as a whole under the
  `tizen-agent-skills-v*` tag prefix. A single GitHub Release publishes assets
  from every plugin — `tizen-sdk-skills` (CLI zip, VSIX, source zip) and
  `tizen-action-skills` (source zip) — together.
- Root `package.json` as the single source of truth for the unified release
  version, separate from each plugin's own version in its `package.json` and
  `common/.claude-plugin/plugin.json`.
- Root `CHANGELOG.md` to track repository-wide release history.

### Changed

- `.github/workflows/release.yml` now triggers on `tizen-agent-skills-v*` tags
  instead of `tizen-sdk-skills-v*`. It builds and packages all plugin assets
  in one run and uses GitHub's `--generate-notes` (no per-plugin filtering)
  because a unified release legitimately includes every PR.
- `.github/release.yml` updated for the unified release: no plugin-specific
  exclusions.
- `CONTRIBUTING.md` updated to describe the unified release model: plugins
  keep their own versions for their manifests; the repository releases as a
  whole under `tizen-agent-skills-v*`.

### Removed

- `tizen-sdk-skills/scripts/generate-release-notes.sh` — no longer needed;
  the unified release uses GitHub's built-in `--generate-notes`.
