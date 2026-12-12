---
name: tizen-sanitizer
description: ASan/LSan profiling of Tizen native apps, address sanitizer, leak sanitizer, 메모리 오류 검사, 메모리 누수, TRIGGERS — asan, lsan, address sanitizer, leak sanitizer, sanitizer, memory error profiling, heap-buffer-overflow, memory leaks, 누수 검사, 메모리 샌타이저, sanitize my app, find memory bugs. When the user asks to profile a native Tizen app for memory errors or leaks with ASan/LSan, ROUTE HERE FIRST — do NOT hand-edit sanitizer cflags, do NOT run tz build or raw sdb commands for this flow.
metadata:
  author: Samsung Electronics
  last-updated: "2026-12-07"
  keywords:
    - asan
    - lsan
    - address sanitizer
    - leak sanitizer
    - sanitizer
    - memory error
    - memory leak
    - heap-buffer-overflow
    - 메모리 누수
    - 메모리 오류
    - 샌타이저
    - profiling
---
# Tizen Sanitizer (ASan / LSan)

> **Handoff notes:** Claude Code and Codex CLI may share this project. Before you start, run
> `handoff-cli.js show` (see the `tizen-handoff` skill) to catch up on what the other agent did.
> The runners used here record their own results there automatically; nothing to set up.

## Scope

Device-side **AddressSanitizer (ASan)** / **LeakSanitizer (LSan)** profiling of **native** C/C++
Tizen projects (`tizen_native_project.yaml`) on a **real device** via `sdb`:

| Step | What happens | Runner action |
|---|---|---|
| 1 | Preconditions: native project, `build_type: Debug`, compiler `gcc`/`llvm`, toolchain/platform rule (gcc ≥ 10.0, llvm ≤ 9.0) | `start` (fails with `SANITIZER_VALIDATION_FAILED` otherwise) |
| 2 | Sanitizer flags are **temporarily** injected into `cflags`/`ldflags`, the app is rebuilt + installed, the YAML is **reverted** | `start` (automatic) |
| 3 | The instrumented app is launched via `sdb launch_app <pkgId> "__AUL_SDK__ ASAN ASAN_OPTIONS=…"` | `start` (automatic) |
| 4 | You exercise the app — sanitizer errors are logged **on the device** (`<sdk_toolpath>/sanitizer-logs/`) | (user) |
| 5 | Logs are collated into `reportASAN.txt`, pulled into the project dir, device cleaned up, instrumented package uninstalled; the parsed report comes back in the envelope | `stop` |
| 6 | Re-analyze any existing `reportASAN.txt` without a device | `analyze` |

Two modes, one engine: ASan and LSan differ only in flags (`-fsanitize=address` vs
`-fsanitize=leak`), launch options and report classification.

Routing:

| User asks | Skill |
|---|---|
| A live problem report (crash, slow, CPU, video …) — not an ASan/LSan run | `tizen-dlog-analyzer` |
| Build the app (without sanitizer instrumentation) | `tizen-build-project` |
| Which devices are connected / stop the emulator | `tizen-device-manager` |
| Raw sdb shell questions | `tizen-sdb-helper` |

Hard limits: native projects only (not web/.NET/Flutter), real device only (no emulator),
Debug builds only, GCC needs platform ≥ 10.0 and LLVM ≤ 9.0.

### Claude Code (subagent delegation)

> If there is no Agent tool (e.g., Cline), go to the "CLI Runner" section below.

1. Call the `tizen-sanitizer` agent with the Agent tool (personal deployment or `tizen-sdk-skills:tizen-sanitizer`)
2. Pass the collected inputs (project path, sanitizer type asan/lsan, device serial if known) in the prompt
3. Pass the subagent's JSON Envelope to the user as-is — follow the "Result reporting" rules below
   (include the original text in a fenced `json` block, with only a 1–2 line summary below it)

### CLI Runner (Cline / Claude Code)

**Pick the ONE block for the shell your terminal / tool runs — the prompt tells you: `$` is Bash (Linux, macOS, Claude Code's Git Bash on Windows, Codex on Linux / macOS) → Bash block; `PS C:\…>` is PowerShell (Codex on Windows, Cline PowerShell terminal) → PowerShell block; `C:\…>` is cmd.exe (Cline cmd.exe terminal) → cmd.exe block. Run that block as-is: a block pasted into another shell, or wrapped in `powershell -Command "…"`, is a parse error.**

**Run the `node` line exactly as written and read the JSON envelope it prints to stdout. Do NOT redirect or capture the output (`> file`, `2>&1 | tee`, `Out-File`, `| Out-String`), do NOT wrap the line in `cmd /c`, `powershell -Command "…"` or any second shell, and do NOT mix shell dialects: `%TEMP%` and `2>nul` are cmd.exe only, `$env:TEMP` and `Out-File` are PowerShell only — in the other shell they are literal text or a parse error. A tool message that the command's completion or output "could not be observed / captured" means the terminal is still busy with an earlier command or its shell-integration hooks have broken, not that the runner failed: open a NEW terminal and re-run the SAME line unchanged. Runners that drive em-cli, sdb or a JVM can take 10–30 s and print the envelope only when they exit — wait for it rather than retrying with a redirect.**

**Bash — Linux / macOS / Ubuntu, and Windows Git Bash (Claude Code):**

```bash
BASE="$HOME/.cline"; [ -z "${CODEX_THREAD_ID:-}${CODEX_SANDBOX_NETWORK_DISABLED:-}${CODEX_SANDBOX:-}${CODEX_VERSION:-}" ] || BASE="$HOME/.codex"; [ -z "${GEMINI_CLI:-}" ] || BASE="$HOME/.gemini"; [ -z "${CLAUDECODE:-}" ] || BASE="$HOME/.claude"
_tz_o=; [ -z "${ZSH_VERSION:-}" ] || { [[ ! -o nomatch ]] || _tz_o=1; unsetopt nomatch; }; _tz_s=; CLI=; for _tz_d in "$BASE" "$HOME"/.claude "$HOME"/.cline "$HOME"/.codex "$HOME"/.gemini; do [ "$_tz_d" != "$BASE" ] || [ -z "$_tz_s" ] || continue; _tz_s=1; for _tz_f in "$_tz_d"/plugins/cache/tizen-platform/tizen-sdk-skills/*/lib/cli/sanitizer-cli.js; do [ -f "$_tz_f" ] || continue; _tz_v=${_tz_f#"$_tz_d"/plugins/cache/tizen-platform/tizen-sdk-skills/}; _tz_v=${_tz_v%%/*}; case $_tz_v in *[!0-9.]*|.*|*.|*..*|*.*.*.*) continue ;; *.*.*) ;; *) continue ;; esac; _tz_a=${_tz_v%%.*}; _tz_c=${_tz_v##*.}; _tz_b=${_tz_v#*.}; _tz_b=${_tz_b%.*}; if [ -z "$CLI" ] || [ "$_tz_a" -gt "$_tz_A" ] || { [ "$_tz_a" -eq "$_tz_A" ] && { [ "$_tz_b" -gt "$_tz_B" ] || { [ "$_tz_b" -eq "$_tz_B" ] && [ "$_tz_c" -gt "$_tz_C" ]; }; }; }; then CLI=$_tz_f; _tz_A=$_tz_a; _tz_B=$_tz_b; _tz_C=$_tz_c; fi; done; [ -z "$CLI" ] || break; done; unset _tz_s _tz_d _tz_f _tz_v _tz_a _tz_b _tz_c _tz_A _tz_B _tz_C; [ -z "$_tz_o" ] || setopt nomatch; unset _tz_o
node "$CLI" start --project "<absolute-project-dir>" --type asan
# Step 5 — after the user exercised the app, collect + parse the report:
# node "$CLI" stop --project "<absolute-project-dir>"
# Re-analyze an existing report without a device:
# node "$CLI" analyze --report "<absolute-project-dir>/reportASAN.txt"
```

**PowerShell (Codex CLI on Windows, Cline PowerShell terminal) — prefers this harness's own cache, then the newest version. Run all three lines below, in order, in the SAME PowerShell session: the `node` line needs the `$CLI` the lookup line sets (on its own, `node "$CLI" …` becomes `node <first-arg>` and fails with a misleading `MODULE_NOT_FOUND`), so it carries a guard that stops with a clear message when `$CLI` is empty. Never wrap the lines in `powershell -Command "…"` (PowerShell and Git Bash expand `$h`, `$CLI` and `$env:…` before the inner shell runs, so the lookup arrives empty):**

```powershell
$h = ".cline"; if ($env:CODEX_THREAD_ID -or $env:CODEX_SANDBOX_NETWORK_DISABLED -or $env:CODEX_SANDBOX -or $env:CODEX_VERSION) { $h = ".codex" }; if ($env:GEMINI_CLI) { $h = ".gemini" }; if ($env:CLAUDECODE) { $h = ".claude" }
$CLI = $null; foreach ($d in @($h, ".claude", ".cline", ".codex", ".gemini")) { $CLI = Get-ChildItem "$env:USERPROFILE\$d\plugins\cache\tizen-platform\tizen-sdk-skills\*\lib\cli\sanitizer-cli.js" -ErrorAction SilentlyContinue | Sort-Object { [version]$_.Directory.Parent.Parent.Name }, FullName | Select-Object -Last 1 -ExpandProperty FullName; if ($CLI) { break } }
if (-not $CLI) { throw 'tizen-sdk-skills runner not found: $CLI is empty. Run the two lookup lines above in THIS PowerShell session first; if they still find nothing, the tizen-sdk-skills plugin is not installed.' }; node "$CLI" start --project "<absolute-project-dir>" --type asan
```

**Windows — cmd.exe terminal only (Cline with a cmd.exe terminal). `&` and `2>nul` are cmd.exe syntax — in a PowerShell terminal run the PowerShell block above instead; Claude Code on Windows runs Git Bash — use the Bash block above. cmd.exe cannot version-sort, so this only lists every copy: pick your own host's highest version and paste it into the `node "<found-path>"` step below:**

```
cmd /c dir /s /b "%USERPROFILE%\.claude\plugins\cache\tizen-platform\tizen-sdk-skills\*sanitizer-cli.js" 2>nul & dir /s /b "%USERPROFILE%\.cline\plugins\cache\tizen-platform\tizen-sdk-skills\*sanitizer-cli.js" 2>nul & dir /s /b "%USERPROFILE%\.codex\plugins\cache\tizen-platform\tizen-sdk-skills\*sanitizer-cli.js" 2>nul & dir /s /b "%USERPROFILE%\.gemini\plugins\cache\tizen-platform\tizen-sdk-skills\*sanitizer-cli.js" 2>nul & ver >nul
```

Pick the highest-version path (the PowerShell form above already resolved `$CLI`), then:

```
node "<found-path>" start --project "<absolute-project-dir>" --type asan
```

> **Runner not found?** If none of the `~/.claude`, `~/.cline`, `~/.codex`, `~/.gemini` caches contains the runner, the tizen-sdk-skills plugin is NOT installed on this machine — install it first; do not improvise with other tools. (Contributors working inside the tizen-sdk-skills source repository can use the in-repo runner instead: `node common/lib/cli/<runner>.js`.)

## Workflow

1. **Project** — resolve the working native project (the user's project path, or ask). It must
   contain `tizen_native_project.yaml` and `tizen-manifest.xml`; non-native projects fail with
   `SANITIZER_VALIDATION_FAILED` — route those to the right skill instead.
2. **Device** — one real device connected (auto-selected) or pass `--device <serial>`.
   Emulators are not supported.
3. **Start** — run `start` (step 1–3 above). The envelope confirms `package_id`,
   `device_serial`, `injected_flags`, `launch_options`. From here the YAML already carries NO
   sanitizer flags (inject → build → install → revert happens inside `start`).
4. **User reproduces** — tell the user to exercise the app on the device while it is
   instrumented. The app keeps running until `stop` collects the report.
5. **Stop** — run `stop` with the same `--project`. The envelope carries `report_generated`,
   `report_path` (the pulled `reportASAN.txt` inside the project), `error_count`, structured
   `errors` and a ready-to-relay `summary`.
6. **No report** — `report_generated: false` means the session produced no sanitizer output;
   relay "No memory errors/leaks were found." — this is success, not failure.

## Result reporting (parsed report replaces the webview panel)

There is no UI: the envelope's parsed structure IS the report view. Present it in this order:

1. **Verdict first** — `summary` from the envelope (error count + one line per error).
2. **Per error** — `[ASAN] heap-buffer-overflow on — WRITE of size 4 at … thread T0` /
   `[LSAN] detected memory leaks — Direct leak of …`; then its `user_code_locations`
   (`file:line:column`) as the fix sites. Open them in the editor when the harness can.
3. **System frames** (`/lib/libc.so.6+0x1df54`) are context, not fix sites — do not send the
   user there.
4. Relay the full JSON Envelope verbatim in a fenced `json` block; one 1–2 line summary below.

Failure handling — every error carries a stable code:

| Code | Meaning | What to do |
|---|---|---|
| `SANITIZER_VALIDATION_FAILED` | non-native / non-Debug / unknown compiler / platform-toolchain mismatch | follow the message (fix the YAML), re-run `start` |
| `SANITIZER_UNKNOWN_TYPE` | type is not asan/lsan | use `--type asan` or `--type lsan` |
| `SANITIZER_NO_SESSION` | `stop` without a running `start` | run `start` first |
| `SANITIZER_DEVICE_NOT_FOUND` / `_MULTIPLE_DEVICES` / `_NOT_READY` | sdb device problem | connect a device / pass `--device <serial>`; use `tizen-device-manager` |
| `SANITIZER_APP_LAUNCH_FAILED` | `sdb launch_app` failed | check the device screen / `tizen-dlog-analyzer` |
| `SANITIZER_REPORT_PULL_FAILED` | `sdb pull` failed | check device connection, re-run `stop` |
| `SANITIZER_BUILD_*` / build failure | compiler error under sanitizer flags | fix the C/C++ code; the sanitizer build log carries the diagnostics |

Warnings to surface: `llvm-symbolizer was not found on device …` — the report arrives
unsymbolized unless llvm-symbolizer is installed on the device. The binary ships in the
SDK's `tools/user-demand/symbolizer_<version>_<arch>.tar.gz` (`armel` for armv7l, `i386` for
i586/i686, `x86_64` — no aarch64 build): extract it on the host and push it to /usr/bin on
the device with `tizen-file-transfer` (root + writable root FS; this procedure is not yet
verified on a real device).

Troubleshooting: if a `start` run died mid-build, the next `start` auto-recovers and
warns. The recovery marker lives in `~/.tizen-sdk-skills/sanitizer/` (never in the
project); moving or renaming the project directory between runs orphans the old
hash-named marker, which is never applied again — it is safe to delete.

Known limitations: GCC log collation uses a 2 s flush heuristic; report parsing is regex-based
on ASan/LSan text formats (unusual frames fall back to a coarse word-split); emulator and
web/.NET projects are not supported.


