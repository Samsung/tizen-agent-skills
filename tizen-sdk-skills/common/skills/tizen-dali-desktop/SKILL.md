---
name: tizen-dali-desktop
description: DALi desktop development, DALi 데스크톱 개발, DALi 개발 환경, 맥에서 DALi, macOS DALi, Ubuntu DALi, Windows DALi, dali-env, DALi3, dali-ui, DALi 앱 만들어줘, DALi 앱 실행, 달리 앱 만들어줘, 달리 앱 실행해줘, DALi 디버깅, debug DALi app, lldb, DALi 앱 테스트, DALi app unit test, DALi UI 테스트, DALi 통합 테스트, DALi UI test, DALi RPM 패키지, package DALi app as RPM, DALi API 검색, look up DALi API, run DALi app on desktop, build dali-core dali-adaptor dali-ui. Use this skill to build the DALi3 libraries (dalihub dali-core, dali-adaptor, dali-ui, master) on the developer's own macOS, Ubuntu or Windows machine, then create, build, unit-test (CTest), UI-test (click and check in the real window), run and debug (lldb) DALi C++ apps in a desktop window, and package them as a Tizen RPM (GBS). To install or run anything ON an emulator/device, use tizen-install-app. A DALi app request that names neither the desktop nor an emulator/device — ask first whether it runs in a desktop window (this) or on an emulator/device (Platform app via tizen-create-project).
metadata:
  author: Samsung Electronics
  last-updated: "2026-12-18"
  keywords:
    - DALi
    - DALi3
    - dali-ui
    - desktop
    - macOS
    - DALi 데스크톱
---
# Tizen DALi Desktop

Build DALi3 on the host and run DALi C++ apps in a desktop window. It shortens the
edit–run loop: no package, no signing, no emulator.

| Host | Status |
|---|---|
| macOS (Apple Silicon) | **Verified** — Homebrew + vcpkg (`arm64-osx`) |
| Ubuntu | **Verified** — apt packages from `dalihub/dali-ci-env` |
| Windows | **Verified** — `winget` installs the missing build tools, then `dalihub/windows-dependencies` scripts |

Say which status applies when you report a result on Ubuntu or Windows.

**Desktop or Tizen?** When a DALi (달리) app request does not say where the app runs — "달리 앱 만들어줘" — ask before `create`: a desktop window on this PC (this skill: `create` → `run`) or a Tizen app on an emulator/device (Platform/GBS sample `dali-demo` through `tizen-create-project --type platform`). A desktop binary does not run on Tizen, and the Platform app does not open a desktop window.

**Windows failures.** `debug` needs lldb from LLVM (when it is missing the envelope gives the `winget` command; hand it to the user). A failed `build`, `run` or `debug` is reported, not worked around: STOP and return the envelope. Do not write your own wrapper scripts (`VsDevCmd`, `vcvars`, a hand-run lldb) and never edit the generated sample to get past a crash — a crash in the unchanged sample is an environment problem to report. `build` and `run` refuse a Windows app whose generated `.vcxproj` has no `/vmg` after configuring (DALi's member function callbacks would crash); hand the user the line in `errors[0].message`. The VS Code `DALi: Build` task applies the same check and fails with the same line.

**Windows host tools.** `setup` installs the missing ones with `winget`: Visual Studio 2022 Build Tools with the C++ workload, CMake, Ninja and Git (`check` lists them in `result.missing_tools`). Before running `setup`, tell the user that a Windows administrator prompt (UAC) may appear for Visual Studio, CMake or Git and must be approved, and that the Visual Studio download is several GB. Do not probe or install the tools yourself (no hand-written `vswhere`, `where` or `winget` lines, never wrapped in `powershell -Command "…"`, which expands `$null` and `$?` in the outer shell and fails to parse): run `check` or `setup`.

## Actions

| Action | What it does | Time |
|---|---|---|
| `check` | Host tools, workspace and `dali-env` state; `result.next_step` says what to run | seconds |
| `setup` | Host dependencies → clone `dali-core`, `dali-adaptor`, `dali-ui` → CMake/Ninja Debug build into `<workspace>/dali-env` → write `setenv` | 30–90 min first time, minutes after |
| `create` | New app folder: `CMakeLists.txt` + `src/main.cpp` (dali-ui sample) + `.vscode/launch.json`/`tasks.json`; `--template counter` adds `src/counter_model.h` (logic without DALi) and its unit test `tests/counter_model_test.cpp` | seconds |
| `build` | CMake build of an app against `dali-env` | seconds–minutes |
| `test` | Build, then run the app's CTest tests; return `total`/`passed`, or `test_failed` with the failed tests and every failed check | seconds–minutes |
| `uitest` | Build with the UI test hook in `build-uitest/`, run each `uitests/*.txt` in the app window (click and check views by automation ID); return `total`/`passed`, or `test_failed` with every failed step | seconds per script |
| `run` | Build, start the app detached, wait for DALi start-up, return `pid` and `log` | seconds |
| `debug` | Debug build, run under lldb until a breakpoint, a crash or `--timeout`; return `stop_reason`, `frames`, `variables` and the `--print` values, then stop the app | seconds–`--timeout` |
| `vscode` | Write the missing `.vscode/launch.json` ("DALi: Debug", CodeLLDB) and `tasks.json` ("DALi: Build") of an app; never overwrites | seconds |
| `package` | Write `packaging/<app>.spec` (Release, `-DDALI_UITEST=OFF`) and build a Tizen RPM with GBS (Linux, or macOS through **tizen-gbs-env**); the build fails if the binary carries the UI test hook; return `rpm` | 1–5 min |
| `api` | Look up a DALi3 class, member, namespace or enum value in the headers `setup` installed: declaration, `#include` line, `@brief`, `deleted` (`= delete`), base classes, members, and up to 3 uses in `dali-ui/samples`; a miss returns `found: false` and similar names | < 1 s |

Workspace default: `~/dali-workspace` (`--workspace <dir>` to change). `setup` is incremental:
re-running it rebuilds only what changed. It clones each DALi repository at a commit pinned in
the runner, verified to build together; repositories already in the workspace are left as they are. On Ubuntu it installs missing apt
packages itself when it runs as root or `sudo -n` works (passwordless sudo, or a password sudo
still has cached); otherwise they come back as a `needs_action` envelope whose
`suggested_fix.command` is the `sudo apt-get install …` line for the **user** to run. An
installed `libcurl4-gnutls-dev` also comes back as `needs_action`, with the `apt-get remove` line.

Typical flow: `check` → `setup` (if `dali_env_ready` is false) → `create --name <App>` → `run --project <dir>`.

### Claude Code (subagent delegation)

> If there is no Agent tool (e.g., Cline), go to the "CLI Runner" section below.

1. Call the `tizen-dali-desktop` agent via the Agent tool (personal deployment or `tizen-sdk-skills:tizen-dali-desktop`)
2. Pass the action and its inputs (workspace, app name, project path) as the prompt
3. Pass the subagent's JSON Envelope to the user as-is — follow the "Result reporting" rules below

### CLI Runner (Cline / Claude Code)

**Pick the ONE block for the shell your terminal / tool runs — the prompt tells you: `$` is Bash (Linux, macOS, Claude Code's Git Bash on Windows, Codex on Linux / macOS) → Bash block; `PS C:\…>` is PowerShell (Codex on Windows, Cline PowerShell terminal) → PowerShell block; `C:\…>` is cmd.exe (Cline cmd.exe terminal) → cmd.exe block. Run that block as-is: a block pasted into another shell, or wrapped in `powershell -Command "…"`, is a parse error.**

**Run the `node` line exactly as written and read the JSON envelope it prints to stdout. Do NOT redirect or capture the output (`> file`, `2>&1 | tee`, `Out-File`, `| Out-String`), do NOT wrap the line in `cmd /c`, `powershell -Command "…"` or any second shell, and do NOT mix shell dialects: `%TEMP%` and `2>nul` are cmd.exe only, `$env:TEMP` and `Out-File` are PowerShell only — in the other shell they are literal text or a parse error. A tool message that the command's completion or output "could not be observed / captured" means the terminal is still busy with an earlier command or its shell-integration hooks have broken, not that the runner failed: open a NEW terminal and re-run the SAME line unchanged. Runners that drive em-cli, sdb or a JVM can take 10–30 s and print the envelope only when they exit — wait for it rather than retrying with a redirect.**

**Bash — Linux / macOS / Ubuntu, and Windows Git Bash (Claude Code):**

```bash
BASE="$HOME/.cline"; [ -z "${CODEX_THREAD_ID:-}${CODEX_SANDBOX_NETWORK_DISABLED:-}${CODEX_SANDBOX:-}${CODEX_VERSION:-}" ] || BASE="$HOME/.codex"; [ -z "${GEMINI_CLI:-}" ] || BASE="$HOME/.gemini"; [ -z "${CLAUDECODE:-}" ] || BASE="$HOME/.claude"
_tz_o=; [ -z "${ZSH_VERSION:-}" ] || { [[ ! -o nomatch ]] || _tz_o=1; unsetopt nomatch; }; _tz_s=; CLI=; for _tz_d in "$BASE" "$HOME"/.claude "$HOME"/.cline "$HOME"/.codex "$HOME"/.gemini; do [ "$_tz_d" != "$BASE" ] || [ -z "$_tz_s" ] || continue; _tz_s=1; for _tz_f in "$_tz_d"/plugins/cache/tizen-platform/tizen-sdk-skills/*/lib/cli/dali-desktop-cli.js; do [ -f "$_tz_f" ] || continue; _tz_v=${_tz_f#"$_tz_d"/plugins/cache/tizen-platform/tizen-sdk-skills/}; _tz_v=${_tz_v%%/*}; case $_tz_v in *[!0-9.]*|.*|*.|*..*|*.*.*.*) continue ;; *.*.*) ;; *) continue ;; esac; _tz_a=${_tz_v%%.*}; _tz_c=${_tz_v##*.}; _tz_b=${_tz_v#*.}; _tz_b=${_tz_b%.*}; if [ -z "$CLI" ] || [ "$_tz_a" -gt "$_tz_A" ] || { [ "$_tz_a" -eq "$_tz_A" ] && { [ "$_tz_b" -gt "$_tz_B" ] || { [ "$_tz_b" -eq "$_tz_B" ] && [ "$_tz_c" -gt "$_tz_C" ]; }; }; }; then CLI=$_tz_f; _tz_A=$_tz_a; _tz_B=$_tz_b; _tz_C=$_tz_c; fi; done; [ -z "$CLI" ] || break; done; unset _tz_s _tz_d _tz_f _tz_v _tz_a _tz_b _tz_c _tz_A _tz_B _tz_C; [ -z "$_tz_o" ] || setopt nomatch; unset _tz_o
node "$CLI" check
```

**PowerShell (Codex CLI on Windows, Cline PowerShell terminal) — prefers this harness's own cache, then the newest version. Run all three lines below, in order, in the SAME PowerShell session: the `node` line needs the `$CLI` the lookup line sets (on its own, `node "$CLI" …` becomes `node <first-arg>` and fails with a misleading `MODULE_NOT_FOUND`), so it carries a guard that stops with a clear message when `$CLI` is empty. Never wrap the lines in `powershell -Command "…"` (PowerShell and Git Bash expand `$h`, `$CLI` and `$env:…` before the inner shell runs, so the lookup arrives empty):**

```powershell
$h = ".cline"; if ($env:CODEX_THREAD_ID -or $env:CODEX_SANDBOX_NETWORK_DISABLED -or $env:CODEX_SANDBOX -or $env:CODEX_VERSION) { $h = ".codex" }; if ($env:GEMINI_CLI) { $h = ".gemini" }; if ($env:CLAUDECODE) { $h = ".claude" }
$CLI = $null; foreach ($d in @($h, ".claude", ".cline", ".codex", ".gemini")) { $CLI = Get-ChildItem "$env:USERPROFILE\$d\plugins\cache\tizen-platform\tizen-sdk-skills\*\lib\cli\dali-desktop-cli.js" -ErrorAction SilentlyContinue | Sort-Object { [version]$_.Directory.Parent.Parent.Name }, FullName | Select-Object -Last 1 -ExpandProperty FullName; if ($CLI) { break } }
if (-not $CLI) { throw 'tizen-sdk-skills runner not found: $CLI is empty. Run the two lookup lines above in THIS PowerShell session first; if they still find nothing, the tizen-sdk-skills plugin is not installed.' }; node "$CLI" check
```

**Windows — cmd.exe terminal only (Cline with a cmd.exe terminal). `&` and `2>nul` are cmd.exe syntax — in a PowerShell terminal run the PowerShell block above instead; Claude Code on Windows runs Git Bash — use the Bash block above. cmd.exe cannot version-sort, so this only lists every copy: pick your own host's highest version and paste it into the `node "<found-path>"` step below:**

```
cmd /c dir /s /b "%USERPROFILE%\.claude\plugins\cache\tizen-platform\tizen-sdk-skills\*dali-desktop-cli.js" 2>nul & dir /s /b "%USERPROFILE%\.cline\plugins\cache\tizen-platform\tizen-sdk-skills\*dali-desktop-cli.js" 2>nul & dir /s /b "%USERPROFILE%\.codex\plugins\cache\tizen-platform\tizen-sdk-skills\*dali-desktop-cli.js" 2>nul & dir /s /b "%USERPROFILE%\.gemini\plugins\cache\tizen-platform\tizen-sdk-skills\*dali-desktop-cli.js" 2>nul & ver >nul
```

Pick the highest-version path (the PowerShell form above already resolved `$CLI`), then:

```
node "<found-path>" check
```

> **Runner not found?** If none of the `~/.claude`, `~/.cline`, `~/.codex`, `~/.gemini` caches contains the runner, the tizen-sdk-skills plugin is NOT installed on this machine — install it first; do not improvise with other tools. (Contributors working inside the tizen-sdk-skills source repository can use the in-repo runner instead: `node common/lib/cli/<runner>.js`.)

## Arguments

```
check  [--workspace <dir>]
setup  [--workspace <dir>] [--skip-deps] [--latest] [--jobs <n>]
create --name <AppName> [--parent-path <dir>] [--template basic|counter]
build  --project <dir> [--workspace <dir>]
test   --project <dir> [--workspace <dir>]
uitest --project <dir> [--script <file>] [--workspace <dir>] [--width <px>] [--height <px>] [--timeout <s>]
run    --project <dir> [--workspace <dir>] [--width <px>] [--height <px>] [--timeout <s>]
vscode --project <dir> [--workspace <dir>]
debug  --project <dir> [--break <file:line|function>[,...]] [--print <expr>[;...]] [--timeout <s>] [--workspace <dir>]
package --project <dir> [--arch x86_64|aarch64|armv7l|i586]
api    --query <Class|member|Class::member> [--workspace <dir>]
```

- `--skip-deps` — skip Homebrew/vcpkg (macOS), apt check (Ubuntu) or the winget installs and `install.ps1` (Windows); rebuild DALi only.
- `--latest` — clone the branch tips (`dali-core`/`dali-adaptor` `master`, `dali-ui` `devel`) instead of the pinned commits verified to build together. Use it only when the user asks for the latest DALi; the tips can fail to build together.
- `--name` — a letter, then letters, digits, `-` or `_`.
- `--parent-path` — folder the app folder is created in, default `~/dali-apps` (created when missing).
- `--template` — `basic` (default): the one-file sample the debugging guide uses. `counter`: a counter whose logic is in `src/counter_model.h` with a unit test, plus the UI test hook (`src/dali-uitest.h`) and a UI test (`uitests/counter.txt`); pick it when the user wants tests or a starting point that separates logic from UI.
- `--width`/`--height` — window size, default 1280×720 (use 1920×1080 for the TV emulator resolution). `--timeout` — start-up wait for `run` (default 20 s), stop wait for `debug` (default 60 s), wait per script for `uitest` (default 60 s).
- `--script` — one UI test script for `uitest`, relative to the app folder; default: every `uitests/*.txt`.
- `--arch` — RPM architecture for `package`, default `x86_64` (the emulator).
- `--query` — a C++ name for `api`: `View`, `SetRequestedWidth`, `View::SetRequestedWidth`, `Color::WHITE` or `Dali::Ui::View`; a member is also looked up in the base classes.
- `--break` — `main.cpp:39` or `AppController::Create`, comma-separated. `--print` — C++ expressions evaluated at the stop, separated by `;`.

**Long runs.** `setup` takes 30–90 minutes the first time. Claude Code: run it with
`run_in_background` (or a 600000 ms timeout and re-run — it is incremental). Codex CLI: add
`--background` and poll `node "<same lib/cli dir>/job-cli.js" wait --id <job_id>`.

**Sources.** `check` and `setup` return `result.revisions`: for each DALi repository its `url`,
`branch` (`null` on a checked-out tag), `tag`, `commit`, `date` and `subject`. Report the branch
or tag and the short commit of each repository with the result. `result.pin_drift` lists the cloned
repositories whose commit is not the one this plugin pins (`setup` never moves an existing clone,
so a workspace made by an older plugin version stays on its commits); the matching warning says
how to move to the pinned commits. Pass that warning on as it is, and move the folders it names
only after the user agrees: they may hold the user's own changes. `setup --latest` gives no
such warning.

**Apple Silicon.** The runner detects Apple Silicon even when Node runs under Rosetta and runs
every build tool with `arch -arm64`. Do not build by hand with an x86_64 shell.

**Running apps.** `run` returns as soon as the window is up; the app keeps running. Stop it with
`result.stop_command`. A failure envelope carries the last log lines in `errors[0].details`.
Do not run the binary or `cmake` yourself — re-run the action instead.

**Unit tests.** Map "run the tests" / "테스트 돌려줘" for a DALi desktop app to `test`. Keep app logic
that needs no window in headers without DALi (like `src/counter_model.h`) and check it in
`tests/`; the test target must not link DALi. Add a new test file with its own `add_executable()` +
`add_test()` after the app's `add_executable()`, which must stay first (`build`, `run` and `debug` read it).
On `test_failed`, answer with the failed checks (`file:line: CHECK failed: …` in `errors[0].details`).
A project without `enable_testing()` and `add_test()` is refused: offer `create --template counter` as the example.

**UI tests.** Map "UI 테스트", "통합 테스트", "버튼 눌러서 확인해줘" or "test the UI" for a DALi desktop
app to `uitest`; "run the tests" with no kind given runs `test` and, when `uitests/` exists, `uitest`
too. A script in `uitests/<name>.txt` has one step per line: `click <automation-id>`,
`expect <automation-id> <text>` (a `Label`'s text), `wait <ms>` and `capture <filename>` (saves
the window as `build-uitest/<filename>`, `.png` added; letters, digits, `.`, `_`, `-` only); `#`
starts a comment. For "화면 캡처해줘" or "show me the screen after …", add `capture` steps where the
screen should be seen, run `uitest`, and open each PNG in `captures` (success) or the `captured …`
lines of `errors[0].details` (failure) with the file-reading tool. When `uitest` refuses because
`src/dali-uitest.h` "predates the capture step", show that message to the user and delete the
header only after they agree: it may carry their own changes. The app
must include `src/dali-uitest.h` and call `DALI_UITEST_ENABLE(application);` in `main()` after
creating its controller, and its `CMakeLists.txt` carries the `DALI_UITEST` option (off). `uitest`
writes a missing header itself and, for the rest, refuses with the exact lines to add. It builds in
`build-uitest/` with `-DDALI_UITEST=ON`; `build`, `run`, `debug` and any package build leave the
hook out, so no test code ships. The window opens for each script and closes by itself. A `click`
fails when the view is hidden or disabled, or when the touch does not click it (another view covers
it). On `test_failed`, answer with the failed steps in `errors[0].details` (expected and actual
text, and the `screenshot:` PNG of the window at that step); a script that stops without a result
(the app crashed or hung) gives the reason and the last log lines.

**Packaging for Tizen.** Map "RPM 만들어줘", "타이젠 패키지로 만들어줘" or "package the app" for a DALi
desktop app to `package`. It writes what is missing and never overwrites: `packaging/<app>.spec`,
a `.gitignore` that keeps `build/` and `build-uitest/` out of the git tree GBS packs, and, when no
`.gbs.conf` exists in the project or the home folder, a project `.gbs.conf` with the Tizen snapshot
profile (DALi3 is published there only); `result.created` lists them. Then it builds with GBS like
**tizen-build-project** and returns `rpm`. The generated spec builds with `-DDALI_UITEST=OFF`.
After GBS finishes, `package` checks all ELF files in the app RPM, including shared libraries,
for `DALI_UITEST_SCRIPT`, even with an existing spec. A match reports `uitest_hook_in_package`
and identifies the file. Keep `DALI_UITEST` inside its CMake option. `gbs_not_found` on a Mac →
ask the user, then **tizen-gbs-env** `setup`. Windows is refused. The RPM installs only the binary
(`/usr/bin/<app>`); add other files to the spec's `%install` and `%files` yourself. The spec's
`Version` (`1.0.0`) and `License` (`Apache-2.0`) are defaults: tell the user to set their own. It needs DALi3
on the device: the Tizen 10.0 emulator has DALi2 only.

**Debugging from a prompt or the CLI.** Map "why does it crash" to `debug` without `--break`,
and "stop at line N and show X" to `debug --break main.cpp:N --print "X"`. `result.status`:
`stopped` (breakpoint), `crashed`, `exited` (no stop; `exit_code`) or `timeout`. Each run is
one shot — run it again for the next stop. A breakpoint in code that runs on a click or key
needs that input in the app window within `--timeout`: tell the user before running. Answer
with the top frames as `file:line`, the stop reason and the variables that explain it.

**Debugging.** Libraries and apps are built with `CMAKE_BUILD_TYPE=Debug`. Debug in VS Code
with the CodeLLDB extension: open the app folder, then F5 ("DALi: Debug") or the palette entry
**Tizen AI: DALi Desktop: Debug App**. On Apple Silicon only CodeLLDB's arm64 build works —
`result.codelldb.vsix_url` of `vscode` names it; the marketplace gives the x64 build when VS
Code runs under Rosetta. A `dali-env` built before debug builds keeps no debug info until
`setup --skip-deps` is run again. On Windows the launch runs `build\Debug\<app>.exe`
with the DALi DLL folders on `Path`, CodeLLDB comes from the marketplace, and the
"DALi: Build" task runs in Windows PowerShell; like `build`, it adds the registry `Path` first (so a
VS Code started before `setup` installed CMake still finds it) and fails when the app is not compiled with `/vmg`.

**IMPORTANT:** On a failure envelope, return it and STOP. The full log path is in
`errors[0].message`; do not delete the workspace or re-clone repositories.

## Result reporting — always show the envelope to the user

The JSON Envelope on the runner's stdout sits inside a tool result, so the user cannot see it.
On **either execution path (subagent delegation or direct CLI Runner execution)** the final
answer must:

1. Include the Envelope JSON **as-is, unmodified and unabridged** in a fenced `json` block (first item).
2. Under it, add a summary of the result in **1–2 lines**.
3. If needed, add a one-line suggestion of next steps.

Full guide for users (what is installed, measured times, debugging scenes):
[docs/dali-desktop/dali-desktop-guide.en.md](../../../docs/dali-desktop/dali-desktop-guide.en.md).

## Writing app code (DALi3 API)

DALi3 differs from DALi2 samples. Before using a DALi class or member you have not checked in this
session, run `api --query <Class::member>` and write the code from `result.matches` (`include`,
`declaration`, `brief`) and `result.samples`. `deleted: true` or `found: false` means the API does
not exist in this DALi3: take a name from the `doc` or `result.suggestions`, never keep the
original. `result.samples` match by name only, so check the variable's type in each snippet. `api`
reads the headers of the pinned DALi in `dali-env`, so it matches what compiles. Query forms and
fields: [docs/dali-desktop/dali-desktop-api-guide.en.md](../../../docs/dali-desktop/dali-desktop-api-guide.en.md).
Known differences:

- `Color` is a namespace of `Vector4` constants (`Color::WHITE`), not a type: use `Vector4`.
- `View::SetPosition`/`SetSize` are deleted (the layout owns geometry): use
  `SetRequestedWidth`/`SetRequestedHeight`, and `SetRequestedX`/`SetRequestedY` with
  `LayoutMode::STANDALONE`.
- No `Animation::SetLooping`: use `SetLoopCount(Animation::INFINITE_LOOP)` and `SetLoopingMode`.
- `Timer::TickSignal()` takes a `bool()` callback: return `true` to keep ticking. On macOS a
  `Dali::Timer` never fires (the adaptor's `TimerMac::Start()` skips a new timer): do not rely on
  one there; drive repeated work from a worker thread through `EventThreadCallback`, as
  `src/dali-uitest.h` does.

Every new app is written with UI tests from the start:

- Give each view the user touches and each view that shows a result an automation ID
  (`SetAutomationId("counter-increment")`); show results in a `Label` so `expect` can read them.
- Include `dali-uitest.h`, call `DALI_UITEST_ENABLE(application);` in `main()` and add the
  `DALI_UITEST` option to `CMakeLists.txt` — `create --template counter` has all three.
- For each behaviour you add, add steps to a `uitests/*.txt` script and run `uitest`.
- Keep test code inside the hook: no `#ifdef DALI_UITEST` branches in the app's own code.
- On Windows the app is built with `/vmg`, so member function callbacks work: do not rewrite them
  as free functions.

## Not covered

- Emulator/device runs — install the RPM from `package` with `tizen-install-app --run`. A
  desktop-built binary does not run on Tizen.
- C# NUI apps.

## Handoff

- After `setup` → `create` → `run` (this skill)
- To ship on Tizen → `package` (this skill) → `tizen-install-app`
