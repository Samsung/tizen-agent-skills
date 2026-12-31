---
name: tizen-create-emulator
description: Tizen create emulator, 타이젠 에뮬레이터 생성, custom emulator, 커스텀 에뮬레이터, em-cli, 에뮬레이터 만들기, 에뮬레이터 VM 생성, emulator VM create, 에뮬레이터 사이즈, 에뮬레이터 해상도, emulator size, emulator resolution, 1080 에뮬레이터, 720 에뮬레이터, emulator cpu count, CPU 수 변경, 에뮬레이터 CPU 변경, list platforms, list emulator templates, 에뮬레이터 템플릿, list VMs, list emulators, available emulators, 에뮬레이터 목록, delete emulator, 에뮬레이터 삭제, TV 에뮬레이터 생성, Samsung TV emulator create. Use this skill to CREATE a custom Tizen emulator VM with a user-selected screen size (default 1080) plus configurable platform and profile via em-cli. Lists screen sizes/platforms/templates/VMs, creates and deletes VMs. ANY "list the available / existing emulators" request ROUTES HERE — it is `list-vm --detail`, never a manual search or a raw em-cli call; report each VM's `profile` from the envelope (tizen-* is the unified tizen profile, not Mobile). Templates here are EMULATOR VM templates — for APP/project templates, use tizen-create-project instead. For LAUNCHING (booting) an existing emulator VM, use tizen-launch-emulator instead.
metadata:
  author: Samsung Electronics
  last-updated: "2026-12-31"
  keywords:
    - Tizen create emulator
    - custom emulator
    - em-cli
    - 에뮬레이터 생성
    - 커스텀 에뮬레이터
    - emulator VM
    - list platform
    - list template
    - list VMs
    - list emulators
    - available emulators
    - 에뮬레이터 목록
    - delete emulator
    - TV 에뮬레이터
---
# Tizen Create Emulator

## Step 1 (create only): ask the user which screen size — MANDATORY

**⚠️ CRITICAL: For the `create` action you MUST ask the user which screen size via
AskUserQuestion, and you MUST NOT run `create` until they have answered.**
Running `create` without having asked is a bug — the whole point of this step is that
the user picks the size. This applies to EVERY create request, including bare ones like
"에뮬레이터 생성해줘" / "create an emulator".

**This is enforced by the runner, not just by this document.** `create` without `--size`
returns a `user_input_required` failure whose message already lists the supported sizes —
so if you forget to ask, you get the size menu back instead of a VM. Ask the user with
that menu, then re-run with `--size`.

**The 1080 default is NOT permission to skip the question.** It is the option you
pre-select *inside* the question. "The user didn't mention a size" is the case this step
exists for — it is not a reason to proceed. Never auto-pick, never assume, never
"just use the default and mention it afterwards".

> `--assume-defaults` exists to use 1080 without asking. It is for **non-interactive
> callers only** (scripts, CI). If you have the AskUserQuestion tool, using it is a bug —
> ask instead.

The ONLY cases where you skip the question:
1. **The user's own message already named a size** ("720 에뮬레이터 만들어줘", "3840으로 만들어줘") → pass that size straight through with `--size`.
2. **The user provided a raw disk image path** (`--raw-image-path`) → the disk image determines the VM, so size/template selection is skipped entirely. Do NOT ask for a size in this case.

Resolution is a property of the emulator's device template — `em-cli create` has no
width/height flag — so the size list must come from the SDK, not from memory.

1. Run the `list-template` action for the target profile (see the CLI Runner section
   below for the runner path). **This is the FIRST command you run for a create
   request** — before `list-vm`, before anything else:

   ```bash
   node "$CLI" list-template --profile tizen    # or --profile tv
   ```

   `result.template_details` gives `{name, profile, resolution, size, ram}` per template,
   and `result.available_sizes` the bare size keys (e.g. `["1080", "720"]`).

2. Present those sizes with **AskUserQuestion**, one option per size, each showing the
   resolution — e.g. `1080 — 1920x1080 (HD1080 Tizen)`. **List `1080` first and label it
   `(기본값/Recommended)`.** Only present sizes the SDK actually reported; never invent
   one. If the SDK reported only one size, you may proceed with it without asking.

3. Create with the chosen size: `--size <chosen>`.

If the user answers "아무거나" / "기본으로" to your question, that IS an answer — use
`--size 1080`. The difference from skipping is that they were asked.

### Claude Code (subagent delegation)

> If there is no Agent tool (e.g., Cline), go to the "CLI Runner" section below.

1. **⚠️ MANDATORY: First ask the user for the size with AskUserQuestion, as in Step 1 above.**
   The subagent has no AskUserQuestion tool, so the size selection is the caller's (your)
   responsibility. **If you delegate to the subagent without asking, the user permanently
   loses the chance to choose** — that is a bug.
2. Call the `tizen-create-emulator` agent with the Agent tool (personal deployment or `tizen-sdk-skills:tizen-create-emulator`)
3. Pass the user's request + the chosen size in the prompt (e.g., "create a 720-size emulator named my-vm")
4. Pass the subagent's JSON Envelope to the user as-is — follow the "Result reporting" rules below
   (include the original text in a fenced `json` block, with only a 1–2 line summary below it)

### CLI Runner (Cline / Claude Code)

**Pick the ONE block for the shell your terminal / tool runs — the prompt tells you: `$` is Bash (Linux, macOS, Claude Code's Git Bash on Windows, Codex on Linux / macOS) → Bash block; `PS C:\…>` is PowerShell (Codex on Windows, Cline PowerShell terminal) → PowerShell block; `C:\…>` is cmd.exe (Cline cmd.exe terminal) → cmd.exe block. Run that block as-is: a block pasted into another shell, or wrapped in `powershell -Command "…"`, is a parse error.**

**Run the `node` line exactly as written and read the JSON envelope it prints to stdout. Do NOT redirect or capture the output (`> file`, `2>&1 | tee`, `Out-File`, `| Out-String`), do NOT wrap the line in `cmd /c`, `powershell -Command "…"` or any second shell, and do NOT mix shell dialects: `%TEMP%` and `2>nul` are cmd.exe only, `$env:TEMP` and `Out-File` are PowerShell only — in the other shell they are literal text or a parse error. A tool message that the command's completion or output "could not be observed / captured" means the terminal is still busy with an earlier command or its shell-integration hooks have broken, not that the runner failed: open a NEW terminal and re-run the SAME line unchanged. Runners that drive em-cli, sdb or a JVM can take 10–30 s and print the envelope only when they exit — wait for it rather than retrying with a redirect.**

**Bash — Linux / macOS / Ubuntu, and Windows Git Bash (Claude Code):**

```bash
BASE="$HOME/.cline"; [ -z "${CODEX_THREAD_ID:-}${CODEX_SANDBOX_NETWORK_DISABLED:-}${CODEX_SANDBOX:-}${CODEX_VERSION:-}" ] || BASE="$HOME/.codex"; [ -z "${GEMINI_CLI:-}" ] || BASE="$HOME/.gemini"; [ -z "${CLAUDECODE:-}" ] || BASE="$HOME/.claude"
_tz_o=; [ -z "${ZSH_VERSION:-}" ] || { [[ ! -o nomatch ]] || _tz_o=1; unsetopt nomatch; }; _tz_s=; CLI=; for _tz_d in "$BASE" "$HOME"/.claude "$HOME"/.cline "$HOME"/.codex "$HOME"/.gemini; do [ "$_tz_d" != "$BASE" ] || [ -z "$_tz_s" ] || continue; _tz_s=1; for _tz_f in "$_tz_d"/plugins/cache/tizen-platform/tizen-sdk-skills/*/lib/cli/emulator-manager-cli.js; do [ -f "$_tz_f" ] || continue; _tz_v=${_tz_f#"$_tz_d"/plugins/cache/tizen-platform/tizen-sdk-skills/}; _tz_v=${_tz_v%%/*}; case $_tz_v in *[!0-9.]*|.*|*.|*..*|*.*.*.*) continue ;; *.*.*) ;; *) continue ;; esac; _tz_a=${_tz_v%%.*}; _tz_c=${_tz_v##*.}; _tz_b=${_tz_v#*.}; _tz_b=${_tz_b%.*}; if [ -z "$CLI" ] || [ "$_tz_a" -gt "$_tz_A" ] || { [ "$_tz_a" -eq "$_tz_A" ] && { [ "$_tz_b" -gt "$_tz_B" ] || { [ "$_tz_b" -eq "$_tz_B" ] && [ "$_tz_c" -gt "$_tz_C" ]; }; }; }; then CLI=$_tz_f; _tz_A=$_tz_a; _tz_B=$_tz_b; _tz_C=$_tz_c; fi; done; [ -z "$CLI" ] || break; done; unset _tz_s _tz_d _tz_f _tz_v _tz_a _tz_b _tz_c _tz_A _tz_B _tz_C; [ -z "$_tz_o" ] || setopt nomatch; unset _tz_o
node "$CLI" <action> [options]
```

**PowerShell (Codex CLI on Windows, Cline PowerShell terminal) — prefers this harness's own cache, then the newest version. Run all three lines below, in order, in the SAME PowerShell session: the `node` line needs the `$CLI` the lookup line sets (on its own, `node "$CLI" …` becomes `node <first-arg>` and fails with a misleading `MODULE_NOT_FOUND`), so it carries a guard that stops with a clear message when `$CLI` is empty. Never wrap the lines in `powershell -Command "…"` (PowerShell and Git Bash expand `$h`, `$CLI` and `$env:…` before the inner shell runs, so the lookup arrives empty):**

```powershell
$h = ".cline"; if ($env:CODEX_THREAD_ID -or $env:CODEX_SANDBOX_NETWORK_DISABLED -or $env:CODEX_SANDBOX -or $env:CODEX_VERSION) { $h = ".codex" }; if ($env:GEMINI_CLI) { $h = ".gemini" }; if ($env:CLAUDECODE) { $h = ".claude" }
$CLI = $null; foreach ($d in @($h, ".claude", ".cline", ".codex", ".gemini")) { $CLI = Get-ChildItem "$env:USERPROFILE\$d\plugins\cache\tizen-platform\tizen-sdk-skills\*\lib\cli\emulator-manager-cli.js" -ErrorAction SilentlyContinue | Sort-Object { [version]$_.Directory.Parent.Parent.Name }, FullName | Select-Object -Last 1 -ExpandProperty FullName; if ($CLI) { break } }
if (-not $CLI) { throw 'tizen-sdk-skills runner not found: $CLI is empty. Run the two lookup lines above in THIS PowerShell session first; if they still find nothing, the tizen-sdk-skills plugin is not installed.' }; node "$CLI" <action> [options]
```

**Windows — cmd.exe terminal only (Cline with a cmd.exe terminal). `&` and `2>nul` are cmd.exe syntax — in a PowerShell terminal run the PowerShell block above instead; Claude Code on Windows runs Git Bash — use the Bash block above. cmd.exe cannot version-sort, so this only lists every copy: pick your own host's highest version and paste it into the `node "<found-path>"` step below:**

```
cmd /c dir /s /b "%USERPROFILE%\.claude\plugins\cache\tizen-platform\tizen-sdk-skills\*emulator-manager-cli.js" 2>nul & dir /s /b "%USERPROFILE%\.cline\plugins\cache\tizen-platform\tizen-sdk-skills\*emulator-manager-cli.js" 2>nul & dir /s /b "%USERPROFILE%\.codex\plugins\cache\tizen-platform\tizen-sdk-skills\*emulator-manager-cli.js" 2>nul & dir /s /b "%USERPROFILE%\.gemini\plugins\cache\tizen-platform\tizen-sdk-skills\*emulator-manager-cli.js" 2>nul & ver >nul
```

Pick the highest-version path (the PowerShell form above already resolved `$CLI`), then:

```
node "<found-path>" <action> [options]
```

> **Runner not found?** If none of the `~/.claude`, `~/.cline`, `~/.codex`, `~/.gemini` caches contains the runner, the tizen-sdk-skills plugin is NOT installed on this machine — install it first; do not improvise with other tools. (Contributors working inside the tizen-sdk-skills source repository can use the in-repo runner instead: `node common/lib/cli/<runner>.js`.)

> **⚠️ Do NOT collapse those three lines into
> `ls "$HOME"/.{claude,cline}/... | sort | tail -1`.** `sort` orders the whole path, so
> `.cline` always beats `.claude` and you end up running the other tool's plugin copy —
> which is how a new flag-style command (`list-template --profile tizen`) ends up in an
> old positional runner and gets read as `vm=--profile, platform=tizen`. Plain `sort` is
> also lexicographic, so `10.0.0` loses to `2.0.0`. The version above prefers this
> host's own root (`CLAUDECODE` in Claude Code, `GEMINI_CLI` in Gemini CLI, `CODEX_*`
> in Codex CLI), falls back host by host, and compares versions numerically (`1.10.0` above `1.9.0`).

### Codex CLI — the 30-second tool window

Codex's exec tool returns after at most 30 s (`yield_time_ms` max 30000); on Windows its
follow-up `wait` has been seen reporting "Script completed" with only the runner's
`[tizen-emulator] …` progress line while the runner was still running (issue #48). So:

- Pass `yield_time_ms: 30000` on every runner call. `list-*`, `detail`, `create` (without
  `--launch`), `modify` and `delete` finish inside that window.
- **`create --launch` boots the emulator (up to 300 s by default, `--timeout <seconds>` up to 540) — never run it in the foreground
  under Codex.** Add `--background`: the runner returns a job receipt at once. Then poll:

  ```powershell
  node "$CLI" create --vm-name my-vm --size 1080 --launch --background
  # → result.job_id, e.g. 20260908T112233-a1b2c3
  $JOB = Join-Path (Split-Path $CLI) "job-cli.js"
  node "$JOB" wait --id <job_id>     # blocks ≤ 25 s; repeat while result.state is "running"
  ```

  (bash: `JOB="${CLI%/*}/job-cli.js"`.) The finished `wait` response **is** the
  create envelope (plus a `job` block) — report it exactly as below.
- A tool result that shows only the progress line and no `{ "status": … }` JSON is not a
  result: the runner is still running. Re-run with `--background` rather than concluding.

**Codex sandbox (guard rule 12).** Run this runner — and its `--background` form — **with escalated
permissions**: em-cli (a JVM) writes the VM under `<sdk>-data/emulator` and hangs on Windows when it cannot; `launch` opens sockets for sdb, and Codex's default `workspace-write` sandbox blocks TCP sockets, writes
outside the workspace and (Linux) kills detached jobs when the call ends. An envelope with
`error_category: sandbox_blocked` / `sandbox_job_lost`, or a warning starting "Running inside Codex's
sandbox", means exactly that — re-run `suggested_fix.command` (the same command line, `escalate: true`)
with escalated permissions; do not retry inside the sandbox and do not fall back to raw tools.

## Arguments

The action is the first positional argument; everything else is a flag.

| Argument              | Required      | Default  | Description                                                                                                          |
| --------------------- | ------------- | -------- | -------------------------------------------------------------------------------------------------------------------- |
| `<action>`            | no            | `create` | `create`, `list-platform`, `list-template`, `list-vm`, or `delete`                                                    |
| `--vm-name <name>`    | create/delete | —        | Emulator VM name                                                                                                     |
| `--size <size>`       | **create**    | —        | Screen size: `1080`, `720`, `3840`, or a full resolution like `1920x1080`. Ask the user (Step 1); omitting it fails with `user_input_required`. |
| `--assume-defaults`   | no            | off      | Use 1080 without asking. **Non-interactive callers only** — if you can ask, ask.                                     |
| `--platform <name>`   | no            | resolved | Platform image name (e.g. `tizen-10.0-x86_64`). Omitted → the runner picks the first `list-platform` image for the profile so `--size` still applies (it used to fall back to em-cli's 720p default). |
| `--template <name>`   | no            | —        | Exact template name (e.g. `HD1080 Tizen`). Overrides `--size`; normally prefer `--size`.                             |
| `--profile <profile>` | no            | `tizen`  | `tizen` (standard) or `tv` (Samsung TV)                                                                              |
| `--launch`            | no            | `false`  | Launch the VM after creating (create only). **Omit entirely for create-only** — do NOT pass `--launch false`.         |
| `--raw-image-path <path>` | no       | —        | Directory holding raw disk images (create only). Creates a VM from a raw disk image instead of a template. **Skips size/template selection** — the disk image determines the VM. em-cli prompts for confirmation; the runner auto-answers "y". |
| `--default`          | no            | `false`  | Default-name creation (create only; em-cli's own `create -d` mode): derives the VM name from `--platform` — `tizen-10.0-x86_64` → `T-10.0-x86_64`, `tv-samsung-10.0-x86_64` → `T-samsung-10.0-x86_64` — and applies the platform's default template (1080), so no `--vm-name`/`--size`/`--template` is needed. **Requires `--platform`**; a `tv-samsung-*` platform also needs `--profile tv`. This is what the installer skills' post-install step uses. |

> **⚠️ This runner accepts only `--profile tizen` or `tv` — never narrate a `mobile`
> profile.** The tizen|tv restriction is this runner's (and its wrapper script's) own
> validation; em-cli itself has no profile flag — a profile is a property of the
> installed platform's templates, and only the `tizen` and `tv` template sets are
> supported here. `mobile` is a real Tizen profile name elsewhere (MOBILE-X.Y platform
> packages, `profile_name:` in `sdb capability`), but passing it here fails validation.
> When you summarize the request back to the user (platform / size / profile), echo only
> the value actually being passed — write `tizen (default)` when the user didn't
> specify one.

### Examples

```bash
# Create at the size the user picked in Step 1
node "$CLI" create --vm-name my-vm --size 1080
node "$CLI" create --vm-name my-vm --size 720

# Non-interactive only: take the 1080 default without asking
node "$CLI" create --vm-name my-vm --assume-defaults

# Create with a specific platform
node "$CLI" create --vm-name my-vm --size 1080 --platform tizen-10.0-x86_64

# Ensure the platform's default VM (the installer skills' post-install step):
# the name is derived from the platform — em-cli's own -d mode
node "$CLI" create --default --platform tizen-10.0-x86_64
node "$CLI" create --default --profile tv --platform tv-samsung-10.0-x86_64

# Create a TV emulator VM at 3840x1080
node "$CLI" create --vm-name my-tv-vm --profile tv --size 3840

# Create and launch immediately (waits up to 300s for boot; raise with --timeout, max 540)
node "$CLI" create --vm-name my-vm --size 1080 --launch
node "$CLI" create --vm-name my-vm --size 1080 --launch --timeout 480

# Create a VM from a raw disk image (skips size/template selection;
# em-cli's confirmation prompt is auto-answered)
node "$CLI" create --vm-name my-vm --raw-image-path /path/to/raw-images --platform tizen-10.0-x86_64
```

### Creating a VM from a raw disk image

When `--raw-image-path` is given, the VM is created from a raw disk image instead
of a platform template. This bypasses the size/template selection (Step 1 is
skipped — no `--size` needed) because the disk image itself determines the VM's
configuration.

The underlying em-cli command is:
```
em-cli create -n <vm-name> -a <raw-image-path> -p <platform>
```

em-cli prompts for confirmation when using a raw image; the runner automatically
answers "y" so the command does not hang.


> **⚠️ Launch flag:** `--launch` is a boolean flag that defaults to off — omit it
> entirely for create-only. Do NOT pass `--launch false`; just omit it.
> Only pass it when the user explicitly asks to create AND launch in one step.

> **⚠️ Size vs template:** Pass `--size` (the user's choice), not `--template`. The
> size is resolved to the matching device template at runtime, per profile. Use
> `--template` only when the user names an exact template; it overrides `--size` and
> also satisfies the `user_input_required` gate.

> **⚠️ TV size fallback:** For `profile=tv`, some older SDK versions reject an explicit
> template with a Java/JNA error. The script then deletes the partial VM and retries once
> without the template, so the VM is still created — at em-cli's own size. When that
> happens the envelope reports `size_applied: false` plus a warning naming the
> `em-cli modify` command to apply the size afterwards. Tell the user the requested size
> was not applied.

> **⚠️ Partial VM cleanup:** If `em-cli create` fails, the script automatically attempts
> to delete the partial VM (`em-cli delete -n my-vm`) before exiting. This prevents
> stale "VM already exists" errors on retry. If the automatic cleanup fails, run
> `em-cli delete -n my-vm` manually before retrying.

```bash
# List available platforms (default profile: tizen)
node "$CLI" list-platform

# List available TV platforms (profile: tv)
node "$CLI" list-platform --profile tv

# List available templates + their resolutions (this is the size list for Step 1)
node "$CLI" list-template --profile tizen

# List existing VMs — the answer to "which emulators do I have / are available?"
# (--detail adds platform, profile, resolution, RAM per VM; prefer it for that question)
node "$CLI" list-vm
node "$CLI" list-vm --detail

# Delete a VM
node "$CLI" delete --vm-name my-vm
```

## Listing the available emulators — `list-vm`, never a manual search

"Provide the list of emulators available", "what emulators do I have?", "에뮬레이터 목록
보여줘" is this skill's `list-vm` action (issue #268). Run `node "$CLI" list-vm --detail`
and report the envelope — do **not** look for VMs yourself: no `ls` / `find` /
`Get-ChildItem` over `<sdk>-data/emulator/vms` (or any other SDK directory), no raw
`em-cli list-vm`, no `tz emul` — the Bash hook denies those detours. The runner locates
em-cli from the configured SDK path on its own; if the SDK is not configured it returns
`sdk_path_not_set` (→ `tizen-sdk-init`), and an empty `vms` array with
`status: success` really means "no VMs yet" (a broken em-cli is a failure envelope).

**Profile comes from the envelope, not from the platform name** (issue #269). Each
`vm_details[]` record carries `profile`: `tizen` for `tizen-*` platform images (the
unified Tizen profile — it is **not** Mobile or Wearable), `tv` for `tv-*` images, and `""`
for a platform the runner does not recognise (e.g. a user-named `create-image` capture). When
you tabulate the VMs, put that `profile` value in the Profile column verbatim (`tizen`, `tv`,
or "unknown" for `""`); do not translate `tizen-10.0-x86_64` into "Mobile" and do not turn a
custom image's first word into a profile.

## Inspecting and changing an existing VM

The runner covers the whole em-cli surface, so you never need to shell out to
`em-cli` by hand.

```bash
# What size/RAM does each existing VM have? (--detail is what carries resolution)
node "$CLI" list-vm --detail

# One VM's resolution, RAM, skin, and CPU count
node "$CLI" detail --vm-name my-vm

# The emulator manager itself: version, workspace path, package version
node "$CLI" detail

# Change an existing VM's screen size — resolution lives on the template, so this
# swaps the template for you (same size resolution as create)
node "$CLI" modify --vm-name my-vm --size 1080

# Change hardware without recreating the VM
node "$CLI" modify --vm-name my-vm --ram-size 512 --hw-gl-acceleration no
node "$CLI" modify --vm-name my-vm --file-sharing-path /home/me/share
node "$CLI" modify --vm-name my-vm --virgl no   # virgl off (YaGL); yes turns it on

# Capture a VM's disk as a reusable platform image.
# --output-dir must ALREADY EXIST — em-cli will not create it.
node "$CLI" create-image --vm-name my-vm --output-dir /tmp/images --compress
```

`create` also accepts the hardware flags, so a VM can be built right the first time:

```bash
node "$CLI" create --vm-name my-vm --size 720 --ram-size 1024 --hw-gl-acceleration no
```

`--virgl yes|no` picks the VM's GL backend: `yes` is virgl (the platform's emulator-v2
stack), `no` is the older YaGL. em-cli's launch check rejects virgl with GL acceleration
off, so to turn GL off on a virgl VM pass `--hw-gl-acceleration no --virgl no` together.
em-cli's `detail` does not print either setting, so `vm_detail` cannot confirm them; a
`success` envelope means em-cli accepted the change. An em-cli that predates the flag
fails with `'-z' is not a valid option` — update it with `tizen-update-package`.

### Changing the CPU count — GUI or manual config edit (em-cli has no flag)

em-cli has no CPU count option, so this runner cannot change it: `detail` and
`list-vm --detail` report `cpu_count` read-only, and `modify` takes no flag for it
(everything else — size, RAM, skin, file sharing, virtualization/GL/virgl — it does).
The Emulator Manager GUI does expose the setting. When the user asks to change a VM's
CPU count, offer exactly these two options and let them choose:

Exception: on Apple Silicon, tv-samsung VMs always boot with 2 CPUs; neither the GUI
nor a manual edit changes this — do not offer these options for those VMs.

1. **Emulator Manager GUI.** Tell the user to open the Emulator Manager GUI
   (Tizen Studio's Emulator Manager), select the VM, change the CPU
   count, and save. The VM must be powered off for the change to apply — stop it
   first with `tizen-device-manager` if it is running, then launch it again
   (`tizen-launch-emulator`) after the change.
2. **Manual edit of the VM's config files.** With the VM powered off, edit both
   files in the VM folder `<sdk-data>/emulator/vms/<vm>/` and keep the values in
   sync:
   - `vm_config.xml` — the `<device><CPU><value unit="cpu">N</value></CPU></device>`
     entry (the value em-cli reports as `cpu_count` — that is only em-cli's JSON
     field name, the XML key is the `<CPU>` value); em-cli and the GUI read it
     back from here.
   - `vm_launch.conf` — the `process_num=N` line in the `[[VARIABLES]]` section
     (QEMU consumes it as `-smp ${process_num}`). On Apple Silicon this edit (and the
     GUI change) is dropped for tv-samsung VMs: the v2 launch path regenerates
     `vm_launch-v2.conf` from a template that hard-codes `process_num=2` and copies
     only resolution, skin, and RAM.

   The guard hook denies listing or reading inside the VMs directory, so the user
   performs the edit — do not `ls`/`cat` the folder yourself. Report the folder
   path, the exact lines to change, and remind the user to launch the VM again
   afterwards. A `node "$CLI" detail --vm-name <vm>` run afterwards confirms the
   new `cpu_count`.

The create/modify envelopes include a `vm_detail` object read back from em-cli
*after* the change. Report that rather than the requested values — it is the
observed result, so it is the honest answer to "did my size actually apply?".

**Warning: the reset action is destructive.** `reset --vm-name my-vm` formats the VM's
  disk image and deletes every app installed on it. Without `--confirm` it fails with
  `user_input_required` on purpose: **ask the user first**, then re-run with `--confirm`.
  Never add `--confirm` on your own initiative.

Exit code: `0` = success envelope, `1` = failure/error envelope.

> **Note:** With `--launch`, the runner waits up to 300s (default; `--timeout`, 1–540 seconds) for the emulator to boot and connect via sdb. A fresh image's first boot can take longer than 300s on a slow host — pass e.g. `--timeout 480` rather than reporting a boot failure. Claude Code: set the Bash tool timeout to 600000ms. Codex CLI: add `--background` and poll with `job-cli.js wait` (see "Codex CLI" above). sdb is located in the SDK install's tools directory.
> If the emulator never connects, the envelope is still a success envelope (the VM exists) but `result.launched` is `false`, `result.status` is `created_launch_timeout`, and a warning tells you to relaunch — do not report it as launched.

## Envelope Output

**Create success:**

```json
{
  "status": "success",
  "result": {
    "vm_name": "my-vm",
    "platform": "tizen-10.0-x86_64",
    "template": "HD1080 Tizen",
    "size": "1080",
    "resolution": "1920x1080",
    "size_applied": true,
    "profile": "tizen",
    "launched": false,
    "device_serial": null,
    "raw_image_path": null,
    "status": "created"
  }
}
```

**List-template success — the size menu for Step 1:**

```json
{
  "status": "success",
  "result": {
    "templates": ["HD1080 Tizen", "HD720 Tizen"],
    "template_details": [
      {
        "name": "HD1080 Tizen",
        "profile": "tizen",
        "resolution": "1920x1080",
        "size": "1080",
        "ram": "512"
      },
      {
        "name": "HD720 Tizen",
        "profile": "tizen",
        "resolution": "1280x720",
        "size": "720",
        "ram": "512"
      }
    ],
    "available_sizes": ["1080", "720"],
    "default_size": "1080",
    "count": 2,
    "profile": "tizen"
  }
}
```

**List-platform success (profile=tizen):**

```json
{
  "status": "success",
  "result": {
    "platforms": ["tizen-10.0-x86_64"],
    "count": 1,
    "profile": "tizen"
  }
}
```

**List-platform success (profile=tv):**

```json
{
  "status": "success",
  "result": {
    "platforms": ["tv-samsung-7.0-x86_64"],
    "count": 1,
    "profile": "tv"
  }
}
```

**List-vm success** (`vm_details` is filled only with `--detail`; its `profile` is derived
from the platform image — `tizen-*` → `tizen`, `tv-*` → `tv` — and is the value to report):

```json
{
  "status": "success",
  "result": {
    "vms": ["my-vm", "my-tv-vm"],
    "vm_details": [
      {
        "name": "my-vm",
        "platform": "tizen-10.0-x86_64",
        "template": "HD1080 Tizen",
        "resolution": "1920x1080",
        "ram": "1024",
        "cpu_arch": "x86_64",
        "cpu_count": "4",
        "type": "standard",
        "skin_path": "/home/user/tizen-sdk/platforms/common/tizen/emulator-resources/skins/tizen-general-3btn",
        "profile": "tizen"
      },
      {
        "name": "my-tv-vm",
        "platform": "tv-samsung-10.0-x86_64",
        "template": "HD1080 TV",
        "resolution": "1920x1080",
        "ram": "1024",
        "cpu_arch": "x86_64",
        "cpu_count": "4",
        "type": "standard",
        "skin_path": "/home/user/tizen-sdk/platforms/tizen-10.0/tv-samsung/emulator-resources/skins/tv-1920x1080",
        "profile": "tv"
      }
    ],
    "count": 2
  }
}
```

**Create failure — em-cli version mismatch (SELF-HEAL):**

`error_code: TIZEN_SDK_EXEC_E002` / `error_category: package_version_mismatch` means
em-cli crashed with a `NoSuchFieldError`/`NoSuchMethodError` (real case
`java.lang.NoSuchFieldError: isVirgl`) — the emulator-manager core and the platform's
emulator plugin are at mismatched versions — or the pre-create probe refused the create
early (machine line `EMCLI_MISMATCH=1`). Do NOT reinstall the emulator package for this:

1. Run the envelope's `suggested_fix` update-package command. It downloads packages for
   minutes — run it in the background and wait for it to finish.
2. Retry the IDENTICAL create command ONCE. If it fails again, stop and report both
   envelopes.
3. Tell the user the update overwrites the platform's `emulator-v2/bin` host libraries,
   so any manual workarounds there must be re-applied.

Distinguish it from the plain Java/JNA case (`com/sun/jna`, `NoClassDefFoundError`):
that one stays a `tizen-download-emulator-package` reinstall. Escape hatch: setting
`TIZEN_EMCLI_GATE=off` skips the pre-create probe gate and lets the create proceed
warn-only (the create-time crash is still classified as `TIZEN_SDK_EXEC_E002`).

## Apple Silicon (ARM64) Macs: TV emulator

On Apple Silicon Macs (M1/M2/M3…) a TV (`tv-samsung`) emulator VM **can be created** through
em-cli, but em-cli **cannot boot it**: `create --launch` and `tizen-launch-emulator` fail with
`TIZEN_SDK_EMULATOR_E003` ("Your system cannot support HW virtualization"), because em-cli
requires HAXM for image version >= 3.0 and HAXM is Intel-only. The image is fine.

On an ARM Mac the runner handles this itself: `create` for a TV VM also prepares it for the
platform's emulator-v2 stack (disk on the v2 base image, `vm_launch-v2.conf` with the chosen
size), reports `result.launch_method: "emulator-v2"`, and `launch` (or `create --launch`) boots
it with emulator-v2 instead of em-cli. Do not run `qemu-img`, `sed` or `nohup` over the VM folder
yourself. Tell the user why: em-cli's HAXM check, not a missing image.

If the v2 binaries still carry macOS's download quarantine, `create --launch` creates the VM but
does not start it: `result.status` is `created_launch_needs_consent` and a warning carries the
launch command with `--clear-quarantine`. Ask the user and run it only after they agree. When
emulator-v2 cannot be used for the new VM, `create --launch` does not start it:
`result.status` is `created_launch_blocked`, and a warning says why (for example a missing
emulator-v2 stack, or an emulator-v2 of an earlier VM of the same name that is still running and
must be stopped first). Details and the remaining failure cases:
[`tizen-launch-emulator` → Apple Silicon (ARM64) Macs: TV emulator launch](../tizen-launch-emulator/SKILL.md#apple-silicon-arm64-macs-tv-emulator-launch).

## Scope: create-emulator vs launch-emulator vs device-manager

| Task                                        | Use this skill (`tizen-create-emulator`) | Use `tizen-launch-emulator` | Use `tizen-device-manager` |
| ------------------------------------------- | :--------------------------------------: | :-------------------------: | :------------------------: |
| Create a **custom** emulator VM             |                    ✅                    |                             |                            |
| List available platforms/templates          |                    ✅                    |                             |                            |
| List existing / available emulators (VMs)   |                    ✅                    |                             |                            |
| Delete a VM                                 |                    ✅                    |                             |                            |
| Launch (boot) an **existing** emulator VM   |                                          |             ✅              |                            |
| Launch the **first available** VM (no name) |                                          |             ✅              |                            |
| Find connected device via sdb               |                                          |                             |             ✅             |
| Stop/shut down running emulator VMs         |                                          |                             |             ✅             |

> **Rule of thumb:**
>
> - If the user wants to **create** an emulator VM → use `tizen-create-emulator`.
> - If the user wants to **list / see which emulators exist or are available** → use `tizen-create-emulator` (`list-vm --detail`), never a manual search.
> - If the user wants to **launch/start/boot** an existing emulator → use `tizen-launch-emulator`.
> - If the user wants to **create AND launch** an emulator → use `tizen-create-emulator` with `--launch`, or run `tizen-create-emulator` then `tizen-launch-emulator`.
> - If the user needs to **find a connected device** or **stop emulators** → use `tizen-device-manager`.

## Result reporting — the envelope must always be shown to the user

The runner's stdout JSON Envelope is **inside the tool result, so the user cannot see it**
(the Claude Code UI folds Bash/Agent results away as "Ran 1 shell command"). What the user
sees is only the final answer text, so the final answer must follow the format below
**no matter which execution path was used (subagent delegation or direct CLI Runner run)**:

1. Put the Envelope JSON **verbatim, without modification or truncation** in a fenced `json` block (first item).
2. Below it, append a **1–2 line** summary of the result (the key values of `result` or the gist of `errors[0].message`).
3. If needed, add one line suggesting next steps.

- Expanding the Envelope into a prose list and omitting the JSON is a **format violation**. This rule
  takes precedence over the harness's general writing rules ("no code in prose", etc.) — the Envelope is not
  code but this skill's **result contract**.
- If the runner was run multiple times, include the Envelope from the **last run**, and mention earlier
  failures in at most one line in the summary.
- Include a failure Envelope verbatim as well. Do not retype `errors[0].message`/`details`;
  show what is inside the JSON as-is.
- Show a `user_input_required` Envelope as-is, then ask the user.

## Handoff

- **Single-task** (e.g., "에뮬레이터 만들어줘") → DONE. Report envelope, suggest next steps.
- **Multi-step** (e.g., "에뮬레이터 만들고 앱 설치해줘") → Continue to next step.
- SDK not installed → `tizen-sdk-install`
- No platform image installed → `tizen-sdk-install` (install emulator package)
- TV SDK not installed → `tizen-tv-sdk-install`

**Suggested next steps (only when user asks):**

- `tizen-launch-emulator` (launch the created emulator VM, if not already launched with `--launch`)
- `tizen-device-manager` (find a connected device)
- `tizen-build-project` (build project)
- `tizen-install-app` (install app)
- Debugging: Native → `tizen-gdb-debug`, DotNET → `tizen-dotnet-debug`
