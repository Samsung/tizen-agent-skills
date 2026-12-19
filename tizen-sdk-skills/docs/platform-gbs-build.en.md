# Platform App GBS Build Guide

English | [한국어](platform-gbs-build.md)

**Version:** 0.1.0  
**Author:** Samsung Electronics  
**Published:** 2026-07-22  
**License:** Apache License 2.0 ([LICENSE](../LICENSE))

---

## Overview

This document describes how to build **Platform projects** using **GBS (Git Build System)** with the `tizen-sdk-skills` plugin. Unlike Native/DotNET/WebApp projects, Platform projects are built using GBS instead of `tz build`, and produce **`.rpm` packages** instead of `.tpk`/`.wgt`.

---

## What is a Platform Project?

A Platform project is a C/C++ project that is built as a Tizen platform package. Unlike regular Native apps, it is built into an RPM package via GBS and installed directly on the Tizen platform.

### Project Structure

```
my-platform-app/
├── CMakeLists.txt              # CMake build configuration
├── tizen-manifest.xml          # Tizen package manifest
├── packaging/
│   └── my-app.spec             # RPM spec file (used by GBS)
├── src/
│   └── main.cpp                # Source code
└── include/                    # Header files (optional)
```

### Detection Criteria

The build script auto-detects a Platform project when:

- `tizen-manifest.xml` file exists, AND
- `CMakeLists.txt` file exists

---

## Prerequisites

### 1. GBS (Git Build System)

GBS is required to build Tizen platform packages. The build script resolves GBS via a 3-level fallback:

1. **tizen-cli GBS plugin** — if a GBS plugin is installed in tizen-cli, it is used
2. **System-installed `gbs`** — if `gbs` is on PATH, it is used directly
3. **Neither found** — error with installation guidance

**Installation:**

```bash
# Ubuntu/Debian
sudo apt-get install gbs

```

On a Mac, see [GBS on macOS](#gbs-on-macos) below.

#### GBS on macOS

GBS and its tools are published for x86_64 Ubuntu only. The `tizen-gbs-env` skill keeps them in a
container on the Mac, and `tizen-build-project` uses that container by itself. For a step-by-step
walkthrough, see the [GBS on macOS guide](platform-gbs-macos-guide.en.md).

```bash
node <plugin>/lib/cli/gbs-env-cli.js check   # what is installed, result.next_step
node <plugin>/lib/cli/gbs-env-cli.js setup   # 3-5 minutes the first time
```

Or ask the agent: "Set up GBS on my Mac".

| `setup` step                | What it does                                                              |
| --------------------------- | ------------------------------------------------------------------------- |
| Homebrew `colima`, `docker` | Open-source VM manager and Docker CLI (no Docker Desktop licence needed)  |
| Colima VM `tizen-gbs`       | Apple Virtualization; on Apple Silicon, Rosetta runs the x86_64 container |
| Image `tizen-gbs-env:1`     | Ubuntu 24.04 (x86_64) with `gbs` from `download.tizen.org/tools`          |

After that, build as on Linux (`tizen-build-project`, `build --project <dir>`). With no `gbs` on
`PATH`, the build runs a `gbs` shim that starts the container with:

- the project's git tree at the same path, so `gbs` output paths are Mac paths;
- `~/.gbs.conf` read-only and `HOME` set to your home, so `~` in it means the same folder;
- the GBS build root as a Docker volume (chroots need a Linux file system), one per build root, at
  the build-root path. After each build its `local/repos` is copied back to that path on the Mac,
  so the RPMs are, for example, in `~/GBS-ROOT/local/repos/<profile>/x86_64/RPMS/`.

Things to know:

- Colima shares only your home folder with the VM: keep projects under `~`. If your home folder
  is itself a git repository, give the project its own (`git init` in it): gbs builds the whole
  git tree.
- After a plugin update that needs a new image, Platform builds report `gbs_not_found` until you
  run `setup` again.
- Point `buildroot` in `.gbs.conf` under `~` too (the default `~/GBS-ROOT/` is); a build root
  elsewhere keeps its RPMs inside the VM.
- `-A x86_64` (the emulator) is verified on Apple Silicon. Other targets are not verified yet.
- The VM keeps running after a build. `gbs-env-cli.js stop` stops it, and the next build starts it
  again. `remove --confirm` deletes the VM, the image and all build roots in it.
- Colima makes its Docker context (`colima-tizen-gbs`) current for the `docker` command. The
  runner does not depend on it; switch back with `docker context use <name>` if you use another
  Docker engine.

### 2. Git Repository

GBS requires a **Git repository** to build. The build script automatically initializes one:

- If `.git` directory exists: proceed without action
- If `.git` directory does not exist: `git init` → `git add -A` → `git commit` automatically

### 3. Tizen Platform Development Packages

The `BuildRequires` packages specified in the project's `.spec` file must be available in the GBS build environment. For example, for the DALi demo:

```
BuildRequires:  cmake
BuildRequires:  pkgconfig(dali2-core)
BuildRequires:  pkgconfig(dali2-adaptor)
BuildRequires:  pkgconfig(dali2-toolkit)
```

### 4. .gbs.conf

A `.gbs.conf` file (usually `~/.gbs.conf`; see the lookup order below) is required for GBS builds. This file defines the Tizen platform repository profile that GBS uses.

This plugin does not create or edit `.gbs.conf`; write it yourself. An example `~/.gbs.conf` with two profiles, one for the Tizen 10.0 release repositories and one for the latest snapshot:

```ini
# ~/.gbs.conf

[general]
# Profile used by any gbs build that does not pick one (including this plugin's builds)
profile = profile.tizen-10.0

# ── Tizen 10.0 release ────────────────────────────────────────
[profile.tizen-10.0]
repos = repo.tizen-10.0-base, repo.tizen-10.0-unified
buildroot = ~/GBS-ROOT-10.0/

[repo.tizen-10.0-base]
url = https://download.tizen.org/releases/milestone/TIZEN/Tizen-10.0/Tizen-10.0-Base/latest/repos/standard/packages/

[repo.tizen-10.0-unified]
url = https://download.tizen.org/releases/milestone/TIZEN/Tizen-10.0/Tizen-10.0-Unified/latest/repos/standard/packages/

# ── Latest snapshot (next version under development) ──────────
[profile.tizen-snapshot]
repos = repo.snapshot-base, repo.snapshot-unified
buildroot = ~/GBS-ROOT-snapshot/

[repo.snapshot-base]
url = https://download.tizen.org/snapshots/TIZEN/Tizen/Tizen-Base/latest/repos/standard/packages/

[repo.snapshot-unified]
url = https://download.tizen.org/snapshots/TIZEN/Tizen/Tizen-Unified/latest/repos/standard/packages/
```

| Section            | Key         | Meaning                                                                                         |
| ------------------ | ----------- | ----------------------------------------------------------------------------------------------- |
| `[general]`        | `profile`   | Name of the profile section `gbs build` uses by default                                         |
| `[general]`        | `buildroot` | Build root for every profile that does not set its own (optional)                               |
| `[profile.<name>]` | `repos`     | Comma-separated `repo.<name>` sections to fetch `BuildRequires` packages from                   |
| `[profile.<name>]` | `buildroot` | Build root for this profile; artifacts land in `<buildroot>/local/repos/<profile>/<arch>/RPMS/` |
| `[repo.<name>]`    | `url`       | Package repository URL (the directory that holds `repodata/`)                                   |

`<profile>` in the output path is the profile name without the `profile.` prefix, for example `tizen-10.0` for `profile.tizen-10.0`.

All URLs above are public Tizen repositories (`download.tizen.org`). Set `[general]` `profile` to the profile whose repositories match the platform version your device or emulator runs.

- **Switching profiles**: this plugin runs `gbs build -A <arch> --include-all` without `-P`, so switch by changing `[general]` `profile`. When you run GBS yourself you can also pick one with `gbs build -P profile.tizen-snapshot ...`.
- **Separate build roots**: giving each profile its own `buildroot` keeps packages from different versions out of the same build root.
- **`latest` paths**: they move when a new release is published. To pin a build, use a dated directory (for example `tizen-10.0-unified_<date>`) instead of `latest`. Pin Base and Unified to dated directories from the same release so the two repositories stay in step.

GBS reads `.gbs.conf` from several places, and the first file that sets a key wins:

1. `.gbs.conf` at the top of a `repo`-managed tree
2. `.gbs.conf` in the project directory
3. `~/.gbs.conf`
4. `/etc/gbs.conf`

The build root is chosen in this order: the `TIZEN_BUILD_ROOT` environment variable, the current profile's `buildroot`, `[general]` `buildroot`, then `~/GBS-ROOT`. After the build, the runner looks for new `.rpm` files in the project directory, the local repo that gbs reports in its output, the resolved build root, then `~/GBS-ROOT`.

---

## Project Creation

### Method 1: tizen-cli Command (Recommended)

Use the `tizen-cli tizen-sdk` command to create a Platform project.

**1. List available Platform templates:**

```bash
tizen-cli tizen-sdk list-templates --type platform
```

**2. Create the project:**

```bash
tizen-cli tizen-sdk create-project \
  --type platform \
  --template dali_demo \
  --parent-path /home/user/tizen-apps \
  --name MyDaliDemoApp
```

| Option                | Required | Description                                                        |
| --------------------- | -------- | ------------------------------------------------------------------ |
| `--type <type>`       | **yes**  | `platform`                                                         |
| `--template <name>`   | **yes**  | Template name from `list-templates` (e.g., `dali_demo`)            |
| `--parent-path <dir>` | **yes**  | Workspace (parent) directory — the app folder is created inside it |
| `--name <appName>`    | **yes**  | App name = folder name to create                                   |

**3. Verify creation result:**

```json
{
  "status": "success",
  "result": {
    "project_name": "MyApp",
    "project_type": "platform",
    "template_name": "dali_demo",
    "project_path": "/home/user/tizen-apps/MyApp",
    "status": "created"
  },
  "command": "tizen-sdk create-project"
}
```

### Method 2: Natural Language (Cline/Claude Code)

Ask Cline/Claude Code in natural language:

```
Create a platform dali_demo template app called MyApp
```

### Method 3: CLI Runner Direct Execution

```bash
node <plugin>/lib/cli/project-manager-cli.js create --type platform --template dali_demo --parent-path <parentPath> --name <appName>
```

---

## Running a Build

### Method 1: tizen-cli Command (Recommended)

Use the `tizen-cli tizen-sdk build-project` command to build a Platform project with GBS:

```bash
tizen-cli tizen-sdk build-project --project /home/user/tizen-apps/MyApp
```

| Option                | Required | Default  | Description                                 |
| --------------------- | -------- | -------- | ------------------------------------------- |
| `--project <path>`    | **yes**  | —        | Project root directory                      |
| `--build-type <type>` | no       | `Debug`  | `Debug` \| `Release` \| `Test`              |
| `--arch <arch>`       | no       | `x86_64` | `armv7l` \| `aarch64` \| `i586` \| `x86_64` |

**Build with specific architecture:**

```bash
# Build for armv7l target
tizen-cli tizen-sdk build-project --project /home/user/tizen-apps/MyApp --arch armv7l

# Release build
tizen-cli tizen-sdk build-project --project /home/user/tizen-apps/MyApp --build-type Release
```

### Method 2: Natural Language (Cline/Claude Code)

Ask Cline/Claude Code in natural language:

```
Build the project
```

### Method 3: CLI Runner Direct Execution

```bash
BASE="$HOME/.cline"; [ -z "${CODEX_THREAD_ID:-}${CODEX_SANDBOX_NETWORK_DISABLED:-}${CODEX_SANDBOX:-}${CODEX_VERSION:-}" ] || BASE="$HOME/.codex"; [ -z "${GEMINI_CLI:-}" ] || BASE="$HOME/.gemini"; [ -z "${CLAUDECODE:-}" ] || BASE="$HOME/.claude"
_tz_o=; [ -z "${ZSH_VERSION:-}" ] || { [[ ! -o nomatch ]] || _tz_o=1; unsetopt nomatch; }; _tz_s=; CLI=; for _tz_d in "$BASE" "$HOME"/.claude "$HOME"/.cline "$HOME"/.codex "$HOME"/.gemini; do [ "$_tz_d" != "$BASE" ] || [ -z "$_tz_s" ] || continue; _tz_s=1; for _tz_f in "$_tz_d"/plugins/cache/tizen-platform/tizen-sdk-skills/*/lib/cli/project-manager-cli.js; do [ -f "$_tz_f" ] || continue; _tz_v=${_tz_f#"$_tz_d"/plugins/cache/tizen-platform/tizen-sdk-skills/}; _tz_v=${_tz_v%%/*}; case $_tz_v in *[!0-9.]*|.*|*.|*..*|*.*.*.*) continue ;; *.*.*) ;; *) continue ;; esac; _tz_a=${_tz_v%%.*}; _tz_c=${_tz_v##*.}; _tz_b=${_tz_v#*.}; _tz_b=${_tz_b%.*}; if [ -z "$CLI" ] || [ "$_tz_a" -gt "$_tz_A" ] || { [ "$_tz_a" -eq "$_tz_A" ] && { [ "$_tz_b" -gt "$_tz_B" ] || { [ "$_tz_b" -eq "$_tz_B" ] && [ "$_tz_c" -gt "$_tz_C" ]; }; }; }; then CLI=$_tz_f; _tz_A=$_tz_a; _tz_B=$_tz_b; _tz_C=$_tz_c; fi; done; [ -z "$CLI" ] || break; done; unset _tz_s _tz_d _tz_f _tz_v _tz_a _tz_b _tz_c _tz_A _tz_B _tz_C; [ -z "$_tz_o" ] || setopt nomatch; unset _tz_o
node "$CLI" build --project "<project-path>" --build-type Debug
```

### Method 4: Direct GBS Execution

```bash
cd <project-path>
gbs build -A x86_64 --include-all
```

---

## Build Artifacts

When the GBS build succeeds, `.rpm` packages are generated under the GBS build root —
`~/GBS-ROOT` unless `TIZEN_BUILD_ROOT` or `buildroot` in `.gbs.conf` says otherwise:

```
~/GBS-ROOT/local/repos/<profile>/<arch>/RPMS/
├── <app-name>-<version>-<release>.<arch>.rpm          # Main package
├── <app-name>-debuginfo-<version>-<release>.<arch>.rpm  # Debug info
└── <app-name>-debugsource-<version>-<release>.<arch>.rpm # Debug source

~/GBS-ROOT/local/repos/<profile>/<arch>/SRPMS/
└── <app-name>-<version>-<release>.src.rpm               # Source RPM
```

> **Note:** Platform (GBS) builds produce `.rpm` files, not `.tpk`/`.wgt`. The `tizen-install-app` skill supports both `.tpk`/`.wgt` and `.rpm` packages. Use the `--run` option with RPM installation to automatically launch the app after install. See [RPM Package Installation and Execution](#rpm-package-installation-and-execution) section for details.

### Success Response Example

```json
{
  "status": "success",
  "result": {
    "artifacts": [
      {
        "path": "/home/user/GBS-ROOT/local/repos/tizen/x86_64/RPMS/dali-demo-1.0.0-1.x86_64.rpm",
        "format": ".rpm",
        "size_bytes": 11579
      },
      {
        "path": "/home/user/GBS-ROOT/local/repos/tizen/x86_64/RPMS/dali-demo-debuginfo-1.0.0-1.x86_64.rpm",
        "format": ".rpm",
        "size_bytes": 94539
      }
    ],
    "build_time_ms": 22806
  },
  "warnings": [],
  "errors": [],
  "command": "tizen-sdk build-project",
  "duration_ms": 22806
}
```

---

## Build Script Internal Flow

The Platform build flow in `tizen-build-project.sh`:

1. **Detect project type** — check for `packaging/*.spec` + a `CMakeLists.txt` at the root or up to three levels down (DALi: `build/tizen/CMakeLists.txt`) → Platform (`tizen-manifest.xml` is not a Platform marker; ordinary Native apps have one too)
2. **DALi C++17 preflight** — if a `dali2-*` dependency is present, verify C++17 is selected; exit 4 if not
3. **Resolve GBS executable** — 3-level fallback (tizen-cli plugin → system gbs → error)
4. **Verify Git repository** — auto-initialize if `.git` is missing
5. **Run GBS build** — `gbs build -A <arch> --include-all`
6. **Search for artifacts** — look for `.tpk`/`.wgt`/`.rpm` files in the project dir, the local repo `gbs build` prints (`generated RPM packages can be found from local repo:`), the build root (`TIZEN_BUILD_ROOT`, then the profile's or `[general]` `buildroot` in `.gbs.conf`), and finally `~/GBS-ROOT`
7. **Return result** — Standard JSON Envelope with build results

---

## DALi Development Notes

When developing DALi (3D UI engine) based Platform apps, note the following:

### C++17 is Mandatory

Tizen 9.0 dali2 headers use `std::string_view` / `std::any`. Without an explicit C++17
setting the project compiles at the toolchain default (gnu++14) and fails **inside**
`/usr/include/dali*`. Because the error names a system header it reads as a broken SDK,
when the actual cause is one missing line in CMakeLists.txt.

```cmake
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
```

Place it **before** `add_executable()`.

> **Injecting the standard through gbs optflags does not work.**
>
> ```bash
> gbs build --define "optflags -std=c++17"   # no effect
> ```
>
> The spec's `%build` calls `cmake` directly without exporting `CXXFLAGS`, so rpm
> optflags never reach the compiler, and CMake composes its own `-std` flag from
> `CMAKE_CXX_STANDARD` regardless.

The build script **preflights this before running GBS**. If a project declares a
`dali2-*` dependency but has no C++17 setting, it stops immediately with **exit 4** and
prints the fix above. It scans `CMakeLists.txt`, any `*.cmake` under the project, and
`*.spec`, and accepts any spelling: `CMAKE_CXX_STANDARD`, `cxx_std_17`, or
`-std=c++17`/`-std=gnu++17`.

### Use the application window, not `Stage`

Add actors to the window that `Application` owns. `Stage` is deprecated and is not part of
the public API that `dali.h` includes, so do not write new code against it. The
`dali-demo` template does this:

```cpp
#include <dali-toolkit/dali-toolkit.h>

void Create(Application& application)
{
  Window window = application.GetWindow();
  window.Add(TextLabel::New("Hello DALi!"));
}
```

### Link Libraries

Link DALi libraries in CMakeLists.txt:

```cmake
TARGET_LINK_LIBRARIES(${PROJECT_NAME}
  dali2-core
  dali2-adaptor
  dali2-toolkit
)
```

### spec File BuildRequires

Specify DALi package dependencies in the `.spec` file:

```
BuildRequires:  pkgconfig(dali2-core)
BuildRequires:  pkgconfig(dali2-adaptor)
BuildRequires:  pkgconfig(dali2-toolkit)
```

---

## RPM Package Installation and Execution

RPM packages generated by GBS builds can be installed on a device/emulator using the `tizen-install-app` skill.

### Install and Run

```bash
tizen-cli tizen-sdk install-app \
  --package /home/user/GBS-ROOT/local/repos/tizen/x86_64/RPMS/dali-demo-1.0.0-1.x86_64.rpm \
  --run
```

| Option             | Required | Description                   |
| ------------------ | -------- | ----------------------------- |
| `--package <path>` | **yes**  | RPM package file path         |
| `--run`            | no       | Launch app after installation |

### RPM App Launch Environment Variables

RPM platform apps are launched via `sdb shell` **as user `owner` (uid 5001)** when `su` is available on the device (falling back to the current shell user otherwise). The rpm install itself runs as root (`sdb root on`), but the Wayland socket and DBus session bus at `/run/user/5001` belong to `owner` — a root-launched GUI process is rejected by the display/session policy and exits immediately. The following environment variables are automatically set:

| Environment Variable       | Value                          | Description                 |
| -------------------------- | ------------------------------ | --------------------------- |
| `WAYLAND_DISPLAY`          | `wayland-0`                    | Wayland display socket name |
| `XDG_RUNTIME_DIR`          | `/run/user/5001`               | XDG runtime directory       |
| `ELM_ENGINE`               | `wayland_egl`                  | EFL rendering engine        |
| `DBUS_SESSION_BUS_ADDRESS` | `unix:path=/run/user/5001/bus` | DBus session bus address    |

Additionally, `setsid` is used to detach the app process into a new session, ensuring it survives after `sdb shell` exits. After launch, the script polls `pgrep` (1-second intervals, up to 5 attempts) to verify the process is running, and app output is redirected to `/tmp/<app-name>.log`.

If the process is not found after the polling window, the script automatically fetches the last 20 lines of `/tmp/<app-name>.log` and surfaces them in the envelope `warnings` (prefixed `app-log:`), along with a targeted hint for common failures (Wayland connection refused, missing shared libraries).

### Installation Response Example

```json
{
  "status": "success",
  "result": {
    "package_path": "/home/user/GBS-ROOT/local/repos/tizen/x86_64/RPMS/dali-demo-1.0.0-1.x86_64.rpm",
    "device_serial": "emulator-26101",
    "app_id": null,
    "installation_status": "completed",
    "app_launched": true
  }
}
```

---

## Troubleshooting

### 'Stage' was not declared in this scope

**Cause:** The code uses the deprecated `Stage` class, which `dali.h` does not include.  
**Fix:** Replace `Stage::GetCurrent()` with `application.GetWindow()` and add actors to that
`Window`, as in [Use the application window, not `Stage`](#use-the-application-window-not-stage).
Do not add `dali/devel-api/common/stage.h`.

### Package file not found after GBS build

**Cause:** Build script only searched for `.tpk` and missed `.rpm` (older versions)  
**Fix:** Update to the latest version of `tizen-build-project.sh` and `project.js` (`.rpm` search support)

### GBS is not available

**Cause:** GBS is not installed. The script exits 6 and the envelope reports `gbs_not_found`
(`TIZEN_SDK_BUILD_E002`) with the install command in `suggested_fix.command`.  
**Fix:** Ubuntu does not ship `gbs`; add the Tizen tools repository first. The repository is
unsigned, so the line needs `[trusted=yes]`.

```bash
echo "deb [trusted=yes] https://download.tizen.org/tools/latest-release/Ubuntu_$(lsb_release -rs)/ /" | sudo tee /etc/apt/sources.list.d/tizen-tools.list
sudo apt-get update && sudo apt-get install gbs
```

### 'string_view' in namespace 'std' does not name a type

**Cause:** C++17 not selected. Tizen 9.0 dali2 headers use `std::string_view` / `std::any`.  
**Fix:** Add `set(CMAKE_CXX_STANDARD 17)` + `set(CMAKE_CXX_STANDARD_REQUIRED ON)` before `add_executable()` in `CMakeLists.txt`. `gbs --define optflags` cannot work around it — see [C++17 is Mandatory](#c17-is-mandatory).

### DALi project does not select C++17 (exit 4)

**Cause:** The preflight check found a `dali2-*` dependency with no C++17 setting, before GBS ran  
**Fix:** Same as above. The error message lists the files it scanned and the exact CMake lines to add.

### error: Bad exit status from /var/tmp/rpm-tmp.XXX (%build)

**Cause:** Compilation error or missing dependency packages  
**Fix:** Check the build log:

```bash
cat ~/GBS-ROOT/local/repos/tizen/<arch>/logs/fail/<app-name>-<version>-1/log.txt
```

### No local package repository for arch x86_64

**Cause:** GBS local repository does not have packages for the target architecture  
**Fix:** Verify `.gbs.conf` configuration and Tizen platform repository profile

### RPM app process exits immediately after launch

**Cause 1:** Child processes are killed when `sdb shell` exits  
**Fix:** Use `setsid` to detach the process into a new session (automatically applied in latest version)

**Cause 2:** App launched as root (after `sdb root on`) cannot connect to the `owner` (uid 5001) Wayland/DBus sockets at `/run/user/5001`  
**Fix:** Launch as user `owner` via `su - owner -c` (automatically applied in latest version). On failure, the envelope warnings now include the tail of `/tmp/<app-name>.log` (`app-log:` prefix) showing the actual crash reason.

### RPM app spams eldbus connection errors infinitely

**Cause:** `DBUS_SESSION_BUS_ADDRESS` environment variable is not set  
**Fix:** Set `DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/5001/bus` (automatically applied in latest version)

### RPM app fails to connect to Wayland display

**Cause:** `WAYLAND_DISPLAY` and `XDG_RUNTIME_DIR` environment variables are not set  
**Fix:** Environment variables are auto-set (automatically applied in latest version)

> For the complete process from creating a DALi Demo app to capturing a screenshot, see the [DALi Demo End-to-End Guide](tizen-cli/dali-demo-e2e-walkthrough.en.md).

---

## Related Documents

- [GBS on macOS Guide](platform-gbs-macos-guide.en.md)
- [Blocking DALi C++17 Build Failures](figma2dali/dali-cxx17-preflight.en.md)
- [DALi Demo End-to-End Guide](tizen-cli/dali-demo-e2e-walkthrough.en.md)
- [Skills Reference](SKILLS_REFERENCE.en.md)
- [Native App Walkthrough](project/scenario-native-app-walkthrough.en.md)

- [SDK Commands Architecture](SDK_COMMANDS_ARCHITECTURE.en.md)
- [dali_demo Template README](../common/scripts/tizen-create-project/templates/platform/dali-demo/)
