# DALi Desktop Development Guide

English | [한국어](dali-desktop-guide.md)

The `tizen-dali-desktop` skill builds the DALi3 libraries on the developer's own machine (macOS,
Ubuntu, Windows) and lets you **create, run, test and debug DALi C++ apps in a desktop window**.
No emulator, package or signing is needed while you develop. When the app is ready for Tizen,
`package` builds a Tizen RPM from the same folder.

This guide covers what gets installed, how long it takes, what you gain, and a walk-through: create
an app, look up DALi3 APIs, run unit and UI tests, package it as an RPM, and debug it.

| Host                  | Status                                     |
| --------------------- | ------------------------------------------ |
| macOS (Apple Silicon) | Verified                                   |
| macOS (Intel)         | Same path (`x64-osx`), not verified        |
| Ubuntu                | **Verified**                               |
| Windows               | **Verified** (lldb for `debug` needs LLVM) |

## 1. Why develop on the desktop

```mermaid
flowchart LR
  subgraph desktop["Desktop loop (this skill)"]
    E1[Edit code] --> R1[run<br/>build + window in about 5 s] --> E1
  end
  subgraph tizen["Tizen loop (emulator or device)"]
    E2[Edit code] --> P2[package<br/>RPM build with GBS] --> I2[Install on an<br/>emulator or a device] --> L2[Launch] --> E2
  end
```

| Benefit               | What it means                                                                                                                                                                                                                                  |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fast edit–run loop    | After an edit, `run` builds and shows the window in about 5 seconds (measured below). No packaging, installing, emulator boot or device connection.                                                                                            |
| A real debugger       | The app and the DALi libraries are Debug builds, so a breakpoint lets you step from your code into DALi itself (`dali-core`, `dali-ui`) with source lines.                                                                                     |
| Current DALi3         | Uses DALi3 from dalihub (`dali-core`, `dali-adaptor`, `dali-ui`): by default the commits pinned in the runner, verified to build together, or each branch tip with `--latest`. New APIs are available before they reach an SDK emulator image. |
| RPMs on Apple Silicon | The same app is packaged as a Tizen RPM with GBS (a Colima container), also on an Apple Silicon Mac ([section 4.7](#47-package-for-tizen-rpm)).                                                                                                |
| UI tests              | DALi3 event injection (`EventFeeder`) taps views in the real window, and the test checks the text on screen. Verified on macOS (Apple Silicon) ([section 4.6](#46-ui-tests)).                                                                  |
| Exact DALi3 APIs      | `api` finds the real signatures in the installed DALi headers, so code does not call an API that is missing or deleted ([section 4.4](#44-writing-app-code-dali3-api-differences)).                                                            |
| Three ways in         | Every action except `api` works from a prompt (Claude Code and others), the `tizen-sdk` CLI and the VS Code Command Palette; `api` works from a prompt and the CLI.                                                                            |

There are limits. A desktop binary does not run on Tizen. For Tizen, build an RPM with `package`
([section 4.7](#47-package-for-tizen-rpm)) and install it on a device or emulator with DALi3 (the Tizen 10.0 emulator has DALi2
only). For a target with DALi2 only, build a Platform project (`dali-demo`) with GBS instead, and
change the UI code to `dali2-toolkit` ([GBS build](../platform-gbs-build.en.md)). C# NUI apps are
not covered.

## 2. What gets installed

Everything goes under the workspace `~/dali-workspace` (change it with `--workspace`). Only the
Homebrew packages on macOS go outside it.

### macOS

| Component           | Details                                                                                                                                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Homebrew packages   | `autoconf`, `automake`, `autoconf-archive`, `libtool`, `gettext`, `pkg-config`, `cmake`, `ninja`, `efl`, `jpeg-turbo` — the ones already installed are skipped. The macOS build of `dali-adaptor` uses EFL (ecore).       |
| vcpkg               | Cloned and bootstrapped in `~/dali-workspace/vcpkg`; triplet `arm64-osx` on Apple Silicon, `x64-osx` on Intel                                                                                                             |
| vcpkg packages (21) | `angle`, `bzip2`, `cairo`, `curl`, `expat`, `fontconfig`, `freetype`, `fribidi`, `gettext`, `giflib`, `glib`, `harfbuzz`, `libexif`, `libffi`, `libiconv`, `libjpeg-turbo`, `libpng`, `libwebp`, `pcre`, `pixman`, `zlib` |
| DALi sources        | `dali-core`, `dali-adaptor`, `dali-ui` from dalihub. By default only the commits pinned in the runner, verified to build together (`--depth 1`); `--latest` takes each branch tip                                         |
| DALi build          | CMake + Ninja with `CMAKE_BUILD_TYPE=Debug`, installed into `~/dali-workspace/dali-env`                                                                                                                                   |
| `setenv`            | Environment file for building by hand in a terminal (`source ~/dali-workspace/setenv`)                                                                                                                                    |

### Ubuntu

`setup` checks the apt package list of [dalihub/dali-ci-env](https://github.com/dalihub/dali-ci-env).
When packages are missing and setup runs as root or `sudo -n` works (passwordless sudo, or a
password sudo still has cached), the runner runs `apt-get update` and
`apt-get install -y --no-remove …` itself; the output goes to `logs/apt.log`. Otherwise it
returns a `needs_action` result holding the `sudo apt-get install -y --no-remove …` line for you
to run. `libefl-all-dev` needs `libcurl4-openssl-dev`, which conflicts with
`libcurl4-gnutls-dev`: when the latter is installed, `setup` returns `needs_action` with
`sudo apt-get remove -y libcurl4-gnutls-dev` first. Run `setup` again afterwards.

### Windows

| Item        | Details                                                                                                                                                                                              |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Build tools | Only the missing ones, with `winget`: Visual Studio 2022 Build Tools (C++ workload `Microsoft.VisualStudio.Workload.VCTools`), CMake (`Kitware.CMake`), Ninja (`Ninja-build.Ninja`), Git (`Git.Git`) |
| Libraries   | `install.ps1` of [dalihub/windows-dependencies](https://github.com/dalihub/windows-dependencies)                                                                                                     |
| DALi build  | `build\windows\build.ps1` of each repository                                                                                                                                                         |

`winget` (App Installer) and PowerShell must be there first. Tools installed for the whole
system (Visual Studio Build Tools, CMake, Git) may show a Windows administrator prompt (UAC):
approve it when it appears. Ninja goes into the user folder and shows none, and none appear when
the terminal is already elevated or a PC policy allows it. Visual Studio Build Tools downloads
several GB and takes the longest. Tools already installed are skipped.

### Disk use (macOS, measured)

| Folder      | Size         | Notes                                                                                              |
| ----------- | ------------ | -------------------------------------------------------------------------------------------------- |
| `vcpkg/`    | 4.6 GB       | of which `buildtrees/` (intermediate build files) 3.3 GB, `installed/` 929 MB, `downloads/` 336 MB |
| `build/`    | 1.1 GB       | CMake build folders of the three DALi repositories (Debug)                                         |
| `dali-env/` | 107 MB       | Installed DALi libraries and headers                                                               |
| Sources     | about 145 MB | `dali-core` 19 MB, `dali-adaptor` 25 MB, `dali-ui` 100 MB                                          |

About 6 GB in all, plus the Homebrew packages.

## 3. How long it takes

| Step                                       | Time                | Notes                                                                   |
| ------------------------------------------ | ------------------- | ----------------------------------------------------------------------- |
| Homebrew packages                          | a few minutes       | depends on what is already installed and on the network                 |
| vcpkg dependency build                     | about 21 min        | first time only                                                         |
| Debug build of the three DALi repositories | about 8 min 30 s    | `dali-core` 2 min 40 s, `dali-adaptor` 2 min 15 s, `dali-ui` 3 min 40 s |
| **First `setup` in total**                 | **about 35–45 min** | expect 30–90 min on slower machines                                     |
| `setup` again                              | minutes             | incremental: only what changed is rebuilt                               |
| `create`                                   | 0.04 s              |                                                                         |
| First `run` (configure + build + window)   | 6.6 s               | includes the 2 s check that the app stays alive after its window is up  |
| `run` after an edit                        | 5.2 s               | includes the same 2 s check                                             |
| `debug` up to a breakpoint                 | 8.3 s               | build + lldb start + breakpoint + report                                |
| `api` lookup                               | about 0.1 s         | reads the installed headers on every call (833 at the pinned commits)   |
| `uitest`                                   | a few s per script  | plus a build the first time                                             |

`setup` is long, so Claude Code runs it in the background. If it is interrupted, run the same command
again: it continues incrementally.

## 4. Getting started

Each action is available in three ways.

| Action  | Prompt example                          | CLI                                                                      | VS Code palette (Tizen AI:)     |
| ------- | --------------------------------------- | ------------------------------------------------------------------------ | ------------------------------- |
| Check   | "Check my DALi development environment" | `tizen-sdk dali-desktop --action check`                                  | DALi Desktop: Check Environment |
| Set up  | "Set up DALi development on my Mac"     | `--action setup`                                                         | DALi Desktop: Set Up            |
| Create  | "Make a DALi app called HelloDali"      | `--action create --name HelloDali --parent-path <dir>`                   | DALi Desktop: Create App        |
| Run     | "Run this app on the desktop"           | `--action run --project <app dir>`                                       | DALi Desktop: Run App           |
| Test    | "Run the tests of this DALi app"        | `--action test --project <app dir>`                                      | DALi Desktop: Run Tests         |
| UI test | "Run the UI tests of this DALi app"     | `--action uitest --project <app dir>`                                    | DALi Desktop: Run UI Tests      |
| Debug   | "Stop at line 39 and show mTarget"      | `--action debug --project <app dir> --break main.cpp:39 --print mTarget` | DALi Desktop: Debug App         |
| API     | "Is View::SetPosition in DALi3?"        | `--action api --query View::SetPosition`                                 | —                               |
| Package | "Package this DALi app as an RPM"       | `--action package --project <app dir>`                                   | DALi Desktop: Package as RPM    |

The runner inside the plugin works too: `node <plugin>/lib/cli/dali-desktop-cli.js <action> …`.

### 4.1 Check, then set up

```bash
tizen-sdk dali-desktop --action check
```

When `result.dali_env_ready` is `false`, `result.next_step` points to `setup`.

```bash
tizen-sdk dali-desktop --action setup             # first time: 35–45 min
tizen-sdk dali-desktop --action setup --skip-deps # skip Homebrew/vcpkg, rebuild DALi only
tizen-sdk dali-desktop --action setup --latest    # clone each branch tip instead of the pinned commits
```

**Which commits.** `setup` clones the three repositories at commits verified to build together
(`dali-core` and `dali-adaptor` on `master`; `dali-ui`, whose default branch is `devel`). The branch
tips do not always match: for example, `dali-ui` may use a `dali-adaptor` API that is not on GitHub
yet and then fails to compile. Pass `--latest` when you need the tips; the build can then fail. If it does, move only the
`dali-core`, `dali-adaptor` and `dali-ui` folders out of the workspace and run `setup --skip-deps`
without `--latest`: the vcpkg dependencies stay and only the pinned commits are cloned again.
Repositories already in the workspace are left as they are: to move one to its latest commit later,
run `git pull` in its folder, then `setup --skip-deps` again. When a downloaded repository is not
at the commit this plugin pins, for example in a workspace made by an older plugin version, `check`
and `setup` list it in `result.pin_drift` and add a warning that names the folders to move before
`setup --skip-deps`. Nothing is moved for you; after `--latest` or `git pull` the warning is
expected (`setup --latest` itself gives none). How the pins are kept fresh, by a nightly CI run
and a release-time update, is in the
[DALi desktop nightly CI and pinned commits guide](dali-desktop-nightly-ci.en.md).

`revisions` in the `check` and `setup` results gives each downloaded repository its URL, branch,
tag, commit, commit date and commit subject. A repository on a checked-out tag has `branch: null`
and the tag name in `tag`. `result.message` sums them up on one line, as in
`dali-core master@ae9c8e3, …`.

```json
"revisions": {
  "dali-core": {
    "url": "https://github.com/dalihub/dali-core.git",
    "branch": "master",
    "tag": null,
    "commit": "ae9c8e311d60e70688214a74b43000ff940ad415",
    "date": "2026-12-14T06:50:24Z",
    "subject": "Merge \"hit-test: Update mapping actor task list only if we need\" into devel/master"
  },
  …
}
```

Each step logs to `~/dali-workspace/logs/<step>.log`. On a failure, `errors[0].message` of the
result JSON names the log and `details` carries its last lines.

On Apple Silicon the runner runs every build tool with `arch -arm64`, also when Node or the terminal
runs under Rosetta (x86_64). When building by hand, do not build from an x86_64 shell.

### 4.2 Create an app

```bash
tizen-sdk dali-desktop --action create --name HelloDali
```

The app is created in `~/dali-apps/HelloDali`; pass `--parent-path <dir>` to create it elsewhere.
The name starts with a letter and holds letters, digits, `-` and `_` (64 characters at most).

```text
HelloDali/
├── CMakeLists.txt        links dali3-ui-foundation and dali3-adaptor through pkg-config (Windows: the dali-env headers and libraries directly)
├── src/main.cpp          dali-ui sample: a blue View and a red button in a yellow Layout
└── .vscode/
    ├── launch.json       "DALi: Debug" (CodeLLDB)
    └── tasks.json        "DALi: Build" (Debug build)
```

`main.cpp` calls `UiConfig::New().Apply()` before the window is created. Without it `dali-ui`
stops with an assert when the window is created.

For an app with unit tests, add `--template counter`. The app is a counter from 0 to 10 with
"-", "+" and "Reset" buttons; its logic is kept out of `main.cpp`:

```text
CounterApp/
├── CMakeLists.txt                 the app, plus a test target that does not link DALi (CTest)
├── src/main.cpp                   the window: shows the model's state, nothing else
├── src/counter_model.h            the logic, without DALi
├── tests/counter_model_test.cpp   checks of the logic, run by the test action
└── .vscode/                       as above
```

Every control in this `main.cpp` has an automation ID (`counter-increment`, …) and an accessible
name and role. The default template stays the one-file sample above, which the debugging scenes
in section 5 use.

### 4.3 Run

```bash
tizen-sdk dali-desktop --action run --project ~/dali-apps/HelloDali
```

A 1280×720 window opens. For the TV emulator resolution, pass `--width 1920 --height 1080`. Clicking the red button turns the blue
square green. `run` waits for DALi's start-up log and succeeds only when the app is still alive two
seconds later. The result carries the `pid`, the log (`build/run.log`) and `stop_command`. The app
keeps running, so stop it before the next `run`.

### 4.4 Writing app code: DALi3 API differences

Code from DALi2 samples often does not compile against DALi3. The headers in
`<workspace>/dali-env/include/dali3` are the reference, and `api` looks things up in them:

```
Is View::SetPosition available in DALi3?
```

```bash
node <plugin>/lib/cli/dali-desktop-cli.js api --query View::SetPosition
```

| Query                     | Returns                                                                      |
| ------------------------- | ---------------------------------------------------------------------------- |
| `View::SetRequestedWidth` | The declaration, `#include` line and `@brief`; base classes are searched too |
| `View`                    | The class, its base classes and all its member names (`members`)             |
| `Color::WHITE`, `Color`   | Namespace constants and the namespace                                        |
| `LayoutMode::STANDALONE`  | An enum value with its `///<` comment                                        |
| `View::SetPosition`       | `deleted: true` and a warning: `View` deletes it (`= delete`)                |
| `Animation::SetLooping`   | `found: false` and `suggestions` such as `Animation::SetLoopingMode`         |

Each match also comes with up to 3 uses from `dali-ui/samples`. `api` reads the headers of the
pinned DALi that `setup` installed, so the answer matches what the app compiles against; after a
`setup` that changes DALi, the next `api` call sees the new headers. A lookup takes well under a
second. The agent runs `api` before it writes DALi code it has not checked. Every query form and
result field is in the [DALi3 API lookup guide](dali-desktop-api-guide.en.md).

The differences found most often:

| DALi2 habit                                   | DALi3                                                                                                                                                                   |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Color` as a type                             | `Color` is a namespace of `Vector4` constants (`Color::WHITE`); use `Vector4` for a color value                                                                         |
| `view.SetPosition()`, `view.SetSize()`        | Deleted on `View`, as the layout owns geometry. Size: `SetRequestedWidth`/`SetRequestedHeight`. Position: `SetRequestedX`/`SetRequestedY` with `LayoutMode::STANDALONE` |
| `animation.SetLooping(true)`                  | `SetLoopCount(Animation::INFINITE_LOOP)` and `SetLoopingMode(Animation::LoopingMode::RESTART)` (or `AUTO_REVERSE`)                                                      |
| `Timer::TickSignal` callback returning `void` | The signal is `bool()`: return `true` to keep ticking, `false` to stop                                                                                                  |
| `Dali::Timer` on macOS                        | Never fires: the adaptor's `TimerMac::Start()` skips a new timer. Drive repeated work from a worker thread through `EventThreadCallback`, as `src/dali-uitest.h` does   |

On Windows the app is compiled with `/vmg`, so member function callbacks work as on other hosts.

### 4.5 Unit tests

```bash
tizen-sdk dali-desktop --action test --project ~/dali-apps/CounterApp
```

`test` builds the app and its tests, then runs them with CTest. No window opens. It returns
`total` and `passed`. When a check fails it returns `test_failed` with the names of the failed
tests; `errors[0].details` holds each failed check as a line such as
`/Users/me/dali-apps/CounterApp/tests/counter_model_test.cpp:40: CHECK failed: model.Value() == 2`
(the source path is absolute).

Keep logic that needs no window in headers that do not include DALi, like
`src/counter_model.h`, and check it in `tests/`. For another test file, add its own
`add_executable()` and `add_test()` after the app's `add_executable()`; the app must stay the first
one, because `build`, `run` and `debug` read it. A project without `enable_testing()` and `add_test()` is refused.
On Windows the first `test` of an app takes about two minutes, like its first build.

### 4.6 UI tests

> For a walkthrough, script-writing tips and what to do about each failure message, see the
> [UI test guide](dali-desktop-uitest-guide.en.md).

```bash
tizen-sdk dali-desktop --action uitest --project ~/dali-apps/CounterApp
```

`uitest` checks the UI in the real window: it touches views and reads what they show. Each script
in `uitests/*.txt` has one step per line:

```
# uitests/counter.txt
expect counter-value Count: 0
click  counter-increment
click  counter-increment
expect counter-value Count: 2
```

| Step                            | What it does                                                 |
| ------------------------------- | ------------------------------------------------------------ |
| `click <automation-id>`         | Touches the centre of the view with that automation ID       |
| `expect <automation-id> <text>` | Passes when that `Label` shows exactly `<text>`              |
| `wait <ms>`                     | Waits, for example for an animation or an image to load      |
| `capture <filename>`            | Saves the window as `build-uitest/<filename>` (`.png` added) |

Views are found by automation ID, so give every view a test touches or reads one
(`button.SetAutomationId("counter-increment")`). The app runs the script through a small hook:

- `src/dali-uitest.h`, included in the file with `main()`;
- `DALI_UITEST_ENABLE(application);` in `main()`, after the app controller is created;
- in `CMakeLists.txt`, the `DALI_UITEST` option (off) that defines `DALI_UITEST` for the app.

`create --template counter` writes all three and `uitests/counter.txt`. For another app, `uitest`
writes a missing `src/dali-uitest.h` and otherwise lists the lines to add.

`uitest` builds in `build-uitest/` with `-DDALI_UITEST=ON`, then runs the app once per script: the
window opens, the steps run about five per second, and the app quits by itself. It returns `total`,
`passed` and each script's `steps`. When a step fails it returns `test_failed`; `errors[0].details`
holds each failed step, such as
`counter.txt: step 4: expect counter-value "Count: 2", got "Count: 1"`. Each script's full output
is in `build-uitest/uitest-<script>.log`.

Failures are reported like this:

- `click` fails when the view is hidden (`the view is hidden`) or disabled
  (`the view is disabled`), and when the touch does not click it (`the touch did not click it`:
  another view covers it).
- Each failed step saves the window as `build-uitest/uitest-<script>-step<N>.png` and adds
  `(screenshot: …)` to that step in `details`.
- When the app crashes or hangs and ends without a result, the reason reads like
  `no result within 60s; it stopped after step 6`, followed by the last log lines without DALi's
  `INFO` lines. On macOS the system crash reporter holds a crashed app, which then ignores even
  `SIGKILL`; the result still comes within 5 seconds after `--timeout`.

`build`, `run`, `debug` and a package build do not define `DALI_UITEST`, so the macro compiles to
nothing and the test code is not in those binaries.

### 4.7 Package for Tizen (RPM)

A desktop binary does not run on Tizen. `package` builds the same app folder as a Tizen RPM with
GBS, without the UI test hook:

```
Package ~/dali-apps/MyDaliApp as an RPM
```

```bash
node <plugin>/lib/cli/dali-desktop-cli.js package --project ~/dali-apps/MyDaliApp
```

It needs GBS: on Ubuntu install `gbs`, on a Mac set up the container once with `tizen-gbs-env`
([GBS on macOS guide](../platform-gbs-macos-guide.en.md)). Windows is refused. It first writes
what is missing, and never overwrites a file:

| File                   | Content                                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------------------------- |
| `packaging/<app>.spec` | Release build with `-DDALI_UITEST=OFF`; installs `/usr/bin/<app>`; fails if the binary carries the hook |
| `.gitignore`           | `/build/` and `/build-uitest/`: GBS packs the git tree, and the desktop builds stay out of it           |
| `.gbs.conf` (project)  | Only when no `.gbs.conf` exists in the project or the home folder: the Tizen snapshot profile           |

DALi3 (`dali3-ui-foundation`) is published in the Tizen snapshot only, so the GBS profile must use
the snapshot repositories. `result.created` lists the files it wrote, and `result.rpm` is the
package, for example
`~/GBS-ROOT-snapshot/local/repos/tizen_snapshot/x86_64/RPMS/MyDaliApp-1.0.0-1.x86_64.rpm`.

The RPM holds only `/usr/bin/<app>`, with no `DALI_UITEST_SCRIPT` or `DaliUiTest` string in the binary.

The generated spec builds with `-DDALI_UITEST=OFF` and checks for `DALI_UITEST_SCRIPT` in
`%install`. After GBS finishes, `package` selects the app RPM for the requested architecture,
checks that it contains `/usr/bin/<app>`, and scans every ELF file in the RPM, including shared
libraries, for the same marker. This check also runs with an existing spec. It uses `bsdtar` on
macOS and `rpm2cpio` on Ubuntu. A missing app RPM or an unreadable payload fails the action. If
the hook is present, `package` reports `uitest_hook_in_package` and names the file. Define
`DALI_UITEST` only inside its option in `CMakeLists.txt`.

The spec's `Version` (`1.0.0`) and `License` (`Apache-2.0`) are defaults: set your app's own.
To add images or other files to the package, edit the spec's `%install` and `%files`. To run the
RPM you need an emulator or device with DALi3: the Tizen 10.0 emulator has DALi2 only.

#### Install and run on an emulator or a device

The `tizen-install-app` skill installs the RPM from `result.rpm` and starts it:

```
Install the RPM on my device and run it
```

```bash
# One emulator or device connected: it is picked automatically
node <plugin>/lib/cli/project-manager-cli.js install --package <result.rpm> --run

# Several connected: list them, then name one by its serial
node <plugin>/lib/cli/device-manager-cli.js list
node <plugin>/lib/cli/project-manager-cli.js install --package <result.rpm> --device-serial <serial> --run

# The same with tizen-cli
tizen-sdk install-app --package <result.rpm> --serial <serial> --run
```

| Target   | Build the RPM with                                               | Notes                                                               |
| -------- | ---------------------------------------------------------------- | ------------------------------------------------------------------- |
| Emulator | `package` (default `--arch x86_64`)                              | Start one with `tizen-launch-emulator`                              |
| Device   | `package --arch aarch64` or `--arch armv7l`, as the device's CPU | Connect it over USB, or over the network with `tizen-remote-device` |

The runner runs `sdb root on`, installs the RPM with `rpm -ivh` and, with `--run`, starts
`/usr/bin/<app>` as the user `owner`. Platform apps have no home-screen icon. To start the app again
without reinstalling it, the runner writes `~/bin/run-<app>.sh` on the host on macOS and Linux, and
prints the `sdb` command that starts it on Windows. If the app exits
right after start, the envelope's `warnings` carry the device log lines (for example missing DALi3
runtime packages).

## 5. Debugging

The app and the DALi libraries are Debug builds, so the debugger shows your code and DALi's sources
together. There are three ways.

| Way                               | Best for                                                                                 |
| --------------------------------- | ---------------------------------------------------------------------------------------- |
| A. VS Code (CodeLLDB)             | Stepping line by line, the Variables view, several stops — interactive debugging         |
| B. Prompt or CLI (`debug` action) | "Why does it crash", "what is this value here" in one go — the answer comes back as JSON |
| C. lldb in a terminal             | By hand, without the skill                                                               |

### A. Debugging in VS Code

**Once, before the first session**

1. Open the app folder (the one with `CMakeLists.txt`) in VS Code.
2. Run **Tizen AI: DALi Desktop: Debug App** from the palette.
3. Without CodeLLDB, **Install CodeLLDB** appears; click it. When it is installed, click
   **Reload Window** and run Debug App again.

> **Apple Silicon.** Only the **arm64 build** of CodeLLDB can debug an arm64 app. When VS Code (or
> code-server) runs under Rosetta (x64), the marketplace installs the x64 build. Debug App detects
> this and installs the arm64 build (`codelldb-darwin-arm64.vsix`) from GitHub.

For an existing app without `.vscode/launch.json` or `tasks.json`, Debug App writes them. Files that
already exist are left unchanged. From the CLI: `tizen-sdk dali-desktop --action vscode --project <app dir>`.

**A debugging session**

1. In `src/main.cpp`, set a breakpoint on the line inside the button callback
   (`mTarget.SetBackgroundColor(UiColor(0x00FF00));`).
2. Press **F5** or run **DALi Desktop: Debug App**. The "DALi: Build" task builds in Debug and the
   app window opens.
3. Click the red button in the app window. Execution stops at the breakpoint. The app window does not
   respond while it is stopped; that is expected.
4. The **Variables** view shows the lambda's `this` and arguments, and the **Call Stack** follows the
   click on its way to your code. DALi frames show source lines too:

   ```text
   main.cpp:39                        AppController::Create(...)::lambda
   callback.h:566                     Dali::FunctorDispatcher2<...>::Dispatch
   dali-signal.h:802                  Dali::Signal<void (View, InputEvent)>::Emit
   interactive-trait-impl.cpp:471     Dali::Ui::Internal::InteractiveTraitImpl::OnClicked
   interactive-trait-impl.cpp:459     Dali::Ui::Internal::InteractiveTraitImpl::OnTap
   tap-gesture-detector-impl.cpp:282  Dali::Internal::TapGestureDetector::EmitTapGestureSignal
   tap-gesture-recognizer.cpp:260     Dali::Internal::TapGestureRecognizer::EmitSingleTap
   ```

5. Step with F10 (over), F11 (into) and F5 (continue). After continuing, the square turns green.

### B. Debugging from a prompt or the CLI (`debug` action)

`debug` builds the app in Debug and runs it under lldb in batch mode. At a breakpoint or a crash it
collects the stop reason, the stack, the local variables and the `--print` values, returns them as
JSON and stops the app. On Windows it needs lldb from LLVM (`winget install --id LLVM.LLVM --exact`);
the runner finds it on `PATH` or in `%ProgramFiles%\LLVM\bin`, which the installer leaves off `PATH`.

```bash
tizen-sdk dali-desktop --action debug --project <app dir> \
  [--break <file:line|function>[,...]] [--print <expr>[;...]] [--timeout <s>]
```

| Option      | Meaning                                                                                               |
| ----------- | ----------------------------------------------------------------------------------------------------- |
| `--break`   | `main.cpp:39` or `AppController::Create`, comma-separated. Without it, `debug` waits for a crash      |
| `--print`   | C++ expressions evaluated at the stop, separated by `;`                                               |
| `--timeout` | How long to wait for a stop (default 60 s); after that the app is stopped and the result is `timeout` |

| `result.status` | Meaning                                 | Comes with                                       |
| --------------- | --------------------------------------- | ------------------------------------------------ |
| `stopped`       | Stopped at a breakpoint                 | `frames`, `variables`, `prints`                  |
| `crashed`       | A crash (`EXC_BAD_ACCESS`, a signal, …) | `stop_reason`, `frames`, `variables`, `prints`   |
| `exited`        | Ended without a stop                    | `exit_code`                                      |
| `timeout`       | No stop in time                         | a warning (check whether the code needs a click) |

**Scene 1 — "Stop at line 39 and show mTarget"**

Line 39 is inside the button's click callback, so it stops only after **you click the red button**
once the window is up. The skill says so before it runs.

```bash
tizen-sdk dali-desktop --action debug --project ~/dali-apps/HelloDali \
  --break main.cpp:39 --print mTarget --timeout 120
```

Result (excerpt):

```json
{
  "status": "success",
  "result": {
    "status": "stopped",
    "stop_reason": "breakpoint 1.1",
    "frames": [
      {
        "index": 0,
        "function": "HelloDali`AppController::Create(...)::'lambda'(Dali::Ui::View, Dali::Ui::InputEvent)::operator()(...) const",
        "location": "main.cpp:39"
      },
      {
        "index": 8,
        "function": "libdali3-ui-foundation.3.dylib`Dali::Ui::Internal::InteractiveTraitImpl::OnClicked(...)",
        "location": "interactive-trait-impl.cpp:471"
      },
      {
        "index": 9,
        "function": "libdali3-ui-foundation.3.dylib`Dali::Ui::Internal::InteractiveTraitImpl::OnTap(...)",
        "location": "interactive-trait-impl.cpp:459"
      }
    ],
    "prints": [
      {
        "expression": "mTarget",
        "value": "(Dali::Ui::View) $0 = { Dali::CustomActor = { Dali::Actor = { Dali::Handle = { Dali::BaseHandle ={...} } } } }"
      }
    ],
    "log": "<app dir>/build/debug.log"
  }
}
```

**Scene 2 — "The app dies right at start-up, find out why"**

Without `--break`, `debug` stops where the app crashes. With code in `Create()` that writes through a
null pointer:

```bash
tizen-sdk dali-desktop --action debug --project ~/dali-apps/CrashApp
```

```json
{
  "result": {
    "status": "crashed",
    "stop_reason": "EXC_BAD_ACCESS (code=1, address=0x0)",
    "frames": [
      {
        "index": 0,
        "function": "CrashApp`AppController::Create(...)",
        "location": "main.cpp:23"
      }
    ],
    "variables": ["(int *) bad = 0x0000000000000000", "(int) depth = 3"]
  }
}
```

It shows at once that `bad` was dereferenced while null at `main.cpp:23`.

**Limits**

- One stop per run; run it again for the next one. To step line by line, use A (VS Code).
- Code that runs on a click or a key needs that input in the app window within `--timeout`.
- Nested members beyond lldb's default display depth show as `{...}`; `--print` a more specific
  expression for the value you need.
- On timeout, lldb, debugserver and the app are all stopped. The full lldb output is in
  `build/debug.log`.

### C. lldb in a terminal

```bash
cd <app dir>
source ~/dali-workspace/setenv
arch -arm64 cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Debug -DCMAKE_OSX_ARCHITECTURES=arm64
arch -arm64 cmake --build build
arch -arm64 lldb -- build/<app name>
(lldb) settings set target.env-vars DYLD_LIBRARY_PATH=$DYLD_LIBRARY_PATH DALI_DATA_READ_ONLY_DIR=$DALI_DATA_READ_ONLY_DIR FONTCONFIG_FILE=$FONTCONFIG_FILE
(lldb) b main.cpp:39
(lldb) run
```

macOS starts `/usr/bin/lldb` with the `DYLD_*` variables removed (System Integrity Protection), so
pass the environment to the app with `settings set target.env-vars`. On Linux drop `arch -arm64` and
`CMAKE_OSX_ARCHITECTURES`, and use `LD_LIBRARY_PATH` instead of `DYLD_LIBRARY_PATH`.

## 6. Troubleshooting

| Symptom                                                                                                                     | Cause and fix                                                                                                                                                                                                                                                                                                                                                                           |
| --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The app stops with `Assert (gCurrentConfig && UICONFIG_NOT_APPLIED_MESSAGE)`                                                | No `UiConfig::New().Apply()` before the window is created. The `create` template has it                                                                                                                                                                                                                                                                                                 |
| The build comes out x86_64 or fails to link                                                                                 | Built by hand from a Rosetta shell. Use the runner or prefix `arch -arm64`                                                                                                                                                                                                                                                                                                              |
| DALi frames in the call stack have no source lines                                                                          | `dali-env` was built before debug builds. Rebuild with `setup --skip-deps`                                                                                                                                                                                                                                                                                                              |
| Windows: the app stops with an access violation (`0xC0000005`) in a callback such as `InitSignal`                           | The app is compiled without `/vmg`, unlike DALi. Add `target_compile_options(<app> PRIVATE /vmg /utf-8)` after `add_executable()`. After configuring and before compiling, the runner refuses a Windows app whose generated `build\<app>.vcxproj` has no `/vmg`, wherever the flag was set (subdirectories, included files, presets, `CXXFLAGS`)                                        |
| Windows: `Does not match the generator used previously` (or `platform used previously`)                                     | A `build` folder made with Ninja by an older plugin, or configured by hand for another platform such as `-A Win32`. When the generator or platform differs, the runner removes only the CMake cache and configures again                                                                                                                                                                |
| Windows: `setup` says `Installed but still not found: visual-studio-cpp`                                                    | Visual Studio 2022 Build Tools is installed without the C++ tools, so `winget` skips it. Open Visual Studio Installer, choose Modify, add "Desktop development with C++" (Build Tools: "C++ build tools"), then re-run `setup`. When the message asks for a restart, restart Windows first. Only Visual Studio 2022 counts, as the app build uses the `Visual Studio 17 2022` generator |
| Debugging does not start in VS Code (Apple Silicon)                                                                         | The x64 build of CodeLLDB is installed. Run Debug App to replace it with the arm64 build                                                                                                                                                                                                                                                                                                |
| No DALi entries in the palette                                                                                              | The extension was installed or updated without a window reload. **Developer: Reload Window**                                                                                                                                                                                                                                                                                            |
| `debug` ends with `timeout`                                                                                                 | The code needs a click, or the breakpoint is in the wrong place. Read the warning and `build/debug.log`                                                                                                                                                                                                                                                                                 |
| Warning `A breakpoint matched no code`                                                                                      | Check the file name, line number or function name                                                                                                                                                                                                                                                                                                                                       |
| DALi ERROR lines such as `gpu-environment-gles.conf`                                                                        | Messages about DALi's cache files; they do not affect the app                                                                                                                                                                                                                                                                                                                           |
| `needs_action` on Ubuntu                                                                                                    | Run the `sudo apt-get install -y …` line it gives, then `setup` again                                                                                                                                                                                                                                                                                                                   |
| `package` fails with `uitest_hook_in_package`                                                                               | `CMakeLists.txt` defines `DALI_UITEST` outside the `DALI_UITEST` option, so the hook was built in. Keep the definition inside `if(DALI_UITEST) ... endif()`; do not edit the spec                                                                                                                                                                                                       |
| `package` says the GBS profile has no DALi3 packages                                                                        | The `.gbs.conf` profile uses release repositories such as Tizen 10.0 (DALi2). Set `[general] profile` to a profile with the Tizen snapshot repositories ([example](../platform-gbs-build.en.md#4-gbsconf))                                                                                                                                                                              |
| `package` fails with `gbs_not_found`                                                                                        | No GBS on this host. Ubuntu: install `gbs`. Mac: run `tizen-gbs-env` `setup` once (the agent asks first)                                                                                                                                                                                                                                                                                |
| A Native (SDK) build of the app fails on Tizen 11: `dali_application.h` not found, or an undefined `Dali::Application::New` | A desktop DALi app does not build as a Native (SDK) app. Build an RPM with `package` (section 4.7) instead                                                                                                                                                                                                                                                                              |

## 7. Related documents

- [DALi desktop app UI test guide](dali-desktop-uitest-guide.en.md)
- [DALi3 API lookup guide](dali-desktop-api-guide.en.md)
- [DALi layers and the Tizen API](dali-desktop-architecture.en.md)
- [DALi desktop nightly CI and pinned commits](dali-desktop-nightly-ci.en.md)
- [GBS on macOS guide](../platform-gbs-macos-guide.en.md)
- Skill definition: [common/skills/tizen-dali-desktop/SKILL.md](../../common/skills/tizen-dali-desktop/SKILL.md)
- Skill reference: [SKILLS_REFERENCE.en.md](../SKILLS_REFERENCE.en.md) — 34. tizen-dali-desktop
- Debugging native apps on a Tizen device: [debug/scenario-native-debug-walkthrough.en.md](../debug/scenario-native-debug-walkthrough.en.md)
