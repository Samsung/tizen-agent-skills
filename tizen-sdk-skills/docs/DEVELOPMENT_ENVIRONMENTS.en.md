# Tizen App Development Environments

English | [한국어](DEVELOPMENT_ENVIRONMENTS.md)

**Version:** 1.0.0  
**Author:** Samsung Electronics  
**Published:** 2026-12-17  
**License:** Apache License 2.0 ([LICENSE](../LICENSE))

---

## Summary

tizen-sdk-skills now supports six app development environments instead of five: **DALi desktop**
joins DotNET, Web, Native, TV and GBS.

In every environment you ask an AI coding assistant in plain language, and the matching skill
runs the SDK tools for you. Only DALi desktop runs the app in a desktop window on your own
machine instead of on an emulator.

## At a glance

| Environment | What it sets up | Output | Runs on | Debugging |
| --- | --- | --- | --- | --- |
| DotNET app | .NET SDK, Tizen workload, .NET templates | .tpk | Emulator, device | netcoredbg |
| Web app | Web templates | .wgt | Emulator, device | RWI/CDP (Chrome DevTools) |
| Native app | Toolchain, rootstrap, template apps | .tpk | Emulator, device | GDB |
| TV app | TV SDK, TV web app templates | .wgt | TV emulator, TV | RWI/CDP |
| GBS (Platform) | GBS environment and the packages the app needs | .rpm | Emulator, device | — |
| **DALi desktop (new)** | Latest DALi sources built on the host, required libraries, DALi app templates (`counter` with unit tests) | Desktop executable | A desktop window on your machine | lldb, VS Code, CTest |

## The environments

### DotNET app

Tizen apps in C#. Install the .NET SDK and the Tizen workload (`tizen-dotnet-setup`) and start
from a .NET template. Debug on an emulator or device with netcoredbg (`tizen-dotnet-debug`).

### Web app

Tizen web apps (.wgt) in HTML and JavaScript. Start from a web template and debug on the
emulator with Chrome DevTools over RWI/CDP (`tizen-webapp-debug`). Playwright tests run against
the app as well.

### Native app

Tizen native apps (.tpk) in C/C++. Build with the SDK toolchain and rootstrap, starting from a
template app. Debug remotely on an emulator or device with GDB (`tizen-gdb-debug`).

### TV app

Web apps for Samsung TV. Install the TV SDK extension (`tizen-tv-sdk-install`), then use the TV
web app templates and the TV emulator. Installing on a real TV needs a signing profile and a
network connection to the TV.

### GBS (Platform)

Tizen platform packages built with GBS (Git Build System). Set up the GBS environment, fetch the
packages the app needs and produce an RPM package (.rpm). The RPM is installed on an emulator or
device and run right away (`tizen-install-app --run`).

### DALi desktop (new)

DALi3 C++ apps developed on your own machine with no emulator (`tizen-dali-desktop`). It builds
the latest DALi sources from dalihub (`dali-core`, `dali-adaptor`, `dali-ui`) and the libraries
they need, then runs your app in a desktop window. The next section covers it in detail.

## DALi desktop development environment

### What it sets up

One `setup` prepares the build tools, the DALi sources and the built DALi libraries, all under
`~/dali-workspace`.

| Part | Contents |
| --- | --- |
| Build dependencies | macOS: Homebrew packages and 21 vcpkg packages. Ubuntu: apt packages. Windows: Visual Studio 2022 Build Tools (C++), CMake, Ninja and Git with winget |
| DALi sources | `dali-core`, `dali-adaptor` and `dali-ui` from dalihub. By default, commits known to build together; with `--latest`, the tip of each branch |
| Build output | DALi3 built in Debug and installed into `~/dali-workspace/dali-env`. Apps use its headers and libraries |

### Development flow

1. `check`: check the build tools and `dali-env`
2. `setup`: install the build tools, fetch the DALi sources and build DALi3 (once)
3. `create`: create a DALi C++ app from the template. With `--template counter`, it also writes
   a logic header without DALi and its unit test
4. `test`: build the app and its tests and run them with CTest. Checks the logic with no window
   ([Unit tests](dali-desktop/dali-desktop-guide.en.md#45-unit-tests))
5. `run`: build the app and open it in a desktop window
6. `debug`: stop at breakpoints with lldb, or write VS Code (CodeLLDB) files

### Benefits

The main benefit is a short edit-and-run loop of about 5 seconds. With an emulator, every change
goes through packaging, signing, installing and launching.

| Benefit | Details |
| --- | --- |
| Fast edit and run | After a code change, `run` builds and shows the window in 5.2 s. No packaging, signing, installing or emulator boot |
| Latest DALi3 | Builds the latest DALi3 from dalihub, `dali-ui` included. The SDK's Tizen 10.0 emulator ships DALi 2.4.46, so DALi3 apps do not run there |
| Debugging into DALi | The app and the DALi libraries are Debug builds, so a breakpoint steps into the `dali-core` and `dali-ui` sources. 8.3 s to the first breakpoint |
| Unit tests without a window | Keep logic in headers without DALi and check it with `test`. A failure returns each failed check as `file:line` |
| No emulator needed | Works on Apple Silicon Macs, where the Tizen x86_64 emulator does not run |
| Three ways to use it | The same actions from a natural-language request (Claude Code and others), the `tizen-sdk` CLI and the VS Code Command Palette |

Times were measured on an Apple Silicon Mac. The first `setup` takes about 35–45 minutes, once.

### Supported hosts and limits

All three hosts are verified, and lldb and VS Code debugging work on all of them.

| Host | Status | Debugging |
| --- | --- | --- |
| macOS (Apple Silicon) | Verified | lldb, VS Code |
| Ubuntu | Verified | lldb, VS Code |
| Windows | Verified | lldb (install LLVM), VS Code |

- A desktop build does not run on Tizen. A DALi app for a device or emulator is a Platform
  project (the `dali-demo` sample) built with GBS (`create-project --type platform` →
  `build-project` → `install-app --run`, see [GBS build](platform-gbs-build.en.md)). Built as a
  Native (SDK) app for Tizen 11, it fails with `dali_application.h` not found or an undefined
  `Dali::Application::New` symbol.
- C# NUI apps are not covered.
- The first `setup` needs about 35–45 minutes and about 6 GB of disk (measured on macOS).
- On Ubuntu the runner installs the apt packages itself when it runs as root or with passwordless
  sudo. Otherwise you run the `sudo apt-get install` line it gives you.

## Which environment to use

| I want to… | Environment |
| --- | --- |
| Build a Tizen app in C# | DotNET app |
| Build an app in HTML and JavaScript | Web app |
| Build a store app in C/C++ | Native app |
| Build an app for Samsung TV | TV app |
| Build a platform package (RPM) | GBS (Platform) |
| Build and try DALi3 UI quickly, or test the latest DALi3 API | DALi desktop |
| Develop DALi apps on a machine without the emulator (such as an Apple Silicon Mac) | DALi desktop |

For DALi apps, the usual pairing is to build fast on the desktop, then build the device `.rpm`
as a Platform project (`dali-demo`) with GBS. Logic without DALi, such as `src/counter_model.h`
of the `counter` template, carries over as is. UI code may need changes: `dali-demo` builds
against `dali2-toolkit`, not the desktop's `dali-ui`.

## Getting started

Install tizen-sdk-skills in your AI host (Claude Code, Cline, Codex CLI, Gemini CLI or VS Code)
and ask in plain language. Except for DALi desktop, the first step is "Install the Tizen SDK".

| Environment | Example request |
| --- | --- |
| DotNET app | "Set up the .NET development environment", "Debug this NUI app" |
| Web app | "Create a web app called HelloTizen and install it on the emulator" |
| Native app | "Create a native app", "Debug this app with GDB" |
| TV app | "Install the TV SDK", "Create a TV emulator" |
| GBS (Platform) | "Create a Platform project and build it" |
| DALi desktop | "Set up a DALi development environment", "Create a DALi app and run it", "Create a DALi app with unit tests and run the tests" |

Related documents:

- [tizen-sdk-skills README](../README.md): installation, all commands, troubleshooting
- [Platform App GBS Build Guide](platform-gbs-build.en.md)
- [DALi Desktop Development Guide](dali-desktop/dali-desktop-guide.en.md)
