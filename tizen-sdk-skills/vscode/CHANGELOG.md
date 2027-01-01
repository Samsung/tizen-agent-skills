# Changelog

All notable changes to the Tizen AI Extension will be documented in this file.

The extension ships the skill and agent asset tree, so entries below cover both the extension itself and the skills it installs into Claude Code / Cline / Codex CLI. Changes to the skills are marked **(skills)**.

## [Unreleased]

## [1.17.0] — 2027-01-01

The extension version tracks the updated skill and agent asset tree; the extension's own commands
are unchanged. **(skills)** `tizen-create-emulator` changes a powered-off VM's CPU count with
`modify --cpu-count N` and selects virgl or YaGL with `--virgl yes|no` on `create` and `modify`.
An em-cli without `--virgl` is reported with a `tizen-update-package` fix, and other actions
refuse `--cpu-count`, `--virgl`, `--hw-gl-acceleration` and `--hw-virtualization` instead of
ignoring them. A tv-samsung VM booted through emulator-v2 on Apple Silicon now boots with its own
CPU count instead of 2. The DALi pinned commits move to the commits the DALi desktop nightly
built and tested on 2026-12-31, and a new guide covers the emulator CPU count and GL backend.

## [1.16.0] — 2026-12-26

The extension version tracks the updated skill and agent asset tree; the extension's own commands
are unchanged. **(skills)** The DALi pinned commits move to the commits the DALi desktop nightly
built and tested on 2026-12-26. DALi desktop `check` and `setup` report a workspace whose DALi clones
are not at the pinned commits (`pin_drift`) with a warning naming the folders to move. The plugin no
longer ships the native `BasicUI` template, and an empty template list in a sandbox is reported as
one. The DALi layers document explains each layer and the Tizen C API in more detail, and a new
guide covers the DALi desktop nightly CI and how the pinned commits are updated.

## [1.15.0] — 2026-12-21

The extension version tracks the updated skill and agent asset tree; the extension's own commands
are unchanged. **(skills)** DALi desktop UI tests gain a `capture <filename>` step that saves the
window at any point of a script as `build-uitest/<filename>`, and `uitest` returns the paths of
the saved PNGs. DALi desktop `setup` on Ubuntu installs the apt packages itself when it runs as
root or with passwordless sudo, and its package list now installs on Ubuntu 24.04. A new document
explains the DALi layers and where the Tizen API is used.

## [1.14.0] — 2026-12-20

### Added

- **VS Code: DALi Desktop commands.** **Tizen AI: DALi Desktop: Check Environment**, **Set Up**,
  **Create App**, **Run App**, **Run Tests**, **Run UI Tests**, **Package as RPM** and **Debug App** run `tizen-sdk dali-desktop` to build DALi3 on
  this machine and create, run and debug DALi C++ apps in a desktop window. **Check Environment**
  and **Set Up** show the branch or tag and commit of each DALi repository. **Debug App** writes
  the missing `.vscode/launch.json` and `tasks.json` of the open app, installs CodeLLDB when it is
  missing — its arm64 build on Apple Silicon, also when VS Code runs under Rosetta and the
  marketplace would pick the x64 build, after checking the pinned VSIX against its SHA-256 — and starts the "DALi: Debug" configuration.
  **Create App** asks for the template (`basic`, or `counter` with a unit test) and **Run Tests**
  runs the app's CTest tests. **Run UI Tests** runs the `uitests/*.txt` scripts in the app window, and
  **Package as RPM** builds the app as a Tizen RPM with GBS for the picked architecture. The Command Palette guide has a new DALi desktop section.

- **(skills) `tizen-dali-desktop`.** A new skill and agent for DALi desktop development and
  debugging (`dali-desktop` actions `check`, `setup`, `create`, `build`, `test`, `run`, `vscode`,
  `debug`).

## [1.13.0] — 2026-12-14

### Added

- **Command Palette guide.** `docs/command-palette-guide.md` (and a Korean version) describes
  each Tizen AI command: what it asks, its options, its result and common problems. Linked from
  the README.

- **VS Code: administrator steps open in a terminal.** When an install leaves steps that need
  administrator rights (Ubuntu host packages, or a package setup script for emulator networking,
  KVM or HAXM), the Command Palette's result notification becomes a warning that counts them and
  offers **Open in Terminal**. It lets you pick a step when there are several and types its
  command into a new terminal without running it, then offers the steps left. On Windows it is **Copy Admin Command**
  instead, for an elevated PowerShell.

- **VS Code: Tizen AI: Install TV SDK.** A Command Palette entry that installs the TV SDK
  extension from the Tizen package repository (the default, `tv-sdk-install`) or, offline,
  from a local TV SDK ZIP (`tv-sdk-install-from-zip`). The ZIP file dialog of every
  `--zip-path` option now shows only `.zip` files.

- **Command Palette entries for the `tizen-sdk` CLI.** **Tizen AI: Run SDK Command...** runs any
  `tizen-sdk` command, and **Build Project**, **Install App**, **List Devices**, **Launch
  Emulator**, **List Templates**, **Create Project** and **Install SDK** run the common ones directly (Create
  Project offers the installed platform versions, newest first as the recommended one, picks
  the template from `list-templates` for the chosen type and version, and offers **Open
  Project** when done). Every option is offered,
  read from `tizen-sdk --schema` (for example `build-project --build-type`, `--arch`,
  `--sign-profile`, `--clean`). The CLI is bundled in the extension and runs with VS Code's
  own Node, with a cancellable progress notification and its log in the **Tizen AI: SDK** output
  channel. Installer commands such as `sdk-install` and `platform-install` run the installer
  themselves instead of handing it back as `suggested_fix`. The commands run only in a trusted workspace.

- **(skills)** **Launch Emulator creates a VM when there is none.** **Tizen AI: Launch Emulator**
  (and `launch-emulator` without `--vm-name`) used to stop with "No emulator VMs exist yet". It
  now creates `tizen-vm` (`tv-vm` with `--profile tv`) at 1080 on the newest installed platform
  and boots it. Only an SDK with no VM at all gets one. See the project CHANGELOG for details.

### Changed

- **The install commands name what they manage.** **Install / Re-sync**, **Show Install
  Status**, **Remove Installed Files** and **Show Log** are renamed **Install / Re-sync
  Skills**, **Show Skill Install Status**, **Remove Installed Skills** and **Show Skill Install
  Log**, in the Command Palette and the Tizen AI sidebar. Command IDs are unchanged.

### Fixed

- **Only one window installs at a time.** After an update, every open VS Code window started
  the auto-sync at once and mirrored and pruned the same directories together, so the install
  could end up without some agents and skills. The install, the auto-sync and **Remove
  Installed Skills** now take the lock directory `~/.tizen-sdk-skills-install.lock`. A window
  that finds it held skips the auto-sync, or says so when you ran the command yourself. A lock
  older than 10 minutes, left by a window that died mid-install, is taken over.

## [1.12.0] — 2026-12-07

The extension version tracks the updated skill and agent asset tree. **(skills)** New
`tizen-sanitizer` skill and agent run ASan/LSan memory-error profiling for native Tizen apps
on a real device: instrumented build (flags injected into `tizen_native_project.yaml` and
reverted), launch via sdb, report collection into the project, and the parsed report returned
in the runner envelope — the agent presents the errors and user-code fix sites instead of a
webview panel. `build-project --arch` now builds Native `.tpk` projects for that
architecture; on an Apple Silicon Mac a Native build stops early with
`toolchain_host_libs_missing` when the SDK's Intel gcc toolchain cannot start;
`list-templates` runs `tz list templates` once instead of up to seven times; every skill
document starts with an H1 title; and the `tizen-gtest` docs explain how to review the test
results. See the project CHANGELOG for details.

## [1.11.0] — 2026-11-27

The extension version tracks the updated skill and agent asset tree. **(skills)** New `tizen-ecp` skill and agent run Emulator Control Panel (ecp-cli) requests on a running emulator, and its battery commands use the real `battery level` / `battery charger` / `battery status` grammar; new `tizen-gtest` skill and agent create, build, install and run native Google Test apps; new `tizen-guide` skill answers how-to questions from the published guides indexed by `llms.txt`; emulator creation accepts `--default` for the SDK's own default VM, which the emulator-package and TV SDK installers now create after install; `sdk-init` and the SDK installers sync `TIZEN_SDK_PATH` (and the previous SDK's user `Path` entries on Windows) to `~/.tizen.sdk.path.config`; and `tizen-sdk --doctor` no longer prints a `DEP0190` warning. See the project CHANGELOG for details.

## [1.10.0] — 2026-11-20

The extension version tracks the updated skill and agent asset tree. **(skills)** `device-manager --action list` lists every device sdb reports; every device command reads `sdb devices` with one shared parser (a message is no longer taken for a device, and `no permissions` devices are listed); the bundled `tizen-dlog-analyzer` is 0.3.0 with one macOS bundle per CPU architecture; the dlog-analyzer runner accepts `--full`; the SDK install runner accepts `--path <dir>` and checks free space on the install drive; and the new `tizen-handoff` skill records per-project handoff notes so Claude Code, Codex CLI and Cline can continue each other's work. See the project CHANGELOG for details.

### Fixed

- The extension's installers (Claude Code, Cline, Codex CLI) ship the macOS
  `tizen-dlog-analyzer` bundles again: `copyPlatformBinary` now mirrors the platform
  `tools/` directory — it removes the destination's stale entries first, then copies
  recursively — so the per-architecture `arm64/` / `x86_64/` subdirectories reach the
  cache instead of an empty `macos/` directory, and a flat binary left by an earlier
  layout cannot survive a re-sync and fail validation forever. The install validation
  compares the platform directory recursively too — comparing only immediate files
  reported success for an empty directory. The copy is staged into a sibling
  directory and swapped in with one rename, so a failure mid-copy leaves the
  previous cache intact instead of a half-written platform directory.

## [1.9.0] — 2026-11-16

No extension-side change — the extension version is bumped to track the updated skill and agent asset tree. The **(skills)** converted Gemini agents write `name` / `description` as YAML single-quoted strings so Gemini CLI loads all of them again, the `tizen-device-manager` skill frontmatter is valid YAML again so Cline lists it, and every Bash runner lookup is built from shell builtins so Gemini CLI no longer blocks it as command injection. Note that the Gemini setup script (`gemini/setup`) now installs skills to `~/.agents/skills`, the folder the extension's Codex install uses: removing the extension's Codex install removes the tizen skills Gemini CLI reads there too, so re-run `gemini/setup` afterwards. See the project CHANGELOG for details.

## [1.8.0] — 2026-11-14

No extension-side change — the extension version is bumped to track the updated skill and agent asset tree. The **(skills)** pre-check installer hand-offs report `status: "needs_action"` (`install_required`) instead of `failure`, the emulator runner boots a TV emulator on Apple Silicon Macs with emulator-v2, TV SDK ZIP installs detect the TV version again and keep the emulator binaries executable, GBS builds find RPMs under a custom `buildroot`, detect a nested `CMakeLists.txt` and report `gbs_not_found` with the install command when GBS is missing, a failed or short-lived app launch points to `tizen-dlog-analyzer`, `list-templates` no longer lists the native `BasicUI` template, the bash installers re-run themselves with a bash 4+ on macOS's bash 3.2, `sdb-helper` hands Korean device-list requests and `sdb devices` to `tizen-device-manager`, and `remote-device scan --connected-only` / `--saved-only` probe only the user's own devices. See the project CHANGELOG for details.

## [1.7.0] — 2026-11-03

No extension-side change — the extension version is bumped to track the updated skill and agent asset tree. The **(skills)** `sdk-install` / `platform-install --list` now report the platforms the user installed, read from `<sdk>/.platform-installed` (one `Tizen SDK X.Y` entry each), TV SDK ZIPs of different versions install side by side (`tv-sdk-install-from-zip --tv-version`), linked platform directories count, Cline in Ask / Plan mode asks for Act mode instead of handing over runner commands, and Node.js 22 or later is required. See the project CHANGELOG for details.

## [1.6.1] — 2026-10-26

No extension-side change — the extension version is bumped to track the updated skill and agent asset tree. The **(skills)** update check now records why a check failed and readable timestamps in `~/.tizen.agent.update.json`, works behind proxies that re-sign HTTPS and on slow machines, and is no longer killed by its own hook timeout; the bundled dlog analyzer moves to 0.2.9a0. See the project CHANGELOG for details.

## [1.6.0] — 2026-10-25

The extension's uninstall now also removes the Claude Code `SessionStart` entry and the Cline `TaskStart` adapter that the setup scripts register for the new update check, so no hook is left pointing at a deleted script. The extension itself does not register the update check. The **(skills)** setup scripts now register a session-start hook for every host that tells the user when a newer release is out (at most once a day). See the project CHANGELOG for details.

## [1.5.0] — 2026-10-25

No extension-side change — the extension version is bumped to track the updated skill and agent asset tree. The **(skills)** can now manage several Tizen platform versions side by side (`platform-install --list`, `--platform-version` on `create` / `list-templates`), screenshots fall back for Wayland/HWC targets, dlog-analyzer gains a `crash-report` action, and the TV SDK hints and `--force` reinstalls are fixed. See the project CHANGELOG for details.

## [1.4.5] — 2026-10-21

No extension-side change — the extension version is bumped to track the updated skill and agent asset tree. The **(skills)** command guard hook is scoped to Tizen work (fixes #47): its Tizen tooling rules now apply only once an SDK is configured through the plugin, it no longer forbids the `tizen` CLI or looking up where sdb is, and a hand-typed sdb must be the configured SDK's `tools/sdb`. See the project CHANGELOG for details.

## [1.4.4] — 2026-10-16

No extension-side change — the extension version is bumped to track the updated skill and agent asset tree. The **(skills)** test runner now executes the locally built launcher instead of globally installed binaries (fixes #282), "list the available emulators" routes to `emulator-manager list-vm`, `list-vm --detail` reports each VM's `profile`, and the bundled `tizen-dlog-analyzer` gains the 0.2.8a0 feature set. See the project CHANGELOG for details.

## [1.4.3] — 2026-10-13

No extension-side change — the extension version is bumped to track the updated skill and agent asset tree. Two **(skills)** fixes land for the CLI-runner lookup blocks on Windows, the standalone `tizen-sdk` CLI becomes the sole usage mode, and the bundled `tizen-dlog-analyzer` binaries are rebuilt to 0.2.8a0. See the project CHANGELOG for details.

## [1.4.2] — 2026-10-07

No extension-side change — the extension version is bumped to track the updated skill and agent asset tree. One **(skills)** feature lands: `tizen-dlog-analyzer` gains a `search` action for text/regex search across every collected dlog category at once. Three further **(skills)** fixes land for the CLI-runner lookup blocks in the skills. See the project CHANGELOG for details.

## [1.4.1] — 2026-10-01

No extension-side change — the extension version is bumped to track the updated skill and agent asset tree. Two **(skills)** fixes land for Cline on Windows: the cmd.exe CLI-runner lookup block was headed for both shells (`&` is reserved in PowerShell — `AmpersandNotAllowed`), and a `node "$CLI"` line pasted on its own failed with a misleading `MODULE_NOT_FOUND` (Windows PowerShell 5.1 drops the empty `"$CLI"` argument). The skill headings now name the shell each block is for, and the generated `node` line guards against an empty `$CLI`. Two further **(skills)** fixes land for `dlog-analyzer`: a `start` refused by a live collector lock now returns `already_running` naming the holder (instead of reporting success and deleting the lock file), and the runner picks the binary it shipped with — newest cache version otherwise — instead of the first directory it finds, and keeps a report the Windows cp949 code page crash cut short. See the project CHANGELOG for details.

### Changed

- **(skills)** dlog-analyzer bundled binaries bumped from v0.2.3a0 to v0.2.5a0 (`common/tools/tizen-dlog-analyzer/`). Updated the per-platform PyInstaller one-file bundles for Linux, Windows, and macOS, and refreshed the file sizes and SHA-256 hashes in NOTICE.md to match the new builds.

### Fixed

- **(skills)** Cline on Windows (PowerShell terminal) could not find the CLI runner (`scripts/rewrite-runner-snippets.js`, every `common/skills/*/SKILL.md` with a Windows lookup, `common/agents/tizen-{dotnet-debug,webapp-debug,playwright-test}.md`, `cline/hooks/tizen-sdk-skills-guard.md`, `common/hooks/tizen-sdk-skills-guard.md`, the debug walkthroughs under `docs/debug/`). The cmd.exe lookup block was headed "Windows — Cline (cmd.exe / PowerShell)", so in a PowerShell terminal the model ran the `dir … 2>nul & dir …` chain there (`&` is reserved in PowerShell), then wrapped the PowerShell block in `powershell -Command "…"`, which let the outer shell expand `$h`, `$CLI`, `$d`, `$env:USERPROFILE` and `$_` first. The headings now say the cmd chain is cmd.exe only and that the PowerShell lines run as-is in the terminal; the guard rules (Korean rule 7 / 9, English rule 8 / 10) spell out both failure modes.
- **(skills)** dlog-analyzer `start` refused by a live collector lock reported success and then deleted the lock file (`common/lib/core/dlog-analyzer.js`, `common/lib/tests/dlog-analyzer.test.js`, `common/agents/tizen-dlog-analyzer.md`, `common/skills/tizen-dlog-analyzer/SKILL.md`, `tizen-cli/skills/tizen-dlog-analyzer/SKILL.md`). A `start` refused by the native binary's collector lock came back as `success`: the binary was still alive at the fixed 2 s check and exited a moment later, so the agent saw a dead PID on `stop` and went to delete `_meta/collector.lock` — which a live collector from an earlier session (one that had outlived its PID file) held open on the same dlog stream. The runner now polls the collector through a 3 s window and returns as soon as it exits or prints the refusal; on a refusal it returns `already_running` with the holder PID read from the lock file and the command that stops it (`stop`, `stop-collect`, or terminate the untracked PID). `start` also refuses up front while `dlog-collect` runs. The runner never touches the lock file. Review follow-up: a PID read from `collector.lock` may have been reused by an unrelated process once the real holder exited — the runner now reads its executable name (`tasklist` / `ps`) and only says "terminate PID" for a confirmed `tizen-dlog-analyzer`; a reused PID is reported as a stale lock ("do not terminate"), an unreadable name as "confirm before terminating". `awaitCollectorStartup` judges the new collector from the child-process exit state instead of signalling its PID (which a reused number would fake), and the refusal regex is anchored to the binary's own two lines so a device log line mentioning a lock, copied into the monitor's capture, cannot match.
- **(skills)** dlog-analyzer ran the wrong binary version and lost the report on a Windows cp949 crash (`common/lib/core/dlog-analyzer.js`, `common/lib/core/plugin-cache.js`, `common/lib/tests/dlog-analyzer.test.js`, `common/agents/tizen-dlog-analyzer.md`, `common/skills/tizen-dlog-analyzer/SKILL.md`, `tizen-cli/skills/tizen-dlog-analyzer/SKILL.md`, `common/tools/tizen-dlog-analyzer/`). `resolveBinary()` walked the plugin caches in directory order and returned the first binary it found, so a cache holding 1.1.1 … 1.4.0 ran 1.1.1's binary — which has no `investigate` ("No such command"). The runner's own `tools/` now comes first (an installed plugin always runs the binary it was shipped with) and a cache is searched newest version first, compared numerically. The native binary is frozen Python; piped to the runner on Windows it writes through the system ANSI code page (cp949) and dies with `UnicodeEncodeError` on the em dash in the investigate report's closing notes — after the whole report was already printed. Neither `chcp 65001` nor `PYTHONUTF8` / `PYTHONIOENCODING` reaches a PyInstaller binary (verified), so `runBinary()` and `error-analyze` keep the printed output and return it as a success with a warning that names the code page and rules out those retries, instead of returning only the traceback. Review follow-up: `resolveBinary()` imports `VERSION_DIR_RE` from `plugin-cache` (the rule `findLatestVersionDir` applies) instead of keeping its own copy, sorts with `compareVersions(b, a)` instead of `sort` + `reverse`; the `UnicodeEncodeError` matcher tolerates rich's line-wrapped traceback (tokens may be split across lines) and Buffer stdout/stderr; a recovered result carries `output_truncated: true` so callers can tell a cut-short report from a complete one without parsing the warning text.
- **(skills)** PowerShell `node "$CLI" …` line run on its own failed with a misleading `MODULE_NOT_FOUND` (`scripts/rewrite-runner-snippets.js`, every `common/skills/*/SKILL.md` with a PowerShell lookup block, `common/hooks/tizen-sdk-skills-guard.md`, `cline/hooks/tizen-sdk-skills-guard.md`, `common/lib/tests/plugin-cache.test.js`). With `$CLI` unset, Windows PowerShell 5.1 drops the empty `"$CLI"` argument, so `node "$CLI" list-templates` became `node list-templates` and died with `Cannot find module '<cwd>\list-templates'`. The generated line now starts with `if (-not $CLI) { throw '… $CLI is empty …' };` on the same line as `node`; the drift-guard TC fails when a lookup is followed by a bare `node "$CLI"`.

## [1.4.0] — 2026-09-30

The only extension-side change is a housekeeping one — `package.json` drops the `icon` script that pointed at a file that does not exist. The release ships the updated skill and agent asset tree (29 skills, 24 agents): `dotnet-setup` picks the .NET SDK by where it lives and gains `--dotnet-root` / `--persist-env`, `dotnet-debug --project` writes a working `.vscode/launch.json` + `tasks.json`, `sdk-install` sends UTC+9 hosts to `download.tizen.org`, `dlog-analyzer` gains the analyzer's v0.1.3+ subcommands with 0.2.1a0 binaries for Linux, Windows and macOS and now owns every symptom report, plus four security fixes and Cline-safe install polling. The test-suite and publication tooling work of this release lives under `tests/` and `scripts/`, is not part of the extension, and is recorded in the project CHANGELOG.

### Added

- **(skills)** `dotnet-setup --dotnet-root <dir>` / `--persist-env` (`tizen-dotnet-setup.ps1` `-DotnetRoot` / `-PersistEnv`, `.sh`, `lib/cli/dotnet-setup-cli.js`). `--dotnet-root` pins the .NET SDK to use instead of discovering one (a root with no `dotnet` binary is rejected as `invalid_parameters` before the script runs); `--persist-env` opts a Tizen-extension-bundled dotnet into the persistent wiring. The envelope gains `result.dotnet_candidates` (every SDK found: tier, version, Tizen workload recorded, which one was used), `result.env_dotnet_root`, `result.dangling_dotnet_root` and `result.persisted_env`.
- **(skills)** `dotnet-debug --project <dir>` writes `.vscode/launch.json` and `tasks.json` (`lib/core/debug.js`). Launch mode used to hand back a template with `<APP_FOLDER_NAME>`, which is where a wrong debug type and a hard-coded TargetFramework crept in. The runner now reads `TargetFramework(s)` and `AssemblyName` from the `.csproj`, writes or merges the `Tizen .NET (netcoredbg)` coreclr configuration without touching other entries, and — because netcoredbg ends the app and itself on VS Code's terminate/disconnect while the host sdb forward keeps accepting connections, so a second F5 died at once — also writes a `tizen: netcoredbg launch` task wired in as `preLaunchTask`, so stop → F5 relaunches the app first. Both files are planned before either is written, user formatting is preserved, and non-strict-JSON files are left alone with a warning. The setup scripts, agent and skill state the real stop → relaunch behaviour.
- **(skills)** `sdk-install` routes exactly UTC+9 (Korea, Japan) to `https://download.tizen.org/sdk/tizenstudio/official` instead of the singapore CloudFront mirror — the official host is a single origin in Seoul and measured faster from Korea. Both installers round half-hour zones the same way now (bash truncated, PowerShell used banker's rounding). Existing installs keep the mirror recorded in `repository.info`. Mirror tables in the skill and the TV SDK / installation docs updated.
- **(skills)** `tizen-dlog-analyzer`: the analyzer's v0.1.3+ subcommands — `app-log`, `device-profile`, `investigate --symptoms`, `probe list|run`, `snapshot create|compare|delete`, `timeline`, `kernel collect|stop|analyze` — are documented and validated by the runner, skill and agent; `kernel collect` is a detached background collector with `kernel stop` (the binary's subcommand never terminates, so the previous synchronous call always timed out and returned `kernel_failed`). The bundled binaries move from v0.1.3.dev0 to **v0.2.1a0** for Linux and Windows and gain a **macOS (x86_64)** build; sizes and SHA-256 hashes in `tools/tizen-dlog-analyzer/NOTICE.md` are refreshed.
- **(skills)** `sdb-helper` accepts bare package ids (`package info dZEpxl2iAg` — the dotless pkgid `pkgcmd -l` prints — was rejected because only dotted app ids matched; a bare token must look like a pkgid and filler words, plain lowercase words and device serials are refused), matches "list installed packages" / "applications" / "which packages are installed" in either word order, and gains an `emulator-restart` intent that hands "reboot/restart the emulator" off to `tizen-device-manager` (stop) + `tizen-launch-emulator` (cold start): a guest `sdb shell reboot` of the Windows emulator resets the WHPX vCPU and kills the QEMU process, so the window dies and sdb never sees the device again. A gated `reboot` / `shutdown` against an `emulator-<port>` serial carries the same warning in `result.note`.
- **(skills)** `file-transfer` restores remote paths that Git Bash's MSYS layer rewrote (`normalizeRemotePath()` in `lib/core/file-transfer.js`). In Claude Code on Windows the Bash tool is Git Bash, and MSYS turns `/opt/usr/apps/x` into `C:/Program Files/Git/opt/usr/apps/x` before node sees it, so sdb failed against a path the user never typed. The MSYS root (from `EXEPATH`, with a fallback to the well-known Git / msys64 / cygwin roots) is stripped and the device path restored with a warning; `//opt/...` collapses to `/opt/...`; a genuine Windows path is refused with `invalid_parameters`. Local paths are untouched. Skill and agent now say: pass device paths as-is, no `//` or `MSYS_NO_PATHCONV`.
- **(skills)** `install-rootstrap` honours `<sdk>/.rootstrap-installed` in the Phase-1 pre-check (`lib/core/sdk.js` `parseRootstrapMarker()`, BOM- and CRLF-tolerant). Outside the packaged CLI the runner cannot run the installer and tells the agent to re-run the pre-check afterwards to verify the marker — but the pre-check never read it and always answered "NOT installed", even right after a successful install. Without `--force` a present marker now returns the success envelope built from it; with `--force` the hand-off says the rootstrap is already installed and will be reinstalled.
- **(skills)** `download-mobile-platform --include-iot-headed` falls back to the official repository for `extension_info.xml` when the SDK was installed from a custom repository whose mirror does not serve the extension catalogue (the IOT-Headed step used to give up on a 404). Only the catalogue comes from `download.tizen.org`; the IoT packages are still fetched from the repository the catalogue names. Both scripts track the outcome in one three-state flag and emit identical messages.
- **(skills)** `TIZEN_SDK_INLINE_INSTALLER=1` makes the nine installer runners (`sdk-install`, `sdk-install-custom-repo`, `tv-sdk-install`, `tv-sdk-install-from-zip`, `update-package`, `platform-install`, `download-emulator-package`, `download-mobile-platform`, `install-rootstrap`) run the installer inline under plain `node` too, instead of handing it back as `suggested_fix`; the default behaviour is unchanged.

### Changed

- **(skills)** `dotnet-setup` picks the .NET SDK by where it lives, and no longer persists a Tizen-extension-bundled dotnet by default (`scripts/lib/common.ps1` `Get-DotnetCandidates` / `Select-DotnetCandidate`, `common.sh` `list_dotnet_candidates` / `select_dotnet_candidate`). Discovery used "already has the Tizen workload" as the primary rule, so the dotnet bundled under `~/.tizen-extension-platform/server/sdktools/dotnet` beat `C:\Program Files\dotnet` and was then written into the User `DOTNET_ROOT` / `PATH` or `~/.bashrc`, where it went stale as soon as the extension updated. Candidates are now ranked PATH > `DOTNET_ROOT` > official install roots > bundled, with the workload only as a tie-breaker; workload presence is read from dotnet's own install record instead of a ~3 s `dotnet workload list` per candidate; the profile walk runs only as a fallback. Official roots are persisted and always moved to the front of the User `PATH`; a bundled dotnet is used for the current run only, with a warning naming the two fixes. A stale `DOTNET_ROOT` is reported with the command that clears it. The `~/.bashrc` block is replaced rather than skipped, and a block that lost its closing marker is left verbatim instead of taking the rest of the file with it.
- **(skills)** Cline: the four detached-installer skills (`tizen-sdk-install`, `tizen-sdk-install-custom-repo`, `tizen-tv-sdk-install`, `tizen-tv-sdk-install-from-zip`) poll at most four times per turn and every poll carries an increasing attempt number. Cline aborts a tool after 5 consecutive identical calls, and the previous `sleep 25 && --status` / "run the same command again" recipe hit that guard ~2 min into a 10–15 min install while the installer kept running. After four polls the agent ends the turn with a message stating that the install continues in the background, that no completion notice will arrive on its own, the `--status` / `-Status` command, and the sentence to ask with (설치 진행 상태를 알려줘 / "tell me the install progress").
- **(skills)** One mapper for "no device / several devices" across every device command (`lib/core/sdb.js` `describeSerialFailure()` + `onlineDevices()`). `sdb-helper`, `screenshot`, `install-app` and `dlog-analyzer` each turned `resolveSerial()`'s failure into an envelope by hand and had drifted; they now share one helper that keeps the category, lists only online serials, and builds the `multiple_devices` message and `suggested_fix` around the caller's own serial option. `screenshot`, `install-app` and `dlog-analyzer` gain a `suggested_fix` naming the connected serials.
- **(skills)** `dlog-analyzer` follows the native CLI's SDK-resolved log directory (`lib/core/dlog-analyzer.js`, `scripts/tizen-dlog-analyzer/tizen-dlog-analyzer.sh`). The analyzer binary dropped `--base-dir` from every command, against which the runner failed immediately with "No such option". The flag is gone; the new `resolveLogBaseDir()` applies the binary's own rule (`~/.tizen.sdk.path.config` → `TIZEN_SDK_DATA_PATH` in `<sdk>/sdk.info` or the `<sdk>-data` sibling → `<sdk-data>/dloganalyzer/`), envelopes report `result.log_base_dir`, and a missing or stale SDK config fails up front with `sdk_path_not_set` in every action that touches the log directory. The `start` output-directory positional is no longer accepted. **Requires the bundled post-`--base-dir` binary (0.2.1a0 in this release).**

### Security

- **(skills)** `download-emulator-package` / `download-mobile-platform` validate `--platform-version` and `--iot-headed-version` (`lib/core/sdk.js`) with the same `validateTizenVersion()` screen `sdk-install` and `platform-install` already apply; a value such as `10.0"; rm -rf ~` is rejected with `invalid_argument` before the SDK path is read.
- **(skills)** Certificate passwords no longer leak into envelope messages (`lib/core/certificate.js` `describeKeytoolFailure()`). When keytool failed with an empty stderr, `validateCertificateFile()` and `inspect-certificate` fell back to `execFileSync`'s `error.message` — the whole command line including `-storepass <password>`. The text is passed through `redactSecrets()`.
- **(skills)** The Samsung Account OAuth callback server listens on 127.0.0.1 only and answers 404 to any other path (`lib/core/samsung-auth.js`). It listened on every interface, so any host on the LAN could POST a fabricated `code` to `/signin/callback`.
- **(skills)** Cline / Gemini hook adapters no longer let a write through when the body precedes the path (`cline/hooks/PreToolUse`, `gemini/hooks/BeforeTool`). The adapters cut the payload at the first `"content"` / `"diff"` / `"old_string"` before extracting the path, so a tool call that emitted the file body first lost its path and was allowed — bypassing the config.xml / tizen-manifest.xml guard. They now take the first structural key after `"parameters"` / `"tool_input"` and refuse a write whose path cannot be determined.

### Fixed

- **(skills)** Native projects created under `tizen-11.0` mixed API versions and failed to build (`create-project-app.sh` / `.ps1` `sync_custom_templates` → new `align_synced_manifest_api_version` / `Align-SyncedManifestApiVersion`). The plugin's custom `BasicUI` native template is one tree copied verbatim under every `platforms/tizen-X.Y/…/Template/Native` the runner selects, and its `tizen-manifest.xml` carried a fixed `api-version="10.0"`; `tz new -p tizen-11.0` writes `tizen_native_project.yaml` and `.tproject` from the profile but copies the manifest as-is, so the project came out with 11.0 next to 10.0 and `tz build` could not resolve a consistent rootstrap. The sync step now rewrites the copied manifest's `api-version` to the numeric part of the selected profile — only on a copy still byte-identical to the plugin's template (SDK-shipped and user-edited manifests are left alone), which also repairs copies made by earlier plugin versions on their next `list-templates` / create run. The rewrite is anchored to the `api-version` attribute of the `<manifest …>` root element, first match only, with the same pattern in both twins; non-`tizen-X.Y` profiles (TV, wearable) are never rewritten. Covered by `lib/tests/list-templates.test.js`.
- **(skills)** `tizen-dlog-analyzer` — symptom reports reach the analyzer and follow its evidence flow. On prompts like "the emulator CPU went to 300% and the video does not play — investigate", the request was delegated to `tizen-device-manager` unless the user named the analyzer; the model slept on a timer instead of asking the user to reproduce; the kernel log was fetched with `sdb shell dmesg`; CPU/memory evidence came from `sdb shell top / ps`; the unfiltered `app-log` was the first analysis call. The analyzer's description names the symptom vocabulary (high CPU, freeze, video not playing, 원인 분석 …) and `tizen-device-manager` declares itself discovery/stop-only; a new Investigation workflow (`investigate --symptoms` → collectors before reproduction → end the turn and ask → `error-analyze summary` → `check` → `kernel analyze` → escalate) plus Rules 10–13 is in the skill and agent; `check-skill-routing.sh` also guards `Agent` / `Task` delegation and `check-tizen-commands.sh` gains Rules 17–19 (raw `dmesg`/`kmsg`, hand-typed `top`/`ps`/`free`, timer waits around the analyzer); `tizen-sdb-helper` gains a `kernel-log` handoff intent. The device-resolution envelope keeps `resolveSerial()`'s real error category (an `invalid_parameters` serial or a missing sdb no longer says "launch an emulator") and lists only online devices; the agent is told to re-run with the chosen serial in the positional `[serial]` slot, since the runner has no `--serial` flag.
- **(skills)** `download-emulator-package` reports the emulator images that are actually on disk (`lib/core/sdk.js`). The pre-check judged "what is installed" from the `.emulator-package-installed` marker alone, which only records installs made by this skill — the SDK, TV SDK and platform installers also ship emulator images and never touch it. The envelope now scans `platforms/tizen-X.Y/<profile>/emulator-images/` and carries `result.installed_images` on both success paths and one `details` line per image on the not-installed path.
- **(skills)** `create-project --force` validates everything before it removes the existing project (`lib/core/project.js`). The `fs.rmSync` ran before the app-name / template / parent-path screens, so a request that was then rejected as `invalid_parameters` had already deleted the project it was asked to replace.
- **(skills)** `tizen-create-project` no longer suggests app names the runner rejects. `createProject()` requires at least 10 ASCII letters/digits in the app name (Tizen's package ID is exactly 10 alphanumerics), but the skill offered `MyApp`, the create failed and the user was asked twice. The rule is stated where the name is asked, every example passes it (`MyTizenWebApp`, `MyTizenNativeApp`, `MyTizenDotnetApp`, `MyDaliDemoApp`), and `--name MyApp` / `dali-demo` samples in the docs were replaced.
- **(skills)** `sdb-helper` handles `uninstall` itself (a gated `sdb shell pkgcmd -u -n "<pkgid>"`) — the intent was handed off to `tizen-install-app`, which has no uninstall, so "uninstall the app" went nowhere; the bare `launch app` / `앱 실행` triggers were removed from the skill so they no longer collide with `tizen-install-app`. It also keeps the device clause out of shell-command arguments: "run shell command ls -la on emulator-26101" ran `ls -la on emulator-26101` on the device, and a leading clause sent the whole sentence; a leading or trailing "on (the|my) (device|emulator|target|tv) [serial]" / "on <serial>" is stripped, while `grep -i on file1.txt`, `echo on` and `ls /opt/on/the/device` are untouched.
- **(skills)** First sdb call of a session no longer hangs until the timeout (`lib/core/sdb-helper.js`, `remote-device.js`, `samsung-duid.js`): a cold sdb client that has to start the daemon leaves it holding the stdout pipe; every entry point now calls `ensureSdbServer()` first. `remote-device` and `screenshot` also verify the sdb binary exists before spawning it — a missing binary used to surface as an `io_error` whose message was CP949 "path not found" decoded as UTF-8; both return a clean `sdk_path_not_set` pointing at `sdk-init`.
- **(skills)** `sdk-install` on Windows wrote `C:/Users/me/tizen-sdk\bin` into the User `Path` (`tizen-sdk-install.ps1`, `scripts/lib/common.ps1` `ConvertTo-CanonicalWindowsPath`). The installer used the slash-form `-Path` the JS layer passes verbatim, so `Path`, `TIZEN_SDK_PATH`, `sdk.info` and `~\.tizen.sdk.path.config` stored the mixed form and the "already on Path" check never matched, duplicating the three entries on every run. The path is canonicalised once, right after it is resolved; `tizen-sdk-install-custom-repo` is covered too.
- **(skills)** `hidden-password` prompt no longer spins at 100 % CPU on EOF and no longer closes the process's own stdin on the Windows raw-mode failure path (`lib/cli/hidden-password.js`). `download-mobile-platform --force` removes the install marker only when it actually runs the installer inline. `install-rootstrap` passes `-SdkPath` / `--sdk-path` to its script so the JS pre-check and the script can no longer resolve different SDKs.
- **(skills)** Skill descriptions fit the 1024-character host limit (`tizen-create-project`, `tizen-sdb-helper`, `tizen-dlog-analyzer`). Longer descriptions were truncated by the host, which is how the closing "NEVER hand-write config.xml" rule of `tizen-create-project` silently disappeared; the routing rules now live in a "Routing rules" body section. The `tizen-dlog-analyzer` skill no longer documents a `--app-id` flag the runner does not accept (the app id is positional).

## [1.3.1] — 2026-09-23

No extension code changed — the release ships the updated skill and agent asset tree (29 skills, 24 agents) with `--serial` for `gdb-debug` and ten skill fixes from the TC-report follow-ups. The test-suite work of this release (ordered device-tier and mutating-tier runs, CI safe-tier gate, device fixtures, TC promotions) lives under `tests/`, is not part of the extension, and is recorded in the project CHANGELOG.

### Added

- **(skills)** `gdb-debug --serial <serial>` (`lib/core/debug.js`, `lib/cli/gdb-debug-cli.js` 6th positional, `scripts/tizen-gdb-debug/tizen-native-gdb-debug.ps1` `-Serial` / `.sh` `-s`). The gdb scripts used sdb's default target for every call; they now pin every `sdb` invocation to `--serial` when given (and refuse a serial that is not connected) or to the first connected device, the way `tizen-dotnet-debug` already does, and the envelope reports `result.device_serial`. Both `gdb-debug` and `dotnet-debug` (which previously spliced `--serial` into the script arguments unchecked) screen it with the shared `SERIAL_PATTERN`, tightened to forbid a leading `-` and cap the length at 64 (`lib/tests/debug-serial-validation.test.js`). The `tizen-gdb-debug` skill and agent document the option.

### Fixed

- **(skills)** `gdb-debug` failed on every emulator image with `gdbserver not found at /usr/bin/gdbserver` (`scripts/tizen-gdb-debug/tizen-native-gdb-debug.ps1` / `.sh`). Emulator images since Tizen 8 ship no gdbserver, but the SDK carries it as `<sdk>/tools/on-demand/gdbserver_<ver>_<arch>.tar`. Step 2 now looks for `which gdbserver`, `/usr/bin/gdbserver` or a previous on-demand copy and otherwise pushes and extracts that tar to `/home/owner/share/tmp/sdk_tools/` — the mechanism `tizen-dotnet-debug` already uses for netcoredbg — picking the tar by device arch (`armv7l` → `armel`) and newest version, and verifying with a `test -x … && echo ok` probe because sdb shell drops the remote exit code. Source guards in `lib/tests/gdb-ondemand-guards.test.js`; the `tizen-gdb-debug` skill, agent and the native-debug walkthroughs mention the on-demand install.
- **(skills)** `sdk-install --tizen-version 99.99` reported `success` / `installation_status: completed` for a platform that was never installed (`lib/core/sdk.js`, `scripts/tizen-sdk-install/tizen-sdk-install.ps1` / `.sh`). The already-installed pre-check had been fixed earlier, but the branch where the packaged CLI runs the installer itself only checked that `sdk.info` existed afterwards, and the installer's own "already installed" short-circuit exits 0 before it looks at `-Platform`. Both `installSdk()` and `installSdkFromRepo()` now verify `platforms/tizen-<X.Y>` after the installer and return `platform_version_not_found` (with the `platform-install` suggested fix) when the requested platform is absent; both installer scripts exit 1 with the same hint when given a `--platform` the installed SDK lacks.
- **(skills)** A failed `sdk-install` left nothing to diagnose — the envelope said `SDK installation failed: \n\n\n\n\n\n\n` after 763 s, no log existed anywhere, and the same command passed 15 s later. The message was `stdout || stderr || message`: a whitespace-only stdout is truthy, so stderr and the exit code were dropped. New `describeInstallerFailure()` (used by all eight installer runners) reports exit code / signal — a timeout is named as such (Node reports it as `code ETIMEDOUT`, never `killed`) and a leftover `.install-running` marker is explained — the last output lines of BOTH streams (each capped at 200 chars in the message, whole in `details`), says so when nothing was captured, writes the full captured output to `$TIZEN_LOGS_DIR` (default `<tmp>/tizen-sdk-skills-logs/<runner>-<timestamp>.log`) and names it, and points at the installer's `.install.log` / `.install-result`; `errors[0].details` carries the same lines. The installer scripts now keep their own log — `tizen-sdk-install.ps1` writes a transcript to `<install>\.install.log` and repeats the failure verdict on stderr, `tizen-sdk-install.sh` mirrors its stderr into `<install>/.install.log` — and print the path on success and failure. The `tizen-sdk-install` skill documents both files.
- **(skills)** `install-app` with several devices connected was classified as `io_error` (`TIZEN_SDK_IO_E001`) and exposed the shell command line (`lib/core/project.js`). Sibling commands return `multiple_devices` (`TIZEN_SDK_DEVICE_E002`). `installApp()` now resolves the target device in JS before the script runs (explicit serial, else exactly one online device) and returns `device_not_found` / `multiple_devices` with the serial list itself; a "Multiple devices found" script exit is mapped to `multiple_devices` too, and the generic install failure reports the script exit code and its key output lines instead of Node's `Command failed: <full command line>`. New `classifyInstallFailure()` holds the output→envelope mapping; the `tizen-install-app` agent's error table names the new category.
- **(skills)** "Is Node.js installed?" was routed to the generic `doctor` sweep in 1 of 3 prompt runs. The `tizen-check-node` skill description never mentioned doctor, so the broader command won the tie. It now carries the exact prompt phrasings ("Node.js가 설치되어 있는지 확인해줘", "Do I have Node.js installed? Check the version."), states that a Node.js-only question is answered by `check-node`, and says explicitly that `--doctor` / core `doctor` is a whole-setup sweep and not that answer. The matching tizen-cli command description and routing table are not part of the extension; those changes are recorded in the project CHANGELOG.
- **(skills)** `playwright-test` said "Node.js executable was not found on PATH" for two different failures (`lib/core/playwright-test.js`). `resolveNodeRuntime()` returned one string for a missing `node` (spawn ENOENT) and for a present `node` whose `--version` exited abnormally; only the parenthesised `exit N` told them apart, which led to a wrong diagnosis. It now returns a `reason` (`not_found` / `spawn_failed` / `timeout` / `exited`) with exit code, signal and stderr tail, and the new `describeNodeRuntimeFailure()` produces distinct envelopes: `node_not_found` ("install Node.js / fix PATH") for a missing executable, `execution_error` quoting the exit code and stderr ("Node.js is on PATH but does not run — repair/reinstall, do not install a second copy") for a broken one, and a timeout variant. The `tizen-playwright-test` skill and agent list the two categories. Regression tests for all five fixes in `lib/tests/tc-report-followups.test.js`.
- **(skills)** `device-manager --action stop` could hang forever (`scripts/tizen-device-manager/tizen-device-manager.ps1` / `.sh`). Its last-resort `sdb shell poweroff` never returns when the guest's sdbd accepts the connection but does not answer — seen with a TV emulator whose guest had frozen, and with a row sdb kept after the emulator process was gone — so the action blocked past every caller's timeout. The call is now bounded to 15 s per device, and a new Method 5 restarts the sdb server to drop phantom rows, naming any row that comes back instead of waiting on it. Worst case on Windows is now ~50 s.
- **(skills)** `launch-emulator` without `--vm-name` tried to launch a VM named `t` on Windows (`scripts/tizen-emulator-manager/tizen-emulator-manager.ps1`). With exactly one VM, PowerShell unrolled the one-element array returned by the list helpers into a bare string, and `$vms[0]` returned its first character (`No emulator VM named 't' exists`). `ConvertTo-VmNames` / `Get-VmList` now return a real array and the call site wraps it in `@()`. Hardening added alongside in both `.ps1` and `.sh`: the already-running check waits (≤15 s) while an online emulator row still shows `<unknown>` as its name right after a boot, and when em-cli refuses a launch but sdb shows the VM online the action reports that serial as success. Source guards for both fixes in `lib/tests/emulator-stop-launch-guards.test.js`.
- **(skills)** `pnpm link --global` fails on current pnpm (`ERR_PNPM_LINK_BAD_PARAMS`): pnpm 10 removed the `--global` flag and pnpm 11 the no-argument `pnpm link` too. The bundled `docs/tizen-cli/build-and-install*.md` now put the standalone `tizen-sdk` launcher on PATH with `pnpm add -g .` from `tizen-cli/` (undo with `pnpm remove -g tizen-cli-plugin-tizen-sdk`) and gain troubleshooting rows for `ERR_PNPM_LINK_BAD_PARAMS`, `ERR_PNPM_NO_GLOBAL_BIN_DIR` and `tizen-sdk: command not found`. The launcher itself is not part of the extension; its README and CI comment changes are recorded in the project CHANGELOG.
- **(skills)** RDS benchmark script and docs (`lib/tests/manual/benchmark-rds.js`, `docs/rds/RDS_BENCHMARK*.md`, follow-up to the `TIZEN_BENCHMARK=1` timing instrumentation). Phase C now restores every source file it modified when the phase ends (also on Ctrl+C), never creates a marker file in the project, covers `.cs` / `.css` / `.html` / `.xaml` and keeps a UTF-8 BOM and shebang / XML declaration / doctype lines first; its baseline install no longer disappears with `--build false`, and the results table looks rows up by iteration number. A failed `install --reset-rds` aborts the run instead of being reported as complete; the package path comes from `--package` or the build envelope instead of a guessed `Debug/<dir>-1.0.0.tpk`; bare `--build` no longer swallows the next option (`--no-build` added); the plugin-cache fallback uses `plugin-cache.js`. The CI test runs on Windows too and measures the instrumentation overhead on an empty phase. The docs describe Phase C, the real env vars (`TIZEN_RDS_ENABLED` selects the mode; benchmark mode is always on in the script), the optional `--device-serial`, the quoted cmd.exe `set "TIZEN_BENCHMARK=1"` form (unquoted, cmd stores `"1 "` and benchmark mode stays off), and what `rds_timings` on a full install covers.

## [1.3.0] — 2026-09-18

Codex CLI becomes a third install target, and the release ships the updated skill and agent asset tree (29 skills, 24 agents).

### Added

- **(skills)** RDS fast deploy (Rapid Development Support) in `tizen-install-app` / `tizen-build-project`: after one full install of a project's Debug output, `install` pushes only the changed build-output files into the installed app and relaunches it (`deploy_type`: `full` / `rds` / `fast-deploy`); state lives in `.tizen-rds/` with hashes byte-identical to this extension's own RDS state files. `TIZEN_RDS_ENABLED=0` forces a full install, `install --reset-rds` clears the host-side state. Platform/GBS, `.rpm`, `.rpk`, non-Debug packages and manifest changes always take the full path.
- **(skills)** Parallel package downloads in every SDK installer: `--download-jobs <1-8>` (default 4) on the sdk-install, custom-repo, platform-install, tv-sdk-install, emulator-package, mobile-platform and update-package runners and scripts. Downloads write to a `.tmp` file renamed after the ZIP validates, retry transient failures (robocopy merge too), time out when stalled, kill the whole curl subtree on interrupt, and print per-package progress and the total elapsed time.
- **(skills)** `tizen-dlog-analyzer` one-shot device-log actions: `log-dump` dumps the current dlog buffer once (tail in the envelope, full dump always written to a file) and `log-clear --confirm` clears it, refusing with `user_input_required` when `--confirm` is missing. Filterspecs are screened before reaching the shell.
- **(skills)** Standalone `tizen-sdk` launcher (`tizen-cli/bin/tizen-sdk.js`) runs the built plugin bundle without the tizen-cli host; envelopes print the command prefix the user actually typed.
- **Codex CLI as an install target.** `tizenAiExtension.targets` gains `codex` and `all` (`both` still means Claude Code + Cline); `auto` detects `~/.codex` (or `CODEX_HOME`) and OpenAI's Codex extension. The extension writes the same layout as `setup.sh` does for Codex: the versioned runner cache under `~/.codex/plugins/cache/…`, skills into the shared `~/.agents/skills/` (a cross-tool directory that also holds your own skills — the install manifest records what was written and removal deletes only those folders), agents converted to `~/.codex/agents/*.toml` with the bundled `agent-convert.js`, the two guard scripts plus `~/.codex/hooks.json` (written only when missing or already ours), and the guard section — with the Codex cache-root, 30 s `--background` and sandbox-escalation notes — inserted into `~/.codex/AGENTS.md` between `<!-- tizen-sdk-skills:begin/end -->` markers so your own instructions survive: a begin marker with no end, or a marker that is indented or quoted in a sentence, is left as your text (nothing after it is ever deleted, and the log names the stray line), and the file keeps its own CRLF or LF line endings. **Show Install Status** validates all of it; **Remove** and `vscode:uninstall` strip exactly what was written.

### Changed

- **(skills)** Every device/emulator log request routes to `tizen-dlog-analyzer`; the `sdb-helper` `log-stream` / `log-save` / `log-clear` intents return a handoff envelope naming the dlog-analyzer action instead of running `sdb dlog`. Trigger phrases moved accordingly in the skill/agent descriptions, guard text and docs.
- **(skills)** `list-templates` envelopes carry `result.tv` (profile, web and dotnet TV templates) whenever the TV SDK is installed; `tizen-create-project` shows the Samsung TV web templates next to the tizen webapp ones for a web-app request and the whole TV list for a generic app request.
- **(skills)** The PowerShell package-install worker (download, unzip, robocopy merge, manifest) and its Start-Job driver live once in `lib/common.ps1` instead of seven copies across the installer scripts.
- **(skills)** Values spliced into a shell command line go through one shared screen, `lib/core/shell-safety.js`, instead of ad-hoc quoting at each call site, with unit tests for it, `mask-secrets.js` and `password-file.js`.
- **(skills)** Samsung certificates and `create-samsung-profile` profiles are documented as valid only for the TV emulator and real Samsung TVs; the certificate-manager agent confirms the target before any `generate-samsung-*` action.
- **(skills)** `tizen-dlog-analyzer` binaries (Linux, Windows) updated to v0.1.2.dev0.

### Security

- **(skills)** Shell injection through model-chosen values: `--serial`, project/parent/package paths, `--zip-path` and the GDB `--binary` path are screened with `shell-safety.js` and rejected as `invalid_parameters`; `sdb-helper` `shell-command` on Windows refuses `"` and `%`.
- **(skills)** Certificate passwords are masked in `tz cert` / `tz security-profiles` error text; `mask-secrets.js` also recognises camelCase secret suffixes; detached job output files are created 0600 and `samsung-reveal-password` refuses `--background`.
- **(skills)** PreToolUse guard hooks no longer exempt a whole command line because its first token is `git`/`gh`; every simple command split on unquoted `&&`/`||`/`;`/`|` must be git/gh, `cd` or a bare assignment.

### Fixed

- **(skills)** RDS fast-deploy hardening: every device path is allowlisted and single-quoted before `rm -f` / `cat` on the device shell; TCP serials (`ip:port`) no longer break the Windows staging directory so RDS engages for Wi-Fi devices; progress lines go to stderr instead of corrupting the JSON envelope; a full install to one device no longer makes another device report a no-op `fast-deploy` over stale files; state writes are atomic; a device marker behind host state is rejected; Release/Test packages take the full path; the RDS envelope's `app_id` is the launchable app id like the full path; a cold sdb server is started before the first RDS call; pushed files get `chmod go-w`; `--reset-rds` reports `io_error` instead of claiming success.
- **(skills)** Parallel download/extract hardening: `download_queue_parallel` no longer aborts fresh runs under `set -e`, `tizen-update-package.{sh,ps1}` record their result line again, resume runs skip already-downloaded packages before downloading, Start-Job workers enable TLS 1.2 themselves and tolerate an abandoned merge mutex, and an invalid `--download-jobs` is a usage envelope instead of a stack trace.
- **(skills)** `tizen-install-app --run` on Samsung TV images: the app id is read from the package manifest (`app_launcher -l` is empty in a non-root TV shell) and the launch is retried with the TV launcher `0 was_execute <app-id>`; every id is checked against `[A-Za-z0-9._-]` before it reaches a device shell. `tizen-sdb-helper` `launch` gains the same fallback.
- **(skills)** `tizen-screenshot` discarded the real 16:9 display of a Samsung TV emulator as a "control panel" when a light app background matched its grayscale-column heuristic; a match wider than half the window now skips the crop. The Python post-processing block is byte-identical in the `.sh` and `.ps1` runners and pinned by a unit test.
- **(skills)** `create-project` / `list-templates` reported the Samsung TV SDK as not installed whenever the TV extension sat under an older `tizen-X.Y` platform than the active one; every `tv-samsung-*` profile is now verified against its own platform folder.
- **(skills)** `tizen-certificate-manager` hands Windows users a double-quoted `C:\Users\...` path (via `cygpath -w`) instead of the MSYS `/c/Users/...` form that fails in cmd.exe / PowerShell; `emulator-manager-cli.js` accepts the plural `list-vms` / `list-platforms` / `list-templates` aliases; `https-proxy-agent` is a declared runtime dependency so Samsung online-CA calls tunnel through `HTTPS_PROXY` behind a corporate proxy.
- **(skills)** `check-project-writes.sh` denied any write that merely co-occurred with `config.xml` on the same line; the writer now has to name the project file itself.

## [1.2.0] — 2026-09-10

First release published from [Samsung/tizen-agent-skills](https://github.com/Samsung/tizen-agent-skills). No extension behaviour changed — the sources gained SPDX license headers, a `NOTICE` file listing the third-party material bundled into the `.vsix`, and `package.json` now points `repository` / `bugs` / `homepage` at the public repository. The release ships the updated skill and agent asset tree (29 skills, 24 agents).

### Added

- **(skills)** Setup scripts merge the PreToolUse guard hooks into the host's `settings.json` automatically (`lib/tools/merge-hooks-json.js`), preserving foreign entries, indentation and line endings, and writing a one-time `settings.json.tizen-backup`.
- **(skills)** `remote_path_not_found` (`TIZEN_SDK_IO_E003`) for `sdb pull` of a file missing on the device; guard rule 16 denies hunting for the `sdb` binary; emulator launch reports `timeout_sec`, `waited_ms` and `emulator_keeps_running`.

### Changed

- **(skills)** .NET remote debugging defaults to `launch` instead of `attach` (Tizen has no CoreCLR debug transport); `tizen-sdb-helper` is rewritten runner-first; a certificate password passed on the command line produces an exposure warning.

### Fixed

- **(skills)** Windows: `Invoke-EmCli` returned a `$null` exit code and wrote to the console instead of the pipeline, so every healthy em-cli call was reported as a failure — a regression of the 1.1.2 em-cli hardening.
- **(skills)** The PowerShell installer supports `.rpm` packages produced by GBS (Platform) builds like the Bash one; detached jobs no longer lose the child pid on fast hosts; `sdb pull` of a missing remote file no longer loops; the hooks auto-merge deletes the pre-rename `hooks/tizen-sdk-agents` directory only after a successful `settings.json` merge.

## [1.1.2] — 2026-09-10

Fixes for the Codex CLI host. No extension code changed — the release ships the updated skill and agent asset tree.

### Added

- **(skills)** Codex sandbox awareness (`lib/core/sandbox.js`). Codex's default `workspace-write` sandbox blocks TCP sockets, writes outside the workspace and, on Linux (bubblewrap PID namespace), kills detached jobs when the exec call ends — a build job "exited without writing its result" in milliseconds. `--background` and `job-cli.js run --script` are now refused inside the sandbox with `sandbox_blocked` (`TIZEN_SDK_SANDBOX_E001`) and a `suggested_fix.command` equal to the typed command (`escalate: true`); a sandboxed job that vanishes is `sandbox_job_lost` (`TIZEN_SDK_SANDBOX_E002`); every other failure inside the sandbox gains a "Running inside Codex's sandbox" warning and, when the error text is a permission/network block, an extra `sandbox_blocked` error. Guard rule 12 and a Codex paragraph in every device/emulator/certificate/debug skill say what must run with escalated permissions. `TIZEN_SANDBOX=on|off` overrides detection.
- **(skills)** `permission_denied` (`TIZEN_SDK_IO_E002`) for certificate profile writes refused by the OS or the sandbox, naming the file and the escalated re-run.

### Fixed

- **(skills)** `check-disk-space` / the SDK install pre-check no longer reports "0 GB free" on Windows 11 24H2, where `wmic` is gone. Probe chain: statfs → PowerShell `Get-PSDrive` → `fsutil volume diskfree` → `wmic` (df on POSIX); when nothing can measure the drive the check warns and proceeds (`source: "unknown"`) instead of blocking the install.
- **(skills)** `check-node` trusts the interpreter running the runner (`process.version` / `process.execPath`) instead of spawning `node --version` through a sandboxed shell PATH.
- **(skills)** The SDK installer receives the resolved install path explicitly (`--path` / `-Path`) and the shell resolver puts `~/.tizen.sdk.path.config` ahead of `TIZEN_SDK_PATH`; a `TIZEN_SDK_PATH` pointing at a Tizen Studio install is ignored, so tizen-sdk is no longer unpacked into `~/tizen-studio`.
- **(skills)** `list-templates` detects the installed `tizen-X.Y` profile instead of hardcoding tizen-10.0, and an empty list for the requested type is a `template_not_found` failure naming the profile and the fix rather than `{"webapp": []}` with status success.
- **(skills)** `generate-author` writes the `.pwd` password sidecar itself when `tz cert` does not; the build preflight rejects a profile whose author certificate has neither a sidecar nor a stored password. `samsung-login --background` with escalated permissions is the documented Codex path for the Samsung Account browser login, and the login URL is logged for `job-cli.js wait` to relay.
- **(skills)** Emulator manager: the scripts' own "may have a Java/JNA dependency issue" warning no longer makes every em-cli failure read as a JNA crash — the raw em-cli output is fenced (`EMCLI_OUTPUT_BEGIN/END`) and only that text is classified, an exit without output is explained as a blocked/hung JVM with its exit code, read-only em-cli calls are capped (`TIZEN_EMCLI_TIMEOUT` 120 s bash / `TIZEN_EMCLI_TIMEOUT_MS` PowerShell, exit 124) and on Windows every em-cli call runs with file-redirected stdin/stdout/stderr instead of an inherited console that hung `list-vm` for the runner's 30-minute ceiling; a failed `list-vm` on the launch path is a failure, not "no VMs".

## [1.1.1] — 2026-09-09

### Security

- Pinned `markdown-it` (^14.2.0), `linkify-it` (^5.0.2) and `qs` (^6.16.0) through pnpm overrides so the `@vscode/vsce` 2.x dependency tree no longer resolves the vulnerable markdown-it 12.3.2 / linkify-it 3.0.3 / qs 6.15.3 (GHSA-6v5v-wf23-fmfq, GHSA-v245-v573-v5vm, GHSA-22p9-wv53-3rq4, GHSA-x5fp-wj9c-mxmx, GHSA-4mjr-xmp4-gh2g). These are packaging-time dependencies only — no runtime code changed. `vsce package`, `npm run typecheck` and the extension unit tests all pass with the new resolution.

### Changed

- **(skills)** `--background` now works on _every_ runner, not just the eight that parsed options through `parseArgsOrExit`. The flag is removed from `process.argv` at require time in `lib/cli/cli-runner.js` — every runner requires `cli-runner` before reading argv — so option-style, positional and hand-rolled parsers accept it with no per-runner wiring. Previously the positional parsers mis-read it as data (device-manager as a timeout, file-transfer as a device serial, dotnet-setup as a workload version). Only a `--background` before a bare `--` counts, so `job-cli.js run … -- <installer args>` is left alone. This brings app builds, app install, .NET setup, GDB/DotNET/WebApp debug setup, Playwright and file transfer under a host's short tool-call window; `tz build` + `tz pack` runs for minutes and used to return only the `[tizen-build] Building …` header while the build kept going.
- **(skills)** Backgrounded runners now report live progress. Inside a job, `execPluginScript` writes each call's output to `<id>.script-<n>.log` and keeps it, and `jobStatus`/`wait` return `progress_tail` and `log_file` from the newest script log. Pipe mode redirects stdout only and leaves stderr on the pipe, so return values and `error.stdout` / `error.stderr` stay byte-identical to a foreground run.
- **(skills)** `job-cli.js` refuses `--background` (it is the poller/launcher — nesting a receipt inside a receipt), and `cert-manager-cli.js` refuses `--prompt-*` together with `--background`, since a detached child has no terminal to prompt on.

### Fixed

- **(skills)** Background runners no longer flash console windows on Windows. `execSync` calls in `plugin-cache.js` now pass `windowsHide: true`; a detached runner has no console of its own, so every `cmd`/`powershell` it started opened a visible one.
- **(skills)** `tizen-tv-sdk-install-from-zip` (added in 1.1.0) returns its Phase-1 pre-check through `installerFix()` like the other installers, so it now carries a `background_command` and the Codex CLI guidance clause instead of a bare script command. Its job group joined `SCRIPT_JOB_GROUPS`, and the source guard in `job-script.test.js` derives the expected count from that list so a future installer cannot drift out of the allowlist in either direction.

## [1.1.0] — 2026-09-08

### Added

- Activity Bar sidebar tree view and an extension icon, so Install / Re-sync, Show Install Status, Remove Installed Files and Show Log are reachable without the Command Palette. The view refreshes after each command.
- `tools/` directory support in the build and installation pipeline, for skills that ship a helper binary. Only the binaries matching the current platform are copied, unsupported platforms raise an error instead of installing a broken tree, and installed binaries are set owner-only executable. Install validation compares file name _and_ size, not just presence.
- **(skills)** `tizen-tv-sdk-install-from-zip` — offline TV SDK installation from a local ZIP file, for machines without access to the Samsung package repository. Brings the shipped skill set to 29.
- **(skills)** Codex CLI support. The runner detects a Codex CLI host and prefers its own runner cache, and the long installers (10 min+) run as detached jobs via `job-cli.js run --script` with `suggested_fix.background_command`, so they survive Codex CLI's 30 s exec window. The emulator flow drops the slow `em-cli` probe and resolves the platform directly for the same reason.
- **(skills)** `tizen-dlog-analyzer` gained a structured analysis report template with a bilingual (Korean/English) rendering and a confirm-gated fix workflow — the report is rendered only once analysis is fully done, and no fix is applied without explicit confirmation. The bundled analyzer executable was updated to v0.1.0.dev0 and now ships its LICENSE.

### Changed

- **Renamed `tizen-sdk-agents` to `tizen-sdk-skills`** and flattened the repository layout. Installs made by an earlier version under the old name are recognised and replaced on update rather than left behind as a duplicate tree.
- Adopted Apache-2.0 across the repository, and added `GOVERNANCE`, `CONTRIBUTING` and per-module `CODEOWNERS`.
- `tizenAiExtension.targets` default reverted from `both` back to `auto` — `both` installed into a host the user had not set up.
- The install manifest is written _before_ hooks, and a hook failure is no longer fatal. A host whose `settings.json` cannot be merged still gets its skills, and the manifest still records what was written so removal stays exact.
- The pnpm lockfile and workspace config are excluded from the VSIX.
- Replaced the remaining explicit `any` types in the extension with typed settings models, and applied Prettier + `eslint --fix` across the repository.
- **(skills)** Every skill and agent is required to surface the JSON envelope in its final message, so the result is visible to the user rather than only to the model.

### Fixed

- Replaced a backtracking-prone regex with string operations, and resolved the reported SonarQube defects in the extension and its test files (S2871, S2966, S4043, S4325, S5852).
- Removed credential-shaped literals from the tests and example passwords from the docs; the test fixture password is loaded through a shared helper.
- **(skills)** `list-templates` and `list-vm` report real failures instead of returning an empty list when the underlying SDK tool fails.
- CI: install Node.js/pnpm explicitly, target the self-hosted Linux runners, and pin `upload-artifact` to a version the CI server supports. Pull requests no longer auto-create a tracking issue.
- `tizen-cli`'s `dist/` is emptied before each build, so a renamed or removed output file cannot linger in the package.

## [1.0.0] — 2026-08-20

### Added

- Initial release of the Tizen AI Extension for VS Code.
- Automatic installation and sync of Tizen SDK Agents for both Claude Code and Cline.
- Auto-detection of installed AI hosts — `~/.claude` / `~/.cline`, or the host's VS Code extension matched by exact extension id.
- Automatic `settings.json` merge for Claude Code hooks (all 3 hooks, including `check-skill-routing.sh` which was missing from the shell scripts). Our entries are identified by their hook-directory path, so a re-install replaces them without touching hooks you added yourself, and no non-schema marker keys are written into `settings.json`.
- One-time `settings.json.tizen-backup` of the pristine file, and atomic (temp + rename) writes so an interrupted merge cannot truncate it.
- The merge reuses your file's own indentation (2-space, 4-space or tabs) instead of reflowing it to a fixed width. Inline arrays are still expanded — that is inherent to re-serialising JSON.
- A `hooks` section of the wrong _type_ (e.g. `"PreToolUse": {}`) parses fine but cannot be merged into. Rather than coercing it and silently discarding what you wrote, the merge is skipped, the reason is logged, and the file is left byte-for-byte untouched — the same handling as a syntax error.
- Version-independent hook script path (`~/.claude/hooks/tizen-sdk-agents/`) so hooks survive extension updates. Paths are emitted with forward slashes for `bash`.
- Cline hook installation with non-clobber check for existing `PreToolUse`.
- Cline guard rule (`tizen-sdk-agents-guard.md`) as a Windows fallback.
- CRLF→LF normalization and `chmod 0o700` for VSIX-extracted shell scripts, skipping anything that looks binary. Owner-only: every script lands under your own home and is run by Claude Code or Cline as you, so no group or "other" bit is granted.
- Install manifest (`.tizen-sdk-agents-manifest.json`) recording what was written into the shared `skills/` and `agents/` directories, so removal deletes exactly those and never a skill you wrote yourself.
- Upgrades prune what the previous version installed and the new one no longer ships. A dropped or renamed skill/agent would otherwise linger forever — the skill mirror is per-name and the agent copy only overwrites — and the new manifest would no longer claim it, so even uninstall would leave it behind while the host kept loading the stale definition.
- Only the current version's plugin cache is kept. Each version holds a full copy of the asset tree, so without this every update left several more MB behind for good.
- Validation of the hook install itself — hook scripts on disk _and_ registered in `settings.json` — reported by **Show Install Status**.
- Four commands: Install / Re-sync, Show Install Status, Remove Installed Files, Show Log.
- Three configuration settings: `targets`, `installHooks`, `autoSyncOnUpdate`.
- Clean uninstall via `vscode:uninstall`.
- bash dependency warning on Windows.
- Unit tests (`npm test`) for the host-detection, settings-merge and manifest logic; `npm run typecheck` gates packaging.

- The on-startup sync is gated on the on-disk install manifest, not only on the version kept in `globalState`. VS Code persists `globalState` in the shared `state.vscdb` and does **not** clear it on uninstall — it only removes the extension's `globalStorage/<id>/` directory. So uninstalling (which deletes every installed file) and re-installing the _same_ version would otherwise leave the recorded version matching while nothing was on disk, and the sync would be skipped silently, leaving the user with no skills and no notification. **Show Install Status** now reports the `globalState` version and each host's manifest version separately, so a disagreement is visible.

### Notes

- Install is fully asynchronous and reported through `window.withProgress`, so the on-startup sync does not block the VS Code UI.
- The auto-sync records the installed version only after a successful run, so a failed sync is retried on the next start.
