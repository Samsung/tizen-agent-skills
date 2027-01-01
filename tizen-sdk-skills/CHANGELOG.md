# Changelog

English | [한국어](CHANGELOG.ko.md)

All notable changes to **tizen-sdk-skills** are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

Up to 1.4.2, releases were tagged `tizen-sdk-skills-vX.Y.Z`. Since 1.4.3 each plugin
version ships in a repository-wide release tagged `tizen-agent-skills-vX.Y.Z` on the
[tizen-agent-skills](https://github.com/Samsung/tizen-agent-skills) repository; the root
`CHANGELOG.md` lists which release carries which plugin version, and the compare links
below use those release tags.

## [Unreleased]

## [1.17.0] — 2027-01-01

### Added

- **Emulator CPU count and GL backend guide** (`docs/emulator/emulator-cpu-virgl-guide{.en,.ko}.md`):
  changing a VM's CPU count and choosing virgl or YaGL — the rules, the files the runner edits,
  the order of its checks, the update path for an em-cli without `--virgl`, the options that
  only create and modify take, and the error messages. The emulator manager walkthrough links
  to it, and the DALi desktop development, layers, UI test and API lookup guides now link to the
  DALi desktop nightly CI guide.
- **`tizen-create-emulator` changes a VM's CPU count** (#245): `modify --cpu-count N`
  (PowerShell `-CpuCount`, bash `-u`) sets the CPUs a powered-off VM boots with, from 1 to
  the host's logical CPU count. em-cli has no flag for it, so the script edits the VM's
  `vm_config.xml` (`<CPU><value unit="cpu">N</value></CPU>`, which em-cli and the Emulator
  Manager read) and `vm_launch.conf` (`process_num=N`, which QEMU boots with as `-smp`).
  It stops before changing anything, em-cli included, when the VM is running or
  `vm_config.xml` has no single CPU entry, and `vm_detail.cpu_count` is read back from em-cli
  afterwards. Other actions, `create` included, refuse `cpuCount` instead of ignoring it. It can be
  combined with the other `modify` properties. Also in the standalone CLI
  (`tizen-sdk emulator-manager --action modify --cpu-count N`). The skill descriptions
  carry "emulator cpu count" routing keywords.
- **Turning virgl on or off for an emulator VM (`emulator-manager --virgl yes|no`).** `create`
  and `modify` now pass em-cli's `-z, --virgl` option, which selects virgl (`yes`) or YaGL
  (`no`) as the VM's GL backend. Until now it could only be set by calling `em-cli`
  directly. It needs an em-cli that has `--virgl`; an older one is reported with a
  `tizen-update-package` fix instead of the generic failure guidance. Other actions refuse
  `--virgl`, `--hw-gl-acceleration` and `--hw-virtualization`. A tv-samsung VM booted
  through emulator-v2 on Apple Silicon always uses VirGL, so the option does not change it.

### Changed

- **DALi pinned commits** moved to the commits the DALi desktop nightly built and tested on
  2026-12-31: dali-core `3d9a1e0`, dali-adaptor `e5b58e3`, dali-ui `05b3d1e`.

### Fixed

- **A tv-samsung VM booted through emulator-v2 on Apple Silicon always had 2 CPUs.** The
  emulator-v2 launch conf copied only the resolution, skin and RAM from the VM's
  `vm_launch.conf`; it now copies `process_num` too, so the VM boots with its own CPU count.

## [1.16.0] — 2026-12-26

### Added

- **DALi desktop nightly CI and pinned commits guide** (`docs/dali-desktop/dali-desktop-nightly-ci{,.en}.md`):
  how the nightly builds and tests the newest DALi, what to do when it fails, moving `DALI_PINS` at
  release time with `bump-dali-pins.js`, and the `pin_drift` warning for an outdated workspace.
- **DALi desktop nightly CI** (`.github/workflows/dali-desktop-nightly.yml`, #239, #240): every
  day at 03:00 KST, GitHub Actions builds the newest DALi (dali-core and dali-adaptor `master`,
  dali-ui `devel`) on Ubuntu 24.04 with `dali-desktop` `setup --latest`. It then creates the
  `counter` sample app, builds it, runs its unit tests and its UI test (on an Xvfb virtual display
  with Mesa software OpenGL), and looks up `View` with `api`. The job summary lists the DALi commits
  it built, so they can be compared with the commits pinned in `common/lib/core/dali-desktop.js`.
  A failed step uploads the UI test screenshots and logs, and a failed scheduled run opens an
  issue or comments on the open one. A pull request that changes the workflow runs it once.
- **`scripts/bump-dali-pins.js`**: moves `DALI_PINS` to the DALi commits of the newest passed DALi
  desktop nightly run on `main` (`--run <id>` for another) and prints the changelog lines to add.
  The nightly now uploads those commits as the `dali-revisions` artifact, only when every step
  passed. CONTRIBUTING.md section 9 uses it in place of the manual macOS run before a release.

### Changed

- **DALi pinned commits** moved to the commits the DALi desktop nightly built and tested on
  2026-12-26: dali-core `6d47a75`, dali-adaptor `14ba894`, dali-ui `da9a20a`.

- **DALi desktop `check` and `setup` report an outdated workspace.** `setup` never moves an
  existing clone, so a workspace made by an older plugin version stayed on its DALi commits without
  a word. `check` now returns `pin_drift` (each cloned repository that is not at its pinned commit)
  and a warning naming the folders to move before `setup --skip-deps`; `setup` returns the same
  `pin_drift` and warning unless it ran with `--latest`. Nothing is moved automatically.

- **DALi layers document**: section 1 now shows the layers two ways. Code dependency: ui uses the
  adaptor and core, the adaptor uses core and is the only layer that calls the OS. Runtime flow:
  drawing goes ui → core → adaptor → OS, while the adaptor's Update/Render thread starts each frame
  by calling core. The old single stack placed core directly on the OS. Sections 1.3–1.5 describe
  each layer's role in more detail: core's scene graph, hit-testing, render preparation, threads and
  interfaces; the adaptor's lifecycle, windows, input, graphics, frame driving and system features;
  and ui's three libraries (foundation, components, scene3d).
- **DALi layers document**: section 2 now shows the Tizen OS layer below dali-adaptor and explains
  where the Tizen C API lives (device and SDK rootstrap), how calls from the adaptor differ from calls
  an app makes itself, and how one app can use the DALi API and the Tizen C API together while still
  building on the desktop. It also notes that the rootstrap libraries are for linking only, and at
  which step a desktop build with the Tizen C API fails on macOS and Ubuntu.

### Removed

- **Native `BasicUI` template.** The plugin no longer ships it, and `create-project` /
  `list-templates` no longer copy templates into the SDK. Use a native template the SDK ships, such
  as `ServiceApp`. The Tizen 10.0 SDK has no native template for a general UI app: `ServiceApp` is a
  background service, `SharedLibrary` and `StaticLibrary` are libraries, and `gtest` only shows a
  window while it runs unit tests. A `BasicUI` that an earlier plugin version copied into the SDK
  (`platforms/tizen-X.Y/tizen/samples/Template/Native/BasicUI`) is not deleted, but it is neither
  listed nor created any more; you can delete that folder.
  Running `tz list templates` directly may still show it, because `tz` keeps its own copy under
  `tools/tizen-core/templates/native`.

### Fixed

- **An empty template list in a sandbox is reported as one.** When `list-templates --type` or
  `create-project` finds no templates and the shell cannot write under the SDK, the error now says so
  in its details, so Codex is told to re-run with escalated permissions. On macOS and Linux
  `list-templates` printed this only to stderr, where it was lost.

## [1.15.0] — 2026-12-21

### Added

- **DALi layers and the Tizen API document** (`docs/dali-desktop/dali-desktop-architecture.en.md`,
  Korean mirror): how dali-core, dali-adaptor and dali-ui are layered, that only dali-adaptor calls
  the Tizen API, that `package` recompiles the sources against the DALi3 in the Tizen snapshot
  repositories instead of converting the desktop binary, and when an app needs the Tizen API.
- **DALi desktop UI test `capture <filename>` step.** A `uitests/*.txt` step that saves the
  window at that point, pass or fail, as `build-uitest/<filename>` (`.png` added when missing;
  letters, digits, `.`, `_` and `-` only), with the same `Dali::Capture` as the failure
  screenshots. The step waits up to 5 seconds for the file and fails when none or an empty one is
  written; a file from an earlier run is removed first. `uitest` lists the files in each script's
  `captures`, and on failure adds a `captured …` line per file to `details`. Failure screenshots
  and captures fall back to the window size `uitest` opened when the root layer reports none. A
  name followed by more words fails the step. An app whose `src/dali-uitest.h` predates the step
  is stopped before the build with a message to delete the header and run `uitest` again.

### Changed

- **DALi desktop `setup` installs apt packages on Ubuntu.** As root or with passwordless sudo
  it runs `apt-get update` and `apt-get install -y --no-remove` itself (waiting up to 5 minutes
  for the dpkg lock and keeping edited config files), like Homebrew on macOS. A failed
  `apt-get update`, such as from a broken third-party source, does not stop the install.
  Without root or passwordless sudo it still returns `needs_action` with the command. git and
  cmake are no longer required before setup on Ubuntu, because apt installs them.

### Fixed

- **DALi desktop `setup` on Ubuntu.** The apt list asked for `libcurl4-gnutls-dev`, which
  conflicts with the `libcurl4-openssl-dev` that `libefl-all-dev` needs, so the install never
  succeeded; it now asks for `libcurl4-openssl-dev`. `libfreetype6-dev`, a virtual package that
  was always reported missing, is now `libfreetype-dev`, and `lldb` is added for `debug`. An
  installed `libcurl4-gnutls-dev` returns `needs_action` with the `apt-get remove` line.

## [1.14.0] — 2026-12-20

### Added

- **DALi3 API lookup (`dali-desktop api`).** `api --query <Class|member|Class::member>` looks a
  name up in the headers `setup` installed in `<workspace>/dali-env/include/dali3`: the
  `#include` line, declaration, `@brief` and doc of each match, `deleted` for an `= delete`
  member, base classes and member names for a class, and up to 3 uses from `dali-ui/samples`.
  A member is also searched in the base classes (`View::SetPosition` finds the deleted `View`
  override and `Actor::SetPosition`), and namespaces and enum values are found too
  (`Color::WHITE`, `LayoutMode::STANDALONE`). A miss returns `found: false` with similar names.
  The headers are read on every call, so the answer always matches the pinned DALi the app
  compiles against; no network, key or index is needed. The skill and agent now look an API up
  before writing DALi code. Also in `tizen-cli tizen-sdk dali-desktop --action api --query`.
  Guide: `docs/dali-desktop/dali-desktop-api-guide.en.md`.
- **VS Code: DALi Desktop: Run UI Tests and Package as RPM.** Two Command Palette entries: **Run UI
  Tests** runs `dali-desktop --action uitest` on the picked app folder, and **Package as RPM** runs
  `dali-desktop --action package` after asking for the RPM architecture (`x86_64` by default,
  `aarch64`, `armv7l` or `i586`). The Command Palette guide and the DALi desktop guide list both.
- **Tizen RPM from a DALi desktop app (`dali-desktop package`).** `package --project <dir>
[--arch <arch>]` writes what is missing and never overwrites: `packaging/<app>.spec` (Release,
  `-DDALI_UITEST=OFF`, installs `/usr/bin/<app>`), a `.gitignore` that keeps `build/` and
  `build-uitest/` out of the git tree GBS packs, and, when no `.gbs.conf` exists in the project
  or the home folder, a project `.gbs.conf` with the Tizen snapshot profile (DALi3 is published
  there only). It then builds the RPM with GBS like `tizen-build-project` (Linux, or macOS through
  `tizen-gbs-env`; Windows is refused) and returns `rpm`. The spec's `%install` fails the build
  when the binary names `DALI_UITEST_SCRIPT`, the variable the UI test hook reads; that failure,
  and a hook that stops at compiling `dali-uitest.h`, are reported as `uitest_hook_in_package`
  (`TIZEN_SDK_BUILD_E004`). A profile without DALi3 packages is named as such. Also in `tizen-cli
tizen-sdk dali-desktop --action package [--arch]`. Verified on macOS (Apple Silicon) against
  the Tizen snapshot: a `counter` app builds into an RPM holding only `/usr/bin/<app>`
  with no hook strings, and a binary that names the hook variable fails in `%install`.
- **GBS on macOS (`tizen-gbs-env`).** A new skill and runner (`gbs-env-cli.js`) set up GBS on
  a Mac: Colima and the Docker CLI from Homebrew, a `tizen-gbs` VM (Apple Virtualization, with
  Rosetta on Apple Silicon) and an x86_64 Ubuntu 24.04 image with `gbs`. Actions: `check`,
  `setup`, `start`, `stop` and `remove --confirm`. On a Mac without `gbs` on `PATH`,
  `tizen-build-project` now builds Platform projects through a `gbs` shim that runs gbs in the
  container with the project at its own path and the build root in a Docker volume, then copies
  the RPMs back to the host build root, so `result.artifacts` holds Mac paths. `gbs_not_found`
  on a Mac points to `tizen-gbs-env setup`, which the agent runs once the user agrees. Verified on macOS (Apple Silicon) with `-A x86_64`:
  a DALi3 app against the Tizen snapshot builds to an RPM. A step-by-step guide covers setup,
  building, measured times, troubleshooting and removal (`docs/platform-gbs-macos-guide{,.en}.md`).
- **UI tests for DALi desktop apps (`dali-desktop uitest`).** `uitest` builds the app with
  `-DDALI_UITEST=ON` in `build-uitest/` and runs each `uitests/*.txt` in the real window: `click`
  touches a view found by automation ID, `expect` compares a `Label`'s text and `wait` pauses. It
  returns `total`/`passed`, or `test_failed` with every failed step and its expected and actual
  text. A `click` fails on a hidden or disabled view and when the touch does not click the view;
  each failed step saves a screenshot, and a script whose app crashes or hangs ends with the last
  step reached and the log tail, also when the macOS crash reporter keeps the crashed app from
  ending. The hook is `src/dali-uitest.h` plus one `DALI_UITEST_ENABLE(application);` line; without
  `DALI_UITEST` the macro compiles to nothing, so `build`, `run`, `debug` and package builds carry
  no test code. `create --template counter` now includes the hook and `uitests/counter.txt`, an
  app without the hook is refused with the lines to add, and the skill tells agents to write new
  apps with automation IDs and UI test scripts from the start. The hook paces its steps with a
  worker thread and `EventThreadCallback`, because `Dali::Timer` never fires on macOS (the
  adaptor's `TimerMac::Start()` skips a new timer). Verified on macOS (Apple Silicon).
- **DALi desktop development (`tizen-dali-desktop`).** A new skill and runner
  (`dali-desktop-cli.js`) build the DALi3 libraries — dalihub `dali-core`, `dali-adaptor` and
  `dali-ui` (master) — on the developer's own machine and create, build and run DALi C++ apps
  in a desktop window, with no emulator, package or signing. Actions: `check`, `setup`,
  `create`, `build` and `run`. `setup` installs the host dependencies (Homebrew and vcpkg on
  macOS), clones the three repositories into `~/dali-workspace` and builds them into
  `dali-env`; it is incremental when re-run. It clones commits pinned in the runner, verified to
  build together (`dali-ui` on `devel`, its default branch); `setup --latest` takes the branch tips. `check` and `setup` report the URL, branch or tag,
  commit, date and subject of each cloned repository in `result.revisions`. `run` starts the app detached and succeeds only
  when DALi has started and the app is still alive two seconds later. On Apple Silicon every
  build tool runs with `arch -arm64`, also when Node runs under Rosetta. Verified on macOS
  (Apple Silicon), Ubuntu and Windows. On Ubuntu, missing apt packages come back as `needs_action` with the
  `sudo apt-get install` line for the user; the runner never runs `sudo`. On Windows `setup`
  installs the missing build tools with `winget` — Visual Studio 2022 Build Tools with the C++
  workload, CMake, Ninja and Git — then runs the `dalihub/windows-dependencies` scripts. Only Visual Studio 2022 counts, as
  the app build uses its generator; an install that needs a restart, or a Build Tools without
  the C++ tools, ends with what to do next; `build` and `run` read the new PATH from the
  registry, so a fresh install needs no new terminal. The skill and guide list the DALi3 API
  differences from DALi2 samples (`Color`, `View` geometry, animation looping, `Timer`). A
  Windows `dali-env` counts as ready by its CMake package config
  (`share/dali3-ui-foundation/dali3-ui-foundation-config.cmake`), as it has no pkg-config file.
  On Windows, apps link the `dali-env` headers and libraries directly instead of through
  pkg-config and build with the Visual Studio generator, which finds MSVC outside a developer
  prompt; the executable is `build\Debug\<app>.exe`. The Windows app is compiled with `/vmg`, as
  DALi is: without it the app crashed in `Application::InitSignal` when DALi called the app's
  member function. `build` and `run` refuse a Windows app whose generated `.vcxproj` has no `/vmg` after
  configuring and before compiling, and a
  `build` folder configured with another CMake generator or platform has its cache cleared before configuring.
- **`tizen-sdk dali-desktop` and DALi entries in the VS Code Command Palette.** The CLI gains
  `dali-desktop --action check|setup|create|build|run`, and the extension adds **Tizen AI: DALi
  Desktop: Check Environment**, **Set Up**, **Create App** and **Run App**. Create App asks for
  the app name and parent folder and offers to open the new project. The tizen-cli plugin gains the
  `tizen-dali-desktop` skill, and the `tizen-sdk` umbrella routes DALi desktop requests to it.
- **DALi debugging in VS Code.** `setup` and app builds use `CMAKE_BUILD_TYPE=Debug`. `create`
  and the new `vscode` action write `.vscode/launch.json` ("DALi: Debug", CodeLLDB) and
  `tasks.json` ("DALi: Build") without overwriting existing files; paths under the home folder
  are written as `${userHome}`, so the files can be committed and shared. **Tizen AI: DALi Desktop:
  Debug App** writes them, installs CodeLLDB when it is missing or is the x64 build on Apple
  Silicon (only the arm64 build can debug the arm64 app, and the marketplace gives the x64
  build when VS Code runs under Rosetta), then starts debugging. The pinned CodeLLDB VSIX is
  checked against its SHA-256 before it is installed. On Windows the launch runs
  `build\Debug\<app>.exe` with the DALi DLL folders added to `Path`. The build task runs in
  Windows PowerShell and first adds the registry `Path`, as `build` does, so it finds the CMake
  that `setup` installed after VS Code started; like `build`, it fails when the generated
  `.vcxproj` has no `/vmg`. `create` and
  `vscode` warn when `build/` was configured with another CMake generator or platform, which the
  task cannot clear the way `build` does.
- **DALi debugging from a prompt or the CLI (`dali-desktop debug`).** Runs the Debug-built app
  under lldb until a breakpoint (`--break main.cpp:39` or a function), a crash or `--timeout`
  (default 60 s), and returns `status` (`stopped`, `crashed`, `exited`, `timeout`),
  `stop_reason`, the stack (`frames`), local `variables` and the `--print` expressions, then
  stops the app. lldb gets the same report commands for a breakpoint (`-o`) and a crash (`-k`)
  with stdin closed, so it never waits at its prompt; on timeout the whole lldb process tree is
  stopped, as the app runs in its own process group under debugserver. On Windows it uses lldb from
  LLVM, found on `PATH` or in `%ProgramFiles%\LLVM\bin`, which the installer leaves off `PATH`
  (when lldb is missing the error gives `winget install --id LLVM.LLVM --exact`); the app
  inherits the DALi and vcpkg DLL folders on `Path` from lldb, and on timeout `taskkill /T`
  stops the lldb process tree.
- **DALi app template with unit tests (`create --template counter`) and `dali-desktop test`.**
  `create --template counter` writes a counter app whose logic sits in `src/counter_model.h`,
  which does not include DALi, with a unit test in `tests/counter_model_test.cpp`; its
  `CMakeLists.txt` registers the test with CTest. Each control in `main.cpp` has an automation
  ID and an accessible name and role. The default template (`basic`) is unchanged. The new
  `test` action builds the app and runs its CTest tests: it returns `total` and `passed`, or
  `test_failed` with the names of the failed tests and every failed check as `file:line`.
  It deletes the `CTestTestfile.cmake` files a previous build left, so tests taken out of the
  project are not run. A project without `enable_testing()` and `add_test()` is refused with a pointer
  to the template. It reads the summary of CMake 3 and of CMake 4, which leaves out
  "0 tests failed".
- **DALi desktop development guide** (`docs/dali-desktop/dali-desktop-guide.en.md`, Korean
  mirror): what is installed, disk use and measured times, the benefits,
  creating and running an app, and debugging scenes in VS Code and from a prompt or the CLI. The
  VS Code Command Palette guide gains a DALi desktop section.
- **Emulator Control Panel guide** (`docs/emulator/ecp-guide.en.md`, Korean mirror): how to
  ask the `tizen-ecp` skill for one ECP request on a running emulator (help, battery status and
  level, the devices a platform version and profile support), the standalone CLI, and
  troubleshooting. Listed in the docs indexes and `llms.txt`.

### Changed

- **DALi desktop apps go to `~/dali-apps` by default.** `create` without `--parent-path` makes the
  app in `~/dali-apps/<AppName>` (created when missing) instead of the current folder, so an app no
  longer lands inside the repository the agent happens to run in.
- **The DALi desktop window opens at the TV emulator resolution.** `dali-desktop` `run`, `debug`
  and the VS Code "DALi: Debug" launch now default to a 1920×1080 window instead of 480×800,
  which looked like a phone. `--width` and `--height` still set another size.
- **A DALi app request without a target is asked about first.** "달리 앱 만들어줘" went to
  `tizen-create-project`, though DALi apps are also made for a desktop window by
  `tizen-dali-desktop`. When the request does not say where the app runs, the agent now asks:
  a desktop window (`tizen-dali-desktop` `create` → `run`) or an emulator/device (the
  Platform/GBS sample `dali-demo` through `tizen-create-project`). The rule is in the routing
  rules of `tizen-create-project`, the `tizen-dali-desktop` skill and agent (whose triggers now
  include the Korean phrases 달리 앱 만들어줘 and 달리 앱 실행해줘) and the guard prompt; `tizen-install-app` says a DALi
  desktop app runs with `tizen-dali-desktop run`, not on a device. `docs/SKILLS_REFERENCE(.en).md`
  describes the question.
- **`dali-desktop check` no longer returns `verified`.** It was still `false` on Ubuntu and
  Windows, which are verified now, and nothing read it.
- **`README.md` is now the one-page summary.** The former quick guide (`quick-guide.md`,
  `quick-guide.ko.md`) became `README.md` / `README.ko.md`, and the full README moved to
  `README_FULL.md` / `README_FULL.ko.md`. Links to sections of the full README, such as
  `README.md#quick-start` or `#development`, now point at `README_FULL.md`; `quick-guide.md`
  no longer exists. `docs/DEVELOPMENT_ENVIRONMENTS.md` compares the six app development
  environments (DotNET, Web, Native, TV, GBS, DALi desktop).

### Fixed

- **A timed-out build no longer leaves compilers running.** On Linux and macOS a timeout now
  kills the build script and every process under it. Before, only the shell was
  killed, and `ninja` and `cc1plus` kept running: one hung native build left 6 `cc1plus`
  processes at 100% CPU for 4 days. The error now says the build timed out, and after how many
  minutes, instead of `Build failed (exit unknown)`.
- **A GBS build on a Mac stops the VM it started.** When the `tizen-gbs` VM was stopped, the
  build started it and left it running, holding its memory (8 GiB by default) and draining the battery. Now the build
  stops it again when it ends. A VM you started with `gbs-env start` stays running.

- `dali-desktop uitest` counts successful steps when the hook pads `ok` with spaces.

- **DALi desktop window fits a laptop screen.** `run`, `debug` and the generated VS Code
  launch default to a 1280×720 window instead of 1920×1080, which was larger than a laptop
  screen. Pass `--width 1920 --height 1080` for the TV emulator resolution.

- **DALi desktop docs point device builds at GBS.** `DEVELOPMENT_ENVIRONMENTS` and the DALi
  desktop guide (EN/KO) said a DALi app for a device or emulator is packaged with the Native app
  flow, which fails on Tizen 11 (`dali_application.h` not found, undefined
  `Dali::Application::New`). They now name the Platform `dali-demo` project built with GBS, as
  `tizen-build-project` and `tizen-create-project` do.

- **Emulator screenshots no longer stay black when the window holds GL content.** With GPU
  acceleration the emulator draws its display with GL, so the window's own buffer and the
  on-device dumps can come back solid black. `tizen-screenshot` now cuts the window out of a
  root-window capture on Linux when `xwd -id` returns one flat color, and adds a macOS
  host-side step: it finds the emulator window with CoreGraphics among the windows of the
  emulator process (never by free text such as "tizen", which IDE and terminal titles
  carry), captures it with
  `screencapture -l` and, when that is solid, captures the window's screen area with
  `screencapture -R`. That step needs the Screen Recording permission and says so when it is
  missing. On every OS, when several emulators run, the window whose title mentions the VM
  `sdb devices` lists for the serial is preferred, and otherwise the largest emulator
  window, so the controller or a dialog is not captured. Windows also recognizes the emulator
  window by its process and trusts that over a title match.

- **The `dali-demo` Platform template no longer stays black on Tizen 11.** Tizen 11 creates the
  first DALi window hidden at 1×1 when no home screen shows it. The template now calls
  `window.Show()`, and `window.Maximize(true)` when the DALi headers have it (DALi 3 / Tizen 11;
  a CMake check leaves it out on Tizen 10).
- **`DISPLAY is not set` names the X server to use.** A background service, such as an MCP
  server, does not inherit the desktop session's `DISPLAY`. When an X server is listening in
  `/tmp/.X11-unix`, the emulator launch diagnosis now says which one (`display_candidate`), and
  `suggested_fix` relaunches with `DISPLAY=:N`; the details mention `xhost +local:` for an X
  server that refuses the connection.
- **Tizen 11 DALi apps are pointed at GBS.** `tizen-build-project` explains that a missing
  `dali_application.h` or an undefined `Dali::Application::New` symbol means the app must be
  built as a Platform project with GBS, and `tizen-create-project` uses the Platform
  `dali-demo` for Tizen 11 DALi apps on an emulator or device.
- **A nearly silent playback is diagnosed.** A new bundled analyzer rule, `audio_volume_low`
  (`tools/tizen-dlog-analyzer/rules/`), concludes when the `audio-route` probe shows the output
  volume at 9 % or less (3 % is about -30 dB): the log says playback works, but it is barely
  audible. The runner passes the bundled rules to `investigate` and `rules` unless `--rules-dir`
  names another directory, and `tizen-dlog-analyzer` adds `--profile audio` for sound symptoms,
  since the symptom map misses wordings such as "too quiet" and Korean phrases.

## [1.13.0] — 2026-12-14

### Added

- **Launch Emulator creates a VM when there is none.** `launch-emulator` without `--vm-name`
  used to stop with "No emulator VMs exist yet" when no VM existed. It now creates `tizen-vm`
  (`tv-vm` with `--profile tv`) at 1080 on the newest installed platform, then launches it like
  any other VM: the launch options apply, a failed boot is a failure, and the first warning
  names the new VM. The create counts against the 540 s limit, so a slow create shortens the
  boot wait, and one that leaves less than 60 s stops with a launch command to re-run. This
  covers the VS Code **Launch Emulator** command too. Only an SDK with no VM at all gets one: a
  missing profile among existing VMs, a `--vm-name` that does not exist and the `mobile`,
  `wearable` and `iot` profiles are still errors.

- **VS Code: Command Palette guide.** `vscode/docs/command-palette-guide.md` (and a Korean
  version) describes each Tizen AI command: what it asks, its options, its result and common
  problems.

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

- **Ubuntu SDK install also installs the host packages the SDK lists.** `tizen-sdk-install.sh`
  now reads `C-Prerequisites` from `pkg_list_ubuntu-64` for every package it installs (for
  example the emulator's `libsdl1.2debian` and `bridge-utils`) and installs the missing ones
  with `apt-get` when it runs as root or with passwordless `sudo`. Otherwise it prints the
  `sudo apt-get install -y ...` command, the SDK install still finishes, and the inline
  installer (VS Code, standalone CLI) returns that command as a warning. A background
  (agent) install records the packages, `--status` prints the command after `STATUS=done`
  until they are installed, and the SDK install skills tell the agent to pass it on.
  Packages that apt does not know on the host (such as `python2.7` on newer Ubuntu) are
  skipped with a warning; an empty apt index puts `apt-get update` first.
  Windows and macOS package lists carry no such field, so the PowerShell installer is
  unchanged.

- **SDK install runs the packages' own install scripts.** Package zips carry an `install.sh`
  (Linux, macOS) or `install.bat` (Windows) that the Tizen Studio package manager runs after
  extracting; the installers dropped them. `tizen-sdk-install.sh` / `.ps1` and
  `tizen-update-package.sh` / `.ps1` now keep them and, once every package is in place, handle
  each by a reviewed list (`lib/common.sh`, `lib/common.ps1`):
  - **run** — changes only the SDK folder or the user's shell profile: `efl-tools` and
    `<ver>-efl-tools` (pkg-config prefixes, `libudev` links, font cache), `tizen-core` (stale
    rootstrap cache), `<ver>-tidlc` (TIDL / `actionc` paths in the profile; Linux, macOS),
    `sdb` (shell completion), `tuntaposx` (unpacks `tap.kext`; macOS). A failed script is a
    warning, not a failed install.
  - **admin** — needs `sudo` or an elevated prompt: `<ver>-emulator-qemu-x86`,
    `emulator-supplements`, `heaptrack-prerequisites`, `webkit-prerequisites`, `intelhaxm`.
    Not run; each is kept under `.package/admin-scripts` and its command is printed as
    `PACKAGE_SCRIPT_NEEDS_ADMIN=`, with the variables the scripts read from the Tizen Studio
    package manager (`TSUDO`, `OS_NAME`). `--status` / `-Status` repeats it until the user runs
    it, the inline installer and the updater return it as a warning, and the SDK install skills
    relay it.
  - **skip** — desktop and menu shortcuts, IDE branding, the default emulator VM, any package
    not reviewed yet, and `<ver>-tidlc` on Windows: it writes the machine PATH with
    `setx -m "%path%;…"`, which copies the user PATH into it and truncates values past 1024
    characters.

- **VS Code: Command Palette entries for the `tizen-sdk` CLI.** The Tizen AI Extension
  bundles the `tizen-sdk` CLI and adds **Tizen AI: Run SDK Command...** for any command, plus
  **Build Project**, **Install App**, **List Devices**, **Launch Emulator**, **List
  Templates**, **Install SDK** and **Create Project**, which offers the installed platform versions (newest first, recommended),
  picks the template from `list-templates` for the chosen type and version, and offers **Open Project** when done. Every option comes from `tizen-sdk --schema`, so the build options
  (`--build-type`, `--arch`, `--sign-profile`, `--clean`) are all available. Commands run
  with VS Code's own Node in a child process, show a cancellable progress notification, and
  log to the **Tizen AI: SDK** output channel. Installer commands such as `sdk-install` and
  `platform-install` run the installer themselves (`TIZEN_SDK_INLINE_INSTALLER=1`) instead of
  handing it back as `suggested_fix`. They run only in a trusted workspace
  (`vscode/README.md`).

- **User guide for `tizen-sanitizer` (ASan/LSan).** A new scenario guide walks through
  checking a native app for memory errors and leaks on a real device: the requirements
  (native project, `build_type: Debug`, `gcc` for Tizen 10.0+ / `llvm` for 9.0 and earlier,
  one device), what to say at each step, how to read the report and its `file:line` fix
  sites, re-analyzing a saved `reportASAN.txt`, and every `SANITIZER_*` error code with its
  fix. It is linked from the README walkthroughs, the docs index and the skills reference
  (`docs/debug/scenario-sanitizer-walkthrough.en.md`,
  `docs/debug/scenario-sanitizer-walkthrough.md`).

### Changed

- **VS Code: the install commands name what they manage.** The Tizen AI Extension's
  install commands are renamed **Install / Re-sync Skills**, **Show Skill Install Status**,
  **Remove Installed Skills** and **Show Skill Install Log**, in the Command Palette and the
  Tizen AI sidebar. Command IDs are unchanged (`vscode/README.md`).

### Fixed

- **Windows: a failed emulator launch says why.** On Windows the envelope used to stop at
  em-cli's `Error: Failed to start this VM.`. `launch` and `create --launch` now name the
  cause and the fix: a missing skin (`modify --skin 1`) or a missing `emulator-v2` program
  (launch with `--emulator-path` pointing at the installed `emulator`), also given as a
  single-command `suggested_fix`. A VM whose base image belonged to another SDK install gets
  advice, under its own "ask the user" heading because deleting erases the VM's data, to
  recreate it on the same platform and size, or to install that platform first. The last 15
  lines of that launch's `emulator.log` are added.

- **Script installs keep one plugin cache version.** `setup.sh` / `setup.ps1` (and the
  `setup-all` / `setup-remote` scripts that call them) now remove the other `X.Y.Z` folders under
  `~/.<host>/plugins/cache/tizen-platform/tizen-sdk-skills/` once the new version is copied, as the
  VS Code extension already did. Earlier releases piled up one near-identical copy per version.
  Restart sessions that were open during the update.

- **VS Code: only one window installs at a time.** Every open VS Code window started the
  auto-sync at once after an extension update, and the windows mirrored and pruned the same
  directories together, so the install could end up without some agents and skills. The
  install, the auto-sync and **Remove Installed Skills** now take a lock directory
  (`~/.tizen-sdk-skills-install.lock`); a window that finds it held skips the auto-sync and
  says so for a manual run. A lock older than 10 minutes, left by a window that died
  mid-install, is taken over (`vscode/src/install/lock.ts`).

- **Reduce CLI startup and filesystem work.** The Node and disk-space runners
  load only their preflight module. `job list` cleans up expired jobs from a
  single directory listing, and an expired job no longer deletes the meta and
  logs of a recent job whose ID starts with the expired ID and a dot (for
  example `foo` and `foo.bar`). RDS reuses file sizes from existing `stat`
  calls when hashing inputs and native build outputs.

- **Package-list downloads have a 180-second connection limit.** `tizen-platform-install`,
  `tizen-download-emulator-package`, `tizen-download-mobile-platform`, `tizen-tv-sdk-install`
  and `tizen-update-package` fetched the repository's package list (and the IoT extension
  catalog) with no timeout. The `.sh` scripts now pass `curl --connect-timeout 180`, and the
  `.ps1` scripts pass `Invoke-WebRequest -TimeoutSec 180`, which Windows PowerShell 5.1 applies
  until the server starts to answer (it had no limit before). Neither limits how long the
  download itself takes, so a slow connection that keeps receiving data is not cut off. A
  server that stops sending in the middle of a download is not covered yet.

- **`list-templates` lists the SDK templates once on its first run, too.** A run that synced
  the plugin's custom native templates into the SDK listed `tz list templates` twice: once to
  pick the profile and again after the sync. The sync now runs first, for the profile pinned
  with `TIZEN_TZ_PROFILE` or the highest installed `platforms/tizen-X.Y`, and the listing
  follows it. A second listing is left only for an SDK whose listing names another profile
  than that directory and whose sync then adds a template.

- **The gdb and .NET debug scripts and `dlog-analyzer` wait less.** The attach modes of
  `tizen-gdb-debug` and `tizen-dotnet-debug` slept 2 seconds before a PID poll that already
  checks every second; the sleep is gone. `dlog-analyzer`'s app launch waited 3 seconds and
  then 2 more for the PID; it now checks every second, for up to the same 5 seconds.

- **The `llvm-symbolizer was not found` warning of `tizen-sanitizer` points at a package that
  exists.** It told users to install a `tizen-sanitizer` on-demand package, which the SDK does
  not ship. The warning, the skill and agent docs, the skills reference and the sanitizer
  guide now point at the SDK's `tools/user-demand/symbolizer_<version>_<arch>.tar.gz`
  (`armel` for armv7l, `i386` for i586/i686, `x86_64`; there is no aarch64 build), extracted
  on the host and pushed to `/usr/bin` on the device. That procedure is marked as not yet
  verified on a real device (`common/lib/core/sanitizer.js`, `common/agents/tizen-sanitizer.md`,
  `common/skills/tizen-sanitizer/SKILL.md`, `docs/SKILLS_REFERENCE*.md`,
  `docs/debug/scenario-sanitizer-walkthrough*.md`).

- **The Platform GBS guide no longer tells you to use DALi `Stage`.** Its "Stage Header
  Inclusion" section called `#include <dali/devel-api/common/stage.h>` required, which led
  agents to write new code against the deprecated `Stage` class. The section now shows
  `application.GetWindow()`, as the `dali-demo` template already does. The
  "'Stage' was not declared" troubleshooting entry now says to port to `Window` instead of
  adding the devel-api header (`docs/platform-gbs-build.en.md`, `docs/platform-gbs-build.md`).

## [1.12.0] — 2026-12-07

### Added

- **`tizen-sanitizer` skill and agent — ASan/LSan memory-error profiling for native apps.**
  New `common/lib/core/sanitizer.js` engine and `common/lib/cli/sanitizer-cli.js` runner with
  `start` / `stop` / `analyze` actions: hard preconditions (native project, Debug build,
  compiler `gcc`/`llvm` with the platform rule gcc ≥ 10.0 / llvm ≤ 9.0), temporary sanitizer
  flag injection into `tizen_native_project.yaml` `cflags`/`ldflags` (inject → build →
  install → revert), with stale-run recovery — the pre-injection content is kept in a
  `0o600` marker file in the per-user `~/.tizen-sdk-skills/sanitizer/` state dir (never
  the project, where a leftover marker holding a YAML copy could be committed, and
  never the shared temp dir) before the flags are written, and the next `start` restores
  it first (only while the YAML is still that content plus this module's own sanitizer
  flags; a marker that no longer matches is discarded with a warning that the
  interrupted run may have left sanitizer flags to review), so a run that dies mid-build
  never leaves the flags behind, instrumented launch via `sdb launch_app <pkgId> "__AUL_SDK__ ASAN
ASAN_OPTIONS=…"`, device-side report collation into `reportASAN.txt` (per-PID GCC logs),
  `sdb pull` into the project, device cleanup + package uninstall, and on-device-format
  report parsing (errors, titles, subtitles, stack frames, user-code `file:line:column`
  locations) returned in the Standard JSON Envelope — the parsed structure replaces the VS
  Code extension's sanitizer webview; there is no server/client layer
  (`common/skills/tizen-sanitizer/SKILL.md`, `common/agents/tizen-sanitizer.md`,
  `common/lib/tests/sanitizer.test.js`).

- **Skill titles (H1) added to all `tizen-sdk-skills` SKILL.md files.** The 28 skill
  documents under `common/skills/` that started directly with the subagent/runner
  instructions now begin with a single H1 title as their first content heading, matching
  the docs convention (one H1 per hand-written document) and reusing the titles already
  used by the `tizen-cli/` copies (e.g. `# Build Tizen Project`, `# Tizen Create Emulator`,
  `# Tizen Handoff Notes`); `tizen-gtest`, `tizen-guide` and `tizen-handoff` get new
  matching titles (`common/skills/*/SKILL.md`).

- **`tizen-gtest` docs: how to review the gtest results.** The `tizen-gtest` skill/agent
  docs now explain that the test items are simply the `TEST(Suite, Name)` /
  `TEST_F(Fixture, Name)` declarations in `src/*_test.cpp` (the framework discovers and
  registers them automatically), annotate the agent's result output line by line
  (`[ RUN      ]` start, `[       OK ]` pass, `file:line: Failure` with the
  actual/expected values), and give a review order: read the `[  PASSED  ]` /
  `[  FAILED  ]` tail first, pair every `[ RUN      ]` with its verdict (a `[ RUN      ]`
  without one means the item crashed the process), open each failure's `file:line` as the
  fix site, and rerun only the failures with `--gtest_filter=Suite.Test` appended to the
  run command (`common/skills/tizen-gtest/SKILL.md`, `common/agents/tizen-gtest.md`,
  `docs/SKILLS_REFERENCE.en.md`, `docs/SKILLS_REFERENCE.md`).

- **`tizen-build-project` preflights the Apple Silicon toolchain defect and reports
  `toolchain_host_libs_missing`.** On an ARM Mac the Tizen SDK's Intel `gcc-14.2`
  toolchains are `x86_64` Mach-O binaries whose load commands hard-code Intel-Homebrew
  paths (`/usr/local/opt/isl/lib/libisl.23.dylib`, `/usr/local/opt/zstd/lib/libzstd.1.dylib`);
  those paths do not exist on Apple Silicon, so dyld kills `cc1` at launch and `tz build`
  only surfaces `internal compiler error: Abort trap: 6` on the first `.o` — which read as
  a broken project and sent agents into long retry/diagnosis loops. Before compiling a
  Native project on macOS the runner now compiles a trivial `.c` with the SDK's own `gcc`;
  on the dyld/ICE signature it aborts with the new `toolchain_host_libs_missing` category
  (`TIZEN_SDK_BUILD_E003`) instead of a generic `build_failed`. A build log already carrying
  that signature is classified the same way. `errors[0].message` is self-contained (cause,
  the one-command dyld confirmation, the sudo and no-sudo fixes, and the note that
  `DYLD_FALLBACK_LIBRARY_PATH` is stripped by the hardened-runtime `tz`/`ninja`), and
  `suggested_fix.command` carries the confirm command. Platform (GBS) and Web/DotNET builds
  skip the probe; non-macOS hosts are unaffected (`common/lib/core/project.js`).

### Fixed

- **`build-project --arch` now builds Native `.tpk` projects for that architecture.** It
  used to select only the GBS target of Platform projects: `--arch armv7l` on a Native
  project still produced an x86_64 `.tpk` (tizen-cli always passed its `x86_64` default, so
  the "ignored" warning never appeared). `tz build` has no arch flag, so the build scripts
  now write `--arch` into `tizen_native_project.yaml` with `tz set -A` (`armv7l` → `arm`,
  `i586` → `x86`) and read it back, because `tz set` exits 0 for a value it does not know.
  A build that then fails, such as `i586` on tizen-10.0 with no x86 rootstrap, puts the
  previous `arch:` back. The value stays for later builds and the envelope warns about it.
  `--arch` reaches the scripts only when it is given (Windows gets `-Arch`): Platform
  builds still default to `x86_64`, Native builds without it keep the yaml's arch, and
  tizen-cli no longer passes a default. DotNET/WebApp/RPK still ignore it, with a warning
  (`common/scripts/tizen-build-project/tizen-build-project.{sh,ps1}`,
  `common/lib/core/project.js`, `tizen-cli/src/command-specs/project.ts`, build-project
  skill/agent docs, `common/lib/tests/build-project-arch.test.js`).

- **`list-templates` runs `tz list templates` once instead of up to seven times.** The
  `tizen-create-project` script ran `tz list templates` (several seconds each) separately
  for the profile, every type, the TV profile, the TV list and the `PROFILES=` line, so a
  plain `list-templates` took about 50 s on Windows and overran the 30 s test-case
  timeout. Both scripts now keep one listing per run and list again only when the
  custom-template sync actually copied or registered a template; the output is unchanged.
  On a Windows PC the script went from 51 s to 21 s and both `list-templates` CLI TCs pass
  (about 24 s). Their `timeout_sec` is raised to 60 for slow PCs and the first run after an
  install, which still lists twice
  (`common/scripts/tizen-create-project/create-project-app.ps1`,
  `common/scripts/tizen-create-project/create-project-app.sh`,
  `tests/tc/project/list-templates.happy.yaml`, `tests/tc/project/list-templates.by-type.yaml`).

## [1.11.0] — 2026-11-27

### Fixed

- **`TIZEN_SDK_PATH` now follows `~/.tizen.sdk.path.config`.** Runners read
  the SDK path from the config file only, so a `TIZEN_SDK_PATH` left by an
  earlier install kept pointing shells (and a hand-typed `sdb`) at another
  SDK, and every runner printed "Ignoring TIZEN_SDK_PATH=…". `sdk-init` and
  the install flows now sync the persistent value, also when the config
  already holds the path (`common/lib/core/sdk-env.js`). On Windows that is
  the user `TIZEN_SDK_PATH` and the previous SDK's `bin` / `tools` /
  `tools\tizen-core` entries in the user `Path`. The `Path` is read and
  written unexpanded with its registry value kind kept, so `%VAR%` entries
  survive, and it is read as Base64 so non-ASCII entries are not garbled by
  the console code page. On Linux/macOS it is the value of an existing
  `export TIZEN_SDK_PATH=…` in `~/.zshrc`, `~/.bashrc`, `~/.bash_profile` or
  `~/.profile`; the rest of the line is kept. The result lists the changes in
  `env_updated` and adds an `env_note` to open a new terminal. The SDK
  installers do the same: `tizen-sdk-install.sh` rewrites a stale profile
  export instead of skipping it, and `tizen-sdk-install.ps1` replaces the
  previous SDK's user `Path` entries instead of only appending. The TC runner
  (`tests/runner.mjs`) sets `TIZEN_SDK_ENV_SYNC=0`, so an `sdk-init` TC such as
  `sdk-init.explicit-path` (`--sdk-path /tmp`) no longer repoints the real
  user environment.

- **`tizen-ecp` battery commands no longer fail with "Not supported
  commands."** The runner assumed an ecp-cli grammar (`battery set <n>`) that
  no current platform build ships; the real battery grammar is
  `battery level <n>`, `battery charger on|off`, `battery status`. The
  battery intent now maps natural-language phrasing to that grammar
  ("set the battery level to 50" → `battery level 50`, "battery 75" →
  `battery level 75`, "turn the battery charger off" → `battery charger off`)
  before filler-word stripping runs, so the word "level" is no longer dropped
  from battery phrases. `"help <device>"` also
  keeps the device token so ecp-cli prints that device's commands
  (`help battery`), which it silently dropped before.

- **`tizen-sdk --doctor` no longer prints a Node.js `DEP0190`
  DeprecationWarning to stderr.** The command check in
  `tizen-cli/src/doctor.ts` passed an argument array together with
  `shell: true`; it now runs `sh -c 'command -v "$1"'` and passes the command
  name as `$1`.

### Added

- **`tizen-gtest` skill/agent — native Google Test.** Creates, builds,
  installs and runs gtest tests for a native Tizen app
  (`project_type: test_runner`) through the existing runners:
  `project-manager-cli.js` `create --type native --template gtest`,
  `build --build-type Test` and `install --run`, then captures the installed
  binary's gtest stdout through the `sdb-helper` runner (`root on` → run →
  `root off`). A test_runner app exiting right after launch is expected, not a
  crash — the skill says so where the install envelope's warning would
  otherwise mislead. New `common/skills/tizen-gtest/SKILL.md` and
  `common/agents/tizen-gtest.md`; no new runner or CLI command. Count updates
  across `README*.md`, `llms.txt` and `docs/` (33 skills / 27 agents).

- **`tizen-guide` skill — documentation guide.** Answers questions about how
  to use the tizen-agent-skills plugins and points to the right guide, using
  only the documents indexed by the repository-root `llms.txt` (read from
  raw GitHub `main`; a local clone only when offline) and citing each document used.
  Plugins added later are covered once their documents are in `llms.txt`. No
  runner and no `tizen-cli` command; requests to run something still go to the
  matching `tizen-*` skill.

- **`tizen-ecp` skill / agent — Emulator Control Panel (ecp-cli)**. Runs ONE
  Emulator Control Panel request against a **running** emulator via the new
  `ecp-cli.js` runner (`common/lib/cli/`, core in `common/lib/core/ecp.js`):
  `ecp-cli --version <V> --profile <P> help` lists the devices a platform
  version supports, `help` lists the command surface, and device commands such
  as `battery` run through `ecp-cli [--target <vm|serial>] …` with intent
  matching on the natural-language request (`--request`, plus optional
  `--target` / `--version` / `--profile`). At least one emulator must be
  running — with none up the runner returns a `TIZEN_SDK_ECP_E004`
  `device_not_found` envelope pointing at `tizen-launch-emulator`. New
  `tizen-sdk ecp` command in the standalone CLI (tizen-cli), a PreToolUse hook
  rule that denies hand-typed raw `ecp-cli` calls (Rule 21), and a
  `tizen-ecp` mirror skill for tizen-cli.

- **`--default` creation — the SDK's own default emulator VM, by its canonical
  dotted name.** `emulator-manager-cli.js create --default --platform <image>`
  (plus `tizen-sdk create-emulator --default` / `tizen-sdk emulator-manager
--default` in the standalone CLI and a `-DefaultName`/`-D` flag in
  `tizen-emulator-manager.{ps1,sh}`) drives em-cli's own default-VM mode
  (`em-cli create -d`): em-cli takes the literal name `default-<platform>`,
  rewrites it into the SDK's canonical default VM name —
  `tizen-10.0-x86_64` → `T-10.0-x86_64`, `tv-samsung-10.0-x86_64` →
  `T-samsung-10.0-x86_64` — and skips its `A-Za-z0-9-_` VM-name character check
  while doing it. The dotted default names the native Emulator Manager and the
  Tizen VS Code extension create are therefore reachable through the runner,
  where a plain `create --vm-name T-10.0-x86_64` is rejected by that check.
  `--default` requires `--platform`, applies the platform's default template
  (1080), and refuses `--vm-name`, `--size`, `--template` and
  `--raw-image-path`, and a `tv-samsung-*` platform without `--profile tv`.
  New: `tizen-download-emulator-package` and `tizen-tv-sdk-install` now end
  with a post-install step that creates the installed platform's default VM
  through this mode when it is missing. Only the target version's images
  count (other platforms already on disk are left alone); platforms that ship
  several architectures (tizen 9.0 has `x86` and `x86_64`) get one default VM
  per image (`tizen-9.0-x86` → `T-9.0-x86` too). The target version comes from
  the new `result.platform_version` of `download-emulator-package` (the
  requested version, else the newest one its marker records).

## [1.10.0] — 2026-11-20

### Added

- **`device-manager --action list` (`device-manager-cli.js list`)**. Lists every
  device `sdb devices` reports — serial, state (`device` / `offline` / `locked` /
  `unauthorized`, or another sdb state such as `no permissions`; a line it does
  not recognise becomes a warning) and type (`emulator` / `usb` / `remote`), with `device_count`
  and `online_count` — without waiting or running the device script. Zero
  devices is a success envelope with a warning, not `device_not_found`. The
  default `start` action still returns a single device; the command description
  and both `tizen-device-manager` SKILL.md files now say which action does what.
- **`tizen-sdk` CLI install from a release zip (`common/setup/setup-tizen-sdk.sh`
  / `.ps1` / `.bat`)**. Installs the built tizen-cli plugin without cloning or
  building: it resolves the `tizen-sdk-v<version>.zip` asset of a
  tizen-agent-skills release (latest by default, `--release <tag>` to pin one;
  the asset version is the plugin's own, so the release pages are parsed
  instead of the rate-limited GitHub API), installs the `dist/` bundle into
  `~/.tizen-sdk-cli` with a `tizen-sdk` shim (`bin/` on PATH), verifies with
  `--capabilities`, and deletes the download when the install succeeds.
  `--dir` picks another install directory, `--tizen-cli` also registers the
  plugin with a `tizen-cli` host via `tizen-cli plugin install`, `--keep`
  retains the zip. Only Node.js 22+ is required — the zip is the esbuild
  bundle.

- **No-clone setup (`common/setup/setup-remote.sh` / `.ps1` / `.bat`)**. Installs
  the plugin without cloning the repository: it downloads the
  tizen-agent-skills source zip from GitHub (`--ref` picks a branch or a
  release tag, default `main`), runs the regular setup scripts from the
  extracted copy, and deletes the download (zip and extracted tree) when the
  setup succeeds — a failed setup or `--keep` retains it for debugging.
  `--harness <name>` installs one host instead of all four;
  `--skip-validation` and `--no-restart` are forwarded. Self-contained, so it
  can run straight from the download
  (`bash <(curl -fsSL <raw-url>)`); on Windows use the `.bat`/`.ps1` twin.
- **`--path <dir>` on the SDK install runner** (`sdk-install-cli.js`, alias
  `-Path`) and on `tizen-cli tizen-sdk sdk-install`. The pre-check checks
  `<dir>` instead of the path from `~/.tizen.sdk.path.config` (default
  `~/tizen-sdk`) and passes it to the installer as `--path` / `-Path`; a
  leading `~` is expanded. It is also forwarded when `--repo-url` is given, and
  the re-run hint in the envelope repeats it so the verification checks the
  same directory. `--path` without a value fails with `invalid_parameters`.

- **`--full` flag on the dlog-analyzer runner** (`dlog-analyzer-cli.js` and the
  `tizen-cli` command spec). The analyzer's token budget caps text output to
  protect an agent's context window; `--full` is the explicit opt-out when a
  client needs the complete logs or report: `error-analyze`, `app-log`,
  `search`, `investigate` and `kernel analyze` accept it and forward it to the
  native binary (TizenDLogAnalyzer PR #226; requires the shipped binary that
  carries the flag). On `search` it also ignores `--max-matches`. The skill
  documents the usage policy: budgeted by default, `--full` only when the user
  explicitly asks for the complete, untruncated output or wants what
  `... N more omitted` cut. File mode is covered on the same terms:
  `error-analyze --file`, `app-log --file` and `kernel analyze --file` forward
  it too (`app-log --file` dropped the flag until now). The argv builders
  behind every budgeted command are exported (`buildErrorAnalyzeArgs`,
  `buildErrorAnalyzeFileArgs`, `buildAppLogArgs`, `buildAppLogFileArgs`,
  `buildInvestigateArgs`, `buildKernelAnalyzeArgs`,
  `buildKernelAnalyzeFileArgs`) and unit-tested, so a forwarding line deleted
  in the runner fails the suite instead of passing silently. The builders omit
  the flags `--full` overrides — `--max-lines`/`--max-chars` (and
  `--max-matches` on `search`), `--budget`/`--budget-tokens` on `investigate` —
  from the argv rather than relying on the binary to ignore them.

- **Handoff notes — Claude Code, Codex CLI and Cline can continue each other's Tizen work.**
  A new `tizen-handoff` skill and `common/lib/cli/handoff-cli.js` runner (`show`, `init`) read
  and create a per-project folder of plain markdown notes. There is nothing to set up: every
  runner call that matters — project create / import / delete and builds, installs, emulator
  and device actions, file transfer, screenshots, remote devices, log collection and
  debugging, SDK / platform / package installs and certificate changes — is appended
  automatically by `applyHandoff()` in `common/lib/cli/cli-runner.js`, which every skill's
  runner already passes through. Read-only calls (list, check, status) are skipped so the
  entries that matter stay visible. The notes live **outside** the project, in
  `~/.tizen-sdk-skills/handoff/<project>-<id>/` keyed by the project's real path, so a Tizen
  web project never packages them into its `.wgt`, git never sees them, and two agents that
  spell the path differently still land on one folder. `STATE.md` and `DECISIONS.md` are
  written by agents (intent); `LOG.md`, `BUILDS.md`, `DEVICES.md`, `DEBUG.md` and
  `ENVIRONMENT.md` are runner-written and append-only. When the previous entry for a project
  came from a different agent, the envelope carries one extra warning starting
  "Handoff notes:" naming the folder to read first. Certificate commands record the action and
  status only — never result data — and a runner whose output is not masked is never recorded,
  so no secret reaches the notes. Recording can never break a runner: every write is wrapped
  and a failure to write is swallowed, leaving the envelope and exit code untouched.
  `TIZEN_HANDOFF=0` turns recording off, `TIZEN_HANDOFF=existing` records only where the
  folder already exists, `TIZEN_HANDOFF_HOME` moves the parent folder, and append-only files
  over 128 KB rotate into `archive/`. The guard hooks gain a matching rule
  (`common/hooks/`, `cline/hooks/`) telling agents to catch up before they act and hand over
  when they stop.

### Changed

- **The SDK install pre-check measures free space on the install drive**
  (`sdk-install-cli.js`, `sdk-install-custom-repo-cli.js`): the nearest existing
  directory of the SDK path instead of the home directory, so a configured or
  `--path` target on another drive is checked against the right disk.

- **Bundled `tizen-dlog-analyzer` binaries updated to 0.3.0 and the macOS binary is now picked
  per CPU architecture.** All four PyInstaller one-file bundles were rebuilt and
  `NOTICE.md` refreshed with the new sizes and SHA-256 hashes (Linux verified with
  `--version`: `Tizen DLog Analyzer v0.3.0`). `common/tools/tizen-dlog-analyzer/macos/`
  ships one bundle per arch (`x86_64/tizen-dlog-analyzer` for Intel Macs,
  `arm64/tizen-dlog-analyzer` for Apple Silicon), and `resolveBinary()` in
  `common/lib/core/dlog-analyzer.js` selects the directory from `process.arch`, falling
  back to the other macOS build (Rosetta) when the native one is absent. The flat
  pre-arch-split path (`macos/tizen-dlog-analyzer`) stays as a last candidate, so plugin
  caches installed by older plugin versions still resolve. The rebuilt macOS x86_64 bundle
  is not bit-identical to the previous 0.2.9a0 build, so verify copies of any
  of the four bundles against the hashes in `NOTICE.md`. When the native arch
  bundle is missing, the other macOS build is picked (Rosetta) and every
  envelope the binary produces carries a warning naming the fallback so a
  partial install is visible.

### Fixed

- **Every device command reads `sdb devices` with the same rules as
  `device-manager list`.** `parseDevices` (used to pick a target device by
  screenshot, install, sdb-helper, remote-device and samsung-duid) accepted any
  line whose second word was a state, so a message such as
  `target device not found` could be taken for a device named `target`, and it
  dropped devices in states like `no permissions`. It now uses the shared
  `parseDeviceTable` in `common/lib/core/sdb.js`: a device row follows the
  `List of devices attached` header, has a column gap (sdb pads each column and
  ends it with a tab) and a known state. `device-manager list` and the target
  pick therefore see the same devices.
  The target pick also never picks a serial that is not shell-safe (it names the
  skipped serial as `invalid_parameters`), reports an sdb `error:` line as
  `io_error` instead of "no device", and names rows it did not recognise; the
  remote-device `list` result adds `online_count`; and samsung-duid returns the
  device name instead of the state.

## [1.9.0] — 2026-11-16

### Added

- **`common/setup/setup-all.sh` (`.ps1`, `.bat`) installs every harness in one run.** It
  runs `common/setup/setup.sh` for Claude Code, Cline, Codex CLI and Gemini CLI in turn
  with the same options (`--repo`, `--skip-validation`, `--no-restart`). A failed harness
  does not stop the others; a summary lists each result and names the failed harnesses, and
  the exit code is 1 if any failed.

### Fixed

- **Gemini CLI loads every converted agent again.** Gemini parses agent frontmatter as strict
  YAML, so a description containing `": "` (for example ``"목록": `list-vm` ``) was read as a
  mapping and the agent failed to load. `agent-convert.js` now writes `name` and `description`
  as YAML single-quoted strings. A source value that is one complete quoted scalar is unquoted
  when read and escaped again for each format, so neither Gemini YAML nor Codex TOML passes
  source quotes through or wraps them twice; a value that only starts and ends with a quote
  (`'list' or 'run'`) is escaped like any other text. A double-quoted value with an escape YAML
  rejects (`"C:\Tizen"`) and a missing or empty `name` / `description` are now errors for both
  formats, naming the file.
- **Cline lists the `tizen-device-manager` skill again.** Skills are copied to every host as
  written, and the same `": "` in that skill's description made its `SKILL.md` frontmatter
  invalid YAML. Cline dropped the skill without printing any error. The description in
  `skills/tizen-device-manager/SKILL.md` and `agents/tizen-device-manager.md` is now
  single-quoted, and a new test (`frontmatter-yaml.test.js`) fails when any skill or agent
  frontmatter is not strict YAML.
- **Gemini CLI no longer blocks the Bash runner lookup as "Command injection detected".**
  Gemini CLI refuses any shell command that contains `$(…)`, a backtick or `<(…)` outside
  single quotes, and every skill's and agent's Bash block found its runner with
  `CLI=$(ls … | sort -V | tail -1)`. The lookup is now one line of shell builtins (a glob
  `for` loop, `case` and `[ ]`) generated by `scripts/rewrite-runner-snippets.js`, with the
  same order as before: this harness's own cache first, then `~/.claude`, `~/.cline`,
  `~/.codex`, `~/.gemini`. It compares `X.Y.Z` cache directories numerically, so `1.10.0`
  beats `1.9.0`, skips directories that are not `X.Y.Z`, turns off zsh's `nomatch` so a
  missing cache is not an error, and leaves `$CLI` empty with exit status 0 when nothing is
  installed. The `tizen-dlog-analyzer` report-template lookup and the backticks inside Bash
  comments were rewritten the same way. The PowerShell and cmd.exe blocks are unchanged.
  `plugin-cache.test.js` now checks every Bash lookup against Gemini's rule and runs the
  generated line in bash, dash and (when installed) zsh against fake caches.
- **Installing both the Codex and Gemini setups no longer makes Gemini CLI warn about
  duplicate skills.** Gemini CLI reads skills from `~/.gemini/skills` and `~/.agents/skills`,
  and the Codex setup installs to `~/.agents/skills`, so every skill was found twice and
  Gemini printed `Skill conflict detected: … is overriding the same skill from …` for each.
  The `~/.agents/skills` copy won, so an older Codex install also hid a newer Gemini one.
  `gemini/setup/setup.sh` and `setup.ps1` now install the skills to `~/.agents/skills` too,
  and remove this plugin's skill folders from `~/.gemini/skills`; other folders there are
  kept. Gemini CLI older than 0.28.0 does not read `~/.agents/skills`, so for those the
  setup keeps installing to `~/.gemini/skills`; when the version cannot be read, the old
  copies there are kept. The two hosts now share one copy without tracking each other:
  HARNESS_SETUP explains the removal steps, and re-running a host's setup restores its
  skills.

## [1.8.0] — 2026-11-14

### Added

- **TV emulator launch on Apple Silicon Macs.** em-cli cannot boot a TV (`tv-samsung`) VM on an
  ARM Mac: it requires HAXM for image version 3.0 and later, and HAXM is Intel-only.
  `tizen-launch-emulator` now documents a launch path that works there: the platform's
  emulator-v2 QEMU 9.x with VirGL, started directly with `--conf`. It covers rebasing the disk
  on the v2 base image, generating the launch conf from the new
  `scripts/tizen-emulator-manager/vm-launch-tv-v2.conf.template` (`-cpu max` is required), and
  clearing Gatekeeper with the user's consent. `tizen-create-emulator` points to it. Verified for Tizen
  10.0 on an M2 MacBook Pro.
- **The runner now boots a TV VM on Apple Silicon Macs by itself.** `emulator-manager-cli.js
launch` (and `create --launch`) for a `tv-samsung` VM on macOS arm64 takes the emulator-v2 path
  in `tizen-emulator-manager.sh`: it rebases the disk, writes `vm_launch-v2.conf` with the VM's
  own resolution, skin and RAM (the template alone always booted at 1920x1080), restores the
  execute bit on the v2 binaries, starts emulator-v2 and waits for sdb as usual. The envelope
  reports `launch_method: "emulator-v2"`. Agents no longer type `qemu-img` / `sed` / `nohup` over
  the VM folder, which the Bash hook (Rule 20) denies. Recreating an existing VM's disk and
  clearing macOS's quarantine need the user's consent: without it the runner changes nothing and
  returns `user_input_required` with the command to re-run with the new `--rebase-disk` /
  `--clear-quarantine` flags (`create --launch` returns `status: created_launch_needs_consent`
  instead of a boot timeout). A launch never starts a second emulator-v2 on a VM whose
  emulator-v2 is still booting: it waits for that one (`launch_method: "none"`) and records its
  PID. When emulator-v2 cannot be used, `create --launch` keeps the VM, does not start it and
  returns `status: created_launch_blocked` with the reason. A failed write of the v2 files is
  one such reason (`TV_V2_UNAVAILABLE=prepare_failed`), never a boot timeout. When an
  emulator-v2 of an earlier VM of the same name is still running, `create` still prepares the
  new VM. If emulator-v2 is otherwise usable, `create --launch` stops with `still_running`;
  in every other case `create` (with or without `--launch`) warns to stop that emulator first
  (`TV_V2_LEFTOVER_RUNNING`), because a later launch would wait for it as if it were the new
  VM's. A disk that `qemu-img` cannot read is never treated as "needs rebase": the
  runner returns `user_input_required` (`disk_info_failed`, reported before any other consent),
  and only `--rebase-disk`, or `create` for its own new VM, recreates it. Every retry command
  keeps the consent flags already given and a non-default `--timeout`, so a second consent
  never drops the first. A v2 failure after `create --launch` says the VM was created and to
  relaunch it. `TIZEN_TV_V2_LAUNCH=off` keeps em-cli. macOS-only, so
  `tizen-emulator-manager.ps1` is unchanged.

- **`remote-device scan --connected-only` / `--saved-only` probe only your own devices.**
  A plain `scan` sweeps every address of each local /24 subnet and reports every
  developer-mode Tizen device on it, the neighbours' included. `--connected-only` probes only
  the remote devices `sdb devices` lists as `device`, and `--saved-only` only the bookmarked
  list (`remote_device_scan.list`, so it needs the SDK path); together they probe both. Each
  host is probed on its own port (a non-default `--port` is ignored with a warning), no other
  address is touched, and `result` reports `only`, `hosts_probed` and bookmark `name`s.
  `--connected-only` alone fails with `sdk_path_not_set` when sdb is unavailable instead of
  reporting no devices. `tizen-cli` gains the same two flags.

### Changed

- **Pre-check installer hand-offs report `status: "needs_action"`.** When a pre-check passes and
  only the installer still has to run (SDK, TV SDK, custom repository, emulator, platform, mobile
  platform and rootstrap), the envelope used to say `failure` with `execution_error`. It now says
  `needs_action` with the new `install_required` category (`TIZEN_SDK_PRECHECK_E001`). The
  `errors[]` and `suggested_fix` shape is unchanged, and the exit code is still `1`. The skill
  and agent docs say to run `suggested_fix.command` on `needs_action`.
- **A Platform build without GBS reports `gbs_not_found`.** When neither a tizen-cli GBS plugin
  nor `gbs` is on PATH, `tizen-build-project.sh` now exits 6 instead of 1, and the runner reports
  the new `gbs_not_found` category (`TIZEN_SDK_BUILD_E002`) instead of a generic `build_failed`.
  `suggested_fix.command` adds the Tizen tools apt repository and installs `gbs`, so the guidance
  no longer sits only in the saved build log. The script's guidance and the troubleshooting
  section of `docs/platform-gbs-build.md` now name that repository (over HTTPS) instead of the
  Tizen Studio install page or a bare `apt-get install gbs`, and no longer suggest checking for a
  tizen-cli GBS plugin.
- **A failed or short-lived app launch points to `tizen-dlog-analyzer`.** When `install-app --run`
  cannot launch the app, or the app exits right after starting (`app_running: false`), the
  envelope `warnings` now carry a line naming `tizen-dlog-analyzer` and its startup flow
  (`start start-monitoring` → `app-launch <app-id>` → reproduce → `stop` → `check`; an `.rpm`,
  which has no app id, is relaunched with `install-app --run` instead). A failed
  `sdb-helper` `launch` adds the same line to its error message. The install-app and sdb-helper
  skills and agents tell the agent to offer the log analysis unasked in those cases, and the
  READMEs and quick guides gain a "when an app does not start or crashes" entry with example
  requests.
- **`list-templates` no longer lists the native `BasicUI` template.** The runner leaves it out of
  `result.templates.native`, so agents no longer offer it. It can still be created by name
  (`create-project --type native --template BasicUI`), and the plugin keeps syncing it into the SDK.
  If `BasicUI` is the only native template, `--type native` fails with `template_not_found` that
  names it and says to create it by name, instead of blaming the platform package. The
  create-project skills and agent say to offer only the listed templates.

### Fixed

- **A GBS build with a custom `buildroot` no longer fails with "Package file not found".**
  The RPM lookup after `gbs build` searched only `~/GBS-ROOT`, so a `buildroot` set in
  `~/.gbs.conf` made a successful build look failed. `tizen-build-project.sh` and
  `buildProject()` now search the local repo `gbs build` prints
  (`generated RPM packages can be found from local repo:`), then the build root resolved
  the way gbs resolves it (`TIZEN_BUILD_ROOT`, the current profile's `buildroot`,
  `[general] buildroot`, with `${profile}` / `${tmpdir}` expanded, project `.gbs.conf`
  ahead of `~/.gbs.conf` and `/etc/gbs.conf`), and only then `~/GBS-ROOT`. Source RPMs
  (`*.src.rpm`) are not reported as build artifacts.
- **Platform projects whose `CMakeLists.txt` is not at the root are detected.** A project with
  `packaging/*.spec` and a `CMakeLists.txt` up to three levels down — DALi demo keeps it in
  `build/tizen/CMakeLists.txt` — was rejected as "Not a valid Tizen project". `isPlatformProject()`
  and `has_project_config()` / `detect_project_type()` now accept it.
- **TV emulator create on Apple Silicon Macs no longer fails.** `tizen-emulator-manager.sh`
  re-runs itself with a bash 4+ (`require_bash4`), and on a Mac with Intel Homebrew that is
  `/usr/local/bin/bash` under Rosetta, where `uname -m` says `x86_64`. The emulator-v2 gate then
  picked em-cli, which fails with `TIZEN_SDK_EMULATOR_E003` (HAXM). The gate now also reads
  `sysctl hw.optional.arm64`. `create --launch` also crashed with `SDB: unbound variable`
  when em-cli refused the launch, and snapshotted the connected serials only after the launch,
  so a VM that connected quickly was never seen as new; both are fixed.
- **`tizen-tv-sdk-install-from-zip` detects the TV version from current bundles again.** It read
  the version from the field after the last `_` of each inner ZIP name, but names are
  `<name>_<version>_<os>-<bits>` (`TV-SAMSUNG-Public_10.0.0_macos-64.zip`), so it read
  `macos-64`, found no version and stopped asking for `--tv-version`. Both installers (`.sh`
  and `.ps1`) now read the field after the package name.
- **TV emulator binaries keep their execute bit after a ZIP install (Linux / macOS).**
  `tv-samsung-emulator-qemu-x86-v2_9.3.4.7_macos-64.zip` stores `emulator-v2/bin/emulator-x86_64`
  and `emulator-x86_64.bin` without the execute bit, so launching the TV emulator failed with
  `Permission denied`. The bash installer now sets `+x` on every ELF, Mach-O or `#!` file in a
  `bin/` folder of the installed TV platform and leaves data files alone. Windows has no execute
  bit, so the `.ps1` installer is unchanged here.
- **Installer scripts no longer stop with `declare: -A: invalid option` on macOS's bash 3.2**
  (issue #127). Seven scripts use associative arrays, which need bash 4 or newer
  (`tizen-platform-install`, `tizen-download-emulator-package`, `tizen-download-mobile-platform`,
  `tizen-tv-sdk-install`, `tizen-tv-sdk-install-from-zip`, `tizen-update-package` and
  `create-project-app`). They now call `require_bash4` (`lib/common.sh`) first. On bash 3.2 it
  re-runs the script with the first bash 4+ on `PATH` (MacPorts, Nix, …) or at a Homebrew path
  (`/opt/homebrew/bin/bash` or `/usr/local/bin/bash`), without changing `PATH`. If there is none,
  it exits before installing anything and says to run `brew install bash`.

- **Platform install records with a UTF-8 BOM are read correctly on macOS.** In a UTF-8
  locale BSD awk did not match the BOM bytes and left the BOM in place. The awk program now runs
  with `LC_ALL=C` and compares the first three bytes as a string.

- **`sdb-helper` hands Korean device-list requests and `sdb devices` to
  `tizen-device-manager`.** The `list-devices` intent matched English phrasings only, so
  "sdb로 디바이스 목록 보여줘" or "sdb devices" failed with `Could not match request`, and
  agents relayed that as "no device connected" while a Raspberry Pi 4 was attached. Asking
  for `tizen-device-manager` by name was the only way to see it.

- **`sdb-helper` classifies a multi-line request like its single-line form.**
  `matchIntent()` now matches against a copy of the request with whitespace collapsed, so
  "kill⏎the app org.x" is `kill` (still behind the confirmation gate) and "remove⏎forward
  tcp:9999" is `forward-remove` instead of `forward-add`. The runner still builds the sdb
  command from the original request.

## [1.7.0] — 2026-11-03

### Changed

- **Cline in a mode that cannot run commands (Ask or Plan) asks for Act mode** instead of
  handing the runner commands to the user (rule 12 of
  `cline/hooks/tizen-sdk-skills-guard.md`). Asked to install the SDK in Ask mode, Cline read
  the skill and printed the runner-lookup commands for the user to run; its copy dropped the
  `\` before `.cline` in `%USERPROFILE%\.cline`, so the cmd.exe line could not find the
  runner, and no envelope came back. It now says in one line that the task needs Act mode
  and ends the turn, and shows a SKILL.md block only when the user asks to run it, verbatim.

- **`sdk-install` / `sdk-install-custom-repo` result.packages and
  `platform-install --list` report the platforms the user installed**, read
  from `<sdk>/.platform-installed`, instead of every `platforms/tizen-X.Y`.
  The TV extension lays down `tv` / `tv-samsung` folders for 2.4 … 9.0 next
  to the one TV version it is for, so an SDK with TIZEN-10.0, TIZEN-11.0 and
  the 10.0 TV extension listed twelve "installed" versions; it now lists
  `Tizen SDK 10.0` (`tizen`, `tv-samsung`) and `Tizen SDK 11.0` (`tizen`).
  - Entries are named `Tizen SDK X.Y` (was `Tizen Platform X.Y`), and the
    `Tizen SDK Tools` entry, which only repeated a version label, is gone.
  - Every installer appends one block per install — `Target`,
    `Platform version`, `Profile`, `Installed by`, `Source`:
    `sdk-install` (the requested version, else the repository's newest),
    `platform-install`, `tv-sdk-install` (the version of its `X.Y-MANDATORY`
    dependency) and `tv-sdk-install-from-zip`. A block from before the
    `Profile` line counts as `tizen` (or `tv-samsung` for a `TV-…` target).
  - An SDK installed before this change keeps reporting what it has: the
    base install's platform (the newest version holding a non-TV payload)
    until a `sdk-install` record exists, and the TV version an older
    `.tv-sdk-installed` names. The installers turn both into records before
    they write their own: `sdk-install` records that base platform before it
    installs (so a later forced install of another version keeps it), and
    the TV installers record the marker's TV version before replacing it.
  - `create-project` / `list-templates --platform-version` still accept any
    version whose files are on disk, so a bundled older TV version stays
    usable there.
- **TV SDK ZIPs of different versions install side by side.**
  `tv-sdk-install-from-zip` used to stop at any `.tv-sdk-installed`, so a
  second ZIP (TV 9.0 after TV 10.0) needed `--force`. Both TV installers now
  skip only a TV version `.platform-installed` already records.
  - New `--tv-version <X.Y>` (`-TvVersion`) names the TV version the ZIP is
    for. The installer still reads it from the inner ZIP names; when the two
    disagree, or neither gives one, it stops before extracting anything. A
    ZIP that leaves no `tv-samsung` folder for that version is not recorded
    and the run fails.
  - The pre-check reports a ZIP as installed when `.platform-installed`
    records it (`Source:`) or records `--tv-version`, and result.packages
    carries the TV version instead of `"extension"`.
  - `--status` no longer reads a previous run's marker as this run's
    completion: the marker is removed when a new install starts.
  - The TV hints of `create-project` / `list-templates` add
    `--tv-version X.Y` and offer `--force` only for a TV version that is
    already recorded.

- **Node.js 22 or later is now required** (Node.js 20 reached end-of-life on
  2026-04-30). CI and releases run on Node 22 (`.nvmrc`) and `engines` is
  `>=22`. `check-node`, the `sdk-install` / `sdk-install-custom-repo`
  preflight and `tizen-sdk doctor` share one check
  (`common/lib/core/node-floor.js`):
  - v22+ passes.
  - v18–v21 still runs, with an upgrade warning (`doctor`: warn instead of OK).
    `sdk-install` / `sdk-install-custom-repo` now carry check-node's warnings
    (this one and the "node not on the PATH of spawned shells" one) into their
    result instead of dropping them.
  - Below v18 fails with the new `node_version_unsupported`
    (`TIZEN_SDK_ENV_E003`), so `sdk-install` stops there.
  - A pkg-compiled binary is not checked: its Node is embedded at build time
    and the user cannot change it.
- The Node.js install hint only ever carries a command that changes nothing
  but Node.js, only when the source of the running Node.js is known, and
  comes with the v18–v21 warning as well as with failures: the version
  manager's own command under nvm, nvm-windows, fnm or volta (recognised by
  their environment variables or standard layout); `winget` for the Windows
  installer in `C:\Program Files\nodejs` when nvm-windows is absent;
  `brew upgrade node` for Homebrew's `node` formula. Everything else —
  including a Linux system Node (the old `apt install nodejs npm` hint
  installed Node 18 on Ubuntu 24.04 and Debian 12) — gets no command, and
  `suggested_fix.guide_url` points to the nodejs.org download page. The
  `tizen-check-node` skill explains what replacing a distribution install
  involves, as a step for the user.
- The documented prerequisites, install guides, error messages and skill docs
  say 22+, and the `node_not_found` examples show its real code,
  `TIZEN_SDK_ENV_E001` (they said `TIZEN_SDK_CONFIG_E005`).
- Maintenance: the code passes ESLint 10's new recommended rules
  (`preserve-caught-error`, `no-useless-assignment`) ahead of the ESLint 10
  upgrade. Rethrown errors keep the original as `cause`, which is not
  enumerable and so not in JSON envelopes, but which `util.inspect` /
  `console.error` print. The certificate-password store therefore keeps a
  failed command's error without its argument list (`spawnargs`), which holds
  the password. No behaviour change.

### Fixed

- The bash readers of `.platform-installed` (`platform_records`, the
  base-platform migration and `tizen-tv-sdk-install.sh`'s already-installed
  check) took fields written before the first `Platform package installed
at` line for a record, while the JS and PowerShell readers ignored them:
  on such a file a bash installer could skip a version the report did not
  list. They now share one parser, `platform_record_blocks`, that sees the
  blocks `readPlatformRecords` sees; the PowerShell base-platform migration
  reads through `Get-PlatformRecords` too.

- `sdk-install --tizen-version 9.0` and `platform-install --platform-version
9.0` no longer answer "already installed" when `platforms/tizen-9.0` holds
  only the `tv` / `tv-samsung` folders the TV extension bundles: the
  installers' check (`isTizenPlatformInstalled`, `platform_installed`,
  `Test-PlatformInstalled`) leaves the TV profiles out.

- `sdk-install` / `sdk-install-custom-repo` no longer report every
  `platforms/` entry as one `Tizen Platforms (N)` package with a single
  version. The count included `common` and versions that hold no platform
  payload, and the version was only the newest installed one, so
  `Tizen Platforms (13) / installed / 11.0` read as thirteen installed 11.0
  platforms on an SDK where only 10.0 and 11.0 were complete.
  `result.packages` now has one `Tizen Platform X.Y` entry per version, with
  the same `status` as `platform-install --list` (`installed`, `incomplete`
  or `not_installed`) and its `profiles`. The skills also tell the agent to
  report those entries as they are and to answer a follow-up "which versions
  are installed?" with `platform-install --list`.
- `profiles` in `sdk-install` / `sdk-install-custom-repo` `result.packages`
  and in `platform-install --list` lists only the profiles that hold a
  platform payload. `common` and a `tizen` folder holding nothing but the
  template `samples` that `tizen-create-project` syncs are left out; before,
  a TV-only version looked installed for the `tizen` profile too.
- A platform or profile directory that is a symbolic link (or a Windows
  junction) — e.g. `platforms/tizen-10.0` or its `tizen` profile moved to
  another disk and linked back — counts as installed in `sdk-install`,
  `platform-install --list`, `create-project` and `list-templates`, as it
  already did in `tizen-platform-install.sh` / `.ps1`. The JS layer skipped
  such links, so the version read as `not_installed`, or was not listed at
  all, while the scripts reported it installed. In the other direction,
  `tizen-platform-install.sh` and `tizen-sdk-install.sh` now find a
  mixed-case `Tizen-X.Y` directory on a case-sensitive file system, as the
  JS layer and the PowerShell scripts already did.
- `sdk-install-custom-repo` without a version labels `Tizen SDK Tools` with
  the newest installed platform, as `sdk-install` does, instead of
  `"installed"`.
- The `sdk-install` reporting rules fit the one-to-two-line summary: the
  platforms go on one line grouped by status, with every version listed. The
  standalone `tizen-cli` skills (`tizen-platform-install`, `tizen-sdk-install`,
  `tizen-sdk-install-custom-repo`) now carry the same rules and the
  payload-`profiles` description. Versions are written out rather than as
  ranges, and `installed` versions without `tizen` are grouped and labelled
  by their profiles. The `sdk-install` examples in the reference docs and in
  `docs/sdk-install/` show the per-version list instead of the
  `Tizen SDK 10.0` fallback row or made-up `size_mb` rows, and the two
  `docs/sdk-install/` flow guides (EN/KO) describe the real flow — pre-check,
  background install, pre-check again — instead of a 3-minute inline
  `execSync` install.
- After the background install, the `sdk-install` / `sdk-install-custom-repo`
  pre-check message tells the agent to re-run it with the same version (and
  repository URL) but without `--force`, and the skill and agent texts say the
  same. The agents' re-run blocks used to drop the version (a bare
  `node "$CLI"`, or only the repository URL), which skipped the check that the requested platform went in
  (`platform_version_not_found`); `--force` would skip the already-installed
  check and return the installer command again. A re-run that now returns
  `platform_version_not_found` is reported with the `platform-install` fix
  instead of being treated as a failed install, and that error's message no
  longer suggests re-running with `--force` (a full reinstall, which would not
  add a version the repository does not offer). It also says that
  `platform-install` needs a version the repository offers, and the variant
  after an inline install no longer tells the agent to re-run the pre-check.

- Samsung certificate password store (`generate-samsung-author` and the
  commands that read its password back):
  - macOS: a warning from `security` on stderr no longer fails a store that
    exited 0; Apple's tool reports failure through its exit code.
  - A lookup that succeeds but yields an empty password now fails on every
    platform instead of returning it. (The TV SDK's `secret-tool` on Linux
    still fails on any stderr output: the SDK's helpers do not report failure
    through the exit code reliably.)
  - Passwords read back keep leading and trailing spaces.
  - Linux: non-ASCII characters from `secret-tool` stay intact when its
    output arrives in several chunks; before, a character split across chunks
    became U+FFFD.
  - Windows: a password read back from `wincrypt.exe` no longer ends in `\r`
    when the tool prints CRLF (or `\r\r\n`) and more than one line.
  - A password containing a NUL character is refused with a message that does
    not repeat it; before, the spawn error quoted it.

## [1.6.1] — 2026-10-26

### Added

- **One-page quick guide** (`quick-guide.md`, `quick-guide.ko.md`, linked from `README.md`,
  `README.ko.md` and `llms.txt`). Summarizes what the plugin does, the development flow with
  all 36 commands, setup per host, common problems and key locations, with two Mermaid
  diagrams, so a new user does not have to read the full README first.

### Changed

- **Updated bundled DLog Analyzer binaries to 0.2.9a0** (`common/tools/tizen-dlog-analyzer/`).
  The `tizen-dlog-analyzer` skill now ships the 0.2.9a0 Linux, Windows and macOS
  executables; `NOTICE.md` records their verified sizes, checksums and bundled component
  metadata. The release adds standalone release automation and Pyright checks, centralizes
  collection and storage defaults, and improves editor configuration. It also fixes project-wide
  type errors, development-tool imports and Ruff/test cleanup, and validates
  `exception-detect --category` values in every mode. The `tls-trust` probe now correctly
  discovers Tizen trust stores, including hash-named certificates and bundle files.

- **Readable times in the update-check cache** (`common/hooks/check-update.js`).
  `~/.tizen.agent.update.json` now also stores `checkedAtText` and `notifiedAtText`, the
  same instants as `checkedAt` / `notifiedAt` in local time (`2026-10-26 14:04:12 +09:00`).
  The numeric fields stay epoch milliseconds because the daily and 4-hour checks read them;
  the text fields are only for a person opening the file.
- **Failure reason in the update-check cache** (`common/hooks/check-update.js`,
  `README.md`, `README.ko.md`, `docs/deployment/HARNESS_SETUP*.md`). A failed check used to
  leave only `"failed": true`, so a user who never saw a notice had no way to tell why. It
  now records an `error` code (`UNABLE_TO_VERIFY_LEAF_SIGNATURE`, `TIMEOUT`, `HTTP_404`,
  `PROXY_NEEDS_NODE_22_21`, …), cleared on the next success. When the proxy re-run does
  not finish, the parent now writes a `RERUN_ETIMEDOUT`, `RERUN_SIG<NAME>` or
  `RERUN_EXIT_<n>` record instead of nothing, which also gives that case the 4-hour retry
  instead of a re-run every session. A new README troubleshooting entry, _No update
  notice_, explains each code.

### Fixed

- **Unit tests could use the host SDK instead of fixtures**
  (`common/lib/tests/emulator-fallback.test.js`, `sdk-data-path.test.js`).
  Emulator fallback tests now use a temporary home directory so a saved SDK
  configuration cannot override the stub tools. SDK-path tests no longer add
  Node's directory to the child PATH, which could expose a real sdb binary.

- **Live dlog investigations skipped app launch and user reproduction**
  (`common/skills/tizen-dlog-analyzer/`, `tizen-cli/skills/tizen-dlog-analyzer/`,
  `common/agents/`, guard instructions including the Cline guard).
  Removed the exception that allowed an initial `confirmed` conclusion to end
  the investigation. Live symptom reports now require fresh collection, verified
  app launch and a user reproduction reply before capture analysis and the final
  diagnosis. The workflow uses one dlog collector at a time, distinguishes old
  logs from the current capture and reports when a symptom was not reproduced.
  After a system-monitor capture the analysis uses `check` and `search`;
  `error-analyze` and `app-log` are kept for app-only `dlog-collect` sessions.
  Saved-log-only analysis remains available when explicitly requested.

- **No update notice behind a proxy that re-signs HTTPS** (`common/hooks/check-update.js`).
  Corporate proxies often re-sign HTTPS with a root certificate the OS trusts but Node's
  bundled list does not, so the catalog fetch failed with
  `UNABLE_TO_VERIFY_LEAF_SIGNATURE` and no notice was ever shown. The proxy re-run now
  passes `--use-system-ca` (Node 22.15+ / 23.8+, always available where the re-run happens)
  so the OS certificate store is trusted for that request only; the user's environment is
  not changed. Without a proxy, `NODE_USE_SYSTEM_CA=1` or `NODE_EXTRA_CA_CERTS` remains the
  user's fix, as the README now explains.
- **Proxy re-run killed on slow machines** (`common/hooks/check-update.js`). The re-run
  that adds proxy support was capped at 4 s (fetch timeout + 1 s), but the second `node`
  alone can take ~5.5 s to start on Windows with on-access virus scanning. The cap is now
  13 s (fetch timeout + 10 s), which with the parent's own startup still fits the 20 s
  hook timeout.

- **Update check killed by its own hook timeout** (`common/hooks/hooks.json`,
  `common/setup/hosts/{claude,codex,gemini}.sh`, `.ps1`). The `SessionStart` entry for
  `check-update.js` was registered with a 5 s timeout. The catalog fetch itself is capped at
  3 s, but starting `node` alone takes 4–6 s on Windows machines with on-access virus
  scanning, and behind `HTTPS_PROXY` the script re-runs itself once more — 11–12 s end to
  end was measured on such a machine — so the hook was killed before it could write
  `~/.tizen.agent.update.json`; no cache file ever appeared and no notice could be shown.
  The timeout is now 20 s on every host (`20000` ms for Gemini CLI). This is a ceiling, not
  a delay: the hook still exits as soon as it is done. Re-run the setup script to update the
  registered entry.

## [1.6.0] — 2026-10-25

### Added

- **New-release notice at session start** (`common/hooks/check-update.js`,
  `cline/hooks/TaskStart`, `common/hooks/hooks.json`, `common/setup/hosts/*.sh`, `.ps1`).
  Installed copies never told the user that a newer version was out. Setup now registers a
  session-start hook for every host (Claude Code, Codex CLI and Gemini CLI `SessionStart`,
  Cline `TaskStart`) that compares the installed plugin versions with
  `.claude-plugin/marketplace.json` on GitHub `main` and shows a one-line notice when one
  is newer; where the UI does not display it (Claude Code VS Code extension, Cline), the
  assistant is asked to mention it in its first reply. The same notice is shown at most once
  a day. The catalog is fetched at most once a day (cached in
  `~/.tizen.agent.update.json`, 3 s timeout); any failure prints nothing and is retried
  after 4 hours. Behind `HTTPS_PROXY` it re-runs with Node's built-in proxy support
  (Node 22.21+ / 24+) and is skipped on older Node. The VS Code extension does not register
  the check, but its uninstall now also removes the `SessionStart` entry and the Cline
  `TaskStart` adapter (`vscode/src/uninstall.ts`, `vscode/src/install/hooks.ts`,
  `claudeSettings.ts`).

## [1.5.0] — 2026-10-25

### Added

- **Manage several Tizen platform versions side by side** (`common/lib/core/sdk.js`,
  `common/lib/core/project.js`, `common/lib/cli/platform-install-cli.js`,
  `common/lib/cli/project-manager-cli.js`, `common/scripts/tizen-create-project/create-project-app.sh`,
  `.ps1`, `tizen-cli/src/command-specs/sdk.ts`, `project.ts`,
  `common/lib/tests/multi-platform.test.js`). After adding 9.0 next to 10.0 there was no way
  to see which versions were installed, and projects were always created for the newest one.
  - `platform-install-cli.js --list` (tizen-cli `platform-list`, a new read-only command)
    reports one entry per `platforms/tizen-X.Y`: `installed`, `incomplete` (an unfinished
    `platform-install`) or `not_installed` (no platform payload: only the shared `common`
    data the base SDK ships for older versions, or synced template samples), with its profiles (`tizen`, `tv-samsung`, …) and emulator images, plus
    `result.newest`.
  - `create` and `list-templates` take `--platform-version <X.Y>` and pass it to the script
    as `--tz-profile=tizen-X.Y` / `-TzProfile`. A version that is not installed fails with
    `platform_version_not_found` and names the `platform-install` command. Without it both
    pin the newest installed platform (`result.newest`). Before, the script picked the highest
    `tizen-X.Y` section of `tz list templates`, which also lists versions that hold only
    `common`. For `--type tv`, an explicit version also selects `tv-samsung-X.Y`
    (`--strict-profile` / `-StrictProfile`) and fails when that TV extension is missing, naming
    the versions that do have it (`create` checks this before it runs the script); without one,
    TV keeps the newest installed TV profile.
- **Screenshot fallbacks for Wayland/HWC targets such as DA appliances**
  (`common/scripts/tizen-screenshot/tizen-screenshot.sh`, `.ps1`,
  `common/lib/core/screenshot.js`). Where HWC puts the UI on overlay planes, every on-device
  dump came back solid black. The `enlightenment_info` step now also finds the e_info client
  when it ships as `winfo`, and retries a solid-color dump once with HWC off (`-hwc 0`),
  turning HWC back on (`-hwc 1`) afterwards; the HWC calls are bounded by a timeout, a
  signal in between still turns HWC back on, and a failed restore adds a
  `hwc_recovery_unverified` warning. A new host-side VNC fallback runs after every
  on-device method: by default it forwards the device's port 5900 over sdb, or it uses
  `TIZEN_VNC_SERVER`. The client is vncdotool on any host, or `vncsnapshot` on Ubuntu/Linux.
  The script timeout goes from 60 s to 90 s. When a solid-color result is returned and no VNC
  client was found, the envelope warning says what to install; when a VNC client was found
  but the connection failed, it gives the cause (timeout / connection refused / connection
  failed / authentication failed) and the server that was tried; the same VNC detail is
  surfaced in the error path when no capture was produced at all.
  The VNC timeout (`TIZEN_VNC_TIMEOUT`) is capped at 30 s so a long VNC wait cannot push the
  chain past the 90 s Node timeout, and `timeout` detection falls back to `gtimeout`
  (macOS Homebrew coreutils) when `timeout` is not on `PATH`.
  `screenshot-fallbacks.test.js` checks that the `.sh` and `.ps1` stay in step, and tests
  the envelope warnings.
- **dlog-analyzer `crash-report` action for crash-worker dumps** (`common/lib/core/dlog-analyzer.js`,
  `common/lib/cli/dlog-analyzer-cli.js`, `tizen-cli/src/command-specs/dlog-analyzer.ts`). The
  analyzer read dlog only. It did not see the crash dumps on the device, including those that
  DA targets keep in `/run/crash/dump`, and a system daemon needed a manual `--file`
  workaround because it has no app id. `crash-report` lists `/opt/usr/share/crash/dump`,
  `/run/crash/dump` and every `--dump-dir`, and matches the dumps by app id or by process name
  (`--process deviced`; a 15-character comm also matches). For the newest ones (`--limit`, default 3)
  it returns the signal, executable and call stack, saves the `.info` report and the dlog packed
  with the dump, and gives the `error-analyze --file … --app-id <process> --pid <pid>` call for
  that dlog. If the sdb shell user cannot read a directory, the result has a warning. If it can
  read none of them, the action fails with `permission_denied` and suggests `root on`.

### Fixed

- **TV hints offer the TV SDK ZIP installer for any version**
  (`common/lib/core/project.js`, `common/lib/tests/multi-platform.test.js`).
  `tizen-tv-sdk-install` installs the one TV version the online repository carries, so the
  `create` / `list-templates --type tv --platform-version X.Y` hints could not fix a missing
  or incomplete TV extension of another version. They now offer both installers:
  `tizen-tv-sdk-install` if the repository's TV package is for TIZEN-X.Y, or
  `tizen-tv-sdk-install-from-zip --zip-path <zip>` with a TIZEN-X.Y ZIP (older, the same or
  newer). `--force` is added when `.tv-sdk-installed` exists, since both installers skip on
  that single marker whatever version it was written for. `list-templates` with an explicit
  version and no TV extension anywhere now gives this hint too, instead of the generic
  "run tizen-tv-sdk-install".

- **A platform version counts as installed only when it really is**
  (`common/lib/core/sdk.js`, `common/scripts/lib/common.sh`, `.ps1`,
  `common/scripts/tizen-platform-install/tizen-platform-install.sh`, `.ps1`,
  `common/scripts/tizen-sdk-install/tizen-sdk-install.sh`, `.ps1`).
  - `tizen-platform-install` decided "already installed" from `.platform-installed`, which
    held one version and was overwritten by the next install, so it re-downloaded versions
    that were present (such as the base SDK's 10.0) and `--force` wiped the record of the
    others.
  - The new rule, shared by the pre-check and both scripts (`isPlatformInstalled`,
    `platform_installed`, `Test-PlatformInstalled`): `platforms/tizen-X.Y` holds a profile
    besides `common` with content besides `samples` (rootstraps, emulator images, …), and no
    `.platform-installing-X.Y` is left. `samples` is excluded because `tizen-create-project`
    syncs its templates into `platforms/<profile>/tizen/samples`, which created that profile
    directory for a version whose platform was never installed.
  - `common` matters because the base SDK ships `platforms/tizen-X.Y/common` for older API
    versions: `tizen-sdk-install --platform 9.0` and its pre-check used to report such a
    9.0 as already installed.
  - The installer now writes `.platform-installing-X.Y` before it installs and removes it
    on success, so a failed run is not mistaken for a finished one and a re-run resumes.
    `.platform-installed` became a history that gains one entry per version and is no
    longer wiped by `--force`.
  - Known limit: a run that failed before this change left no in-progress marker; re-run
    it with `--force` if that version looks installed but is not.
- **TV SDK installs now work under Cline and keep `--force`**
  (`common/scripts/tizen-tv-sdk-install/tizen-tv-sdk-install.sh`, `.ps1`,
  `common/scripts/tizen-tv-sdk-install-from-zip/tizen-tv-sdk-install-from-zip.sh`, `.ps1`,
  `common/scripts/tizen-sdk-install/tizen-sdk-install.ps1`, `common/scripts/lib/common.sh`, `.ps1`,
  `common/skills/tizen-tv-sdk-install/SKILL.md`,
  `common/skills/tizen-tv-sdk-install-from-zip/SKILL.md`,
  `common/lib/tests/tv-sdk-install-cline.test.js`, `common/lib/tests/sdk-install-force.test.js`,
  `docs/tv-setup/TV_SDK_SETUP.md`, `.en.md`).
  The `tizen-tv-sdk-install` skill told Cline to launch the installer with `--detach` /
  `-Detach` and poll it with `--status` / `-Status`, but the installer had neither option.
  The bash poll failed with `Unknown option: --status`, and `-Detach` / `-Status` were
  PowerShell parameter errors. The installer now has both. `--detach` forwards
  `--sdk-path`, `--download-jobs` and, only when given, `--force`. `--status` prints
  `STATUS=running` or `STATUS=done EXIT=<code>`. The Cline launch commands of both TV skills
  now run `suggested_fix.command` with all of its arguments. Before, they dropped `--force`,
  and on Windows the ZIP skill also dropped `-ZipPath`.
  `tizen-tv-sdk-install-from-zip.sh --detach` used to add `--force` even for `FORCE=false`,
  because `${FORCE:+--force}` expands for any non-empty value; it now adds it only when
  `--force` was given. On Linux, both bash pollers (`--status` and `--wait`) reported
  `STATUS=running` even when nothing was running: procps `pgrep`, unlike the macOS one, does
  not exclude its ancestors, so it matched the poller's own command-substitution subshell. A
  failed install was therefore never reported as failed. They now share an
  `installer_running` helper (`common/scripts/lib/common.sh`) that skips every
  `--status` / `--wait` process. The `-Detach` of `tizen-tv-sdk-install.ps1`,
  `tizen-tv-sdk-install-from-zip.ps1` and `tizen-sdk-install.ps1` now quotes every path it
  forwards (the script path, `-Path`, `-SdkPath`, `-ZipPath`) with a new
  `ConvertTo-QuotedArgument` helper (`common/scripts/lib/common.ps1`). `Start-Process` does
  not quote `-ArgumentList` elements, so a path with a space split into two arguments and
  the detached install never started. The helper also doubles trailing backslashes, because
  Windows reads `\"` as an escaped quote: a plain `"C:\tizen-sdk\"` or drive root `"C:\"`
  would have swallowed the arguments after it.
- **`--force` / `-Force` now reinstalls an installed SDK**
  (`common/scripts/tizen-sdk-install/tizen-sdk-install.sh`, `.ps1`,
  `common/skills/tizen-sdk-install/SKILL.md`,
  `common/skills/tizen-sdk-install-custom-repo/SKILL.md`,
  `common/lib/tests/sdk-install-force.test.js`, `docs/tv-setup/TV_SDK_SETUP.md`, `.en.md`).
  On an installed SDK, `--force` got past
  the "already installed" check but then skipped every package whose
  `.package/<pkg>.manifest` existed, so nothing was downloaded again. Newer packages never
  arrived, and a `--repo-url` switch only rewrote `repository.info` while the packages still
  came from the old repository. The per-package resume skip now applies only without
  `--force`. The detached re-launch (`--detach` / `-Detach`) used to add `--force`
  every time; it now adds it only when the caller asked for it, so a resumed install still
  skips the packages it already installed. A forced run now deletes the old `sdk.info`
  before it starts, and the old manifest of each base-SDK package it is about to install. A
  run that fails partway is no longer reported as installed, and resuming it reinstalls the
  packages it did not reach instead of keeping their old versions. Manifests of the TV SDK,
  emulator and platform packages, which share `.package/`, and `repository.info` are kept.
  The Cline launch commands in both SKILL.md files and in the TV SDK setup guide now run
  `suggested_fix.command` with all of its arguments (`nohup <suggested_fix.command>`,
  `<suggested_fix.command> -Detach`). Before, they dropped `--force`, `--path` and
  `--platform`.
- **SDK install skills now report the envelope on every completion path**
  (`common/skills/tizen-sdk-install/SKILL.md`,
  `common/skills/tizen-sdk-install-custom-repo/SKILL.md`,
  `common/skills/tizen-tv-sdk-install/SKILL.md`,
  `common/skills/tizen-tv-sdk-install-from-zip/SKILL.md`). A failed Cline install
  (`STATUS=done EXIT=1`) only pointed at the installer log, which is plain text, so the user
  saw no envelope. It now re-runs the Phase 1 pre-check, reports that envelope and adds one
  line from the log. In `tizen-sdk-install-custom-repo` and the two TV SDK skills, the Codex
  path and the Recovery section also say to report the pre-check envelope, as
  `tizen-sdk-install` already did. The TV SDK skills also report it after a successful Cline
  install (`EXIT=0`).

## [1.4.5] — 2026-10-21

### Added

- **PR check** (`scripts/check-pr.js`, `common/lib/tests/check-pr.test.js`, repository-root
  `ci.yml`). Checks the files a pull request changes against the mechanical rules in
  `AGENTS.md` and `CONTRIBUTING.md` — version sync, secrets and private addresses, paired
  documents, one H1, kebab-case names, CHANGELOG entry — and reports `ERROR` / `WARN` by
  rule ID. CI runs it on every pull request with `--format github`, so each finding also
  appears as an annotation on the pull request's changed files.

### Changed

- **`createEmulator`, `launchEmulator` and `manageEmulator` split into helpers**
  (`common/lib/core/emulator.js`). Option parsing, validation, size/template resolution and
  the failure and result builders move into module-private helpers, lowering cyclomatic
  complexity (114 → 16, 46 → 11, 53 → 7). No behaviour change: the exported API, envelopes,
  messages and error codes are unchanged.
- **`setupGdbDebug` and `setupDotnetDebug` split into shared helpers**
  (`common/lib/core/debug.js`). Option validation, script arguments, the setup-script run
  and failure classification are shared between the two, lowering cyclomatic complexity
  (52 → 6, 85 → 6). No behaviour change: the exported API, envelopes, script arguments and
  the generated `launch.json` / `tasks.json` are unchanged.
- **`installApp` and `runPlaywrightTest` split into helpers** (`common/lib/core/project.js`,
  `common/lib/core/playwright-test.js`). Validation, device resolution, the RDS attempt, the
  install-script run and the test-run classification move into one helper per step,
  lowering cyclomatic complexity (57 → 13, 53 → 12). No behaviour change: the exported API,
  envelopes, messages and script arguments are unchanged; `install-app-args.test.js` pins
  the install-script arguments.
- **`searchLogs`, `analyzeErrors`, `runSdbCommand` and the Samsung certificate flows split
  into helpers** (`common/lib/core/dlog-analyzer.js`, `common/lib/core/sdb-helper.js`,
  `common/lib/core/samsung-cert.js`). Validation, argv building, the per-intent sdb runners
  and the steps shared by the author and distributor flows move into module-private
  helpers, lowering cyclomatic complexity (47 → 6, 41 → 8, 42 → 16, distributor 42 → 13,
  author 36 → 21). error-analyze now runs through the existing `runBinary()`. No behaviour
  change: the exported API, envelopes, messages, argv and the confirmation gates are
  unchanged; a new `dlog-analyzer.test.js` case pins the crash-recovered
  `error-analyze --file` envelope.

### Fixed

- **`launch-emulator --timeout 0` waited 300 s instead of failing** (issue #58;
  `common/lib/core/emulator.js`). Only an absent `--timeout` now takes the 300 s default;
  `0` is rejected with `invalid_parameters` like any value outside 1–540, matching
  `create --launch`.
- **`emulator-manager modify --size` without `--platform` resolved the size against the
  wrong template list** (issue #59). It now looks up the VM's own platform with
  `list-vm --detail`, lists templates for that platform and says so in a warning; if the
  lookup fails it keeps the previous behaviour.
- **`launchEmulator` JSDoc** (issue #60) now describes the profile-based VM selection
  instead of "the first VM".
- **`gdb-debug` accepted an empty `GDB init file:` marker** (issue #63;
  `common/lib/core/debug.js`). The marker only counts when a path follows on the same line;
  an empty one no longer reports success or reads the next output line as the init file.
- **`dotnet-debug` reported any "package … not found" as a missing netcoredbg** (issue #64).
  Only netcoredbg-specific output is classified that way; anything else gets the generic
  setup error with the script output.
- **Debug setup output matching tightened** (issue #65). DotNET `port_forwarded` keys on the
  script's `Port <N> forwarded` marker, and GDB recognises `No devices found` like DotNET.
- **`playwright-test` accepted partial numbers such as `9222abc`, `1.9` or `30s`** (issue #67;
  `common/lib/core/playwright-test.js`). `--port`, `--setup-timeout` and `--timeout` (and
  the scaffold `--port`) now accept whole numbers only; anything else fails with the
  existing `invalid_parameters` message instead of being truncated by `parseInt`.
- **`install-app` / `playwright-test` early validation errors omitted the start time**
  (issue #68). Every failure envelope from `installApp()` and `runPlaywrightTest()` now
  passes the same `startTime`, so `duration_ms` is measured from the same point. The
  remaining early errors in `common/lib/core/project.js` (`createProject()`,
  `deleteProject()`, `buildProject()`, `listTemplates()`) do the same, and
  `early-error-start-time.test.js` pins it.
- **`playwright-test` could return a missing `setupWebappDebug()` result as-is** (issue #69).
  An `undefined`/`null` setup result is now reported as an `io_error` envelope
  ("webapp debug setup returned no result").
- **Samsung certificate early errors omitted the start time** (`common/lib/core/samsung-cert.js`).
  The validation, SDK-path, Samsung Account, online-CA and password-store errors of the
  author, distributor, import and profile flows now pass the call's `startTime`, like the
  later failures, so `duration_ms` is measured from the call (same gap as issue #68).
  `samsung-cert.test.js` pins it.
- **Platform (GBS) builds always produced x86_64 RPMs** (`common/lib/core/project.js`,
  `common/scripts/tizen-build-project/tizen-build-project.sh`,
  `common/skills/tizen-build-project/SKILL.md`, `common/agents/tizen-build-project.md`).
  The runner already took `--arch`, but the skill never mentioned it, so agents built the
  emulator-only `x86_64` default even for ARM devices. The skill and agent now map the
  request to `--arch x86_64` (emulator), `armv7l` (32-bit ARM) or `aarch64` (64-bit ARM),
  ask when a device build names no architecture, and read it from the device's `uname -m`
  plus whether `/usr/lib64` exists (only 64-bit userspaces have it, so a 64-bit kernel
  under a 32-bit userspace still maps to `armv7l`); the tizen-cli build skill carries the
  same guidance. `buildProject()` and the build
  script accept only `armv7l`, `aarch64`, `i586` and `x86_64` — the tizen-cli `--arch`
  choices — so `arm` / `arm64` fail with `invalid_parameters` before GBS runs; a
  non-default `--arch` on a non-Platform project adds a warning that it was ignored (the
  `x86_64` default that tizen-cli always passes stays silent). `build-project-arch.test.js`
  pins both.
- **Command guard hook blocked ordinary `sdb` / `tizen` commands outside SDK skill
  workflows** (issue #47; `common/hooks/check-tizen-commands.sh`, `common/hooks/hooks.test.sh`,
  `common/hooks/tizen-sdk-skills-guard.md`, `cline/hooks/tizen-sdk-skills-guard.md`,
  `docs/deployment/HARNESS_SETUP.{md,en.md}`). The hook is registered for every shell command
  of the harness in every project, so a plain environment check — `which sdb`,
  `command -v sdb`, `tizen version` with the CLI installed, `export PATH="$HOME/tizen-studio/tools:$PATH"`
  — was denied even with no Tizen skill in play, and `which sdb && sdb devices` fell as a
  whole. Three changes:
  - **Scope gate.** The Tizen tooling rules (tz flags, sdb paths, gdbserver, em-cli, dlog
    probes, timer waits) now run only when `~/.tizen.sdk.path.config` exists — the file
    `tizen-sdk-init` and the installer's auto-init write. Without it (the plugin installed
    but a non-Tizen project, or a Tizen Studio user who never ran sdk-init) the hook only
    keeps its shell-syntax rules (MSYS path to `powershell -File`, `Start-Process` redirects,
    `$null` in Bash, backslash paths), which are host pitfalls rather than Tizen policy.
    `TIZEN_SDK_SKILLS_SDK_CONFIG` overrides the config location for tests.
  - **Rules 5 and 16 removed.** The hook no longer denies the Tizen Studio `tizen` CLI
    (it does exist for Tizen Studio users) nor a lookup of the sdb binary (`which` / `where` /
    `Get-Command sdb`, `find -name sdb`). The skills still steer the model to the runners
    during a Tizen workflow; the guard-rule documents say so instead of claiming the CLI
    does not exist.
  - **Rule 7 rewritten: an sdb must be the configured SDK's.** The old rule denied any
    mention of a `tizen-studio/tools` path, even when that was the user's configured SDK.
    It now compares the directory of a hand-typed `<dir>/sdb[.exe]` against
    `<~/.tizen.sdk.path.config>/tools` — normalising quotes, JSON-escaped backslashes, MSYS
    `/c/` prefixes, a leading `~` and case, and tolerating spaces in a quoted path — and denies
    an sdb from any other directory (a second SDK install, `tools/tizen-core/`, a stray copy)
    with a message naming the configured path and `tizen-sdk-init`. A bare `sdb devices`
    (PATH-resolved), a `$SDK` / `%VAR%` prefix and a cwd-relative `./sdb` are left alone.
  - The hook test suite runs against a temporary config (POSIX, Windows and
    space-containing SDK paths) plus a no-config pass for the gate; the HARNESS_SETUP smoke
    test uses `tz build -p` instead of the removed tizen-CLI rule.

## [1.4.4] — 2026-10-16

The test runner now always executes the locally built launcher instead of looking up
globally installed `tizen-cli`/`tizen-sdk` binaries on PATH (fixes #282). The
"list the available emulators" ask routes to `emulator-manager list-vm`, each VM's
`profile` is reported on `list-vm --detail`, and the bundled `tizen-dlog-analyzer`
gains the 0.2.8a0 feature set (`rules`, expanded `investigate`, `probe run` options).

### Fixed

- **Test runner uses the local launcher exclusively** (PR #283; `tests/runner.mjs`). The
  executor resolution used to prefer globally installed `tizen-cli`/`tizen-sdk` binaries
  on PATH (POSIX `which` lookups, plus a win32-only branch that drove the local launcher
  through Node), so runs could hit outdated or broken global installs and fail with
  `PLUGIN_NOT_FOUND`. `resolveExecutor()` now checks only the launcher candidates — the
  `TC_LAUNCHER_JS` env var if set, otherwise the built `../tizen-cli/bin/tizen-sdk.js` —
  and always drives the launcher through the current Node binary. The executor `kind` is
  gone: every candidate is the standalone `tizen-sdk` launcher, so the runner always strips
  the leading `tizen-sdk` token of the TC argv (`launcherArgv()`) instead of inferring the
  behaviour from the launcher's file name — a `TC_LAUNCHER_JS` that does not end in
  `tizen-sdk.js` (renamed copy, wrapper) used to keep the token and fail every TC with an
  unknown-command error. `RUNNER_NO_EXECUTOR` now lists the checked candidate paths on every
  platform. CI runs the launcher directly instead of symlinking it onto PATH.

- **`tizen-create-emulator` — "list the available emulators" routes to `list-vm`, not a manual
  search** (issue #268; `common/skills/tizen-create-emulator/SKILL.md`,
  `common/agents/tizen-create-emulator.md`, `tizen-cli/skills/tizen-create-emulator/SKILL.md`,
  `common/skills/tizen-launch-emulator/SKILL.md`, `common/agents/tizen-launch-emulator.md`,
  `common/skills/tizen-device-manager/SKILL.md`, `common/agents/tizen-device-manager.md`,
  `common/hooks/check-tizen-commands.sh` rule 20, `common/hooks/hooks.test.sh`,
  `common/hooks/tizen-sdk-skills-guard.md`, `cline/hooks/tizen-sdk-skills-guard.md`,
  `tests/tc/device/emulator-manager.prompt-list-available.yaml`). Asked "Provide the list of
  emulators available" right after an SDK-path question, the model did not pick the skill and
  went looking for VMs itself. The skill, agent and `tizen-cli` descriptions now name that ask
  ("list emulators", "available emulators", "which emulators do I have", 에뮬레이터 목록 …) and
  say it is `list-vm --detail`; the launch-emulator and device-manager descriptions point a
  listing request back here; a new Bash-hook rule denies the two detours — a raw `em-cli`
  (also via `$EMCLI`) and `ls` / `find` / `Get-ChildItem` over `<sdk>-data/emulator/vms` —
  while the runner and wrapper scripts stay allowed; the guard rules say the same, and a prompt
  TC replays the report.
- **`emulator-manager list-vm --detail` states each VM's `profile`** (issue #269;
  `common/lib/core/emulator.js`, `common/lib/tests/emulator-manager.test.js`, the three
  create-emulator skill/agent docs, `docs/emulator/emulator-manager-walkthrough.{en,ko}.md`).
  em-cli reports only the platform image a VM was created from, so the model filled the Profile
  column by guesswork and labelled a `tizen-10.0-x86_64` VM **Mobile**. `parseVmDetails()` now
  adds a `profile` derived from the image name — `tizen-*` → `tizen` (the unified Tizen
  profile), `tv-*` → `tv`, legacy `mobile-*` / `wearable-*` / `iot-*` as spelled, and `""` for
  anything else (a user-named `create-image` capture such as `my-custom-image` is not turned
  into a profile `my`) — on `list-vm --detail`, `detail`, and the `vm_detail` read back after
  `create` / `modify`; the docs show the field and tell the agent to report it verbatim.

### Added

- **`tizen-dlog-analyzer rules` — list, show, validate, and test analysis rules**
  (v0.2.8a0 binary; `common/lib/core/dlog-analyzer.js`,
  `common/lib/cli/dlog-analyzer-cli.js`, `common/lib/core/sdk-commands.js`,
  `tizen-cli/src/command-specs/dlog-analyzer.ts`,
  `common/skills/tizen-dlog-analyzer/SKILL.md`). The binary ships 24 rules in
  15 YAML files; `rules list` / `rules show <id>` / `rules validate [path]` /
  `rules test <fixture.json> [--expect <ids>|none]` expose them read-only.
  `--rules-dir <path>` loads extra user rule YAML; `--format` is forwarded
  only to `list` and `test` (the binary rejects it on `show` / `validate`).
- **`tizen-dlog-analyzer investigate` — v0.2.8a0 options**: `--rules-dir`,
  `--parallel`, `--max-workers`, `--deduplicate`, `--similarity-threshold`,
  `--allow-heavy`, `--no-noise-filter`, `--fuzzy-symptoms`, `--symptom-map`.
  The investigate JSON now returns ranked `conclusions` (confidence, role,
  evidence, fix), `ruled_out`, `unexplained`, `consent_needed`,
  `redaction_summary`, `playbook_app_type`, `playbook_probes_added`,
  `fuzzy_matches`, `duplicates_removed`, `dedup_text_saved`.
- **`tizen-dlog-analyzer probe run` — `--app-id` and `--allow-network-probe`**
  options for app-scoped and consent-gated network-egress probes.
- **REPORT_TEMPLATE.md** gains `Confidence`/`Role` fields on root-cause
  bullets, `Ruled Out` and `Unexplained Anomalies` sections, and a masking
  note for redacted placeholders — in both English and Korean blocks.
- **Hooks** — Rule 18b denies hand-typed `openssl s_client` / `curl` / `wget`
  over sdb shell, pointing at `investigate --allow-network-probe` and
  `probe run --allow-network-probe` instead.

## [1.4.3] — 2026-10-13

Two fixes for the CLI-runner lookup blocks on Windows, the standalone `tizen-sdk` CLI becomes
the sole usage mode, and the bundled `tizen-dlog-analyzer` binaries are rebuilt to 0.2.8a0.
The `tizen-cli` host commands, which were never supported internally, are removed from the
READMEs and from every `suggested_fix.command` string so the envelope always tells the user
to run `tizen-sdk …`.

### Changed

- **PowerShell `Sort-Object` `$_` expansion defense** — fixes the issue where wrapping the
  PowerShell lookup in `powershell -Command "…"` causes the outer shell to expand `$_` to an
  empty string, voiding the version sort and returning the wrong runner version
  (`scripts/rewrite-runner-snippets.js`, all `common/skills/*/SKILL.md` with Windows lookup blocks,
  `common/agents/tizen-{dotnet-debug,webapp-debug,playwright-test}.md`,
  `cline/hooks/tizen-sdk-skills-guard.md`, `common/hooks/tizen-sdk-skills-guard.md`).
  `Sort-Object { [version]$_.Directory.Parent.Parent.Name }` now carries a `, FullName` secondary
  sort key: when `$_` works (direct terminal) the primary version sort returns the correct latest
  version; when only `$_` is expanded (wrapped, command still runs) the secondary `FullName` string
  sort returns the correct result as long as every version field has the same number of digits
  (e.g. 1.4.0 vs 1.4.2). It is a mitigation, not a fix: once any field differs in digit count
  (1.4.2 vs 1.4.10, 1.3.1 vs 1.10.0) the string sort picks the lower version, so wrapping must
  still be avoided.

- **`tizen-dlog-analyzer` binaries rebuilt to 0.2.8a0** (PR #265;
  `common/tools/tizen-dlog-analyzer/linux/tizen-dlog-analyzer`,
  `common/tools/tizen-dlog-analyzer/macos/tizen-dlog-analyzer`,
  `common/tools/tizen-dlog-analyzer/windows/tizen-dlog-analyzer.exe`,
  `common/tools/tizen-dlog-analyzer/NOTICE.md`). The bundled PyInstaller one-file executables for
  linux, windows, and macos were rebuilt, and `NOTICE.md` was refreshed with the new file sizes,
  SHA-256 hashes and version.

- **Standalone `tizen-sdk` as sole CLI — `tizen-cli` host commands removed** (PR #260;
  `tizen-cli/README.md`, `tizen-cli/README.ko.md`, `tizen-cli/src/envelope-adapter.ts`,
  `tizen-cli/src/doctor.ts`, `tizen-cli/bin/tizen-sdk.js`, `common/lib/core/*.js`,
  `common/lib/tests/*.test.js`). The `tizen-cli` host commands are not supported internally, so
  the README files (EN + KO) now reference only the standalone `tizen-sdk` CLI. The default
  `USER_COMMAND_PREFIX` changed from `'tizen-cli tizen-sdk'` to `'tizen-sdk'` (`PLUGIN_NAME`
  only), and all 15 hardcoded `suggested_fix.command` strings across 8 source files in
  `common/lib` were updated from `'tizen-cli tizen-sdk …'` to `'tizen-sdk …'`. The `doctor`
  command's `suggested_fix` now says `'tizen-sdk sdk-install'`, and 4 test files were updated
  to expect the `'tizen-sdk'` prefix. `envelope.js` received a prettier formatting fix that
  collapses the `suggested_fix.command` to a single line now that the `'tizen-cli'` prefix is
  gone.

## [1.4.2] — 2026-10-07

`tizen-dlog-analyzer` gains a `search` action — plain text or Python regex across every collected dlog
category at once (each app, `_general`, `_unparsed`; kernel excluded), so an agent that needs "which app
logged `connection refused`?" no longer falls back to a forbidden `grep` on the `.hot.log` files. The
bundled binaries were already at v0.2.7a0; the JS runner, the tizen-cli spec and both SKILL.md copies now
expose the binary's `search` subcommand with full parameter validation and a `no_logs` gate that lists every
missing category. The shared argv parser gains `repeatableFlags` so `--pattern`, `--category` / `--app-id`
and `--tag` collect into arrays. Three further **(skills)** fixes land for the CLI-runner lookup blocks:
`rewrite-runner-snippets.js` now parses sections by explicit boundaries, the Bash and PowerShell blocks lead
with the cmd.exe block last, and `tizen-screenshot`'s "do not wrap" note is folded into the shell-pick line.

### Added

- **`tizen-dlog-analyzer search` — text / regex search across every collected dlog category** (issue #254;
  `common/lib/core/dlog-analyzer.js`, `common/lib/cli/dlog-analyzer-cli.js`, `common/lib/core/sdk-commands.js`,
  `tizen-cli/src/command-specs/dlog-analyzer.ts`, `common/skills/tizen-dlog-analyzer/SKILL.md`,
  `tizen-cli/skills/tizen-dlog-analyzer/SKILL.md`, `common/agents/tizen-dlog-analyzer.md`,
  `common/lib/tests/dlog-analyzer.test.js`, the guard rule texts and the dlog-analyzer docs). TizenDLogAnalyzer
  v0.2.6 added a `search` subcommand that finds plain text or a Python regex in every collected category at
  once — each app, `_general`, `_unparsed` (kernel excluded) — without knowing which app wrote it, matching
  the whole raw line and the entry's stack-trace continuation lines so a match returns the whole entry. The
  bundled binaries were already at v0.2.7a0, but neither the JS runner, the tizen-cli spec nor the skill text
  exposed it, so an agent that needed "which app logged `connection refused`?" had only `app-log` (one app,
  whole log) or a hand-typed `grep` on the `.hot.log` files, which the rules forbid. The runner now has a
  `search` action: patterns are positional (`search "connection refused"`, several = any one matches, `--all`
  = every one) or `--pattern` (repeatable) for one that starts with `--`; `--category <app-id|_general|_unparsed>`
  (`--app-id` alias, repeatable or comma-separated) narrows the scope; `--regex`, `--case-sensitive`, `--invert`, `--context` /
  `--after-context` / `--before-context` (whole entries), `--since` / `--until`, `--priority`, `--tag`,
  `--count`, `--format text|json`, `--output`, `--max-matches` (default 100), `--max-lines` / `--max-chars`
  pass through to the binary — every pattern via `--pattern`, so a value like `-1 returned` is never parsed
  as an option, and the values are checked before anything runs (control characters in a pattern / tag /
  time / path, a tag with whitespace, a priority outside `V D I W E F`, a non-integer limit →
  `invalid_parameters`). The envelope gates on the SDK path first (`sdk_path_not_set`, like the other log
  readers), returns `no_logs` listing **every** missing category (`errors[0].missing_categories`) or the
  missing `app/` directory when nothing has been collected (instead of the binary's exit 1), and copies `total_matches` / `returned` / `truncated` out of the JSON or `--count` output so the
  agent can tell from the envelope alone whether to narrow the pattern; no match is still `success` with a
  `No entry matches …` message. tizen-cli gets `--action search --pattern <text...>` (variadic) plus the
  same switches. Both SKILL.md copies and the agent describe when to use it — the targeted step between
  `error-analyze … details` and the filtered `app-log` in the analysis order (Rule 12), the answer to "find
  X in the logs" / "which app logged X" / 로그에서 X 찾아줘, never the first analysis call, never `grep` on
  the collected files (Rule 2) — and the unit tests cover the argv builder, the parameter validation, the
  output summary, the `sdk_path_not_set` gate, the `no_logs` listing through the real CLI and the drift guard
  across both harnesses. The shared argv parser (`common/lib/cli/cli-runner.js` `parseArgs`) gains an
  optional `repeatableFlags` list so a runner can collect `--flag a --flag b` into an array instead of
  keeping the last value — dlog-analyzer uses it for `--pattern`, `--category` / `--app-id` and `--tag`
  (`app-log`'s `--tag` was documented as repeatable but kept only the last one); other runners are
  unchanged. The common skill version is bumped to 1.4.0.
- **`tizen-install-app` suggests `tizen-dlog-analyzer` as the next step after a successful install + run**
  (`common/skills/tizen-install-app/SKILL.md`, `common/agents/tizen-install-app.md`,
  `tizen-cli/skills/tizen-install-app/SKILL.md`). The "Suggested next steps" list only offered Playwright
  (web apps), a re-run, and the debuggers, so after a native BasicUI app was installed and launched on the
  emulator the model's summary had nowhere to point for "now watch what the app does". The list now opens
  with log collection and analysis for every executable package: with the app already running
  (`app_running: true`) start `dlog-collect <result.app_id>`, let the user exercise the app, then
  `stop-collect` → `error-analyze <app-id> summary`; or, to capture startup, `start start-monitoring`
  first, relaunch, then `stop` → `check` — i.e. the dlog-analyzer skill's existing "monitoring an app the
  user is about to test" workflow, reached from the install side. The two paths are presented as a
  choice (one dlog collector runs at a time), the agent ends its turn after starting a collector (that
  skill's Rule 3), the app ID is `result.app_id` from the install envelope with a fallback to asking the
  user when it is `null`, the tizen-cli copy uses its `--action … --app-id … --format …` syntax, a sample
  Korean prompt is included, and `sdb dlog` is never typed by hand.

### Fixed

- **`tizen-manifest.xml` + `CMakeLists.txt` no longer classifies a project as Platform (GBS)**
  (`common/scripts/tizen-build-project/tizen-build-project.{sh,ps1}`,
  `common/skills/tizen-build-project/SKILL.md`, `tizen-cli/skills/tizen-build-project/SKILL.md`,
  `docs/platform-gbs-build{,.en}.md`, `docs/figma2dali/dali-template-build-e2e{,.en}.md`). The GBS
  support commit (2026-07-22) detected Platform projects by `tizen-manifest.xml` + `CMakeLists.txt`;
  the follow-up that added the real marker, `CMakeLists.txt` + `packaging/*.spec` (2026-07-28), left the
  old rule in the Bash script's `has_project_config()` / `detect_project_type()`, in the PowerShell
  `Test-HasProjectConfig`, and in the tizen-cli SKILL.md detection table — while `isPlatformProject()`
  in `lib/core/project.js` only ever checked for `packaging/*.spec`. Every Native app carries a
  `tizen-manifest.xml`, so the table read as "native = GBS": in a Cline session the model, waiting on a
  50-second `tz build` of a BasicUI project, told the user "native builds use GBS, so this takes a while"
  although no `gbs` command ran. The three implementations now agree on `CMakeLists.txt` +
  `packaging/*.spec` only; a directory with just `tizen-manifest.xml` + `CMakeLists.txt` is rejected as
  "Project configuration not found" instead of being sent to GBS. While aligning them, the config
  check in both scripts gains `project_def.prop` (the Tizen Studio native marker that
  `detect_project_type()` / `Detect-ProjectType` already classified as Native but the config check
  did not accept), and the PowerShell `Test-HasProjectConfig` now returns an explicit `[bool]`
  instead of letting a bare `Get-ChildItem *.csproj` result (nothing, one `FileInfo`, or an array)
  be the function's value. Both SKILL.md files gain a build-method-by-type note that says GBS is
  used ONLY for Platform projects and that a slow native build is `tz build` compiling, not GBS.

### Changed

- **`tizen-dlog-analyzer` renders the final analysis report once, in the user's language, instead of
  always English then Korean** (#253 and its follow-up: `common/lib/core/dlog-analyzer.js`
  `REPORT_FORMAT_HINT`, `common/skills/tizen-dlog-analyzer/{SKILL.md,REPORT_TEMPLATE.md}`,
  `common/agents/tizen-dlog-analyzer.md`, `tizen-cli/skills/tizen-dlog-analyzer/{SKILL.md,REPORT_TEMPLATE.md}`,
  `docs/SKILLS_REFERENCE{,.en}.md`, `common/lib/tests/dlog-analyzer.test.js`). The report, the
  "collection is running — reproduce now" prompt and the closing next-step prompt are given in Korean when
  the user wrote in Korean and in English otherwise (including any third language); the one-shot
  `log-dump` / `log-clear` actions still produce no report. `REPORT_TEMPLATE.md` keeps both language blocks
  so the agent can pick one (Test 5 still checks both are present; Test 18 still checks the hint names both
  headings — the hint now says "once … OR"). The follow-up removes what the first pass left behind: the
  template's "Korean labels in block B" and its "copy the English block's content" instruction (there is no
  English block to copy when only the Korean one is rendered — the Korean block is now written directly, in
  the same structure), the skeleton annotations that sat _inside_ the ` ```markdown ` fence in all
  three lanes (`## Analysis Report (English)            ← render this block when …` and
  `---  (Korean block below — …)`, which a literal copy would have emitted into the report; the skeleton is
  now two fences introduced by prose), and the anti-pattern wording "a bilingual report when the user wrote
  in one language", which two reviewers read as a condition for a bilingual report — it now says "a
  bilingual (English + Korean) report. Exactly one language block is rendered, never both." The label
  mapping is introduced as the fixed section and field names of the Korean block, so "write the Korean
  block directly" and "use these Korean labels" do not read as contradictory.
- **Runner lookup sections lead with Bash and PowerShell; cmd.exe comes last, behind a shell-pick line**
  (`scripts/rewrite-runner-snippets.js`, every `common/skills/*/SKILL.md` with a Windows lookup,
  `common/agents/tizen-{dotnet-debug,webapp-debug,playwright-test}.md`, `common/hooks/tizen-sdk-skills-guard.md`,
  `cline/hooks/tizen-sdk-skills-guard.md`, `common/lib/tests/plugin-cache.test.js`). In a Cline PowerShell
  terminal the model took the FIRST block of the section — the cmd.exe `dir … 2>nul & dir …` chain
  (`AmpersandNotAllowed`) — and then wrapped the PowerShell block in `powershell -Command "…"` (the outer
  shell expanded `$h` / `$CLI` / `$env:…`, so the inner one received ` = '.cline'; if ( -or -or ) …`),
  although the 1.4.1 headings already said which shell each block is for. Every section now opens with one
  line that tells the shells apart by the prompt (`$` / `PS C:\…>` / `C:\…>`) and says to run that one block
  as-is, and the blocks follow in order of how many hosts they serve: Bash (Linux, macOS, Claude Code's Git
  Bash on Windows, Codex on Linux/macOS), PowerShell (Codex on Windows, Cline PowerShell terminal), then
  cmd.exe with its `node "<found-path>"` step and the "Runner not found?" note; the cmd.exe heading now
  points at the blocks _above_. The generator performs the reorder (a section parser over the headings, the
  three fences, the pick line and the note — anything else ends the section; hand-written Bash / cmd.exe
  headings are canonicalised; a section without a PowerShell block or a `node "<found-path>"` step gains
  one) and stays a fixed point (`--check` green). Section boundaries are explicit (review of #247): a
  heading moves with the fence right after it, the pick line / node step / note only follow their cmd.exe
  fence, the shell-pick line only opens a section, and a Bash / PowerShell fence naming another runner
  belongs to another section — so two touching sections never trade blocks; a multi-line paragraph under a
  heading is kept intact (it is not a heading), a cmd.exe fence naming no `*.js` without a PowerShell block
  is left alone instead of gaining a `\lib\cli\undefined` lookup, and generated lines keep the fence's
  indent inside list items. `tizen-screenshot`'s separate "do not wrap" note is
  folded into the shell-pick line. The drift-guard TC fails when a cmd.exe lookup is not preceded by the
  shell-pick line, the Bash block and the PowerShell block in that order, or when a Bash lookup fence sits
  under another heading. The agents' Cline 2-step list puts the PowerShell line before the cmd line, and
  the guard rules (Korean rule 7, English rule 8) say to pick by shell, never the first block by position.

## [1.4.1] — 2026-10-01

Cline on Windows (PowerShell terminal) could not find the CLI runner — the cmd.exe lookup block
was headed for both shells (`&` is reserved in PowerShell), and a `node "$CLI"` line pasted on its
own failed with a misleading `MODULE_NOT_FOUND` (Windows PowerShell 5.1 drops the empty `"$CLI"`
argument, so node died with `Cannot find module '<cwd>\list-templates'`). The skill headings now
name the shell each block is for, the generated `node` line guards against an empty `$CLI`, and the
guard rules (Korean rule 7 / 9, English rule 8 / 10) spell out both failure modes and limit the
encoding wrapper to commands without `$`.

Two `dlog-analyzer` fixes also land: a `start` refused by a live collector lock no longer reports
success and deletes the lock file (it returns `already_running` naming the holder), and the runner
picks the binary it was shipped with (newest cache version otherwise) instead of the first directory
it finds — and keeps a report the Windows cp949 code page crash cut short instead of returning only
the traceback.

### Changed

- **dlog-analyzer bundled binaries bumped from v0.2.3a0 to v0.2.5a0**
  (`common/tools/tizen-dlog-analyzer/linux/tizen-dlog-analyzer`,
  `common/tools/tizen-dlog-analyzer/windows/tizen-dlog-analyzer.exe`,
  `common/tools/tizen-dlog-analyzer/macos/tizen-dlog-analyzer`,
  `common/tools/tizen-dlog-analyzer/NOTICE.md`). Updated the per-platform
  PyInstaller one-file bundles for Linux, Windows, and macOS, and refreshed
  the file sizes and SHA-256 hashes in NOTICE.md to match the new builds.

### Fixed

- **dlog-analyzer `start` refused by a live collector lock reported success and then deleted the lock file**
  (`common/lib/core/dlog-analyzer.js`, `common/lib/tests/dlog-analyzer.test.js`, `common/agents/tizen-dlog-analyzer.md`,
  `common/skills/tizen-dlog-analyzer/SKILL.md`, `tizen-cli/skills/tizen-dlog-analyzer/SKILL.md`). A `start` refused
  by the native binary's collector lock came back as `success`: the binary was still alive at the fixed 2 s check
  and exited a moment later, so the agent saw a dead PID on `stop` and went to delete `_meta/collector.lock` —
  which a live collector from an earlier session (one that had outlived its PID file) held open on the same dlog
  stream. The runner now polls the collector through a 3 s window and returns as soon as it exits or prints the
  refusal; on a refusal it returns `already_running` with the holder PID read from the lock file and the command
  that stops it (`stop`, `stop-collect`, or terminate the untracked PID). `start` also refuses up front while
  `dlog-collect` runs. The runner never touches the lock file. Review follow-up: a PID read from `collector.lock`
  may have been reused by an unrelated process once the real holder exited — the runner now reads its executable
  name (`tasklist` / `ps`) and only says "terminate PID" for a confirmed `tizen-dlog-analyzer`; a reused PID is
  reported as a stale lock ("do not terminate"), an unreadable name as "confirm before terminating".
  `awaitCollectorStartup` judges the new collector from the child-process exit state instead of signalling its
  PID (which a reused number would fake), and the refusal regex is anchored to the binary's own two lines so a
  device log line mentioning a lock, copied into the monitor's capture, cannot match.
- **dlog-analyzer ran the wrong binary version and lost the report on a Windows cp949 crash**
  (`common/lib/core/dlog-analyzer.js`, `common/lib/core/plugin-cache.js`, `common/lib/tests/dlog-analyzer.test.js`,
  `common/agents/tizen-dlog-analyzer.md`, `common/skills/tizen-dlog-analyzer/SKILL.md`,
  `tizen-cli/skills/tizen-dlog-analyzer/SKILL.md`, `common/tools/tizen-dlog-analyzer/`). `resolveBinary()` walked
  the plugin caches in directory order and returned the first binary it found, so a cache holding 1.1.1 … 1.4.0
  ran 1.1.1's binary — which has no `investigate` ("No such command"). The runner's own `tools/` now comes first
  (an installed plugin always runs the binary it was shipped with) and a cache is searched newest version first,
  compared numerically. The native binary is frozen Python; piped to the runner on Windows it writes through the
  system ANSI code page (cp949) and dies with `UnicodeEncodeError` on the em dash in the investigate report's
  closing notes — after the whole report was already printed. Neither `chcp 65001` nor `PYTHONUTF8` /
  `PYTHONIOENCODING` reaches a PyInstaller binary (verified), so `runBinary()` and `error-analyze` keep the
  printed output and return it as a success with a warning that names the code page and rules out those retries,
  instead of returning only the traceback. Review follow-up: `resolveBinary()` imports `VERSION_DIR_RE` from
  `plugin-cache` (the rule `findLatestVersionDir` applies) instead of keeping its own copy, sorts with
  `compareVersions(b, a)` instead of `sort` + `reverse`; the `UnicodeEncodeError` matcher tolerates rich's
  line-wrapped traceback (tokens may be split across lines) and Buffer stdout/stderr; a recovered result carries
  `output_truncated: true` so callers can tell a cut-short report from a complete one without parsing the warning
  text.
- **PowerShell `node "$CLI" …` line run on its own failed with a misleading `MODULE_NOT_FOUND`**
  (`scripts/rewrite-runner-snippets.js`, every `common/skills/*/SKILL.md` with a PowerShell lookup block,
  `common/hooks/tizen-sdk-skills-guard.md`, `cline/hooks/tizen-sdk-skills-guard.md`,
  `common/lib/tests/plugin-cache.test.js`). With `$CLI` unset — the third line pasted without the two
  lookup lines, or in a fresh session — Windows PowerShell 5.1 drops the empty `"$CLI"` argument, so
  `node "$CLI" list-templates --type native` became `node list-templates --type native` and node died with
  `Cannot find module '<cwd>\list-templates'`, which points at nothing. The generated line now starts with
  `if (-not $CLI) { throw '… $CLI is empty. Run the two lookup lines above in THIS PowerShell session first …' }; `
  on the same line as `node`, so it fires even when only that line is pasted; the
  block heading says to run all three lines in order in the same session; the generator adds the guard
  to existing blocks and regenerates an existing one (`--check` stays green); the drift-guard TC fails
  when a lookup is followed by a bare `node "$CLI"`; the guard rules (Korean rule 7, English rule 8)
  explain the symptom. Review follow-up: three fenced cmd.exe lookups (`tizen-webapp-debug`,
  `tizen-playwright-test`: "Cline on Windows ONLY (… cmd.exe / PowerShell …)"; `tizen-create-project`
  step 2: "Windows:") sat under headings the generator did not know, so they still said
  "cmd.exe / PowerShell" over the `&` chain — the generator now rewrites those two forms too, and the
  drift-guard TC requires every fenced cmd.exe lookup / PowerShell block to sit under the generated heading.
- **Cline on Windows (PowerShell terminal) could not find the CLI runner** (`scripts/rewrite-runner-snippets.js`,
  every `common/skills/*/SKILL.md` with a Windows lookup, `common/agents/tizen-{dotnet-debug,webapp-debug,playwright-test}.md`,
  `cline/hooks/tizen-sdk-skills-guard.md`, `common/hooks/tizen-sdk-skills-guard.md`, the debug walkthroughs
  under `docs/debug/`). The cmd.exe lookup block was headed "Windows — Cline (cmd.exe / PowerShell)", so in
  a PowerShell terminal the model ran the `dir … 2>nul & dir …` chain there (`&` is reserved in PowerShell —
  `AmpersandNotAllowed`), then wrapped the PowerShell block in `powershell -Command "…"`, which let the
  outer shell expand `$h`, `$CLI`, `$d`, `$env:USERPROFILE` and `$_` first and handed the inner shell
  ` = ; foreach ( in @(…` ("foreach 뒤에 변수 이름이 없습니다"); guard rule 9's encoding wrapper was the
  pattern it copied. The headings now say the cmd chain is cmd.exe only and that the PowerShell lines run
  as-is in the terminal, never inside `powershell -Command "…"`; the generator rewrites the old headings
  in place (`--check` stays green); the guard rules (Korean rule 7 / 9, English rule 8 / 10) spell out the
  same two failure modes, tell the model to use the runner file name the skill gives instead of guessing
  one, and limit the encoding wrapper to commands without `$`.

## [1.4.0] — 2026-09-30

`dotnet-setup` picks the .NET SDK by where it lives and gains `--dotnet-root` / `--persist-env`;
`dotnet-debug --project` writes a working `.vscode/launch.json` + `tasks.json`; `sdk-install` sends
UTC+9 hosts to `download.tizen.org`; `dlog-analyzer` gains the analyzer's v0.1.3+ subcommands
(`investigate`, `probe`, `snapshot`, `timeline`, `kernel`, `app-log`, `device-profile`) with 0.2.1a0
binaries for Linux, Windows and macOS, and symptom reports ("CPU at 300 %, video does not play") now
reach it and follow its evidence flow (skill text, hook rules 17–19, prompt TC). Four security fixes
(installer version screens, certificate-password redaction, loopback-only OAuth callback, hook-adapter
path extraction), a publication toolchain that keeps internal-only features out of the public tree,
Cline-safe install polling, and fixes across `sdb-helper`, `file-transfer`, `install-rootstrap`,
`download-mobile-platform`, `download-emulator-package`, `create-project` and the Windows installer
path handling. Test suite: 290 TCs in 283 files (282 approved, 8 draft); the installer phases of the
mutating tier run against a throwaway home.

### Added

- **`dotnet-setup --dotnet-root <dir>` and `--persist-env`** (`tizen-dotnet-setup.ps1` `-DotnetRoot` /
  `-PersistEnv`, `.sh`, `dotnet-setup-cli.js`, `tizen-cli tizen-sdk dotnet-setup`). `--dotnet-root` pins the
  .NET SDK to use (the directory holding `dotnet` and `sdk/`) instead of discovering one; the runner
  rejects a root with no dotnet binary as `invalid_parameters` before the script runs. `--persist-env`
  opts a Tizen-extension-bundled dotnet into the persistent wiring described under Changed.
  The success envelope gains `result.dotnet_candidates` (every SDK found: tier, version, whether the
  Tizen workload is recorded, which one was used), `result.env_dotnet_root`, `result.dangling_dotnet_root`
  and `result.persisted_env` (what this run wrote, `null` when nothing).
- **`TIZEN_SDK_INLINE_INSTALLER=1`** (`runsInstallerInline()` in `common/lib/core/sdk.js`): the nine
  installer branches (`sdk-install`, `sdk-install-custom-repo`, `tv-sdk-install`, `tv-sdk-install-from-zip`,
  `update-package`, `platform-install`, `download-emulator-package`, `download-mobile-platform`,
  `install-rootstrap`) ran inline only inside the pkg-compiled tizen-cli and handed the installer back as
  `suggested_fix` everywhere else. The env toggle makes them run inline under `node tizen-sdk.js` too;
  the default behaviour is unchanged (`common/lib/tests/inline-installer.test.js`).
- **Integration suite: installer phases** `s2-sdk-installers` / `s3-dotnet-workload` in
  `tests/policy/mutating-run-order.yaml`, run by `scripts/run-mutating-tier.mjs --with-installers`
  (skipped by default). s2 installs a complete SDK into a throwaway home (`USERPROFILE`/`HOME`
  redirected, `TIZEN_SDK_PATH` dropped), snapshots and restores the Windows User `Path` /
  `TIZEN_SDK_PATH` that `tizen-sdk-install.ps1` rewrites (first teardown step, after stopping any
  installer PowerShell that outlived its runner; a snapshot missing either key is refused because
  `$null` would delete the variable; `--restore-user-env=<file>` redoes the restore after a killed
  run), refuses to start without `LongPathsEnabled=1` (the installer would block on a UAC prompt) or
  15 GB free, kills the runner's whole process tree on Ctrl+C, and deletes the scratch SDK afterwards
  (`--keep-scratch-sdk`) — only as exactly `<scratch>/home` carrying the ownership marker it wrote
  (`scratchHomeRemovable()`, unit-tested in `tests/scripts/runner-helpers.test.mjs`). `prepare-device-fixtures.mjs --only=rootstrap`
  builds the `${FIXTURE_ROOTSTRAP_ZIP}` fixture for `install-rootstrap.happy`.
  `build-project.compiler-flags` now asserts that an unsupported `--cflags` is rejected with
  `invalid_argument` instead of pretending a flag passthrough exists. First promotion run: 15 of
  the 22 remaining drafts approved (264 → 279 of 286); `download-mobile-platform.*` moved from
  7.5 to 7.0 because the mirror no longer lists MOBILE-7.5. The 7 left need a Samsung account,
  a Linux GBS host or a LAN device.

- **Internal-only content can be left out of the public tree** (`scripts/publication/`).
  Features that depend on Samsung-internal services now live behind three mechanisms so the
  publication runbook (`_repo-root/UPLOAD.md`) can drop them without hand edits: their files are
  listed in `internal-only-paths.txt` and the loaders tolerate their absence
  (`sdk-commands.js internalCommands()`, `envelope.js loadInternalErrorCodes()` merging the new
  `error-codes.internal.js`, and `tizen-cli/src/command-specs/internal-specs.ts`, which loads
  `command-specs/internal/` with `require()` while the esbuild `internal-only` plugin marks a
  missing directory — or every one under `TIZEN_PUBLIC_BUILD=1` — as external); prose about
  them in published files sits between `internal-only:begin` / `internal-only:end` markers;
  and `internal-only.js --check` (CI) fails when a listed path is missing, a fence is unbalanced
  or an internal term appears outside a fence. `assemble-public-tree.js <dest>` copies the tree
  without those paths, drops their command names from `tizen-cli/plugin.json`, strips the fences
  and refuses to finish while any term remains. `internal-only-gating.test.js` simulates the
  public tree by hiding the internal modules from `require()`.
- **`dotnet-debug --project <dir>` writes `.vscode/launch.json` and `tasks.json`**
  (`common/lib/core/debug.js`, `tizen-cli/src/command-specs/debug.ts`). Launch mode used to hand back a
  template with `<APP_FOLDER_NAME>` and leave `launch.json` to the user or agent, which is where a wrong
  debug type and a hard-coded TargetFramework crept in. With `--project` the runner reads `TargetFramework`
  / `TargetFrameworks` (the Tizen TFM out of a `;` list, attributes such as `Condition` tolerated) and
  `AssemblyName` from the `.csproj`, writes or merges the `Tizen .NET (netcoredbg)` coreclr configuration
  without touching other entries, and reports `launch_config.launch_json_path` / `launch_json_action`.
  Because netcoredbg ends the app and itself when VS Code sends terminate/disconnect — while the host
  sdb forward keeps accepting connections, so a second F5 "started" and died at once — it also writes a
  `tizen: netcoredbg launch` task (this runner, same app/port/serial, `--project ${workspaceFolder}`)
  and wires it in as the configuration's `preLaunchTask`, so stop → F5 relaunches the app first. Both
  files are planned before either is written (a non-strict-JSON `launch.json` skips `tasks.json` too;
  a non-strict `tasks.json` drops the `preLaunchTask` instead of leaving a dangling reference), entries
  are compared structurally so a user's file is not reformatted, and its indentation and trailing-newline
  style are kept. The setup scripts, agent, skill and walkthrough now state the real stop → relaunch
  behaviour instead of claiming the debugger server persists.
- **`sdk-install` routes UTC+9 hosts (Korea, Japan) to `download.tizen.org`**
  (`Select-CdnRepo` / `select_cdn_repo` in `tizen-sdk-install.ps1` / `.sh`). Every offset ≥ UTC+5 went to
  the `singapore` CloudFront mirror, but the official host is a single origin in AWS Seoul and measured
  faster from Korea (16 MB in 0.20–0.23 s vs 0.25–0.49 s). Exactly `+09:00` — checked on the raw offset,
  so `+08:30` / `+09:30` still round into the singapore range — now returns
  `https://download.tizen.org/sdk/tizenstudio/official`; both installers round half-hour zones the same
  way (bash truncated, PowerShell used banker's rounding; both now round the magnitude away from zero).
  `tests/scripts/cdn-mirror-selection.test.mjs` (part of `npm run lint` in `tests/`) extracts both
  functions, injects 23 `date +%z` offsets and asserts each against the documented table and that the two
  shells agree. Existing installs keep the mirror recorded in `repository.info`. Mirror tables in the
  `tizen-sdk-install` skill and the TV SDK / installation docs updated.
- **`dlog-analyzer`: the analyzer's v0.1.3+ subcommands, and 0.2.1a0 binaries for three platforms**
  (`common/lib/core/dlog-analyzer.js`, `common/tools/tizen-dlog-analyzer/`). The runner, skill and agent
  document and validate `app-log` (app-scoped log retrieval), `device-profile`, `investigate --symptoms`
  (one-shot symptom probes), `probe list|run`, `snapshot create|compare|delete`, `timeline` and
  `kernel collect|stop|analyze`; `snapshot compare` / `delete` validate their ids before the SDK-config
  pre-check so a missing id is `invalid_parameters`, not `sdk_path_not_set`. The bundled binaries move
  from v0.1.3.dev0 to **v0.2.1a0** for Linux and Windows and gain a **macOS (x86_64)** build; the
  per-platform sizes and SHA-256 hashes in `common/tools/tizen-dlog-analyzer/NOTICE.md` are refreshed and
  the macOS `shasum` verification command added.
- **`sdb-helper` accepts bare package ids, "list installed packages" in either word order, and an
  `emulator-restart` intent** (`common/lib/core/sdb-helper.js`). `package info dZEpxl2iAg` — the dotless
  pkgid `pkgcmd -l` prints for a TPK/WGT — was rejected with "Could not find a package ID" because only
  dotted app ids matched; `extractPackageId()` now prefers a dotted id, otherwise takes the token after the
  intent keyword when it looks like a pkgid (a digit, both letter cases or `-`/`_`; SDK pkgids are 10
  mixed-case alphanumerics) and refuses filler words, plain lowercase words, `emulator-<port>`, 12+-char
  hex serials and the passed-in serial, so nothing unvetted reaches `pkgcmd -u -n` / `pkginfo --pkg`.
  `list installed packages` / `applications` / "which packages are installed" all match `list-packages`.
  "Reboot/restart the emulator" is a new `emulator-restart` intent that hands off to
  `tizen-device-manager` (stop the VM) + `tizen-launch-emulator` (cold start): a guest `sdb shell reboot`
  of the Windows emulator resets the WHPX vCPU and kills the QEMU process
  (`WHPX: Unexpected VP exit code 4`), so the window dies and sdb never sees the device again. A gated `reboot` / `shutdown` whose
  resolved serial is `emulator-<port>` carries the same warning in `result.note`; hardware serials get
  none. Skill and agent intent tables updated (`common/lib/tests/sdb-helper.test.js` Tests 7b, 7b-2, 7c).
- **`file-transfer` restores remote paths that Git Bash's MSYS layer rewrote**
  (`normalizeRemotePath()` in `common/lib/core/file-transfer.js`). In Claude Code on Windows the Bash tool
  is Git Bash, and MSYS turns any argument starting with `/` into a path under the Git install root
  before node sees it: `/opt/usr/apps/x` arrives as `C:/Program Files/Git/opt/usr/apps/x` and sdb fails
  against a path the user never typed (the agents' workaround was `//opt/...`). When the remote slot holds
  a Windows drive path the runner strips the MSYS root — derived from `EXEPATH` (`bin` / `usr\bin` /
  `mingw64\bin` tails removed; a bare drive is not accepted as a root) with a fallback to the well-known
  Git / msys64 / cygwin roots — restores the device path and says so in `warnings`; `//opt/...` and
  `///opt/...` collapse to `/opt/...`; a genuine Windows path is refused with `invalid_parameters` naming
  `EXEPATH`. Local paths are untouched (MSYS converting `/c/Users/me/out` is exactly what a host-side
  `sdb pull` needs), and `MSYS_NO_PATHCONV=1` is deliberately not recommended because it would also stop
  the `/c/.../file-transfer-cli.js` runner path from being converted. Skill and agent now say: pass device
  paths as-is (`common/lib/tests/file-transfer.test.js`).
- **`install-rootstrap` honours `.rootstrap-installed` in the Phase-1 pre-check**
  (`common/lib/core/sdk.js` `parseRootstrapMarker()`). Outside the packaged CLI the runner cannot run the
  installer and tells the agent to re-run the pre-check afterwards to verify the marker — but the non-pkg
  branch never looked at it and always answered "Rootstrap is NOT installed" with a fresh `suggested_fix`,
  even right after a successful install. `<sdk>/.rootstrap-installed` is now read right after the SDK
  check (BOM- and CRLF-tolerant, since PowerShell writes both; entry lines split with the same regex the
  installer scripts use to build `DisplayName`) and, without `--force`, returns the success envelope built
  from it (installed rootstraps + structure type). With `--force` and a marker present the hand-off now
  says "already installed … but --force was given, so it will be reinstalled" instead of "NOT installed"
  (`common/lib/tests/install-rootstrap-precheck.test.js`).
- **`download-mobile-platform --include-iot-headed` falls back to the official repository for
  `extension_info.xml`** (`tizen-download-mobile-platform.ps1` / `.sh`). An SDK installed from a custom
  repository (`--repo-url`, e.g. an internal mirror) points `repository.info` at that mirror, which serves
  `pkg_list` and binaries but usually not the extension catalogue, so the IOT-Headed step gave up on a 404
  and the extension was never installed. Both scripts now retry the catalogue from
  `https://download.tizen.org/sdk/tizenstudio/official` when the configured repository (compared with
  trailing slashes stripped, CR-tolerant) fails and is not already the official one; only the catalogue
  comes from there — the IoT packages are still fetched from the repository the catalogue names. The
  outcome is tracked in one three-state flag in both shells, a partial file is removed before the retry,
  and the messages (per-attempt error naming the URL, one "IOT-Headed extension will NOT be installed"
  warning) are identical. Verified end to end on a host whose `repository.info` pointed at an internal
  mirror (IOT-Headed-7.0, 7 packages).

### Changed

- **`dotnet-setup` picks the .NET SDK by where it lives, and no longer persists a Tizen-extension-bundled
  dotnet by default** (`common/scripts/lib/common.ps1` `Get-DotnetCandidates`/`Select-DotnetCandidate`,
  `common.sh` `list_dotnet_candidates`/`select_dotnet_candidate`, `tizen-dotnet-setup.ps1/.sh`).
  Discovery used "already has the Tizen workload" as the primary rule, so the dotnet bundled under
  `~/.tizen-extension-platform/server/sdktools/dotnet` beat `C:\Program Files\dotnet` whenever it carried
  the workload — and `Enable-Dotnet`/`persist_dotnet` then wrote that path into the User `DOTNET_ROOT`/`PATH`
  (Windows) or `~/.bashrc` (Unix), where it went stale as soon as the extension updated. Candidates are
  now ranked PATH > `DOTNET_ROOT` > official install roots (Program Files, `%LOCALAPPDATA%\Microsoft\dotnet`,
  `~/.dotnet`, `/usr/share/dotnet`, brew libexec, …) > bundled, with the workload only as a tie-breaker
  inside a tier; the known bundled location is probed directly and the recursive walk of the profile
  (tens of seconds on a large one) runs only as a fallback; workload presence is read from dotnet's own
  install record (`metadata/workloads/<band>/InstalledWorkloads/tizen`) instead of a ~3 s
  `dotnet workload list` per candidate. Official roots (and `--dotnet-root`) are still wired up
  persistently; a bundled dotnet is used for the current run only, with a warning naming the two fixes
  (an official SDK, or `--persist-env`). A `DOTNET_ROOT` that points at a directory with no dotnet is
  reported as stale with the command that clears it, and is dropped from the User `PATH` when a new root
  is persisted. `persist_dotnet` now **replaces** an existing `~/.bashrc` export block instead of skipping
  it — skipping is how a stale `DOTNET_ROOT` survived every re-run. `tizen-build-project`'s "dotnet not on
  PATH" hint uses the same ranking. Two follow-ups: a persisted root is always moved to the **front** of
  the Windows User `PATH` (it used to be prepended only when absent, so a Program Files dotnet listed
  behind the bundled one kept losing the `dotnet` lookup), and the `~/.bashrc` rewrite only removes a
  block whose closing marker follows within a few lines — a block that had lost its marker used to take
  the rest of the file with it; such a block is now left verbatim, reported, and a fresh block appended.
  The candidate selection is implemented in both shells, and the tests run bash
  `select_dotnet_candidate` and PowerShell `Select-DotnetCandidate` on the same fixtures to pin that they
  agree.
- **Cline: the detached-installer skills poll at most four times per turn, and every poll is a
  different command** (`tizen-sdk-install`, `tizen-sdk-install-custom-repo`, `tizen-tv-sdk-install`,
  `tizen-tv-sdk-install-from-zip` skills and agents, `harnessGuidance()` in `common/lib/core/sdk.js`, the
  tizen-cli skill copy, TV setup docs). Cline aborts a tool after 5 consecutive identical calls and stops
  the task after 6 errors in a row; the previous recipe — `sleep 25 && --status`, "run the same command
  again" while `STATUS=running` — hit that guard on the fifth poll (~2 min into a 10–15 min install)
  while the detached installer kept running. Each poll now carries an increasing attempt number
  (`echo "poll #N"` / `Write-Host 'poll #N'`), and after four polls the agent ends the turn with a message
  that states the install continues in the background, that **no completion notice will arrive on its
  own** (Cline cannot notify), the `--status` / `-Status` command to check by hand, and the sentence to
  ask with (설치 진행 상태를 알려줘 / "tell me the install progress"); when the user asks, the agent runs
  `--status` and continues. `common/lib/tests/harness-guidance.test.js` pins the wording.
- **One mapper for "no device / several devices" across every device command**
  (`common/lib/core/sdb.js` `describeSerialFailure()` + `onlineDevices()`). `resolveSerial()`'s failure
  was turned into an envelope error by hand in every device module — `sdb-helper`, `screenshot`,
  `project` (install-app pre-check), `dlog-analyzer` — and the copies had drifted: only `sdb-helper`
  attached a `suggested_fix`, `dlog-analyzer` collapsed categories (fixed in the PR before this one).
  They all call the shared helper now, which keeps `resolveSerial()`'s category, lists only online
  (`state === "device"`) serials, builds the `multiple_devices` message and `suggested_fix` around the
  caller's own serial option (`--serial <serial>` by default; install-app and dlog-analyzer spell both
  harnesses' forms) and hands the online serials to `details` as `"<serial> (<state>)"` lines. Visible
  changes: `screenshot`, `install-app` and `dlog-analyzer` gain a `suggested_fix` naming the connected
  serials on `multiple_devices`; the `multiple_devices` message no longer says "Specify --serial" to
  the plugin dlog runner, which takes the serial positionally. `sdb-serial-failure.test.js` covers the
  helper and guards that every `resolveSerial()` caller goes through it.
- **`dlog-analyzer` follows the native CLI's SDK-resolved log directory** (`common/lib/core/dlog-analyzer.js`,
  `common/lib/cli/dlog-analyzer-cli.js`, `common/scripts/tizen-dlog-analyzer/tizen-dlog-analyzer.sh`,
  `tizen-cli/src/command-specs/dlog-analyzer.ts`). TizenDLogAnalyzer PR #155/#157 removed `--base-dir`
  from every binary command; against that build the runner failed immediately with "No such option"
  because `start`, `dlog-collect`, `error-analyze` and `app-log` all passed `--base-dir <tmp>/tizen-dlog-analyzer`
  and read the app logs from `<tmp>/tizen-dlog-analyzer/app/<app-id>/`. The flag is gone from every
  copy, and the new `resolveLogBaseDir()` applies the binary's own rule
  (`~/.tizen.sdk.path.config` → `TIZEN_SDK_DATA_PATH` in `<sdk>/sdk.info` or the `<sdk>-data` sibling →
  `<sdk-data>/dloganalyzer/`) so `error-analyze` / `app-log` look where the binary actually wrote.
  Envelopes report `result.log_base_dir` (and `result.log_file` for the app actions); a missing, empty or
  stale SDK config fails up front with `sdk_path_not_set` — checked before the binary and device lookups in
  every action whose binary command touches the log directory (`start`, `dlog-collect`, `error-analyze`,
  `app-log`, `device-profile`, `investigate`, `probe`, `snapshot`, `timeline`, `kernel`; `app-launch` /
  `app-terminate` are not gated), so it is the first and only error on a host without a device, whichever
  binary build is installed — instead of a binary exit buried in the captured output. The resolver reproduces the binary's string handling, not
  just its order: Python `strip()`/`splitlines()` semantics (a UTF-8 BOM in the config file is part of
  the path to the binary, so the runner reports the same "does not exist" and says it is the BOM; a
  `TIZEN_SDK_DATA_PATH=` line with an empty value is skipped and the scan continues). The `start` output-directory positional and the tizen-cli `--output-dir` for `start` are no
  longer accepted (the binary cannot be pointed elsewhere) — `start` returns `invalid_parameters` when
  one is given; `--output-dir` stays only as the second snapshot ID of `snapshot compare`. Only the
  runner's PID files, captured stdout and the `log-dump` file remain under `$TMPDIR/tizen-dlog-analyzer/`.
  **Requires a post-#155 `tizen-dlog-analyzer` binary**: the bundled `common/tools/tizen-dlog-analyzer/*`
  builds (v0.1.3.dev0 with `--base-dir`) default to `./logs` when the flag is absent and must be refreshed
  together with this change. New drift guards in `common/lib/tests/dlog-analyzer.test.js` fail if any
  copy passes `--base-dir` again.

### Security

- **`download-emulator-package` / `download-mobile-platform` validate `--platform-version` and
  `--iot-headed-version`** (`common/lib/core/sdk.js`). Both functions spliced the raw value into the
  installer command line (`-PlatformVersion "<v>"`) — a shell string in pkg mode, the `suggested_fix`
  command otherwise — without the `validateTizenVersion()` screen that `sdk-install` and
  `platform-install` already apply. A value such as `10.0"; rm -rf ~` is now rejected with
  `invalid_argument` before the SDK path is even read (`common/lib/tests/sdk-install-version.test.js`).
- **Certificate passwords no longer leak into envelope messages** (`common/lib/core/certificate.js`
  `describeKeytoolFailure()`). When keytool failed with an empty stderr (it reports a wrong password on
  stdout), `validateCertificateFile()` and `inspect-certificate` fell back to `execFileSync`'s
  `error.message`, which is the whole command line including `-storepass <password>`. The text is now
  passed through `redactSecrets()` in all three places (`common/lib/tests/certificate.test.js`).
- **The Samsung Account OAuth callback server listens on 127.0.0.1 only and answers 404 to any other
  path** (`common/lib/core/samsung-auth.js`). It listened on every interface, so any host on the LAN
  could POST a fabricated `code` to `/signin/callback`; requests for other paths (favicon probes) hung
  without a response.
- **Cline / Gemini hook adapters no longer let a write through when the body precedes the path**
  (`cline/hooks/PreToolUse`, `gemini/hooks/BeforeTool`). The adapters cut the payload at the first
  `"content"` / `"diff"` / `"old_string"` before extracting the path, so a tool call that emitted the
  file body first lost its path and was allowed — bypassing the config.xml / tizen-manifest.xml guard.
  They now take the first structural key (inside a JSON string every quote is `\"`, so a body cannot
  spoof it) and refuse a write whose path cannot be determined (`common/hooks/hooks.test.sh`).

### Fixed

- **Native projects created under `tizen-11.0` mixed API versions and failed to build**
  (`create-project-app.sh` / `.ps1` `sync_custom_templates` → new `align_synced_manifest_api_version` /
  `Align-SyncedManifestApiVersion`, `common/lib/tests/list-templates.test.js`). The plugin's custom
  `BasicUI` native template is one tree copied verbatim under every `platforms/tizen-X.Y/…/Template/Native`
  the runner selects, and its `tizen-manifest.xml` carried a fixed `api-version="10.0"`. `tz new -p tizen-11.0`
  writes `tizen_native_project.yaml` (`api_version: "11.0"`) and `.tproject` (`tizen-11.0`) from the profile
  but copies the manifest as-is, so the project came out with 11.0 next to 10.0 and `tz build` could not
  resolve a consistent rootstrap. The sync step now rewrites the copied manifest's `api-version` to the
  numeric part of the selected profile. Only a copy still byte-identical to the plugin's template is
  touched (`cmp -s` / byte-array compare) — SDK-shipped and user-edited manifests are left alone — which
  also repairs copies made by earlier plugin versions on their next `list-templates` / create run. The
  rewrite is anchored to the `api-version` attribute of the `<manifest …>` root element, first match only,
  with the same pattern in both twins; non-`tizen-X.Y` profiles (TV, wearable) are never rewritten. Seven
  script-layer TCs cover the fresh copy under 11.0 (attribute-only diff against the template), the
  unchanged 10.0 copy, the stale-copy repair, idempotence on a repaired copy, a `tv-samsung-*` profile and
  the untouched edited manifest; three source-inspection TCs hold the `.ps1` twin to the same anchor,
  guard and call site.
- **cmd.exe runner lookup printed nothing on any machine missing one of the four harnesses**
  (review of #227; `scripts/rewrite-runner-snippets.js`, 34 `common/skills/*/SKILL.md` and
  `common/agents/*.md`, 4 `docs/debug/*` walkthroughs, `common/lib/tests/plugin-cache.test.js`,
  `cline/hooks/tizen-sdk-skills-guard.md`). The generated cmd.exe line handed one `dir /s /b` all four
  `%USERPROFILE%\.<host>\plugins\cache\…` paths; `dir` aborts the whole listing (exit 1, no output) as
  soon as one path sits under a dot-dir that does not exist — and nobody has `.claude`, `.cline`,
  `.codex` and `.gemini` all installed. The generator now emits one `dir` per host chained with `&`,
  each with its own `2>nul`, and a trailing `ver >nul` so a missing last host does not leave exit code 1;
  the drift guard rejects the one-dir-many-paths form. Verified on Windows: bash, PowerShell and the new
  cmd.exe form resolve the same `…\1.3.1\lib\cli\dlog-analyzer-cli.js`.
- **`tizen-dlog-analyzer` — runner lookup section is structurally the same as every other skill**
  (review of #227; `common/skills/tizen-dlog-analyzer/SKILL.md`, `common/hooks/tizen-sdk-skills-guard.md`,
  `cline/hooks/tizen-sdk-skills-guard.md`). The bash and PowerShell blocks end in the same `node "$CLI" …`
  call, the cmd.exe block is followed by the `node "<found-path>" …` step like elsewhere, the section
  states that all three resolve the same `<host-dot-dir>/…/<VERSION>/lib/cli/` file and how each picks
  the host and the version, and both guard rules use the same placeholders and the same "not in the skill
  folder — do not `find` there" wording.
- **`tizen-dlog-analyzer` — the live crash/exception analysis of `start-monitoring` is captured and
  survives `stop`** (issue #226; `common/lib/core/dlog-analyzer.js`, `common/lib/cli/dlog-analyzer-cli.js`,
  `common/skills/tizen-dlog-analyzer/SKILL.md`, `common/agents/tizen-dlog-analyzer.md`,
  `tizen-cli/skills/tizen-dlog-analyzer/SKILL.md`). The native binary is a PyInstaller (Python) build and
  the runner redirects its stdout to `analyzer-output.log`, so Python block-buffered it: `check` showed
  nothing during the session, and `stop` sent SIGTERM first, which ends a Python process without
  flushing — the detections were lost. The three detached collectors now run with `PYTHONUNBUFFERED=1`,
  every stop path sends SIGINT → SIGTERM → SIGKILL (`terminateGracefully`), and `stop` returns the last
  200 captured lines (`result.output`, `total_lines`, `truncated`, `next_step`) — the file is only
  truncated by the next `start`, so `check` still returns all of it afterwards. `dlog-collect <app-id>`
  failing while the monitor runs (the binary allows one dlog collector) now says so and points at
  `check` instead of stopping the monitor mid-reproduction; `start stop` is answered with "run `stop` on
  its own". The skill/agent texts say `check` is never skipped when `start-monitoring` ran
  (`common/lib/tests/dlog-analyzer.test.js` Tests 16–17). Follow-up from review: the three collectors
  opened the capture file twice (`"w"` for stdout, `"a"` for stderr), so the two streams had independent
  offsets and stdout overwrote lines stderr had appended — they now share one descriptor
  (`openCollectorOutput`, the only place the file is truncated); `start` and `dlog-collect` remove their
  PID file when the collector exits in the 2 s grace window (only `kernel collect` did), so a reused PID
  can no longer make `stop` signal an unrelated process; and `stop` no longer advertises "last 0 of 0
  lines" for an empty capture.
- **`tizen-dlog-analyzer` — the final report follows `REPORT_TEMPLATE.md`** (issue #224; same skill/agent
  files, `common/lib/core/dlog-analyzer.js`). The template lived only in a separate file the agent had to
  `cat`; when it did not, the report came out as an improvised English-only "🔍 Investigation Report"
  with emoji headings and a findings table. Every lane's skill text now carries the exact skeleton
  (both blocks, all headings, the closing prompt) under "Final report — the only accepted shape", with
  the observed wrong shapes named, and the `check` / `error-analyze` / `kernel analyze` envelopes restate
  the shape in `result.report_format` so it travels with the data (Test 18).
- **`tizen-dlog-analyzer` — the runner is found on the first try in Cline** (issue #223;
  `common/skills/tizen-dlog-analyzer/SKILL.md`, `cline/hooks/tizen-sdk-skills-guard.md`,
  `common/hooks/tizen-sdk-skills-guard.md`). Cline loads the skill from `~/.cline/skills/<skill>/`, which
  holds only the markdown; the runner sits in the plugin cache. The skill's lookup snippet was buried
  after the Goal / Routing / Boundary prose (line 63), had no cmd.exe / PowerShell form, and never said
  the runner is not in the skill folder — so the agent spent two `find` calls over the skill directory
  and `~/.cline` before running it. The lookup now opens the skill body, states where the runner is and
  is not, and carries the same bash / cmd.exe / PowerShell trio as every other skill; the always-on Cline
  rule (rule 1) and the host-neutral guard (rule 8) say the same so it holds before any skill is loaded.
- **`tizen-dlog-analyzer` — symptom reports reach the analyzer and follow its evidence flow**
  (issues #211–#215; `common/skills/tizen-dlog-analyzer/SKILL.md`, `common/agents/tizen-dlog-analyzer.md`,
  `tizen-cli/skills/tizen-dlog-analyzer/SKILL.md`, the `tizen-device-manager` and `tizen-sdb-helper`
  skill/agent texts, `common/hooks/*`, `common/lib/core/dlog-analyzer.js`, `common/lib/core/sdb-helper.js`).
  Five behaviours were observed on prompts like "the emulator CPU went to 300% and the video does not
  play in com.samsung.fh.youtube — investigate": (#211) the request was delegated to
  `tizen-device-manager` unless the user named the analyzer; (#212) after `dlog-collect` the model
  slept on a timer and analyzed instead of asking the user to reproduce; (#213) the kernel log was
  fetched with `sdb shell dmesg`; (#214) CPU/memory evidence was gathered with `sdb shell top / ps`
  instead of the analyzer's probes; (#215) the unfiltered `app-log` was the first analysis call.
  Fixes: the analyzer's `description` / `when_to_use` now name the symptom vocabulary (high CPU,
  freeze, video not playing, 원인 분석 …) and state that a report mentioning the emulator is still its
  job, while `tizen-device-manager` declares itself discovery/stop-only; a new **Investigation
  workflow** (`investigate --symptoms` → collectors before reproduction → _end the turn and ask_ →
  `error-analyze summary` → `check` → `kernel analyze` → escalate to `details` / filtered `app-log` /
  `probe run`) plus Rules 10–13 (kernel via `kernel collect|stop|analyze`, evidence via
  `investigate`/`probe`, errors-first analysis order, routing). Hooks: `check-skill-routing.sh` now
  also guards `Agent`/`Task` and denies delegating symptom prompts to `tizen-device-manager`
  (`hooks.json` / `claude.sh` / `claude.ps1` matcher `Skill|Agent|Task`); `check-tizen-commands.sh`
  gains Rule 17 (raw `dmesg`/`kmsg` over sdb), Rule 18 (hand-typed `top`/`ps`/`free`/`/proc/*`
  diagnostics over `sdb shell`) and Rule 19 (`sleep`/`Start-Sleep` around the runner's stop/analyze
  actions, or a bare sleep ≥ 5 s while one of its collectors is alive — PID files under
  `<tmp>/tizen-dlog-analyzer/`, liveness via `kill -0` or `ps -W` on Git Bash). `tizen-sdb-helper`
  gains a `kernel-log` handoff intent (`dmesg` / `kmsg` / "kernel log" → dlog-analyzer). Runner:
  **`kernel collect` is now a detached background collector** with `kernel stop` — the binary's
  subcommand never terminates, so the previous synchronous `execFileSync` call always hit its 30 s
  timeout and returned `kernel_failed`, which is what pushed the model to `sdb shell dmesg`.
  `kernel analyze` is unchanged. Tests: `common/hooks/hooks.test.sh` (rules 17–19, Agent/Skill
  routing), `common/lib/tests/dlog-analyzer.test.js` (`kernel stop`), `sdb-helper.test.js`
  (`kernel-log` intent); new prompt-lane TC `tests/tc/dlog-analyzer/dlog-analyzer.prompt-symptom-routing.yaml`
  (TC-P-119, `draft` until three agent-session runs — the bare symptom report must resolve to
  `dlog-analyzer`, not `device-manager`; TC statistics in `tests/README*.md` / `CSV-YAML-MAPPING.md`
  updated to 290 TCs). Its pass criterion is machine-checkable: `tests/schema/tc-schema.json` gains two
  optional prompt-lane `expect` keys — `first_resolved_command` (the FIRST `must_call_tool` invocation
  must resolve to this command) and `must_not_resolve_commands` (never resolved at any point of the
  run) — since `must_resolve_command` alone passes a run that detours through `device-manager` first.
  `tests/skills/run-test-suite.md` documents both and asks the prompt-lane runner to list the resolved
  commands in order per attempt. Docs: dlog-analyzer walkthrough (EN/KO) Key Rules 3–7 + "Symptom
  Investigation" table, `SKILLS_REFERENCE*.md` §9/§28, guard rule 13 (Cline rule 11).

- **`download-emulator-package` reports the emulator images that are actually on disk**
  (`common/lib/core/sdk.js`, `common/lib/envelope/response-formatter.js`). The pre-check judged
  "what is installed" from the `.emulator-package-installed` marker alone, but that marker only
  records installs made by this skill — `tizen-sdk-install`, `tizen-tv-sdk-install` and
  `tizen-platform-install` also ship emulator images and never touch it. On a host whose 10.0 images
  came from the SDK / TV SDK installers, a later 11.0 run created the marker with a single
  `Platform version: 11.0` line and the envelope read as "only 11.0 installed". The envelope now
  scans `platforms/tizen-X.Y/<profile>/emulator-images/` and carries the result as
  `result.installed_images` (`[{platform, profile, image}]`, sorted by version) on both success paths
  and as one `errors[0].details` line per image on the not-installed path; the warning text
  distinguishes "Recorded by this skill: …" from "Emulator images on disk: 10.0 (tizen, tv-samsung),
  11.0 (tizen)". The marker-based already-installed decision is unchanged
  (`common/lib/tests/emulator-marker.test.js`).
- **`create-project --force` validates everything before it removes the existing project**
  (`common/lib/core/project.js`). The `fs.rmSync` ran before the app-name / template / parent-path
  shell screens and the script lookup, so a request that was then rejected as `invalid_parameters` had
  already deleted the project it was asked to replace. The removal now happens only after every
  check passes, and a failed scaffold names `project_creation_failed` (not `build_failed`)
  (`common/lib/tests/project-delete.test.js`).
- **`--schema` marks password options `sensitive: true` again** (`tizen-cli/src/lib/schema-generator.ts`,
  `tizen-cli/src/index.ts`). Two defects hid the marker MCP hosts use to mask secrets: the check
  received Commander's `option.flags` (`"--password <password>"`) and never matched, and the
  envelope's field-name masking then replaced the whole `"--password": {…}` schema object with
  `"***"`, dropping `type` and `description` too. The generator now uses `option.long`, and the
  `--schema` catalog (metadata only, no secret values) is written unmasked
  (`tests/tc/meta/meta.schema.yaml`).
- **`--help`, `--version` and `<command> --help` return a success envelope on stdout**
  (`tizen-cli/src/index.ts`, `tizen-cli/src/commands.ts`). They printed Commander's text to stderr and
  nothing to stdout, breaking the "exactly one JSON envelope" contract; the same text is now carried in
  `result.help_text` (`tests/tc/meta/meta.help.yaml`).
- **`sdb-helper` handles `uninstall` itself** (`common/lib/core/sdb-helper.js`). The intent was handed
  off to `tizen-install-app`, which has no uninstall, so "uninstall the app" went nowhere. It is now a
  gated `sdb shell pkgcmd -u -n "<pkgid>"` with a note about package id vs app id; the bare `launch app`
  / `앱 실행` triggers were removed from the skill so they no longer collide with `tizen-install-app`.
- **First sdb call of a session no longer hangs until the timeout** (`common/lib/core/sdb-helper.js`,
  `common/lib/core/remote-device.js`, `common/lib/core/samsung-duid.js`). A cold sdb client that has to
  start the daemon leaves it holding the stdout pipe; every entry point now calls `ensureSdbServer()`
  (or `runSdb(..., {viaTempFile: true})`) first. `samsung-duid` also uses the shared `parseDevices()` /
  `onlineDevices()` instead of taking the first line of `sdb devices` whatever its state, and runs sdb
  with argv arrays instead of interpolated shell strings.
- **`hidden-password` prompt no longer spins at 100 % CPU on EOF** and no longer closes the process's
  own stdin on the Windows raw-mode failure path (`common/lib/cli/hidden-password.js`).
- **`download-mobile-platform --force`** removes the install marker only when it actually runs the
  installer inline, not when it merely returns a `suggested_fix` (`common/lib/core/sdk.js`).
- **Skill descriptions fit the 1024-character host limit** (`tizen-create-project`, `tizen-sdb-helper`,
  `tizen-dlog-analyzer` skills and agents, `tizen-cli/skills/tizen-create-emulator`). Longer
  descriptions were truncated by the host, which is how the closing "NEVER hand-write config.xml" rule of
  `tizen-create-project` silently disappeared; the routing rules now live in a "Routing rules" body
  section and `tests/scripts/verify-skill-frontmatter.mjs` (part of `npm run lint` in `tests/`) fails on
  any description over the limit. The `tizen-dlog-analyzer` skill no longer documents a `--app-id` flag
  the node runner does not accept (the app id is positional).
- **Test suite:** `tests/policy/tiers.yaml` classifies `import-wgt` (mutating) — it shipped in 1.3.1
  without a tier, so its TCs would have defaulted to `skip` — and `verify-doc-stats.mjs` now fails when
  `tiers.yaml` and `tizen-cli/plugin.json` disagree (internal-only command groups excluded).
  `import-wgt` gets its first TCs (`import-wgt.missing-required`, `import-wgt.missing-archive`, both
  safe tier — they fail on input validation before the SDK is touched). The runner
  creates `<USERPROFILE>\AppData\Local` when the profile is redirected, so PowerShell 5.1 no longer drops
  its `ModuleAnalysisCache` into `tests/Microsoft/` (also gitignored). `vscode/package.json` drops the
  `icon` script that pointed at a file that does not exist.
- **`tizen-create-project` no longer suggests app names the runner rejects.** The agent and skill
  instructions (`common/agents/tizen-create-project.md`, `common/skills/tizen-create-project/SKILL.md`,
  `tizen-cli/skills/tizen-create-project/SKILL.md`) never mentioned that `createProject()` requires at
  least 10 letters/digits in the app name (Tizen's package ID is exactly 10 alphanumeric characters),
  so the app-name question offered names such as `MyApp`, the create failed with `invalid_parameters`,
  and the user was asked a second time. The rule is now stated where the name is asked, every example
  and option must already pass it (`MyTizenWebApp`, `MyTizenNativeApp`, `MyTizenDotnetApp`,
  `MyTizenApp01`, `MyDaliDemoApp`), and the remaining `--name MyApp` samples in the CLI help
  (`--name` description), `project.js` hint, `T-CLI.md`, `docs/platform-gbs-build*.md` and
  `docs/sdk-install/DOTNET_SETUP_E2E*.md` were replaced with names that pass. The two GBS
  walkthroughs (`docs/tizen-cli/dali-demo-e2e-walkthrough*.md`, `docs/figma2dali/dali-template-build-e2e*.md`)
  created the project as `dali-demo` (8 letters/digits — also rejected); they now use `MyDaliDemoApp`
  throughout (project path, RPM file names, `/usr/bin` binary, `/tmp/<name>.log`, `~/bin/run-<name>.sh`)
  and their template-substitution note explains why the template's default name cannot be used as-is.
  The wording everywhere says _ASCII_ letters/digits (`A-Za-z0-9`; `-`, `_`, spaces and non-ASCII
  characters such as 한글 are not counted), which is exactly what `validatePackageId()` checks;
  `common/lib/tests/app-name-examples.test.js` runs every listed ✅/❌ example, the `--name`
  description's example and the `createProject()` hint through `validatePackageId()` so the lists
  cannot drift from the validator.
- **`dlog-analyzer` device-resolution envelope keeps the real error category and lists only online
  devices** (`common/lib/core/dlog-analyzer.js`, follow-up to PR #192). `deviceErrorEnvelope()` collapsed
  every failure other than `multiple_devices` into `device_not_found`, so an `invalid_parameters`
  serial, an `io_error` from `sdb devices` or a missing sdb binary all told the agent to "launch an
  emulator". The category from `resolveSerial()` is now passed through unchanged (a missing binary,
  which carries none, still maps to `device_not_found`). The `errors[0].devices` listing is filtered
  to `state === "device"`, so `multiple_devices` no longer offers offline serials and
  `device_not_found` never carries a `devices` array, as the skill docs already claimed. The helper is
  exported and covered by `dlog-analyzer.test.js`. The agent prompt and both SKILL.md files now tell
  the agent to re-run with the chosen serial in the positional `[serial]` slot — the plugin runner has
  no `--serial` flag and rejected the retry PR #192 documented with `Unknown option` — and the
  `error-analyze` rows no longer recommend `details` "for token efficiency" (it is the larger output;
  `summary` is the compact one).
- **`install-rootstrap` passes `-SdkPath` / `--sdk-path`** to its script. It resolved the SDK in JS
  (`readSdkPath()`) but let the script re-resolve it through `Get-SdkPath`, whose candidates include
  `$env:TIZEN_SDK_PATH` — the two could disagree and the rootstrap land in a different SDK than the
  one the pre-check validated.
- **`sdb-helper` keeps the device clause out of shell-command arguments** (`extractShellCommand()` in
  `common/lib/core/sdb-helper.js`). "run shell command ls -la on emulator-26101" ran
  `ls -la on emulator-26101` on the device (`ls: cannot access 'on'`), and a leading clause ("on emulator-26101
  run shell command ls") defeated the keyword stripping and sent the whole sentence. A leading or
  trailing "on (the|my|this) (device|emulator|target|tv|board) [serial]" or "on <serial>" is now stripped,
  where a bare `<serial>` must be `emulator-<port>`, an IPv4[:port] or a hardware serial that interleaves
  letters and digits — so `grep -i on file1.txt`, `echo on`, `tail -n 20 on log2024.txt` and
  `ls /opt/on/the/device` are untouched — as is leading/trailing politeness (please, kindly, for me,
  thanks). A request that is only a device clause yields no command (`sdb-helper.test.js` Test 5b).
- **`sdk-install` on Windows wrote `C:/Users/me/tizen-sdk\bin` into the User `Path`**
  (`tizen-sdk-install.ps1`, `common/scripts/lib/common.ps1` `ConvertTo-CanonicalWindowsPath`). The JS
  layer passes `-Path` with forward slashes so a trailing backslash cannot escape the closing quote; the
  installer used the value verbatim, so `Path`, `TIZEN_SDK_PATH`, `sdk.info` and
  `~\.tizen.sdk.path.config` all stored the slash form, and the "already on Path" check never matched a
  backslash entry — duplicating the three entries on every run. The path is canonicalised once, right
  after it is resolved (anchored at PowerShell's `$PWD` for a relative path, drive root keeps its
  separator, whitespace trimmed, a value `GetFullPath` rejects falls back to slash replacement instead of
  aborting). `tizen-sdk-install-custom-repo` delegates to the same script and is covered
  (`common/lib/tests/sdk-install-windows-path.test.js` runs the real helper in PowerShell).
- **`remote-device` and `screenshot` verify the sdb binary exists before spawning it**
  (`common/lib/core/remote-device.js`, `common/lib/core/screenshot.js`). Both used `resolveSdb()`, which
  only joins `<sdk>/tools/sdb`; a missing binary went straight to the shell and, on a Korean Windows
  host, came back as an `io_error` whose message was CP949 "path not found" decoded as UTF-8 — replacement
  characters. They now use `resolveSdbBinary()` like the other sdb callers (configured path on disk, else
  sdb on `PATH`, else a clean `sdk_path_not_set` pointing at `sdk-init`).
- **Test suite:** the mutating tier's documented minimal prepare (`--only=tmp,projects,rootstrap`) never
  created the `myProfile` signing profile, so `build-project.release --sign-profile myProfile` failed with
  `TIZEN_SDK_CERT_E021` on any host without it; selecting `projects` now ensures the profile (same
  create / keep / `--replace-profile` rules; `--skip-build` skips the step for every part alike). The
  runner's no-launcher hint names the directory (`cd tizen-cli && pnpm build`). Suite status after this
  release: **290 TCs in 283 files, approved 282 / draft 8** (safe 69 / mutating 79 / device 142) — the
  new `import-wgt.*` and `meta.help` TCs are approved, TC-P-119 stays draft until three agent-session
  runs.

### Removed

- `CI_TEST_FIX.md` and `SECURITY_FIXES_SUMMARY.md` — working notes with personal paths that were
  committed to the repository root by mistake.

### Documentation

- **Repository-wide architecture diagrams** (`docs/ARCHITECTURE_DIAGRAMS.md` Korean,
  `docs/ARCHITECTURE_DIAGRAMS.en.md` English): ten Mermaid diagrams per file — the six harnesses sharing
  `common/`, the directory layout, the SKILL → runner → sdk-commands → plugin-cache → script call flow,
  the Standard JSON Envelope, the guard hooks, setup/sync, the standalone tizen-sdk CLI build, the
  commands by domain, a typical end-to-end flow, and the test/CI gates. Only flowchart and sequence
  diagram types are used (the mindmap type is not rendered by older previews). Both READMEs link the pair
  under "Architecture & reference". Every Mermaid `style` line here and in `tests/README.md` sets
  `color:#1a1a1a` and a stroke — the light fills were rendered with white text on dark themes.
- **Test-suite docs**: `tests/RUN-ORDER.md` collects the safe → mutating → device sequence (drivers,
  prerequisites, phases, options, common failures) in one place, with Korean `tests/README.ko.md` /
  `tests/RUN-ORDER.ko.md` linked from their English counterparts. `tests/README.md` puts the tizen-cli
  build (`cd tizen-cli && pnpm install && pnpm build`) in front of every runner workflow — `dist/` is
  gitignored, so a fresh checkout otherwise fails every cli-lane TC — warns that a bare `node runner.mjs`
  runs the mutating and device tiers, and states the runner's executor resolution (Windows:
  `TC_LAUNCHER_JS`, then `../tizen-cli/bin/tizen-sdk.js`; elsewhere `tizen-cli` / `tizen-sdk` on `PATH`)
  and which drivers check bundle staleness. `TEST-SUITE-PLAN.md` is rewritten to match the current suite
  and names `README.md` as the source of truth. `verify-doc-stats.mjs` now also checks the README
  diagram, the lane table, `tiers.yaml` and `README.ko.md`, and fails loudly on `tiers.yaml` key drift;
  the stale TC / lane counts it did not cover (281 → 286 at the time, cli 171 / prompt 118 → 167 / 119)
  are fixed.

## [1.3.1] — 2026-09-23

The integration suite's device and mutating tiers run end to end (ordered phases, host-built
fixture apps; approved TCs 199 → 264 of 286), its safe tier gates CI, and `gdb-debug` gains
`--serial`. Ten fixes from the TC-report follow-ups, among them `gdb-debug` on emulator images that ship no gdbserver, a `sdk-install`
that reported success for a platform it never installed, a `device-manager stop` that could
hang forever, and a Windows `launch-emulator` that tried to boot a VM named `t`.

### Added

- **`gdb-debug --serial <serial>`** (`tizen-cli/src/command-specs/debug.ts`, `common/lib/core/debug.js`,
  `common/lib/cli/gdb-debug-cli.js` 6th positional, `tizen-native-gdb-debug.ps1` `-Serial` / `.sh` `-s`).
  The gdb scripts used sdb's default target for every call; they now pin every `sdb` invocation to
  `--serial` when given (and refuse a serial that is not connected) or to the first connected device,
  the way `tizen-dotnet-debug` already does, and the envelope reports `result.device_serial`.
  `gdb-debug.serial` (draft since the TC was authored) runs and is approved. Both `gdb-debug` and
  `dotnet-debug` (which previously spliced `--serial` into the script arguments unchecked) now
  screen it with the shared `SERIAL_PATTERN`, tightened to forbid a leading `-` and cap the length
  at 64 (`common/lib/tests/debug-serial-validation.test.js`).
- **Ordered mutating-tier test run** (`tests/scripts/run-mutating-tier.mjs`,
  `tests/policy/mutating-run-order.yaml`, `npm run test:mutating` / `prepare:mutating`). A bare
  `node runner.mjs --tier=mutating` could never pass: readdir order builds a project before the TC that
  creates it and deletes it before the later builds, `remove-profile` consumes its fixture, and
  `generate-author` / `import-certificate` refuse to overwrite the previous run's certificates. The
  driver runs five phases with cwd = `tests/`, gates on `fixtures.generated.env` per phase (shared
  `FIXTURE_NEEDS`), and adds the hooks `cleanKeystore` (only the fixture-named certificates under
  `<sdk-data>/keystore`), `resetProfileFixtures` (backup/restore of `fixtures/profiles/*.xml`, scratch
  `profiles.xml` for `create-profile`) and `resetProjectsDir` (`${FIXTURE_PROJECTS_DIR}`), refusing to
  start while `fixtures/profiles` has uncommitted changes. It never installs or removes SDK packages:
  only the SDK-installer TCs whose already-installed short-circuit is idempotent are listed. Every
  directory a hook empties (both drivers) passes `guardedScratchDir()`: real path strictly inside
  `tests/fixtures/apps`, no symlink/junction, no other drive; a second Ctrl+C during a teardown is
  ignored and a failed teardown step (including the final `git status` self-check of the profile
  fixtures) fails the run.
  First run on Windows: 5/5 phases in 4 min; 27 mutating cli-lane TCs promoted draft → approved
  (`sdk-install` ×3, `sdk-install-custom-repo` ×2, `tv-sdk-install.happy`, `dotnet-setup` ×2,
  `certificate-manager` ×11, `create-project` ×4, `build-project` ×3, `project-delete.happy`).
- **`requires.capabilities` gains `samsung-account` and `gbs`** (`tests/schema/tc-schema.json`); the 22
  cli-lane TCs that stay `draft` now declare why (`[sdk, net]` for the installers that only execute under
  the packaged CLI or reinstall the SDK, `[sdk, samsung-account]` for the online-CA actions,
  `[net-device]` for `remote-device.connect*`, `[sdk, gbs]` for the GBS builds) and say so in a `NOTE`.
- **Ordered device-tier test run** (`tests/scripts/run-device-tier.mjs`,
  `tests/policy/device-run-order.yaml`, `tests/runner.mjs --order=<yaml> [--phase=<name>]`).
  A bare `node runner.mjs --tier=device` could never pass: readdir order ran the debug TCs
  before any emulator existed, created `test-vm` three times, and deleted it (and stopped every
  emulator) before the TCs that need it. The runner now accepts an explicit, phased run order
  (repeats allowed; misspelled, ambiguous or non-`approved` ids abort with exit 2), the order
  file encodes the sequence that works for the approved device TCs (44 at the time; 69 after the
  fixture entry below), and the driver adds the
  preflight (fresh `dist` bundle, `--doctor`, hypervisor probes, no emulator online), the
  Device Manager bookmark-list backup/restore, the `test-vm`/`tv-vm` pre-clean, the `tv-vm`
  boot needed by `device-manager --profile tv`, and a teardown that runs even after a failed
  phase. `npm run test:device` now prints that plan; `--yes` executes it. Documented in
  `tests/README.md` ("Device tier") and `tests/skills/run-test-suite.md`.
- **Safe-tier TC regression gate in CI** (`.github/workflows/ci.yml`, `_repo-root/.github/workflows/ci.yml`).
  The test job now runs `node runner.mjs --tier=safe --status=approved --skip-requires=sdk,net`
  against the freshly built `tizen-sdk` launcher, with `HOME` redirected to a throwaway
  directory so `sdk-init.explicit-path` cannot touch the runner's real
  `~/.tizen.sdk.path.config`. The TC schema's `requires.capabilities` gains `sdk` (installed
  Tizen SDK) and `net` (outbound access to `download.tizen.org`); the seven safe TCs that
  need one of them (`list-templates.*`, `sdk-init.happy`, `sdk-install.unavailable-version`,
  `certificate-manager.get-sdk-data-path.happy` / `list-profiles.happy`,
  `validate-repo-url.happy`) declare it and are reported as skipped instead of failing.
  Because `--skip-requires` is a declaration rather than a probe, the CI step first fails if an
  SDK is actually reachable (`~/.tizen.sdk.path.config`, `~/tizen-sdk` or `sdb` on PATH), and
  the runner's summary line breaks skips down by reason.
  `tests/runner.mjs` gains `--skip-requires=<cap,...>` and `--help`, and now rejects unknown
  options (exit 2) instead of silently running every mutating and device TC. Documented in
  `tests/README.md` ("CI gate") and `tests/skills/run-test-suite.md`.
- **Device-tier fixtures and the promotion of the fixture-bound draft TCs**
  (`tests/scripts/prepare-device-fixtures.mjs`, `tests/scripts/run-device-tier.mjs --include-drafts`,
  `tests/policy/device-run-order.yaml`, `tests/scripts/lib/driver-common.mjs`). The 31 cli-lane device
  drafts pointed at Linux `/tmp/...` files and at apps (`org.tizen.myapp`, `org.tizen.example.MyApp`,
  `abcDEF1234.MyWebApp`) that no host had and that the plugin cannot create with a chosen id. Their argv
  now use `${FIXTURE_*}` placeholders; the new prepare script builds and signs a native, a .NET and a web
  fixture app under `tests/fixtures/apps/` (signing profile `myProfile` is created from the fixture
  cert, kept when it already uses it, and only replaced with `--replace-profile`), lays out the
  `tmp/` tree the push/pull/screenshot/`create-image` TCs use, installs Playwright in a test
  project, and writes `fixtures.generated.env`, which the driver merges into the runner's
  environment and gates per phase (`FIXTURE_NEEDS`, checked against the TC placeholders by
  `runner-helpers.test.mjs`). The order file gains the phases `c2-fixture-apps`, `c3-web-debug`,
  `c4-dotnet-debug`, `c5a/b/c-gdb-*` and `c6-stop` (test-vm now stays booted from `c-boot-1` to `c6`),
  `emulator-manager.create-image` joins `b-vm-lifecycle`, and the driver's inline hooks became a
  `PHASE_HOOKS` table with `resetImageDir`, `deviceFixtures` (installs the apps, writes `/tmp/log.txt`),
  `debugCleanup` (`sdb forward --remove-all`, kills netcoredbg/gdbserver/the fixture apps before every
  debug phase) and `resetTestProject`; a hook that cannot establish its precondition is listed in the
  summary and fails the run. The first promotion run passed all 14 phases (18 min) and promoted the 25
  fixture-bound drafts — file-transfer ×5, `screenshot.output-path`, `create-image`, webapp-debug ×4,
  playwright-test ×6, dotnet-debug ×5, gdb-debug ×3 — from `draft` to `approved` (suite: draft 79 → 54,
  approved 199 → 224; approved device TCs 44 → 69). Six drafts stay draft with the reason in their
  `NOTE`: `install-app.happy/.run/.serial` assert envelope fields that do not exist (`device_id`,
  `process_id`), `gdb-debug.serial` passes an option `gdb-debug` does not have, and
  `remote-device.connect*` need a network-reachable device. Documented in `tests/README.md`
  ("Device tier"), `tests/fixtures/README.md` and `tests/skills/run-test-suite.md`.

### Changed

- **Suite status after the second promotion pass: draft 22 / candidate 0 / approved 264 of 286.**
  The 8 guard-rule TCs (`tc/meta/guard-rules.prompt.yaml`) dropped their never-run cli lanes — they
  duplicated approved cli TCs, pointed at `/tmp` fixtures and were mis-tiered `safe` — and are approved
  on their recorded 41/41 prompt-lane run. `install-app.happy/.run/.serial` assert the fields the
  envelope really has (`device_serial`, `app_launched`) and run in device phase `c2-fixture-apps`
  (the driver's `deviceFixtures` hook now installs only the .NET and web packages);
  `gdb-debug.serial` runs in the new phase `c5d-gdb-serial`; `file-transfer.prompt-pull-missing` was
  run in an agent session. `build-project.compiler-flags` stays draft on purpose: the plugin has no
  compiler-flag passthrough and Commander 12 drops the trailing token silently.

### Fixed

- **`gdb-debug` failed on every emulator image with `gdbserver not found at /usr/bin/gdbserver`**
  (`common/scripts/tizen-gdb-debug/tizen-native-gdb-debug.ps1` / `.sh`). Emulator images since Tizen 8
  ship no gdbserver, but the SDK carries it as `<sdk>/tools/on-demand/gdbserver_<ver>_<arch>.tar`.
  Step 2 now looks for `which gdbserver`, `/usr/bin/gdbserver` or a previous on-demand copy and
  otherwise pushes and extracts that tar to `/home/owner/share/tmp/sdk_tools/` — the mechanism
  `tizen-dotnet-debug` already uses for netcoredbg — picking the tar by device arch (`armv7l` →
  `armel`) and newest version, and verifying with a `test -x … && echo ok` probe because sdb shell
  drops the remote exit code. Source guards in `common/lib/tests/gdb-ondemand-guards.test.js`;
  `SKILL.md`, the agent file and the native-debug walkthroughs mention the on-demand install.
- **`sdk-install --tizen-version 99.99` reported `success` / `installation_status: completed` for a
  platform that was never installed** (`common/lib/core/sdk.js`, `tizen-sdk-install.ps1` / `.sh`).
  The already-installed pre-check had been fixed earlier, but the branch where the packaged CLI runs the
  installer itself only checked that `sdk.info` existed afterwards, and the installer's own
  "already installed" short-circuit exits 0 before it looks at `-Platform`. Both `installSdk()` and
  `installSdkFromRepo()` now verify `platforms/tizen-<X.Y>` after the installer and return
  `platform_version_not_found` (with the `platform-install` suggested fix) when the requested platform is
  absent; both installer scripts exit 1 with the same hint when given a `--platform` the installed SDK
  lacks. Report follow-up (§4.2).
- **A failed `sdk-install` left nothing to diagnose** — the envelope said
  `SDK installation failed: \n\n\n\n\n\n\n` after 763 s, no log existed anywhere, and the same command
  passed 15 s later (§8.3). The message was `stdout || stderr || message`: a whitespace-only stdout is
  truthy, so stderr and the exit code were dropped. New `describeInstallerFailure()` (used by all eight
  installer runners) reports exit code / signal — a timeout is named as such (Node reports it as
  `code ETIMEDOUT`, never `killed`) and a leftover `.install-running` marker is explained — the last
  output lines of BOTH streams (each capped at 200 chars in the message, whole in `details`), says so when
  nothing was captured, writes the full captured output to `$TIZEN_LOGS_DIR` (default
  `<tmp>/tizen-sdk-skills-logs/<runner>-<timestamp>.log`) and names it, and points at the installer's
  `.install.log` / `.install-result`; `errors[0].details` carries the same lines. The installer scripts
  now keep their own log — `tizen-sdk-install.ps1` writes a transcript to `<install>\.install.log` and
  repeats the failure verdict on stderr, `tizen-sdk-install.sh` mirrors its stderr into
  `<install>/.install.log` — and print the path on success and failure.
- **`install-app` with several devices connected was classified as `io_error` (`TIZEN_SDK_IO_E001`) and
  exposed the shell command line** (`common/lib/core/project.js`, §4.2). Sibling commands return
  `multiple_devices` (`TIZEN_SDK_DEVICE_E002`). `installApp()` now resolves the target device in JS
  before the script runs (explicit serial, else exactly one online device) and returns
  `device_not_found` / `multiple_devices` with the serial list itself; a "Multiple devices found" script
  exit is mapped to `multiple_devices` too, and the generic install failure reports the script exit code
  and its key output lines instead of Node's `Command failed: <full command line>`. New
  `classifyInstallFailure()` holds the output→envelope mapping. Docs
  (`common/agents/tizen-install-app.md`, `tizen-cli/skills/tizen-install-app/SKILL.md`) updated.
- **"Is Node.js installed?" was routed to the generic `doctor` sweep in 1 of 3 prompt runs**
  (`tizen-sdk.check-node.prompt-*`, §4.2). Neither `check-node` description mentioned doctor, so the
  broader command won the tie. The `tizen-check-node` skill descriptions (common + tizen-cli), the
  `check-node` command description (`check.ts`) and the `tizen-sdk` routing table now carry the exact
  prompt phrasings, state that a Node.js-only question is answered by `check-node`, and say explicitly
  that `--doctor` / core `doctor` is a whole-setup sweep and not that answer.
- **`playwright-test` said "Node.js executable was not found on PATH" for two different failures**
  (`common/lib/core/playwright-test.js`, §4.2). `resolveNodeRuntime()` returned one string for a
  missing `node` (spawn ENOENT) and for a present `node` whose `--version` exited abnormally; only the
  parenthesised `exit N` told them apart, which led to a wrong diagnosis. It now returns a `reason`
  (`not_found` / `spawn_failed` / `timeout` / `exited`) with exit code, signal and stderr tail, and the
  new `describeNodeRuntimeFailure()` produces distinct envelopes: `node_not_found` ("install Node.js /
  fix PATH") for a missing executable, `execution_error` quoting the exit code and stderr ("Node.js is
  on PATH but does not run — repair/reinstall, do not install a second copy") for a broken one, and a
  timeout variant. Skill/agent docs list the two categories.
  Regression tests for all five in `common/lib/tests/tc-report-followups.test.js`.
- **`device-manager --action stop` could hang forever** (`tizen-device-manager.ps1` / `.sh`).
  Its last-resort `sdb shell poweroff` never returns when the guest's sdbd accepts the
  connection but does not answer — seen with a TV emulator whose guest had frozen, and with a
  row sdb kept after the emulator process was gone — so the action blocked past every caller's
  timeout (the device-tier TC, the run driver's teardown). The call is now bounded to 15 s per
  device, and a new Method 5 restarts the sdb server to drop phantom rows, naming any row that
  comes back instead of waiting on it. Worst case on Windows is now ~50 s; the
  `device-manager.stop` TC's `timeout_sec` goes 60 → 120 to leave margin.
- **`launch-emulator` without `--vm-name` tried to launch a VM named `t` on Windows**
  (`tizen-emulator-manager.ps1`). With exactly one VM, PowerShell unrolled the one-element array
  returned by the list helpers into a bare string, and `$vms[0]` returned its first character
  (`No emulator VM named 't' exists`). `ConvertTo-VmNames` / `Get-VmList` now return a real
  array and the call site wraps it in `@()`. Hardening added alongside in both `.ps1` and `.sh`:
  the already-running check waits (≤15 s) while an online emulator row still shows `<unknown>`
  as its name right after a boot, and when em-cli refuses a launch but sdb shows the VM online
  the action reports that serial as success. Source guards for both fixes in
  `common/lib/tests/emulator-stop-launch-guards.test.js`.
- **`pnpm link --global` fails on current pnpm** (`ERR_PNPM_LINK_BAD_PARAMS: You must provide a
parameter`). pnpm 10 removed the `--global` flag and pnpm 11 removed the no-argument
  `pnpm link` too; the documented way to put the standalone `tizen-sdk` launcher on PATH is now
  `pnpm add -g .` from `tizen-cli/` (undo with `pnpm remove -g tizen-cli-plugin-tizen-sdk`).
  Updated `tizen-cli/README*.md`, `docs/tizen-cli/build-and-install*.md` (troubleshooting rows
  for `ERR_PNPM_LINK_BAD_PARAMS`, `ERR_PNPM_NO_GLOBAL_BIN_DIR` and `command not found`),
  `tests/README.md`, the launcher header comment, and the CI workflow comment.
- **RDS benchmark script and docs** (`common/lib/tests/manual/benchmark-rds.js`,
  `docs/rds/RDS_BENCHMARK*.md`, follow-up to the timing instrumentation). Phase C now restores
  every source file it modified (also on Ctrl+C), never creates a marker file in the project,
  covers `.cs` / `.css` / `.html` / `.xaml` and keeps a UTF-8 BOM and shebang / XML declaration /
  doctype lines first; its baseline install no longer disappears with `--build false`, and the results table
  looks rows up by iteration number. A failed `install --reset-rds` aborts the run instead of
  being reported as complete; the package path comes from `--package` or the build envelope
  instead of a guessed `Debug/<dir>-1.0.0.tpk`; bare `--build` no longer swallows the next
  option (`--no-build` added); the plugin-cache fallback uses `plugin-cache.js`. The CI test
  runs on Windows too and measures the instrumentation overhead on an empty phase; the docs
  describe Phase C, the real env vars, the optional `--device-serial`, the quoted cmd.exe
  `set "TIZEN_BENCHMARK=1"` form, and what `rds_timings` on a full install covers.

## [1.3.0] — 2026-09-18

### Added

- **RDS fast deploy in `tizen-install-app` / `tizen-build-project`** (`common/lib/core/rds/`,
  ported from the VS Code Tizen extension; no npm dependency on the plugin path — the XXH3-128
  hasher and `picomatch` are vendored, `fs-walk.js` replaces `glob`). After one full install of
  a project's Debug output on a device, `install` compares the host baseline
  (`.tizen-rds/*.json`, hashes byte-identical with the extension's state files) with the current
  build output and pushes only the changed files into the installed app (`sdb push` of a staged
  batch, batched `rm -f` for deletions), then relaunches it; when nothing changed it only
  relaunches. The envelope's `deploy_type` reports `"full"` (regular `tz install`), `"rds"` or
  `"fast-deploy"`; `build` records the build manifest after a successful build when the project
  was deployed before. Eligibility: native / web / .NET projects only (no platform/GBS, `.rpm`,
  `.rpk`), package inside the tracked Debug output tree (`Debug/`, `bin/Debug/<tfm>/`), and any
  change to `tizen-manifest.xml` / `config.xml` takes the full path. `TIZEN_RDS_ENABLED=0` is
  the kill switch; `install --reset-rds` removes the host-side `.tizen-rds/` directory
  (`result.rds_state: "reset"`, `io_error` when it cannot be removed) and cannot be combined
  with `--run`. Documented in both `tizen-install-app` SKILL.md variants and the agent; plan
  and Tizen 11 real-device verification notes in `docs/rds/RDS_FAST_DEPLOY_PLAN{.en,}.md`.
- **Parallel package downloads in every SDK installer.** `--download-jobs <1-8>`
  (default 4) on `tizen-sdk-install`, `tizen-sdk-install-custom-repo`, `tizen-platform-install`,
  `tizen-tv-sdk-install`, `tizen-download-emulator-package`, `tizen-download-mobile-platform`
  and `tizen-update-package` (CLI runners, `.sh` and `.ps1`, and the `.sh --detach` path):
  packages are fetched by a worker pool (`download_queue_parallel` in `lib/common.sh`,
  `Invoke-ParallelDownloads` Start-Job workers in `lib/common.ps1`) instead of one after
  another; extraction stays at 3 concurrent jobs because it is disk-bound. Each download goes
  to a `.tmp` file that is renamed only after the ZIP validates, transient failures are retried
  up to 3 times (the robocopy merge too, on exit 8/11/16, with `/FFT` and the log tail in the
  failure reason), a stalled PowerShell download times out (`TimeoutSec`), bash workers run in
  their own process group so INT/TERM/HUP kills the whole curl subtree, a mkdir-based lock keeps
  the progress counter race-free, and the scripts print timestamped per-package progress plus
  the total elapsed time (`format_duration` / `Format-Duration`).
- `dlog-analyzer` one-shot device-log actions, so every log request has a single owner:
  `log-dump [serial] [--filter "<spec> …"] [--lines <n>] [--output <file>]` dumps the current
  dlog buffer once (`sdb dlog -d -v threadtime`), returns the tail in the envelope and always
  writes the complete dump to a file; `log-clear [serial] --confirm` clears the buffer
  (`sdb dlog -c`) and refuses with `user_input_required` + `suggested_fix` when `--confirm` is
  missing. Filterspecs are screened (`<tag>[:<V|D|I|W|E|F|S>]`) before reaching the shell.
  Exposed in the plugin runner (`dlog-analyzer-cli.js`), the tizen-cli command
  (`--action log-dump|log-clear`, `--filter`, `--lines`, `--output`, `--confirm`), both
  SKILL.md variants and the agent, with unit tests and a `safe`-tier TC for the gate.
- Standalone launcher `tizen-cli/bin/tizen-sdk.js` (`tizen-sdk <command>`): runs the built
  plugin bundle without the tizen-cli host by calling its `run(args)` and mapping the result
  to the exit code (0 success, 1 failure). Registered as the package `bin`, copied to
  `dist/bin/` on build so a release ZIP runs via `node dist/bin/tizen-sdk.js`, and reports
  `PLUGIN_NOT_BUILT` when `dist/` is missing. `tests/runner.mjs` already falls back to a
  `tizen-sdk` binary on PATH. The envelope's `user_command` (and the no-argument `usage`
  line) now use the prefix the user typed — `tizen-sdk` standalone, `tizen-cli tizen-sdk`
  in the host — overridable via `TIZEN_SDK_USER_COMMAND_PREFIX`.
- **VS Code extension: Codex CLI as an install target.** `tizenAiExtension.targets` gains
  `codex` and `all` (`both` still means Claude Code + Cline); `auto` detects `~/.codex` (or
  `CODEX_HOME`) and OpenAI's Codex extension. The extension writes the same layout as
  `common/setup/setup.sh` does for Codex: the versioned runner cache under
  `~/.codex/plugins/cache/tizen-platform/tizen-sdk-skills/`, skills into the shared
  `~/.agents/skills/` (a cross-tool directory that also holds the user's own skills; the install
  manifest records what was written there, and removal deletes only those folders), agents
  converted to `~/.codex/agents/*.toml` with the bundled
  `lib/tools/agent-convert.js`, the two guard scripts plus `~/.codex/hooks.json` (written only
  when missing or tagged with our `_source`), and the shared guard document — followed by the
  Codex-specific cache-root, 30 s `--background` and sandbox-escalation notes — inserted into
  `~/.codex/AGENTS.md` between `<!-- tizen-sdk-skills:begin/end -->` markers. The marker
  handling is stricter than the shell twin's: a section is only the text between a begin line
  and its matching end line, so a begin with no end (a hand-truncated file), an end with no
  begin, or a marker that is indented or quoted inside a sentence is left as the user's text —
  nothing after a broken marker can be deleted, a complete section is still installed, and the
  stray line is named in the log; the file's own line endings (CRLF or LF) are kept; duplicate
  sections collapse into one. Show Install Status validates the cache, skills, one TOML per
  agent, hooks.json and the four AGENTS.md lines; Remove and `vscode:uninstall` strip exactly
  what was written. New vscode-free modules `codexLayout.ts` and `guardSection.ts` carry the
  paths and the marker logic, with unit tests for target resolution, hooks.json tagging,
  section insert/replace/strip (orphan markers, CRLF, duplicates), and the
  install/upgrade/remove paths against a temporary HOME.

### Changed

- **Every device/emulator log request now routes to `tizen-dlog-analyzer`.** The
  `sdb-helper` intents `log-stream` / `log-save` / `log-clear` no longer build or run
  `sdb dlog …`; they return a handoff envelope (`suggested_skill: tizen-dlog-analyzer`) whose
  new `result.note` names the dlog-analyzer action to run (`log-dump`, `log-clear --confirm`,
  `start start-monitoring`). Trigger phrases ("tail the logs", "show logs", "로그 보기",
  "clear logs", "dlog clear", …) moved from the sdb-helper skill/agent descriptions to the
  dlog-analyzer ones; the PreToolUse guard text, the tizen-cli `tizen-sdk` router table and
  the docs say the same. The dlog-analyzer skill documents the two layers — one-shot
  `log-dump` / `log-clear` vs. continuous collect/analyze — and its "never raw sdb" rule now
  covers dump and clear as well.
- `sdb-helper` log intents are matched after the shell block, so an explicit shell request
  that merely mentions `tail` or a `.log` path ("run shell command tail -n 20
  /var/log/messages") stays `shell-command` instead of being classified as a log request.
- `list-templates` envelopes carry `result.tv = { profile, web: [...], dotnet: [...] }` whenever the
  TV SDK is installed — on typed calls such as `--type webapp` too (new `TV_PROFILE=` / `TV_WEB=` /
  `TV_DOTNET=` machine lines from the scripts). The `tizen-create-project` skill and agent now
  show the Samsung TV **web** templates next to the tizen webapp ones for a web-app request
  ("웹앱 만들어줘"), and the whole TV template list next to the per-type lists for a generic
  "타이젠 앱 만들어줘"; `result.tv` is the only evidence the TV SDK is installed, and a TV pick is
  created with `--type tv`. The generic listing shows `result.templates.platform` (GBS samples
  such as `dali-demo`) as its own "Platform 앱" group. The agent's type list also names all six
  types again (`rpk` was missing from its prompt).
- The PowerShell package-install worker (download-if-missing + entry-by-entry unzip +
  mutex-serialised robocopy merge + manifest) and its Start-Job driver loop live once in
  `lib/common.ps1` (`Get-PackageInstallWorker`, `Invoke-ParallelPackageInstall`,
  `ConvertTo-DownloadItems`) instead of seven near-identical copies across the installer
  scripts; the tizen-sdk-install 404 fallback and optional-RS handling are parameters of the
  shared worker. `-ExtractJobs` was removed from every `.ps1` (it was never reachable from the
  CLIs); extraction concurrency stays at the previous default of 3. `sdk.js` builds the
  `-DownloadJobs`/`--download-jobs` pair through one `downloadJobsFlags()` helper.
- Values spliced into a shell command line go through one shared screen,
  `common/lib/core/shell-safety.js`, instead of ad-hoc quoting at each call site (it rejects
  `"`, `` ` ``, `$`, `;`, `|`, `&`, `<`, `>`, line breaks and a trailing backslash, and leaves
  spaces, parentheses, apostrophes and non-ASCII alone), with unit tests for it,
  `envelope/mask-secrets.js` and `cli/password-file.js`, which had none.
- **Samsung certificates are documented as TV-target-only.** The `tizen-certificate-manager`
  skill (plugin and tizen-cli variants), its agent, the build-project skill/agent, the install-app
  skill and the certificate guides/walkthroughs (en/ko) state that a Samsung online-CA certificate
  and a `create-samsung-profile` profile are valid only for the TV emulator
  (`tizen-create-emulator --profile tv`, after `tizen-tv-sdk-install`) and real Samsung TVs whose
  DUID is in the distributor certificate. The agent must confirm the target before any
  `generate-samsung-*` action: Samsung flow for the TV emulator / Samsung TV, `generate-author` →
  `create-profile` (after saying so) for a standard Tizen emulator, and a question about the
  target when a Samsung certificate is requested without one. DUIDs come from the TV target, and a
  certificate error when installing a Samsung-signed package on a standard emulator is expected
  rather than something to work around.
- `tizen-dlog-analyzer` binaries (Linux, Windows) updated to v0.1.2.dev0.

### Security

- **Shell injection through model-chosen values.** An explicit `--serial` (every sdb command
  line), the project / parent / package paths of `create`, `build` and `install`, the
  `--zip-path` of `install-rootstrap` and `tv-sdk-install-from-zip` (also handed back as
  `suggested_fix.command`), and the GDB `--binary` path reached `execSync` inside nothing but
  a pair of double quotes. They are now screened with `shell-safety.js` and rejected as
  `invalid_parameters`; `resolveSerial()` checks the serial once for all callers.
- `sdb-helper` `shell-command` on Windows refuses a device command containing `"` or `%`:
  cmd.exe toggles quoting on every quote and expands `%VAR%` inside quotes, so the old
  unescaped interpolation let a quote in the request run the rest of the line on the host.
- **Certificate passwords in error text.** `tz cert` / `tz security-profiles add` failures
  copied tz's stdout/stderr — and execFileSync's `error.message`, which is the full argv with
  `-p <password>` — into the envelope. The password values are now masked in those messages
  (field-name masking cannot see inside a string).
- `mask-secrets.js` also recognises camelCase secret suffixes (`clientSecret`, `sessionToken`,
  `userPass`); before, a camelCase field was masked only if it had been added to the exact-name
  list by hand.
- Detached (`--background`) job stdout/stderr files are created 0600, and
  `samsung-reveal-password`, whose output is the password in clear, refuses `--background`.
- **PreToolUse guard hooks: git-prefix bypass.** `is_git_command` exempted the whole command
  line once its first token (after a `cd`/`VAR=` prefix) was `git`/`gh`, so
  `git --version && <anything>` skipped every rule. Both hooks now split on unquoted
  `&&`/`||`/`;`/`|`/newlines (quotes honoured, redirections excluded) and exempt only when every
  simple command is git/gh, `cd` or a bare assignment. Negative cases added to `hooks.test.sh`.

### Fixed

- **RDS fast-deploy hardening.**
  - Device-shell arguments: `sdb shell` re-parses its argv through the device's `/bin/sh`, so
    every device path RDS composes is validated against a strict allowlist
    (`rds/device-shell.js`) and single-quoted before it reaches `rm -f` or `cat`. Before, only
    `;`, `$` and backticks were rejected: a deleted `my icon.png` split into two words (the `rm -f`
    silently failed while state recorded the delete), `pages/[id].js` globbed, and `|` / `>`
    ran as root. Manifest package IDs are screened with the same `[A-Za-z0-9._-]` alphabet the
    install scripts now use for app ids.
  - Wi-Fi devices: staging directories were named after the serial, and a TCP serial
    (`192.168.0.10:26101`) contains `:`, which is illegal on Windows — `mkdirSync` failed and
    RDS silently never engaged. They are `mkdtempSync` directories now.
  - `[RDS] …` progress lines went to stdout in front of the JSON envelope and broke
    `JSON.parse` for every consumer; they go to stderr.
  - Multi-device state: a full install to device B regenerated the shared baseline without
    recording what changed, so device A's next install compared the new baseline against
    itself, saw zero drift and reported a no-op `fast-deploy` while running stale files.
    `updateRdsState()` reconciles first and promotes the drift into a numeric changelist group
    other devices still receive; reconcile replaces the pending `next` group instead of
    composing stale entries from an aborted attempt onto it; `deploy-state.json` is committed
    before the group is promoted so a crash cannot reuse a `deployId`; and state writes are
    atomic (tmp + rename), so a truncated `deploy-state.json` no longer reads back as `null`,
    re-initialises the project and wipes every other device's groups.
  - A device marker _behind_ host state (emulator snapshot restore, re-flash, shared serial) is
    rejected like one ahead of it (`marker-behind`) instead of skipping every group the device
    never received. `getAppInstallPath` tiers 3/4 relied on `sdb shell test -d` failing, but
    sdb exits 0 regardless of the remote status, so tier 3 always "succeeded"; the probe is
    `test -d X && echo <marker>` with the marker checked on stdout.
  - RDS only engages when the package sits inside the Debug output tree the scanners track;
    installing a Release/Test package previously short-circuited to `fast-deploy` without
    installing it. A delta touching `tizen-manifest.xml` / `config.xml` is always `full`
    (pushing the file cannot re-register privileges, app-controls or app IDs).
  - `app_id` in the RDS success envelope was the manifest _package_ ID while the full-install
    path reports the launchable app ID; both now read `<tizen:application id>` /
    `<ui-application appid>` (`parseWebAppId()` / `parseManifestAppId()`). With an explicit
    `--device-serial` the RDS primitives could be the first sdb call of the session and hang on
    a cold daemon that inherits the pipe; `installApp()` runs `sdb start-server`
    (`sdb.js ensureSdbServer`) first. Files pushed from a Windows host arrive `0777 root:root`
    on the device; `pushDeltaFiles()` runs `chmod go-w` while still rooted so they match the
    installer's `-rw-r--r--`. One BFS `findFiles` (shallowest match wins, `node_modules` /
    `bin` / `obj` pruned) replaces two depth-first walkers, so `MyApp.Tests/*.csproj` no longer
    beats `MyApp/MyApp.csproj` and a built .NET project's `tpkroot/tizen-manifest.xml` copy is
    never taken for the source manifest.
  - `--reset-rds` reports `io_error` when `.tizen-rds/` could not be removed (locked file)
    instead of claiming success. New `rds-device-shell.test.js`, deploy-service / sdb /
    app-install-path cases and a 5 MiB streaming-hash parity test; the tests that spawn the
    POSIX fake-sdb fixture skip on win32 (pinned to LF so a Windows checkout runs under WSL).
- **Parallel download/extract hardening.**
  - `download_queue_parallel` (lib/common.sh) ran a bare `rmdir` of a lock directory that
    does not exist on a fresh run; under the callers' `set -euo pipefail` this aborted
    `tizen-platform-install.sh`, `tizen-tv-sdk-install.sh`, `tizen-download-emulator-package.sh`,
    `tizen-download-mobile-platform.sh` and `tizen-update-package.sh` before a single worker
    started (only `tizen-sdk-install.sh` survived, because it calls the function inside `if !`).
    It also handles an empty queue, restores the caller's INT/TERM/HUP traps instead of clearing
    them, and no longer expands a possibly-empty array under `set -u` (bash < 4.4 / macOS).
  - `tizen-update-package.{sh,ps1}` lost the result line the marker records: bash died with
    `RESULT_LINE: unbound variable` after a successful update (no marker written), PowerShell
    wrote an empty `Result:` that `sdk.js` could not parse, so the update was re-launched forever.
  - Resume runs re-downloaded every package before skipping it: the download queue is now built
    from the packages that survive the resume / same-version / meta-package filter, in every
    installer (.ps1 and .sh).
  - `Invoke-ParallelDownloads` rejected an empty item list (`update-package` with everything
    current); `Format-Duration` rounded instead of truncating (2m40s printed as `3m 40s`);
    `tizen-download-mobile-platform.ps1` tested a never-assigned `$iotZip` around the 32-bit
    IOT pkg_list fallback; `tizen-sdk-install.sh --detach` did not forward `--download-jobs`.
  - An invalid `--download-jobs` in any sdk CLI runner produced a raw Node stack trace; it is
    now the `invalid_parameters` usage envelope on stderr (exit 1), and the custom-repo runner
    uses the same validator as the others. The shell scripts validate the value while parsing
    arguments rather than after the package list has been downloaded and resolved.
  - Start-Job download/extract workers now enable TLS 1.2 themselves (a child powershell.exe
    does not inherit the parent's `ServicePointManager` setting) and tolerate an abandoned
    merge mutex left by a timed-out worker instead of failing the next package.
- `create-project` / `list-templates`: the Samsung TV SDK was reported as "not installed"
  (`template_not_found` for `--type tv`, no `tv:` block in the untyped list) whenever the TV
  extension sat under a different `tizen-X.Y` platform than the newest one — e.g. tizen-11.0
  active, TV extension on tizen-10.0. Both script twins now verify each `tv-samsung-*` profile
  against `platforms/tizen-<ver>/tv-samsung` or `platforms/tv-samsung-<ver>` (newest first)
  instead of only the active profile's folder. TV template names are taken whole (a name with a
  space no longer loses its tail).
- `tizen-certificate-manager` (SKILL.md and agent): the "run a command personally" option
  handed Windows users the MSYS path the Bash locate block returns (`/c/Users/...`). Pasted
  into cmd.exe or PowerShell, Node resolved it as `C:\c\Users\...` and failed with
  `MODULE_NOT_FOUND`. The docs now require converting the resolved path with `cygpath -w`
  and handing over the double-quoted `C:\Users\...` form, which works in cmd.exe, PowerShell,
  and Git Bash alike, with a Windows example next to the existing Linux one.
- `emulator-manager-cli.js` / `manageEmulator()` accept the plural `list-vms`,
  `list-platforms` and `list-templates` as aliases of the singular em-cli actions. The
  project runner's action is the plural `list-templates`, so callers guessed `list-vms` here
  and got `Unknown action: list-vms`; `normalizeAction()` now maps the plural onto the em-cli
  spelling (the envelope's `command` reports the canonical action) and a made-up action is
  still refused. Unit tests cover the aliases and the pass-through of unknown values.
- `https-proxy-agent` is a declared runtime dependency of the root package. `samsung-api.js`
  loads it optionally to tunnel Samsung online-CA calls through `HTTPS_PROXY`; when it was
  absent the client silently fell back to a direct connection, so `samsung-login` and
  `generate-samsung-*` failed behind a corporate proxy.
- `check-project-writes.sh` denied any `touch`/`New-Item`/`tee`/`Set-Content` that merely
  co-occurred with `config.xml` in the same line (e.g. reading the manifest and touching a
  marker file); the writer now has to name the project file itself.
- `tizen-install-app --run` on Samsung TV images (TV emulator, real TVs): the install
  scripts read the launchable app id from the package manifest (`.wgt` `config.xml`
  `<tizen:application id>`, `.tpk` `tizen-manifest.xml` `appid`) instead of depending on
  `app_launcher -l`, which a non-root TV shell leaves empty — the envelope's `app_id` was
  `null` and the launch was never attempted. Every id, whichever source it came from, is
  checked against the Tizen ID alphabet (`[A-Za-z0-9._-]`) before it reaches a device shell
  command. When `app_launcher -s` prints no `successfully launched`, the launch is retried
  with the TV launcher `0 was_execute <app-id>` and accepted only on this app's own
  `app_id[<id>] launched` / `resumed` line;
  `app_running` stays `null` there (`-S` is silent too). The `tizen-sdb-helper` `launch`
  intent gains the same fallback (`fallbacks` + an `accept` predicate in
  `runWithFallbacks`), which the SKILL.md had documented but the runner never had. Both
  SKILL.md variants (`common/skills`, `tizen-cli/skills`) describe the fallback.
- `tizen-screenshot` control-panel removal cropped out the real screen on a Samsung TV
  emulator: the host-side capture's control-panel heuristic (`tizen-screenshot.ps1`/`.sh`)
  detects chrome to discard by scanning for a sustained run of grayscale-looking columns,
  which assumes any such run is a narrow sidebar. On the TV skin the app's own light
  background satisfied that test across most of the window width, so the heuristic
  discarded the real 16:9 display and kept only the narrow remote-control graphic beside
  it. The detected region is now only treated as a control panel when it is a minority of
  the window width (`max_panel_fraction = 0.5`); a wider match skips the crop and keeps the
  full capture instead of discarding the real screen. The bound comes from the shipped
  skins: at the smallest 1/4x scale the TV remote is 134 px beside a 480 px display and the
  general-skin key window sits beside a 320 px HD720 display, so a real panel stays well
  under half the window while a light app screen matched as "panel" spans most of it. The
  Python post-processing block is now byte-identical in `tizen-screenshot.sh` and `.ps1`,
  and `common/lib/tests/screenshot-postprocess.test.js` pins that parity and the threshold,
  and (when Python + Pillow are present) runs the block against synthetic TV, split-panel,
  1/4x right-edge-panel and dark-bezel captures. The skill's CLI-runner headers now route Windows Claude Code
  (Git Bash) to the Bash block like every other skill — wrapping the PowerShell block in
  `powershell -Command "..."` from bash let bash expand `$CLI`/`$env:USERPROFILE` first and
  PowerShell failed to parse the result.

## [1.2.0] — 2026-09-10

Hooks auto-merge on install, `launch`-based .NET debugging, RPM parity for the PowerShell
installer, and Windows em-cli fixes. First release published from
[Samsung/tizen-agent-skills](https://github.com/Samsung/tizen-agent-skills).

### Added

- Setup scripts now merge the PreToolUse guard hooks into the host's `settings.json`
  automatically (`common/lib/tools/merge-hooks-json.js`) instead of only printing a snippet
  to paste by hand. Foreign entries are preserved, this plugin's stale entries are replaced,
  the file's indentation and line endings are kept, and a pristine `settings.json.tizen-backup`
  is written once. Gemini CLI prints the manual snippet from the same generator.
- `remote_path_not_found` (`TIZEN_SDK_IO_E003`) — `sdb pull` of a file that does not exist on
  the device is reported with a do-not-retry fix and sdb's own "No such file" line.
- Guard rule 16 denies hunting for the `sdb` binary with `which` / `where` / `find`; the
  runners resolve it themselves.
- Emulator launch result fields `timeout_sec`, `waited_ms` and `emulator_keeps_running`.

### Changed

- **.NET remote debugging defaults to `launch` instead of `attach`.** Tizen has no CoreCLR
  debug transport, so attaching to a running process cannot work. A shared
  `resolve_app_id` / `Resolve-AppId` helper fails with the list of installed apps when the
  app id is unknown, `launch_app` output is captured, and the envelope leads with "suspended
  before Main(), no window until F5".
- `tizen-sdb-helper` is rewritten runner-first ("ROUTE HERE FIRST"); `tizen-remote-device`
  triggers on a bare "connect to <ip>"; `tizen-playwright-test` and `tizen-webapp-debug` gained
  an "Inputs — how to obtain (no sdb)" section.
- The emulator `--timeout` is documented as a wait cap, not a lifetime: the emulator keeps
  running after the runner returns.
- A certificate password passed on the command line now produces an exposure warning.
- Codex sandbox: project `list-templates` / `create` moved to the escalated list (a sandboxed
  run listed zero web templates for an SDK that had them), and `sandbox.js` recognises the
  runners' own symptom phrases so a sandbox-blocked call gets `sandbox_blocked` with
  `escalate: true`.

### Fixed

- Windows: `Invoke-EmCli` returned a `$null` exit code and wrote its output to the console
  instead of the pipeline, so **every healthy em-cli call was reported as a failure**
  ("produced no output at all"). This was a regression of the 1.1.2 em-cli hardening; the
  same fix is applied in `tizen-device-manager.ps1`.
- The PowerShell installer supports `.rpm` packages produced by GBS (Platform) builds like the
  Bash one: push, `sdb root on`, `rpm -ivh --force` (retry with `-Uvh`), launch
  `/usr/bin/<name>` as `owner` with the Wayland / XDG / DBus environment, verify with `rpm -q`.
  RPM platform apps now report `APP_RUNNING=yes|no`, so the envelope no longer shows
  `app_running: null`, and the docs state that `.rpm` is a launchable package.
- Detached jobs record the script `child_pid` in a wrapper-owned `<id>.child` sidecar that
  `readJobMeta()` merges, ending a read-modify-write race that lost the child pid and log
  file on fast hosts.
- `sdb pull` of a missing remote file no longer loops; Windows backslashes in remote paths
  are normalised instead of rejected (also in `screenshot`), and `push` checks the local path
  first.
- Hooks auto-merge follow-up: the pre-rename `hooks/tizen-sdk-agents` directory is deleted
  only after the `settings.json` merge succeeded (deleting it on snippet fallback broke hooks
  that worked before the upgrade); `claude validate` checks all three guard scripts; the
  `common/hooks/check-` marker matches only the exact guard names so an unrelated user hook is
  never claimed and removed; CRLF / LF line endings are preserved.

### Documentation

- The 29 paired SKILL.md files were audited against their runners: `--arch` default
  `x86_64`, GDB `--port` 5039, `--platform-version` required, screenshot default output and
  result fields, rootstrap metadata source, `sdb forward --remove` gate, device-manager
  `--vm-name`, build-failure diagnostics location. RPK parity added to four tizen-cli skills;
  a tizen-cli doc claiming GBS produces `.tpk` was corrected.
- Skill / agent / command counts synced with the tree (29 skills, 24 agents, 34 commands, 31
  tizen-cli skills); a "Project at a Glance" table with a re-measure command per row was
  added to both READMEs.

## [1.1.2] — 2026-09-10

Fixes for the Codex CLI host and for Windows 11 24H2.

### Added

- Codex sandbox awareness (`common/lib/core/sandbox.js`). Codex's default `workspace-write`
  sandbox blocks TCP sockets and writes outside the workspace and, on Linux, kills detached
  jobs when the exec call ends. `--background` and `job-cli.js run --script` are refused
  inside the sandbox with `sandbox_blocked` (`TIZEN_SDK_SANDBOX_E001`) and a
  `suggested_fix.command` to re-run with escalated permissions; a sandboxed job that vanishes
  is `sandbox_job_lost` (`TIZEN_SDK_SANDBOX_E002`); every other failure inside the sandbox
  gains a warning. Guard rule 12 and a Codex paragraph in every device / emulator /
  certificate / debug skill say what must run escalated. `TIZEN_SANDBOX=on|off` overrides
  detection.
- `permission_denied` (`TIZEN_SDK_IO_E002`) for certificate profile writes refused by the OS
  or the sandbox, naming the file and the escalated re-run.
- `tizen-sdb-helper` agent definition (single sdb actions: launch / kill, log tail, shell,
  port forward, reboot), bringing the agent set to 24.

### Fixed

- `check-disk-space` and the SDK install pre-check no longer report "0 GB free" on Windows 11
  24H2, where `wmic` is gone. Probe chain: statfs → PowerShell `Get-PSDrive` →
  `fsutil volume diskfree` → `wmic` (`df` on POSIX); when nothing can measure the drive the
  check warns and proceeds instead of blocking the install. `check-node` trusts the
  interpreter running the runner instead of spawning `node --version` through a sandboxed
  shell PATH.
- The SDK installer receives the resolved install path explicitly (`--path` / `-Path`). The
  resolver order is `~/.tizen.sdk.path.config` → `TIZEN_SDK_PATH` → `~/tizen-sdk` → OS
  default, and a `TIZEN_SDK_PATH` pointing at a Tizen Studio tree is ignored, so tizen-sdk
  is no longer unpacked into `~/tizen-studio`.
- `list-templates` detects the installed `tizen-X.Y` profile instead of hardcoding
  tizen-10.0, and an empty list for the requested type is a `template_not_found` failure
  naming the profile and the fix rather than `{"webapp": []}` with status success.
- `generate-author` writes the `.pwd` password sidecar itself (mode 0600, never overwriting)
  when `tz cert` does not; the build preflight rejects a profile whose author certificate has
  neither a sidecar nor a stored password. Under Codex the Samsung Account browser login is
  documented as an escalated detached job, and the login URL is relayed as progress.
- Emulator manager: em-cli failures are no longer all reported as Java / JNA crashes — the raw
  em-cli output is fenced and only that text is classified, an exit without output is
  explained as a blocked or hung JVM with its exit code, read-only em-cli calls are capped at
  120 s (`TIZEN_EMCLI_TIMEOUT` / `TIZEN_EMCLI_TIMEOUT_MS`, exit 124), and on Windows every
  em-cli call runs with file-redirected stdio instead of an inherited console that hung
  `list-vm` for the runner's 30-minute ceiling. A failed `list-vm` on the launch path is a
  failure, not "no VMs".
- Installers no longer write a `# Tizen SDK Configuration` comment header into `sdk.info`,
  which crashed Tizen CLI's property parser and broke `tizen package -t rpk`. Existing
  installs with the header or a UTF-8 BOM are repaired by `repairSdkInfo()` before a build
  and on `sdk-install` re-run.
- Guard rule 9 denies only debugger port forwarding; plain `sdb forward`, `--list` and
  `--remove` are allowed again.
- `device-manager-cli.js stop` (`--action stop`) works instead of failing with
  "Invalid timeout: stop".
- `install-rootstrap` accepts SDK-repository rootstrap definition names (`*.core.xml`), not
  only the timestamped form.
- `update-package` writes a `.package-update-result` marker so the Phase 1 re-run reports the
  real outcome instead of always returning the launcher envelope.
- `resolveSdkDataPath()` verifies that the configured directory is an SDK before using it. A
  machine without an SDK used to resolve to a phantom `~/tizen-sdk-data` and report success;
  a stale config now recovers through the `sdb` on PATH.

### Changed

- The certificate module resolves the SDK root from `~/.tizen.sdk.path.config` instead of the
  location of the `sdb` binary, so an SDK on a non-default drive or directory works.
- `tizen-screenshot` follows the shared "always show the envelope" rule, with the base64
  image replaced by a placeholder.

## [1.1.1] — 2026-09-09

### Changed

- First public release under `Samsung/tizen-agent-skills`. Internal mirror URLs, hostnames and
  personal paths were removed from code, docs and fixtures; private SDK mirrors are now passed
  explicitly with `--repo-url`.
- CI / release workflows, issue templates and the Claude Code marketplace manifest moved to the
  repository root (staged here under `_repo-root/`). Release tags are prefixed with
  `tizen-sdk-skills-`.

### Added

- `NOTICE` with third-party attributions, including the bundled `tizen-dlog-analyzer` binaries
  (see `common/tools/tizen-dlog-analyzer/NOTICE.md`).
- SPDX license headers on source files.

## [1.1.0]

### Added

- Codex CLI and Gemini CLI harnesses sharing the same `common/` setup implementation.
- `tizen-sdk-install-custom-repo` — install the SDK from a user-supplied package repository URL
  (validated against `pkg_list_{OS}-{64,32}` before anything is downloaded).
- `tizen-dlog-analyzer` skill and agent backed by prebuilt analyzer binaries (Linux / Windows).
- `tizen-playwright-test`, `tizen-remote-device`, `tizen-screenshot`, `tizen-sdb-helper` skills.
- Standard JSON Envelope required in every agent's final message.

### Changed

- Renamed from `tizen-sdk-agents` (inside the `tizen-ai-plugins` monorepo) to
  `tizen-sdk-skills`; plugin id, cache path, tizen-cli command and environment variable were
  all renamed — see the migration table in `README.md`.

## [1.0.0]

- Initial release of the VS Code extension (`vscode/CHANGELOG.md`) and the Claude Code / Cline /
  tizen-cli harnesses.

[Unreleased]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.14.0...HEAD
[1.17.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.13.0...tizen-agent-skills-v1.14.0
[1.16.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.12.0...tizen-agent-skills-v1.13.0
[1.15.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.11.0...tizen-agent-skills-v1.12.0
[1.14.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.10.0...tizen-agent-skills-v1.11.0
[1.13.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.9.0...tizen-agent-skills-v1.10.0
[1.12.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.8.0...tizen-agent-skills-v1.9.0
[1.11.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.7.0...tizen-agent-skills-v1.8.0
[1.10.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.6.0...tizen-agent-skills-v1.7.0
[1.9.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.5.0...tizen-agent-skills-v1.6.0
[1.8.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.4.0...tizen-agent-skills-v1.5.0
[1.7.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.3.1...tizen-agent-skills-v1.4.0
[1.6.1]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.3.0...tizen-agent-skills-v1.3.1
[1.6.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.2.0...tizen-agent-skills-v1.3.0
[1.5.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.1.2...tizen-agent-skills-v1.2.0
[1.4.5]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.1.1...tizen-agent-skills-v1.1.2
[1.4.4]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.1.0...tizen-agent-skills-v1.1.1
[1.4.3]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.0.0...tizen-agent-skills-v1.1.0
[1.4.2]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-sdk-skills-v1.4.1...tizen-sdk-skills-v1.4.2
[1.4.1]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-sdk-skills-v1.4.0...tizen-sdk-skills-v1.4.1
[1.4.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-sdk-skills-v1.3.1...tizen-sdk-skills-v1.4.0
[1.3.1]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-sdk-skills-v1.3.0...tizen-sdk-skills-v1.3.1
[1.3.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-sdk-skills-v1.2.0...tizen-sdk-skills-v1.3.0
[1.2.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-sdk-skills-v1.1.2...tizen-sdk-skills-v1.2.0
[1.1.2]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-sdk-skills-v1.1.1...tizen-sdk-skills-v1.1.2
[1.1.1]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-sdk-skills-v1.1.0...tizen-sdk-skills-v1.1.1
[1.1.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-sdk-skills-v1.0.0...tizen-sdk-skills-v1.1.0
[1.0.0]: https://github.com/Samsung/tizen-agent-skills/releases/tag/tizen-sdk-skills-v1.0.0
