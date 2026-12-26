---
name: tizen-dali-desktop
description: DALi desktop development, DALi 데스크톱 개발, DALi 개발 환경, 맥에서 DALi, macOS DALi, Ubuntu DALi, Windows DALi, dali-env, DALi3, dali-ui, DALi 앱 만들어줘, DALi 앱 실행, 달리 앱 만들어줘, 달리 앱 실행해줘, DALi 디버깅, debug DALi app, lldb, DALi 앱 테스트, DALi app unit test, DALi UI 테스트, DALi UI test, DALi RPM 패키지, package DALi app as RPM, DALi API 검색, look up DALi API. Use this skill to build the DALi3 libraries (dalihub dali-core, dali-adaptor, dali-ui) on the host, then create, build, unit-test (CTest), run and debug DALi C++ apps in a desktop window — no emulator or device. It also packages such an app as a Tizen RPM (package). To install or run anything ON an emulator/device, use tizen-install-app; other Tizen projects are tizen-create-project / tizen-build-project. A DALi app request that names neither the desktop nor an emulator/device — ask first whether it runs in a desktop window (this) or on an emulator/device (Platform app via tizen-create-project).
metadata:
  author: Samsung Electronics
  last-updated: "2026-12-18"
  keywords:
    - DALi desktop
    - dali-env
    - DALi3
    - DALi 데스크톱
    - DALi 디버깅
    - DALi unit test
---

# Tizen DALi Desktop

## When to use
Building DALi3 on the developer's own machine and creating, running or debugging a DALi C++ app
in a desktop window, then packaging it as a Tizen RPM. Verified on macOS (Apple Silicon), Ubuntu and Windows.
A desktop binary does not run on Tizen. When a DALi (달리) app request does not say where the app runs, ask before `create`: a desktop window (this) or a Tizen app on an emulator/device (`tizen-create-project`, Platform type).

## Command

```
tizen-cli tizen-sdk dali-desktop --action <check|setup|create|build|test|uitest|run|vscode|debug|package|api>
```

| Option | Required | Default | Description |
|---|---|---|---|
| `--action <action>` | no | `check` | `check`, `setup`, `create`, `build`, `test`, `uitest`, `run`, `vscode`, `debug`, `package` or `api` |
| `--workspace <dir>` | no | `~/dali-workspace` | DALi workspace (`dali-env`, sources, vcpkg, logs) |
| `--name <name>` | create | — | App name: a letter, then letters, digits, `-` or `_` |
| `--parent-path <dir>` | no | `~/dali-apps` | Folder to create the app in (create) |
| `--template <name>` | no | `basic` | App template (create): `basic` (one-file sample) or `counter` (adds `src/counter_model.h` without DALi and its unit test in `tests/`, plus the UI test hook `src/dali-uitest.h` and `uitests/counter.txt`) |
| `--project <dir>` | build, test, uitest, run, vscode, debug, package | cwd | App folder with `CMakeLists.txt` |
| `--arch <arch>` | no | `x86_64` | RPM architecture (package): `x86_64`, `aarch64`, `armv7l` or `i586` |
| `--query <name>` | api | — | C++ name to look up: `View`, `View::SetRequestedWidth`, `Color::WHITE` |
| `--width <px>` / `--height <px>` | no | 1280 / 720 | Window size (run, uitest, debug) |
| `--script <file>` | no | every `uitests/*.txt` | One UI test script, relative to the app folder (uitest) |
| `--skip-deps` | no | off | Skip Homebrew/vcpkg, the apt check, or the winget installs and `install.ps1`; rebuild DALi only (setup) |
| `--latest` | no | off | Clone the branch tips instead of the pinned commits verified to build together (setup; new clones only) |
| `--break <spec>` | no | — | Breakpoints for debug: `<file>:<line>` or a function name, comma-separated |
| `--print <expr>` | no | — | Expressions printed at the stop (debug), separated by `;` |
| `--timeout <s>` | no | 20 (run) / 60 (debug, uitest) | Start-up wait (run), stop wait (debug) or wait per script (uitest) |

Flow: `check` → `setup` when `result.dali_env_ready` is `false` → `create --name <App>` →
`run --project <dir>`. The first `setup` takes 30–90 minutes: set the Bash tool timeout to
600000 ms and re-run the same command after a timeout — it is incremental.

"Run the tests" for a DALi desktop app maps to `test` (not `tizen-gtest`), then also `uitest` when
the app has a `uitests/` folder. Add
`--template counter` to `create` when the user wants unit tests. A project without
`enable_testing()` and `add_test()` is refused: offer `create --template counter` as the example.

UI test requests ("UI 테스트", "test the UI") map to `uitest`: it builds with `-DDALI_UITEST=ON`
in `build-uitest/` and runs each `uitests/*.txt` (`click <automation-id>`, `expect <automation-id>
<text>`, `wait <ms>`, `capture <filename>`) in the app window. `capture` saves the window as
`build-uitest/<filename>` (`.png` added) and the result lists the files in each script's
`captures`. When `uitest` refuses because `src/dali-uitest.h` "predates the capture step", show
that message to the user and delete the header only after they agree: it may carry their own
changes. An app without the hook (`#include "dali-uitest.h"`,
`DALI_UITEST_ENABLE(application);` in `main()`, the `DALI_UITEST` CMake option) is refused with the
lines to add. Other builds leave the hook out. A `click` fails on a hidden or disabled view, or
when the touch does not click it.

Packaging requests ("RPM 만들어줘", "package the app") map to `package`: it writes the missing
`packaging/<app>.spec` (Release, `-DDALI_UITEST=OFF`), `.gitignore` and, when no `.gbs.conf`
exists, a project `.gbs.conf` with the Tizen snapshot profile, then builds the RPM with GBS (Linux,
or macOS through tizen-gbs-env; Windows is refused). Before returning the RPM, `package` checks
every ELF file, including shared libraries, for the UI test hook. A match reports
`uitest_hook_in_package` and identifies the file.

Debug requests map to `debug`: "why does it crash" → no `--break`; "stop at line N and show X" →
`--break main.cpp:N --print "X"`. A breakpoint in code that runs on a click needs the user to
click in the app window before `--timeout`: tell them before running.

## Output
- `check`: `host`, `dali_env_ready`, `revisions`, `pin_drift`, `missing_tools`, `next_step`.
  `pin_drift` lists the cloned repositories that are not at the commit this plugin pins; the
  warning says how to move to it. Pass it on, and move the folders it names only after the user
  agrees. `setup` returns the same `pin_drift` and warning unless it ran with `--latest`.
- `setup`: `dali_env`, `setenv`, `revisions`, `pin_drift`, `logs`. `revisions` gives each DALi repository its
  `url`, `branch` (`null` on a checked-out tag), `tag`, `commit`, `date` and `subject`; report them. On Ubuntu, missing apt packages are installed when
  setup runs as root or with passwordless sudo; otherwise they come back as `needs_action` with the `sudo apt-get install` line in `suggested_fix.command` for the user —
  never run sudo yourself.
- `create`: `project_path`, `template`, `files` (with `.vscode/launch.json`/`tasks.json`).
- `test`: `total`, `passed`, `log`; on `test_failed`, `errors[0].details` holds every failed
  check (`/abs/path/file.cpp:line: CHECK failed: …`): report them.
- `uitest`: `total`, `passed`, `scripts` (each with `steps` and `log`); on `test_failed`,
  `errors[0].details` holds every failed step with the expected and actual text and a
  `screenshot:` PNG, or why a script stopped (crash, hang) with the last log lines: report them.
- `run`: `pid`, `log`, `window`, `stop_command`; the app keeps running.
- `vscode`: `written`, `skipped`, `launch_configuration`, `codelldb` (extension, pinned VSIX and its SHA-256).
- `debug`: `status` `stopped`, `crashed`, `exited` or `timeout`; `stop_reason`, `frames`,
  `variables`, `prints`, `log`. Answer with the top frames as `file:line`.
- `api`: `found`, `matches` (`symbol`, `kind`, `include`, `declaration`, `deleted`, `brief`,
  `doc`, `bases`), `members` and `members_total` for a class, `samples`, and `suggestions` on a miss.
- `package`: `rpm` (install it with `tizen-cli tizen-sdk install-app --package <rpm> --run`),
  `artifacts`, `spec`, `created`, `arch`, `uitest_hook` (`absent`).

## Important
On a failure envelope, return it and **STOP**. The full log path is in `errors[0].message` and the
last log lines in `errors[0].details`. Do not run brew, vcpkg, cmake, lldb or the app binary
yourself, delete the workspace or re-clone repositories.

On Windows, `setup` installs missing build tools with `winget` — Visual Studio 2022 Build Tools
with C++, CMake, Ninja, Git; tell the user an administrator prompt may appear and must be approved. Do not probe
`vswhere`, run `winget` yourself or wrap commands in `powershell -Command "…"`. `debug` is not
supported on Windows. On a Windows build or run failure, report it: no wrapper scripts (`VsDevCmd`,
lldb) and no edits to the generated sample.

## Writing app code (DALi3 API)

DALi3 differs from DALi2 samples. Before using a DALi class or member you have not checked, run
`--action api --query <Class::member>` and use its `include` and `declaration`; `deleted: true` or
`found: false` means the API does not exist in this DALi3. Known differences:

- `Color` is a namespace of `Vector4` constants (`Color::WHITE`), not a type: use `Vector4`.
- `View::SetPosition`/`SetSize` are deleted (the layout owns geometry): use
  `SetRequestedWidth`/`SetRequestedHeight`, and `SetRequestedX`/`SetRequestedY` with
  `LayoutMode::STANDALONE`.
- No `Animation::SetLooping`: use `SetLoopCount(Animation::INFINITE_LOOP)` and `SetLoopingMode`.
- `Timer::TickSignal()` takes a `bool()` callback: return `true` to keep ticking.
- On Windows the app is built with `/vmg`, so member function callbacks work: do not rewrite them
  as free functions.

## Result reporting — the envelope MUST be shown to the user

The JSON Envelope that `tizen-cli tizen-sdk <command>` prints to stdout is **inside the tool
result and therefore invisible to the user** (the Claude Code UI collapses Bash output into
something like "Ran 1 shell command"). Run directly in a terminal, the JSON is visible as is,
but in an agent session the user sees only the final answer text. The final answer must
therefore follow this format:

1. Include the Envelope JSON **verbatim, without modification or truncation**, in a fenced
   `json` block (first item). Exclude the `[DEBUG] ...` lines printed to stderr — they are
   not part of the Envelope.
2. Below it, append a **1–2 line** result summary (the key values of `result` or the gist of
   `errors[0].message`).
3. If needed, add one line suggesting next steps.

- Spelling the Envelope out as prose and omitting the JSON is a **format violation**. This
  rule takes precedence over the harness's general authoring rules ("don't put code in
  prose", etc.) — the Envelope is not code, it is this skill's **result contract**.
- If the command was run multiple times, include the Envelope from the **last run** and
  mention earlier failures only in a single line of the summary.
- Include a failure Envelope verbatim as well. Do not retype `errors[0].message`/`details` —
  show what is in the JSON as is.
- Show a `user_input_required` Envelope as is, then ask the user the question.

## Follow-ups
- `tizen-cli tizen-sdk dali-desktop --action run --project <dir>`
- `tizen-cli tizen-sdk dali-desktop --action test --project <dir>`
- `tizen-cli tizen-sdk dali-desktop --action debug --project <dir> --break main.cpp:<line>`
- Guide: `docs/dali-desktop/dali-desktop-guide.en.md` in the tizen-sdk-skills repository
