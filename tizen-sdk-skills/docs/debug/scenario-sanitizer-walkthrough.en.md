# Scenario Guide: Finding Memory Errors and Leaks with ASan / LSan

English | [한국어](scenario-sanitizer-walkthrough.md)

This guide shows how to check a Tizen native app (.tpk, C/C++) for memory bugs with the
`tizen-sanitizer` skill. AddressSanitizer (ASan) finds memory errors such as buffer
overflows and use-after-free. LeakSanitizer (LSan) finds memory that is never freed.

You do not need to edit build flags or type `sdb` commands. Ask the assistant in plain
language, use the app on the device, and say when you are done. The assistant brings back
a report that points to the lines in your code.

> ⚠️ This works for **native (C/C++) apps on a real device** only. Web apps (.wgt), .NET apps
> and the emulator are not supported.
>
> For a crash, freeze or high CPU usage that you want explained from the logs, use
> [scenario-dlog-analyzer-walkthrough.en.md](scenario-dlog-analyzer-walkthrough.en.md).
> To step through the code with breakpoints, use
> [scenario-native-debug-walkthrough.en.md](scenario-native-debug-walkthrough.en.md).

---

## 0. Before you start

Check these things first. If one is missing, the skill stops before it builds
anything and tells you what to fix.

| Requirement                                            | How to check                                                                         |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| The `tizen-sdk-skills` plugin, version 1.12.0 or later | Ask "What version of tizen-sdk-skills is installed?"                                 |
| A native project with `tizen_native_project.yaml`      | Created with `tizen-create-project` (Native)                                         |
| `build_type: Debug` in `tizen_native_project.yaml`     | Release builds are refused                                                           |
| A compiler that matches the platform version           | `compiler: gcc` for Tizen 10.0 and later, `compiler: llvm` for Tizen 9.0 and earlier |
| One real device connected over `sdb`                   | Ask "Show me the connected devices"                                                  |

A part of `tizen_native_project.yaml` for a Tizen 10.0 project looks like this:

```yaml
build_type: Debug
compiler: gcc
```

> 💡 **Readable stack traces.** For `file:line` locations in the report, the device needs
> `llvm-symbolizer`, which ships in the SDK as
> `<sdk>/tools/user-demand/symbolizer_<version>_<arch>.tar.gz`, for example
> `symbolizer_0.0.2_armel.tar.gz`. Pick the file for your device:
>
> | Device architecture | File                         |
> | ------------------- | ---------------------------- |
> | `armv7l`            | `symbolizer_*_armel.tar.gz`  |
> | `i586` / `i686`     | `symbolizer_*_i386.tar.gz`   |
> | `x86_64`            | `symbolizer_*_x86_64.tar.gz` |
> | `aarch64`           | none — no build is available |
>
> The plugin does not install it. Extract `llvm-symbolizer` from the archive on your
> computer, then push it to `/usr/bin` on the device ("Push llvm-symbolizer to /usr/bin on
> the device"). This needs root (`sdb root on`) and a writable root filesystem, and the
> procedure is not yet verified on a real device. Without it the check still works, but the
> report shows addresses instead of source lines, and the result carries a warning that says
> so.

---

## The whole flow at a glance

| Step | What happens                                                         | Who does it |
| ---- | -------------------------------------------------------------------- | ----------- |
| 1    | Check the project, build type, compiler and device                   | Assistant   |
| 2    | Add the sanitizer flags, build, install, then remove the flags again | Assistant   |
| 3    | Launch the instrumented app on the device                            | Assistant   |
| 4    | Use the app so that the buggy code runs                              | **You**     |
| 5    | Collect the report, uninstall the test package, show the errors      | Assistant   |

---

## Step 1: Start profiling

Say this:

```
Check my native app for memory errors with ASan.
```

or, to look for leaks:

```
Check MyNativeApp for memory leaks with LSan.
```

If you have several projects or several devices, the assistant asks which one to use.

Behind the scenes the skill:

1. Checks the requirements in section 0.
2. Adds the sanitizer flags to `cflags` and `ldflags` in `tizen_native_project.yaml`, for
   example `-fsanitize=address -fno-omit-frame-pointer -static-libasan` for ASan with GCC.
3. Builds and installs the app.
4. **Removes the flags again**, so your project file ends up as it was.
5. Launches the app with the sanitizer options.

When it is ready, the assistant tells you something like:

```
Profiling running: "org.example.mynativeapp" (ASAN, gcc) is instrumented and running on
<device>. Exercise the app, then run the stop action to collect the report.
```

> 💡 If an earlier run was interrupted, for example the build was cancelled, the skill first
> restores your `tizen_native_project.yaml` and warns you that it did. You do not need to
> clean up by hand.

---

## Step 2: Use the app

Now use the app on the device. Open the screens and run the features you want to test.
A sanitizer can only report code that actually runs.

The app keeps running with the sanitizer until you ask for the report. Errors are written
to log files on the device while you use it.

---

## Step 3: Get the report

When you are done, say this:

```
I'm done. Show me the sanitizer report.
```

The skill:

1. Collects the device logs into one `reportASAN.txt`.
2. Copies it into your project folder.
3. Cleans up the device and uninstalls the instrumented package.
4. Shows you the result.

### When errors are found

The assistant starts with a short summary and then lists each error, for example:

```
[ASAN] heap-buffer-overflow — WRITE of size 4 at 0x... thread T0
  src/main.c:42:13    ← fix here
  src/main.c:88:5
```

```
[LSAN] detected memory leaks — Direct leak of 64 byte(s) in 1 object(s)
  src/data.c:17:20    ← fix here
```

- The `file:line:column` locations in **your source files** are where to look.
- Frames in system libraries such as `/lib/libc.so.6+0x1df54` are only context. You
  usually do not need to change anything there.
- The full report stays in your project as `reportASAN.txt`.

### When nothing is found

If the result says **"No memory errors/leaks were found."**, the run succeeded and the
sanitizer saw no problem in the code that ran. To test more of the app, start again and use
other features in step 2.

---

## Look at a saved report again

You can analyze an existing `reportASAN.txt` again without a device:

```
Analyze the sanitizer report in MyNativeApp/reportASAN.txt.
```

---

## Which sanitizer should I use?

| You want to find                                  | Use  | Example request                      |
| ------------------------------------------------- | ---- | ------------------------------------ |
| Out-of-bounds access, use-after-free, double free | ASan | "Run ASan on this app"               |
| Memory that is allocated and never freed          | LSan | "Check this app for leaks with LSan" |

Run them one at a time. Start with ASan if you are not sure.

---

## Troubleshooting

| Error code                         | What it means                                                                                                                                     | What to do                                                                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `SANITIZER_VALIDATION_FAILED`      | The project is not native, not a Debug build, or the compiler does not match the platform version                                                 | Follow the message. For example, set `build_type: Debug`, or use `gcc` for Tizen 10.0 and later and `llvm` for 9.0 and earlier |
| `SANITIZER_PROJECT_NOT_FOUND`      | The project folder does not exist                                                                                                                 | Check the path, or tell the assistant which project to use                                                                     |
| `SANITIZER_UNKNOWN_TYPE`           | The sanitizer type is not ASan or LSan                                                                                                            | Ask for ASan or LSan                                                                                                           |
| `SANITIZER_NO_SESSION`             | You asked for the report before profiling started                                                                                                 | Start profiling first (step 1)                                                                                                 |
| `SANITIZER_SDB_UNAVAILABLE`        | `sdb` was not found                                                                                                                               | Install the Tizen SDK first. Ask "Install the Tizen SDK"                                                                       |
| `SANITIZER_DEVICE_NOT_FOUND`       | No device is connected                                                                                                                            | Connect a real device. Ask "Show me the connected devices"                                                                     |
| `SANITIZER_MULTIPLE_DEVICES`       | More than one device is connected                                                                                                                 | Tell the assistant which device to use                                                                                         |
| `SANITIZER_DEVICE_NOT_READY`       | The device did not report its SDK tool path. This happens when the target is an emulator, which is not supported, or when the device is not ready | Use a real device. If it already is one, unlock or reconnect it and try again                                                  |
| `SANITIZER_APP_LAUNCH_FAILED`      | The app did not start on the device                                                                                                               | Check the device screen. For a crash at startup, ask the assistant to analyze the logs                                         |
| `SANITIZER_REPORT_PULL_FAILED`     | The report could not be copied from the device                                                                                                    | Check the connection and ask for the report again                                                                              |
| `SANITIZER_REPORT_NOT_FOUND`       | The saved report you asked to analyze does not exist                                                                                              | Check the path to `reportASAN.txt`                                                                                             |
| Build failure                      | The code does not compile with the sanitizer flags                                                                                                | Fix the compiler error shown in the result, then start again                                                                   |
| `SANITIZER_BUILD_ARTIFACT_MISSING` | The build finished but produced no `.tpk`                                                                                                         | Build the project once without the sanitizer to check it, then start again                                                     |
| `SANITIZER_EXECUTION_ERROR`        | An unexpected error stopped the run                                                                                                               | Read the message in the result. If it is not clear, report it as an issue with the result attached                             |

**The report shows addresses instead of file names.** The device has no `llvm-symbolizer`.
The plugin does not install it. Extract it on your computer from the SDK's
`tools/user-demand/symbolizer_<version>_<arch>.tar.gz` that matches your device (see the
table in [section 0](#0-before-you-start)), push it to `/usr/bin` on the device (requires
root and a writable root filesystem; not yet verified on a real device), and run the check
again.

**I moved or renamed the project folder between runs.** The recovery file for the old
location is no longer used. It is kept under `~/.tizen-sdk-skills/sanitizer/` and is safe to
delete.

---

## Known limits

- Real devices only. The emulator is not supported.
- Native C/C++ projects only. Web, .NET and Flutter projects are not supported.
- Debug builds only.
- GCC is supported for Tizen 10.0 and later, LLVM for Tizen 9.0 and earlier.
- The report is read from the sanitizer's text output. An unusual stack frame may be shown
  less precisely.

---

## Related documents

- Skill reference: [SKILLS_REFERENCE.en.md](../SKILLS_REFERENCE.en.md)
- Log analysis scenario: [scenario-dlog-analyzer-walkthrough.en.md](scenario-dlog-analyzer-walkthrough.en.md)
- Native app debugging (GDB) scenario: [scenario-native-debug-walkthrough.en.md](scenario-native-debug-walkthrough.en.md)
