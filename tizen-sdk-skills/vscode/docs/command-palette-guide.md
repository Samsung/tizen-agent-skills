# Tizen AI Command Palette guide

English | [한국어](command-palette-guide.ko.md)

This guide covers each **Tizen AI** command in the VS Code Command Palette: what it does, what it asks you, and what you get back. It is for developers who use the Tizen AI Extension. The [extension README](../README.md) has the short reference and the install layout.

To open the Command Palette, press `Ctrl+Shift+P`, or `Cmd+Shift+P` on macOS. Type `Tizen AI` to list every command.

## Contents

- [Commands at a glance](#commands-at-a-glance)
- [How the SDK commands work](#how-the-sdk-commands-work)
- [Skill management commands](#skill-management-commands)
- [SDK setup commands](#sdk-setup-commands)
- [Project commands](#project-commands)
- [Device and emulator commands](#device-and-emulator-commands)
- [DALi desktop commands](#dali-desktop-commands)
- [Run SDK Command...](#run-sdk-command)
- [Troubleshooting](#troubleshooting)

## Commands at a glance

| Command | Use it to | Needs the Tizen SDK |
|---|---|---|
| [Install / Re-sync Skills](#install--re-sync-skills) | Install or repair the skills, agents and hooks for your AI host | No |
| [Show Skill Install Status](#show-skill-install-status) | Check that the installed files match this extension version | No |
| [Remove Installed Skills](#remove-installed-skills) | Remove what this extension installed | No |
| [Show Skill Install Log](#show-skill-install-log) | Read the install and validation log | No |
| [Install SDK](#install-sdk) | Install the Tizen SDK | No |
| [Install TV SDK](#install-tv-sdk) | Add the Samsung TV SDK extension | Yes |
| [Create Project](#create-project) | Create a new app from an SDK template | Yes |
| [List Templates](#list-templates) | See which project templates are installed | Yes |
| [Build Project](#build-project) | Build and package a project | Yes |
| [Install App](#install-app) | Install a package on a device or emulator | Yes |
| [List Devices](#list-devices) | See the devices and emulators that `sdb` reports | Yes |
| [Launch Emulator](#launch-emulator) | Start an existing emulator VM | Yes |
| [DALi Desktop: Check Environment](#dali-desktop-check-environment) | See whether DALi is built on this machine | No |
| [DALi Desktop: Set Up](#dali-desktop-set-up) | Build the DALi3 libraries on this machine | No |
| [DALi Desktop: Create App](#dali-desktop-create-app) | Create a DALi C++ app for the desktop | No |
| [DALi Desktop: Run App](#dali-desktop-run-app) | Build a DALi app and open its window | No |
| [DALi Desktop: Run Tests](#dali-desktop-run-tests) | Build a DALi app and run its unit tests | No |
| [DALi Desktop: Run UI Tests](#dali-desktop-run-ui-tests) | Run a DALi app's UI test scripts in its window | No |
| [DALi Desktop: Package as RPM](#dali-desktop-package-as-rpm) | Build a DALi app as a Tizen RPM with GBS | No |
| [DALi Desktop: Debug App](#dali-desktop-debug-app) | Debug the open DALi app with CodeLLDB | No |
| [Run SDK Command...](#run-sdk-command) | Run any `tizen-sdk` command | Depends on the command |

The four skill management commands are also in the **Tizen AI** view in the Activity Bar.

A typical first run uses them in this order:

1. **Install SDK**
2. **Create Project**
3. **Launch Emulator** (or connect a device)
4. **Build Project**
5. **Install App**

## How the SDK commands work

Every command from **Install SDK** down runs the `tizen-sdk` CLI that is bundled with the extension, using VS Code's own Node.js. You do not install Node.js or the CLI yourself.

### Workspace trust

These commands build and run code from your workspace, so they run only in a trusted workspace. In an untrusted workspace, the command shows a warning and stops before it asks anything. To trust the workspace, run **Workspaces: Manage Workspace Trust**.

### Answering the prompts

The questions come from the CLI's own option list (`tizen-sdk --schema`), so they always match the CLI version in the extension.

1. **Required options** are asked first, one at a time.
2. **More options** then lists the optional ones. Each shows its default where it has one.
   - Press `Enter` without selecting anything to run with the defaults.
   - Check one or more options to set them; each checked option is asked next.
3. Each option is asked in the form that suits it:

   | Option kind | How it is asked |
   |---|---|
   | Choice from a fixed list, such as `--build-type` | Pick list; the default is first and marked `default` |
   | Yes/no, such as `--force` | Pick **Yes** or **No** |
   | File, such as `--package` or `--zip-path` | File dialog. `--zip-path` shows only `.zip` files |
   | Folder, such as `--project` or `--path` | Folder dialog |
   | Password | Masked input box |
   | Anything else | Input box, prefilled with the default |

Press `Esc` at any prompt to cancel the whole command. Nothing runs until the last prompt is answered.

A value equal to the option's default is not passed to the CLI, so the CLI's own default applies.

### While it runs

- A notification titled `tizen-sdk <command>` shows progress.
- Its **Cancel** button stops the CLI and everything it started: scripts, `tz` builds and downloads.
- Installers can run for up to an hour. Set the `TIZEN_TOOL_TIMEOUT` environment variable before starting VS Code to change that limit.

### The result

- The **Tizen AI: SDK** output channel gets the command line and the full JSON result. Password values are shown as `***`.
- On success, a notification shows the result message and the first warning. **Show Output** opens the output channel.
- On failure, an error notification shows the error and, when the CLI has one, its suggested fix.

### Administrator steps

Some install steps need administrator rights, so the installer does not run them itself. Examples:

- Ubuntu host packages that the SDK needs
- package setup scripts for emulator networking, KVM or HAXM

When an install leaves such steps:

1. The result notification is a warning that says how many steps are left.
2. It offers **Open in Terminal** (Linux and macOS) or **Copy Admin Command** (Windows).
3. If there are several steps, pick one from the list.
4. Hand the command over:
   - **Linux and macOS:** the command is typed into a new terminal named **Tizen SDK setup**, but not run. Read it, then press `Enter` and type your password.
   - **Windows:** the command is copied. Open PowerShell with **Run as administrator** and paste it there.
5. The steps that are left are offered again until none remain or you close the notification.

## Skill management commands

These commands manage the files the extension installs for your AI hosts (Claude Code, Cline and Codex CLI). They do not need the Tizen SDK.

### Install / Re-sync Skills

**Tizen AI: Install / Re-sync Skills** copies the bundled skills, agents and hooks to each AI host this extension targets.

- **When to use it:**
  - after you install a new AI host;
  - after you change the `tizenAiExtension.targets` or `tizenAiExtension.installHooks` setting;
  - when **Show Skill Install Status** reports missing or changed files.
- **Note:** The extension already syncs on first install, after each update, and whenever the files are missing. You rarely need to run this yourself.
- **What it does:**
  - Mirrors the plugin cache for this version and removes cache folders of other versions.
  - Copies the skills and agents into the host's own folders.
  - Merges the hook entries into the host settings. Hooks you added yourself are kept.
- **What to expect:** a notification when it finishes. The details go to the install log.
- **Running it twice is safe:** a second run gives the same result.
- **Local edits are lost:** each sync mirrors the bundled files, so changes you made to a `tizen-*` skill are overwritten. Keep your own changes in a skill with a different name.

### Show Skill Install Status

**Tizen AI: Show Skill Install Status** checks the installed files against the files bundled in this extension version. It changes nothing.

The install log opens and shows:

- the extension version, and the version recorded for each host;
- per-host checks for the cache, skills, agents and hooks, including whether each hook is registered in the host settings;
- a summary line: `Total`, `Passed`, `Failed`.

If anything fails, run **Install / Re-sync Skills**.

### Remove Installed Skills

**Tizen AI: Remove Installed Skills** removes what this extension installed. A confirmation dialog asks first; choose **Remove** to continue.

- **Removed:**
  - the plugin cache and the hook folders;
  - the extension's entries in the host settings files;
  - the skills and agents listed in the install manifest.
- **Kept:**
  - skills and agents you wrote yourself;
  - skills and agents installed by `setup.sh` or `setup.ps1`. Those are not in the manifest; remove them with the same script, or by hand.

Only one VS Code window installs or removes at a time. If another window is busy, the command says so; run it again when that window finishes.

### Show Skill Install Log

**Tizen AI: Show Skill Install Log** opens the output channel with the install, status and removal logs. Use it to see why a sync failed, or to copy a hook snippet the extension could not merge for you.

## SDK setup commands

### Install SDK

**Tizen AI: Install SDK** runs `sdk-install`, which installs the Tizen SDK. It takes 10 to 15 minutes.

- **Asks:** nothing required. **More options** offers:

  | Option | Default | Meaning |
  |---|---|---|
  | `--tizen-version` | newest in the repository | Platform version to install, `X.Y` (for example `10.0`) |
  | `--path` | the path in `~/.tizen.sdk.path.config`, else `~/tizen-sdk` | SDK install folder |
  | `--force` | No | Reinstall even if the SDK is already installed |
  | `--repo-url` | the CDN mirror for your time zone | A custom package repository URL |
  | `--download-jobs` | `4` | Parallel downloads, 1 to 8 |
  | `--label` | `tizen` | Installation label |

- **Ubuntu:** the installer may report host packages that need administrator rights. See [Administrator steps](#administrator-steps).
- **If the SDK is already installed:** the command reports what is installed and changes nothing. Use `--force` to reinstall.

### Install TV SDK

**Tizen AI: Install TV SDK** adds the Samsung TV SDK extension (`TV-SAMSUNG-Public`) on top of an installed Tizen SDK. Install the Tizen SDK first.

First, choose where to install from.

| Choice | Runs | Use it when |
|---|---|---|
| **From the Tizen package repository** (default) | `tv-sdk-install` | You are online. The packages are downloaded. |
| **From a local ZIP file...** | `tv-sdk-install-from-zip` | You are offline and have a TV SDK ZIP that bundles every package. |

**From the Tizen package repository** asks nothing required. **More options** offers:

- `--force`: reinstall even if the TV SDK is already installed;
- `--download-jobs`: parallel downloads, 1 to 8, default `4`.

**From a local ZIP file...** asks for the ZIP in a file dialog that shows only `.zip` files. **More options** offers:

- `--tv-version`: the TV platform version the ZIP is for, such as `9.0`. The installer reads the version from the inner ZIP names. It stops if the names disagree with this value, and it needs this value when the names have no version.
- `--force`: reinstall.

After the install, use **Run SDK Command...** → `create-emulator` with `--profile tv` to make a TV emulator, and **Create Project** with type `tv` for a TV app.

## Project commands

### Create Project

**Tizen AI: Create Project** runs `create-project`, which creates an app from a template in the installed SDK.

It asks, in this order:

1. **`--type`**: `native`, `dotnet`, `webapp`, `rpk`, `tv` or `platform`.
2. **`--platform-version`**: templates differ per platform, so the version comes before the template.
   - The installed platforms are listed newest first, and the newest is marked as recommended.
   - **Other version...** lets you type an installed `X.Y` version that the list does not show, such as a platform that Tizen Studio installed.
   - If the SDK has no recorded platform install, **Newest installed platform** lets the CLI choose the newest platform it finds in the SDK.
3. **`--template`**: the templates that `list-templates` returns for that type and version.
4. **`--parent-path`**: the folder in which the app folder is created.
5. **`--name`**: the app folder name.
   - It needs at least 10 ASCII letters or digits, because Tizen builds the 10-character package ID from them. Example: `MyTizenWebApp`.
   - The input box tells you while you type if the name is too short or is a path.

**More options** offers:

- `--force`: replace the target folder if it exists and is empty or is a Tizen project;
- `--open`: open the project in VS Code when it is created.

**Result:** the notification offers **Open Project**. It opens the generated `.code-workspace` file in a new window, or the project folder if there is no workspace file.

### List Templates

**Tizen AI: List Templates** runs `list-templates` and opens the output channel with the result.

**More options** offers:

- `--type`: list one project type only. Without it, every type is listed.
- `--platform-version`: the installed platform to read templates from, `X.Y`. The default is the newest installed platform.

Use it to check which templates exist before you create a project, or to find a template name for an AI agent prompt.

### Build Project

**Tizen AI: Build Project** runs `build-project`, which builds and packages a Native, .NET, Web, RPK or Platform project.

1. **Project folder:**
   - With one workspace folder, that folder is used.
   - With several, pick one.
   - With none, a folder dialog opens.
2. **More options** offers:

   | Option | Default | Meaning |
   |---|---|---|
   | `--build-type` | `Debug` | `Debug`, `Release` or `Test` |
   | `--sign-profile` | the active profile | Signing profile name. With no active profile, most project types use the SDK's built-in developer certificates, which the emulator accepts |
   | `--arch` | the project's setting | `armv7l`, `aarch64`, `i586` or `x86_64` (Native and Platform projects) |
   | `--clean` | No | Remove previous output first and rebuild everything |

- **Result:** the package paths (`.tpk`, `.wgt`, `.rpk` or `.rpm`) are in the output channel under `result.artifacts`. Use one with **Install App**.
- **Signing:** a real device, or a standalone RPK project, needs your own signing profile. Create or select one with **Run SDK Command...** → `certificate-manager`.

### Install App

**Tizen AI: Install App** runs `install-app`, which installs a `.tpk`, `.wgt`, `.rpk` or `.rpm` package on a connected device or emulator.

- **Asks:** **`--package`** in a file dialog. Pick the package that **Build Project** produced.
- **More options:**

  | Option | Default | Meaning |
  |---|---|---|
  | `--serial` | the only connected device | Device serial, from **List Devices**. Needed when more than one device is connected |
  | `--run` | No | Launch the app after installing. Not for `.rpk` (resource packages cannot be launched) |
  | `--reset-rds` | No | Clear the host-side RDS state for this package's project and stop without installing. Cannot be combined with `--run` |

- **Before you run it:** start an emulator with **Launch Emulator**, or connect a device.

## Device and emulator commands

### List Devices

**Tizen AI: List Devices** runs `device-manager --action list` and opens the output channel. It lists every device and emulator that `sdb` reports, with serial, state and type.

It asks nothing. Copy a serial from the list when **Install App** or another command needs `--serial`.

### Launch Emulator

**Tizen AI: Launch Emulator** runs `launch-emulator`, which starts an emulator VM and waits until `sdb` sees it.

**More options** offers:

| Option | Default | Meaning |
|---|---|---|
| `--vm-name` | the first VM in the list | Emulator VM to start |
| `--timeout` | `300` | Seconds to wait for the VM to connect, 1 to 540. The emulator keeps running when the time is up |

- **Cold boot:** a cold boot can take several minutes.
- **No VM yet:** without `--vm-name`, it creates a VM named `tizen-vm` at 1080 on the newest installed platform and starts it. For another size or platform, create one first with **Run SDK Command...** → `create-emulator` (`--size` is required for `create`, for example `1080`).
- **Find a VM name:** **Run SDK Command...** → `create-emulator` with `--action list-vm` lists your VMs.

## DALi desktop commands

These build, test and run DALi3 C++ apps in a desktop window on this machine, with no SDK, emulator
or signing, and **Package as RPM** builds an app as a Tizen RPM with GBS. They run
`tizen-sdk dali-desktop`. Verified on macOS (Apple Silicon), Ubuntu and Windows, except
**Run UI Tests** (verified on macOS (Apple Silicon) only) and **Package as RPM** (needs GBS on
Linux or macOS; refused on Windows). The [DALi desktop development guide](../../docs/dali-desktop/dali-desktop-guide.en.md) covers what is installed, how
long it takes and debugging in detail.

### DALi Desktop: Check Environment

Runs `dali-desktop --action check` and opens the output channel: the host, the workspace
(`~/dali-workspace`) and whether DALi is built (`dali_env_ready`). `next_step` says what to run.

### DALi Desktop: Set Up

Runs `dali-desktop --action setup`. It installs the host dependencies (Homebrew and vcpkg on macOS),
clones `dali-core`, `dali-adaptor` and `dali-ui`, and builds them in Debug into
`~/dali-workspace/dali-env`. The first run takes about 35–45 minutes on a fast Mac (30–90 minutes
elsewhere); running it again is incremental. Cancel stops it; run it again to continue.

### DALi Desktop: Create App

Asks for the app name (a letter, then letters, digits, `-` or `_`), the template and the folder to
create it in, then runs `dali-desktop --action create`. The app holds `CMakeLists.txt`,
`src/main.cpp` and `.vscode/launch.json`/`tasks.json` for debugging. **Open Project** opens it.

| Template | What it adds |
| --- | --- |
| `basic` | The one-file sample (default) |
| `counter` | A counter whose logic is in `src/counter_model.h` (no DALi), with its unit test in `tests/counter_model_test.cpp` for **Run Tests** |

### DALi Desktop: Run App

Asks for the app folder, then runs `dali-desktop --action run`: it builds the app and opens a
1280×720 window. For the TV emulator resolution, run `tizen-sdk dali-desktop --action run --project <app> --width 1920 --height 1080` from the CLI; the palette does not ask for the size. The result gives the `pid` and the command that stops the app.

### DALi Desktop: Run Tests

Asks for the app folder, then runs `dali-desktop --action test`: it builds the app and its tests
and runs them with CTest. No window opens. On success the output channel opens with `total` and
`passed`. When a check fails, the error gives the names of the failed tests, and **Show Output**
shows each failed check as `file:line: CHECK failed: …`. An app without `enable_testing()` and `add_test()` is refused:
create one with the `counter` template for an example.

### DALi Desktop: Run UI Tests

Asks for the app folder, then runs `dali-desktop --action uitest`: it builds the app with the UI test
hook and runs each `uitests/*.txt` script in the app window, touching views and checking their text.
On success the output channel opens with each script and its step count. A wrong step makes the
action fail with `test_failed`, the expected and actual text, and a screenshot path. See the
[UI test guide](../../docs/dali-desktop/dali-desktop-uitest-guide.en.md) for writing scripts.

### DALi Desktop: Package as RPM

Asks for the app folder and the RPM architecture (`x86_64` for the emulator, the default;
`aarch64` or `armv7l` for a device; `i586`), then runs `dali-desktop --action package`. It writes
the missing `packaging/<app>.spec` and builds the RPM with GBS, without the UI test hook. GBS is
needed: `gbs` on Ubuntu, the `tizen-gbs-env` container on a Mac; Windows is refused. On success
the output channel opens with `rpm`, the path of the package. Install it with **Install App**.

### DALi Desktop: Debug App

Debugs the DALi app that is open in VS Code (a workspace folder with `CMakeLists.txt`):

1. Writes the missing `.vscode/launch.json` ("DALi: Debug") and `tasks.json` ("DALi: Build");
   existing files are left unchanged.
2. Checks for the CodeLLDB extension. When it is missing, or is the x64 build on Apple Silicon
   (only the arm64 build can debug the arm64 app), **Install CodeLLDB** installs the right build.
   Reload the window and run Debug App again.
3. Starts "DALi: Debug": the build task runs, the app window opens, and breakpoints in `main.cpp`
   stop it. After that, **F5** starts the same configuration.

With no DALi app open, it offers **Open Folder**.

## Run SDK Command...

**Tizen AI: Run SDK Command...** lists every `tizen-sdk` command with its description. Pick one, then answer its prompts as described in [How the SDK commands work](#how-the-sdk-commands-work). Type part of a name or description to filter the list.

The CLI's commands, grouped by area:

| Area | Commands |
|---|---|
| SDK setup | `sdk-init`, `sdk-install`, `sdk-install-custom-repo`, `validate-repo-url`, `sdk-repo-info`, `update-package`, `check-disk-space`, `check-node`, `dotnet-setup` |
| Platforms and packages | `platform-install`, `platform-list`, `download-mobile-platform`, `download-emulator-package`, `install-rootstrap`, `tv-sdk-install`, `tv-sdk-install-from-zip` |
| Projects | `create-project`, `list-templates`, `import-wgt`, `project-delete`, `build-project` |
| Emulators | `create-emulator`, `launch-emulator`, `emulator-manager`, `ecp` |
| Devices | `device-manager`, `remote-device`, `install-app`, `sdb-helper`, `file-transfer`, `screenshot` |
| Debugging and testing | `gdb-debug`, `dotnet-debug`, `webapp-debug`, `playwright-test`, `dlog-analyzer` |
| Signing | `certificate-manager` |
| DALi desktop | `dali-desktop` |

These commands have no menu of their own, so they are most often reached through **Run SDK Command...**:

| Command | Does |
|---|---|
| `update-package` | Updates the installed SDK packages to the newest versions in the repository the SDK was installed from. `--dry-run` only lists them |
| `platform-install` | Adds another platform version, such as `9.0`, next to the ones you have |
| `create-emulator` | Creates, lists (`--action list-vm`) or deletes emulator VMs. For `create`, `--size` is required; `--profile tv` makes a TV emulator |
| `certificate-manager` | Creates or selects a signing profile for **Build Project** |
| `screenshot` | Saves a PNG of a device or emulator screen |
| `dlog-analyzer` | Shows, saves or searches device logs and analyzes crashes |

Notes on two of them:

- **`certificate-manager`:** its `--prompt-*` options read a password from a terminal, so they are not offered here. Use its password options instead; they use masked input.
- **`update-package`:** it updates only packages in the base Tizen repository. TV SDK packages come from a separate repository, so to update them run **Install TV SDK** with `--force`.

## Troubleshooting

- **A command does nothing and warns about trust.** The workspace is not trusted. Run **Workspaces: Manage Workspace Trust** and trust it.
- **"Could not read the tizen-sdk command list".** The bundled CLI did not start. Run **Show Skill Install Log**, then reinstall the extension if the bundled files are missing.
- **An SDK command cannot find the SDK.** Run **Install SDK**. If the SDK is already installed somewhere else, run **Run SDK Command...** → `sdk-init` and pick its folder.
- **Install App says there are several devices.** Run **List Devices** and pass the serial in `--serial`.
- **Create Project rejects the name.** Use at least 10 ASCII letters or digits, such as `MyTizenWebApp`.
- **A long install looks stuck.** Watch the **Tizen AI: SDK** output channel. **Cancel** stops the install and every download it started.
- **A setup step still needs administrator rights.** Use the notification's **Open in Terminal** or **Copy Admin Command** button. See [Administrator steps](#administrator-steps).
