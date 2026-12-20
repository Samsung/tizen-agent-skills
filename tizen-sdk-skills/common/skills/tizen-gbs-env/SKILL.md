---
name: tizen-gbs-env
description: GBS on macOS, 맥에서 GBS, 맥 GBS 빌드, gbs build on Mac, Ubuntu container for GBS, GBS 환경 구성, GBS 우분투 환경, Colima, Docker, Platform build on macOS, RPM build on Mac, rpm 빌드 환경. Use this skill to set up, check, start, stop or remove the GBS build environment on a Mac — a Colima VM running an x86_64 Ubuntu 24.04 container with gbs — so Platform (GBS) projects build to RPMs on macOS. Building itself stays with tizen-build-project, which uses this container on a Mac automatically. On Linux install gbs itself; this skill is macOS only.
metadata:
  author: Samsung Electronics
  last-updated: "2026-12-19"
  keywords:
    - GBS on macOS
    - gbs build Mac
    - Colima
    - Docker
    - Ubuntu container
    - Platform RPM build
    - 맥에서 GBS
    - GBS 환경 구성
---

# Tizen GBS Environment (macOS)

GBS builds Platform projects (`packaging/*.spec`) into RPMs. GBS and its tools are published for
x86_64 Ubuntu only, so on a Mac this skill keeps them in a container:

| Piece                   | What it is                                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Colima + Docker CLI     | Installed with Homebrew (both open source, no Docker Desktop licence)                                                                |
| VM `tizen-gbs`          | Colima VM on Apple Virtualization; Rosetta runs the x86_64 container on Apple Silicon                                                |
| Image `tizen-gbs-env:1` | Ubuntu 24.04 (x86_64) with `gbs` from the Tizen tools repository                                                                     |
| Build roots             | One Docker volume per GBS build root, inside the VM; each build copies its `local/repos` (the RPMs) back to the same path on the Mac |

| Action             | What it does                                                                                   | Time               |
| ------------------ | ---------------------------------------------------------------------------------------------- | ------------------ |
| `check`            | Homebrew, Rosetta, Colima, Docker CLI, VM and image state; `result.next_step` says what to run | seconds            |
| `setup`            | Install Colima and the Docker CLI if missing, create or start the VM, build the image          | 3–5 min first time |
| `start` / `stop`   | Start or stop the VM (a build starts a stopped VM and stops it again after)                    | ~30 s              |
| `remove --confirm` | Delete the VM with its image and build roots (RPMs already copied to the Mac stay)             | seconds            |

Typical flow: `check` → `setup` → build with **tizen-build-project** (`build --project <dir>`). On a
Mac without `gbs` on `PATH`, tizen-build-project runs `gbs` in this container: the build output,
`result.artifacts` and the RPM paths are the same as on Linux.

### CLI Runner (Claude Code, Cline, Codex CLI on macOS)

**Run the `node` line exactly as written and read the JSON envelope it prints to stdout. Do NOT redirect or capture the output (`> file`, `2>&1 | tee`, `Out-File`, `| Out-String`), do NOT wrap the line in `cmd /c`, `powershell -Command "…"` or any second shell, and do NOT mix shell dialects: `%TEMP%` and `2>nul` are cmd.exe only, `$env:TEMP` and `Out-File` are PowerShell only — in the other shell they are literal text or a parse error. A tool message that the command's completion or output "could not be observed / captured" means the terminal is still busy with an earlier command or its shell-integration hooks have broken, not that the runner failed: open a NEW terminal and re-run the SAME line unchanged. Runners that drive em-cli, sdb or a JVM can take 10–30 s and print the envelope only when they exit — wait for it rather than retrying with a redirect.**

```bash
BASE="$HOME/.cline"; [ -z "${CODEX_THREAD_ID:-}${CODEX_SANDBOX_NETWORK_DISABLED:-}${CODEX_SANDBOX:-}${CODEX_VERSION:-}" ] || BASE="$HOME/.codex"; [ -z "${GEMINI_CLI:-}" ] || BASE="$HOME/.gemini"; [ -z "${CLAUDECODE:-}" ] || BASE="$HOME/.claude"
_tz_o=; [ -z "${ZSH_VERSION:-}" ] || { [[ ! -o nomatch ]] || _tz_o=1; unsetopt nomatch; }; _tz_s=; CLI=; for _tz_d in "$BASE" "$HOME"/.claude "$HOME"/.cline "$HOME"/.codex "$HOME"/.gemini; do [ "$_tz_d" != "$BASE" ] || [ -z "$_tz_s" ] || continue; _tz_s=1; for _tz_f in "$_tz_d"/plugins/cache/tizen-platform/tizen-sdk-skills/*/lib/cli/gbs-env-cli.js; do [ -f "$_tz_f" ] || continue; _tz_v=${_tz_f#"$_tz_d"/plugins/cache/tizen-platform/tizen-sdk-skills/}; _tz_v=${_tz_v%%/*}; case $_tz_v in *[!0-9.]*|.*|*.|*..*|*.*.*.*) continue ;; *.*.*) ;; *) continue ;; esac; _tz_a=${_tz_v%%.*}; _tz_c=${_tz_v##*.}; _tz_b=${_tz_v#*.}; _tz_b=${_tz_b%.*}; if [ -z "$CLI" ] || [ "$_tz_a" -gt "$_tz_A" ] || { [ "$_tz_a" -eq "$_tz_A" ] && { [ "$_tz_b" -gt "$_tz_B" ] || { [ "$_tz_b" -eq "$_tz_B" ] && [ "$_tz_c" -gt "$_tz_C" ]; }; }; }; then CLI=$_tz_f; _tz_A=$_tz_a; _tz_B=$_tz_b; _tz_C=$_tz_c; fi; done; [ -z "$CLI" ] || break; done; unset _tz_s _tz_d _tz_f _tz_v _tz_a _tz_b _tz_c _tz_A _tz_B _tz_C; [ -z "$_tz_o" ] || setopt nomatch; unset _tz_o
node "$CLI" check
```

> **Runner not found?** If none of the `~/.claude`, `~/.cline`, `~/.codex`, `~/.gemini` caches contains the runner, the tizen-sdk-skills plugin is NOT installed on this machine — install it first; do not improvise with other tools. (Contributors working inside the tizen-sdk-skills source repository can use the in-repo runner instead: `node common/lib/cli/<runner>.js`.)

## Arguments

```
check
setup  [--cpu <n>] [--memory <GiB>] [--disk <GiB>]
start
stop
remove --confirm
```

- `--cpu` — VM CPUs, default half of the Mac's cores (2–8). `--memory` — GiB, default 8.
  `--disk` — GiB, default 80 (allocated as used). They apply when `setup` creates the VM.
- `remove` without `--confirm` is refused: **ask the user first**, then run it with `--confirm`.

**Long runs.** `setup` downloads Colima, the VM image and the Ubuntu packages: give the Bash tool a
600000 ms timeout. Codex CLI: add `--background` and poll `node "<same lib/cli dir>/job-cli.js" wait --id <job_id>`.

**Homebrew and Rosetta.** `setup` never runs `sudo`. Without Homebrew or (on Apple Silicon) Rosetta
it returns `needs_action` with the install command in `errors[0].suggested_fix.command`: hand it to
the user, then run `setup` again.

**Project location.** Colima shares only the home folder with the VM, so a project must be under
`~` (for example `~/dali-apps/<App>`). A GBS project must also be a git repository; tizen-build-project
initialises one when it is missing. Set the profile and repositories in `~/.gbs.conf` or the
project's `.gbs.conf` as on Linux (see the Platform GBS build guide); `~` in them means the Mac home.
When the home folder itself is a git repository, the project needs its own (`git init` in it):
gbs builds the whole git tree.

**Ask before `setup`.** `setup` changes the Mac: Homebrew packages, a VM and a few GB of disk. Run
it when the user asked to set up GBS. When you got here from a tizen-build-project
`gbs_not_found`, ask the user first and run it only once they agree.

**Scripts and CI.** Run `setup` as an explicit step before the build; it does only what is missing,
so on a Mac already set up it returns in under a second. The runner exits 0 on success and 1 otherwise (`needs_action`
included: run `errors[0].suggested_fix.command`, then `setup` again).

**After a plugin update.** A new plugin version can need a new image: Platform builds then report
`gbs_not_found` until `setup` runs again (it builds only what is missing).

**Targets.** `x86_64` (the emulator) is verified. Other `--arch` values use the same container but are
not verified yet.

**IMPORTANT:** Do not run `colima`, `docker` or `gbs` yourself — use this runner and tizen-build-project.
On a failure envelope, return it and STOP: `errors[0].message` names the full log under
`~/.tizen-gbs-env/logs/`.

## Result reporting — always show the envelope to the user

1. Include the Envelope JSON **as-is, unmodified and unabridged** in a fenced `json` block (first item).
2. Under it, add a summary of the result in **1–2 lines**.
3. If needed, add a one-line suggestion of next steps.

Full guide for users (step by step, troubleshooting): [docs/platform-gbs-macos-guide.en.md](../../../docs/platform-gbs-macos-guide.en.md).

## Handoff

- After `setup` → **tizen-build-project** `build --project <dir>` (Platform project) → **tizen-install-app** to install the RPM
- Linux → install `gbs` itself; tizen-build-project uses it directly
