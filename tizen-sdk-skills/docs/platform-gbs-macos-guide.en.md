# GBS on macOS guide

English | [한국어](platform-gbs-macos-guide.md)

This guide shows how to build Tizen Platform projects (RPM packages) with GBS on a Mac, starting
from scratch. The `tizen-gbs-env` skill prepares an Ubuntu environment on the Mac once; after that
`tizen-build-project` builds Platform projects as it does on Linux. For GBS itself (`.gbs.conf`,
spec files, installing the RPM) see the [Platform app GBS build guide](platform-gbs-build.en.md).

## 1. Why a Mac needs an extra step

GBS (Git Build System) builds Tizen RPM packages, and its tools are published for **x86_64 Ubuntu
only**. A Mac cannot run them directly, so `tizen-gbs-env` sets up three layers:

```mermaid
flowchart LR
  subgraph Mac["macOS"]
    B["tizen-build-project"] --> S["gbs shim"]
    subgraph VM["Colima VM tizen-gbs"]
      subgraph C["Ubuntu 24.04 x86_64 container"]
        G["gbs build"]
      end
    end
    S --> G
  end
```

| Layer                   | What it is                                                                                         |
| ----------------------- | -------------------------------------------------------------------------------------------------- |
| Colima VM `tizen-gbs`   | Open-source Linux VM manager using Apple Virtualization (no Docker Desktop licence needed)         |
| Image `tizen-gbs-env:1` | Ubuntu 24.04 (x86_64) with `gbs` from `download.tizen.org/tools`; Rosetta runs it on Apple Silicon |
| `gbs` shim              | What `tizen-build-project` runs instead of `gbs`: it starts the container for each build           |

You do not run `colima`, `docker` or `gbs` yourself. The skill sets everything up and the build
uses it.

## 2. Before you start

| Need                                       | Why                                                                                                                                | Check                            |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| macOS (Apple Silicon or Intel)             | The skill is for macOS; on Linux install `gbs` itself                                                                              |                                  |
| [Homebrew](https://brew.sh)                | `setup` installs Colima and the Docker CLI with it                                                                                 | `brew --version`                 |
| Rosetta (Apple Silicon only)               | Runs the x86_64 container                                                                                                          | `check` → `"rosetta": true`      |
| Free disk space (10 GB is plenty to start) | Measured after one DALi3 build: VM about 1 GB, image about 0.6 GB, build root about 0.9 GB. The VM disk grows as used, up to 80 GB |                                  |
| Internet access                            | Homebrew, the Ubuntu image, `download.tizen.org`                                                                                   |                                  |
| The project under your home folder         | Colima shares only `~` with the VM                                                                                                 | for example `~/tizen-apps/MyApp` |

`setup` never runs `sudo`. When Homebrew or Rosetta is missing it stops and gives you the install
command (section 3.2).

## 3. Step by step

### 3.1 Check the current state

Ask the agent:

```
Check the GBS environment on my Mac
```

Or run the runner yourself (`<plugin>` is the plugin's `lib/..` folder; the
[skill file](../common/skills/tizen-gbs-env/SKILL.md) has the lookup lines):

```bash
node <plugin>/lib/cli/gbs-env-cli.js check
```

Result on a Mac that is ready:

```json
{
  "status": "success",
  "result": {
    "profile": "tizen-gbs",
    "image": "tizen-gbs-env:1",
    "host_arch": "arm64",
    "rosetta": true,
    "brew": true,
    "colima": true,
    "docker": true,
    "vm": "Running",
    "image_ready": true,
    "next_step": "ready: Platform builds on this Mac run gbs in the container"
  }
}
```

Read `result.next_step`:

| `next_step` | Meaning                       | Do                                |
| ----------- | ----------------------------- | --------------------------------- |
| `setup`     | Something is missing          | Section 3.2                       |
| `start …`   | Set up, but the VM is stopped | Nothing: the next build starts it |
| `ready: …`  | Ready                         | Section 3.3                       |

### 3.2 Set up (once)

```
Set up GBS on my Mac
```

```bash
node <plugin>/lib/cli/gbs-env-cli.js setup
```

`setup` does only what is missing, so running it again is safe:

| Step | What it does                              | Time (measured on Apple Silicon) |
| ---- | ----------------------------------------- | -------------------------------- |
| 1    | `brew install colima docker` (if missing) | depends on the network           |
| 2    | Create and start the `tizen-gbs` VM       | about 30 seconds                 |
| 3    | Build the `tizen-gbs-env:1` image         | about 1.5 minutes                |

When it stops with `needs_action`, run the command in `errors[0].suggested_fix.command` yourself,
then run `setup` again:

| Message                   | Command to run                                        |
| ------------------------- | ----------------------------------------------------- |
| Rosetta is not installed  | `softwareupdate --install-rosetta --agree-to-license` |
| Homebrew is not installed | The install line from [brew.sh](https://brew.sh)      |

VM size options (used only when `setup` creates the VM):

| Option           | Default                          |
| ---------------- | -------------------------------- |
| `--cpu <n>`      | Half of the Mac's cores (2 to 8) |
| `--memory <GiB>` | 8                                |
| `--disk <GiB>`   | 80 (allocated as used)           |

### 3.3 Write `~/.gbs.conf`

GBS needs a profile that says which Tizen repositories to build against. Write `~/.gbs.conf` as on
Linux; the [example in the GBS build guide](platform-gbs-build.en.md#4-gbsconf) has a Tizen 10.0
profile and a snapshot profile. `~` in it means your Mac home folder.

Keep `buildroot` under `~` (the default `~/GBS-ROOT/` is). The RPMs are copied back to that folder
after each build.

### 3.4 Create a Platform project

Create it under your home folder:

```
Create a platform dali_demo template app called MyApp in ~/tizen-apps
```

Any Platform project works: a git repository with `packaging/<name>.spec`. `tizen-build-project`
runs `git init` when the project has no repository.

### 3.5 Build

```
Build ~/tizen-apps/MyApp
```

```bash
node <plugin>/lib/cli/project-manager-cli.js build --project ~/tizen-apps/MyApp
```

| Build                       | Time (measured, DALi3 app, snapshot profile)           |
| --------------------------- | ------------------------------------------------------ |
| First build of a build root | about 4 minutes (downloads the BuildRequires packages) |
| Later builds                | about 75 seconds                                       |

The progress is the normal `gbs build` output. A stopped VM is started first, which adds about
30 seconds, and stopped again when the build ends. Run `start` first to keep it up across builds, and before running two builds at once: otherwise the first to finish stops the VM under the other.

### 3.6 Find the RPM and install it

The envelope gives the RPM path on your Mac, for example:

```
~/GBS-ROOT/local/repos/<profile>/x86_64/RPMS/MyApp-1.0.0-1.x86_64.rpm
```

`<profile>` is the profile name without `profile.`. Install it on a running emulator and start it:

```
Install and run the RPM on the emulator
```

See [RPM package installation](platform-gbs-build.en.md#rpm-package-installation-and-execution).

## 4. Daily use

| You want to                   | Do                                                                  |
| ----------------------------- | ------------------------------------------------------------------- |
| Build                         | Ask for a build; the VM starts by itself                            |
| Free memory when not building | `gbs-env-cli.js stop` ("Stop the GBS VM"). A build starts it and stops it again after |
| Check the state               | `gbs-env-cli.js check`                                              |
| Update the plugin             | Run `setup` again if a Platform build reports `gbs_not_found`       |
| Remove everything             | Section 7                                                           |

### 4.1 When the agent asks before `setup`

`setup` installs Homebrew packages and creates a VM, so the agent does not run it on its own. When
you ask for a Platform build and the Mac is not set up, the build reports `gbs_not_found` and the
agent asks whether to run `setup`. Say yes, and it sets up and builds again.

To skip the question, say so in the request, for example "Set up GBS if needed and build
~/tizen-apps/MyApp".

### 4.2 Scripts and CI

Run `setup` as its own step before the build. It does only what is missing, so on a Mac that is
already set up it returns in under a second:

```bash
set -e
node <plugin>/lib/cli/gbs-env-cli.js setup
node <plugin>/lib/cli/project-manager-cli.js build --project ~/tizen-apps/MyApp
```

Both runners print a JSON envelope and exit 0 on success, 1 otherwise. When `setup` stops with
`needs_action` (no Homebrew or Rosetta), it exits 1 and `errors[0].suggested_fix.command` holds the
command to run once on that Mac.

## 5. How the build runs

When `tizen-build-project` builds a Platform project on a Mac with no `gbs` on `PATH`, and
`setup` has finished, it puts the `gbs` shim first on `PATH`. The shim runs `gbs build …` in a new
container each time:

| On the Mac                                | In the container               | Why                                                      |
| ----------------------------------------- | ------------------------------ | -------------------------------------------------------- |
| The project's git tree                    | Same path                      | Paths in the gbs output are Mac paths                    |
| `~/.gbs.conf`                             | Same path, read-only           | `HOME` is your home, so `~` means the same folder        |
| Build root (for example `~/GBS-ROOT`)     | Docker volume at the same path | The build chroot needs a Linux file system               |
| `<buildroot>/local/repos` after the build | Copied back from the volume    | RPMs and logs land where the build expects them on Linux |

Each build root has its own volume (`tizen-gbs-root-<hash>`), so profiles with separate build
roots keep separate package caches. The container is removed after each build; the volumes stay
in the VM.

## 6. Troubleshooting

| Symptom                                                          | Cause                                                                 | Fix                                                                                                    |
| ---------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `gbs_not_found`: "GBS is not set up on this Mac"                 | `setup` has not run, or the image is gone (plugin update, VM deleted) | Run `setup` (the agent asks first), then build again                                                   |
| "… is outside your home folder"                                  | The project is outside `~`                                            | Move it under `~`                                                                                      |
| "the project is in the git repository of your home folder"       | `~` is itself a git repository; gbs would build all of it             | `git init` in the project folder                                                                       |
| `setup` fails at `brew-install`, `colima-start` or `image-build` | Network, disk space or Homebrew problem                               | Read the log named in `errors[0].message` (`~/.tizen-gbs-env/logs/<step>.log`), fix, run `setup` again |
| gbs finishes, then `Package file not found after GBS build`      | `buildroot` in `.gbs.conf` is outside `~`                             | Point `buildroot` under `~`                                                                            |
| `Bad exit status … (%build)`                                     | Compile error or missing `BuildRequires`                              | Read `<buildroot>/local/repos/<profile>/x86_64/logs/fail/…/log.txt` on the Mac                         |
| Your own `docker` commands go to the wrong engine                | Colima made `colima-tizen-gbs` the current Docker context             | `docker context use <name>`; the runner does not need the context                                      |
| The Mac is short on memory                                       | The VM keeps 8 GiB while running                                      | `stop`, or recreate with a smaller `--memory` (`remove`, then `setup --memory 4`)                      |

For GBS errors that are the same on Linux (C++17, Wayland, `.gbs.conf`), see
[Troubleshooting in the GBS build guide](platform-gbs-build.en.md#troubleshooting).

## 7. Removing the environment

```
Remove the GBS environment on my Mac
```

`remove` deletes the VM with the image and **every build root in it** (the RPMs already copied to
your Mac stay). It asks for confirmation first; the agent runs it with `--confirm` only after you
agree. Colima and the Docker CLI stay installed:

```bash
brew uninstall colima docker   # if you no longer need them
```

## 8. Limits

- `x86_64` (the emulator) is verified on Apple Silicon. `armv7l` and `aarch64` use the same
  container but are not verified yet.
- There is no `tizen-cli` command for the environment: use the agent or `gbs-env-cli.js`.

## 9. Related documents

- [Platform app GBS build guide](platform-gbs-build.en.md)
- [Skills reference](SKILLS_REFERENCE.en.md)
- [tizen-gbs-env skill file](../common/skills/tizen-gbs-env/SKILL.md)
