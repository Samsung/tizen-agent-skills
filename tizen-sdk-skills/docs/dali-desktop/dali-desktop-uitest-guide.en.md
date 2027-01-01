# DALi desktop app UI test guide

English | [한국어](dali-desktop-uitest-guide.md)

This guide shows how to use the `uitest` action of the `tizen-dali-desktop` skill to touch a DALi
app's screen automatically and check what it shows, starting from scratch. It assumes the DALi
environment (`dali-env`) is ready; if not, start at section 4.1 of the
[DALi desktop development guide](dali-desktop-guide.en.md).

## 1. What a UI test is

A unit test (`test`) checks the app's logic without a window. A UI test (`uitest`) **opens the real
window**, touches buttons as a person would, and checks the text on the screen.

|            | Unit test (`test`)                      | UI test (`uitest`)                               |
| ---------- | --------------------------------------- | ------------------------------------------------ |
| Checks     | Logic (`src/counter_model.h` and so on) | The screen: buttons, text, screen flow           |
| Window     | None                                    | Opened once per script                           |
| Written as | C++ test code (`tests/*.cpp`)           | Text scripts (`uitests/*.txt`)                   |
| Catches    | Wrong calculations                      | Unconnected buttons, stale text, covered buttons |
| Time       | About a second                          | A few seconds per script (plus the first build)  |

Neither replaces the other. Check logic with unit tests, and "does the screen change when I press
this" with UI tests.

## 2. Five-minute walkthrough

### 2.1 Create the example app

The `counter` template comes with everything a UI test needs.

```bash
tizen-sdk dali-desktop --action create --name CounterApp --template counter
```

It creates `~/dali-apps/CounterApp`:

```
CounterApp/
├── CMakeLists.txt          # with the DALI_UITEST option (off by default)
├── src/
│   ├── main.cpp            # an automation ID on each button, one DALI_UITEST_ENABLE line
│   ├── counter_model.h     # logic (no DALi)
│   └── dali-uitest.h       # the UI test hook
├── tests/
│   └── counter_model_test.cpp
└── uitests/
    └── counter.txt         # the UI test script
```

### 2.2 Run it

```bash
tizen-sdk dali-desktop --action uitest --project ~/dali-apps/CounterApp
```

Or ask the agent:

> Run the UI tests of CounterApp

A window opens, its buttons are pressed by themselves, and it closes after a few seconds. **Do not
click or close the window while the test runs.** The result:

```json
{
  "status": "success",
  "result": {
    "total": 1,
    "passed": 1,
    "failed": 0,
    "scripts": [
      {
        "script": ".../CounterApp/uitests/counter.txt",
        "steps": 8,
        "log": ".../CounterApp/build-uitest/uitest-counter.log"
      }
    ],
    "status": "passed"
  }
}
```

### 2.3 Make it fail on purpose

Change the last line of `uitests/counter.txt` to `expect counter-value Count: 9` and run it again.
The result becomes `test_failed`, with what was wrong and the path of a screenshot taken at that
moment:

```
counter.txt: step 8: expect counter-value "Count: 9", got "Count: 0" (screenshot: .../build-uitest/uitest-counter-step8.png)
```

Open the picture to see how the window really looked at that step. Then put the line back.

## 3. Writing scripts

A script is a `.txt` file in `uitests/`. Write one step per line; a line starting with `#` is a
comment. With several files, each runs in turn, by name, in a freshly started app.

```
# uitests/counter.txt — the buttons change the number
expect counter-value Count: 0
click  counter-increment
click  counter-increment
expect counter-value Count: 2
click  counter-decrement
expect counter-value Count: 1
click  counter-reset
expect counter-value Count: 0
```

| Step                            | What it does                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------------ |
| `click <automation-id>`         | Touches (presses and releases) the centre of the view and checks that it was clicked |
| `expect <automation-id> <text>` | Checks that the `Label` shows exactly `<text>`                                       |
| `wait <ms>`                     | Waits, for an animation, an image load or a screen change                            |
| `capture <filename>`            | Saves the window as `build-uitest/<filename>` (`.png` added) and waits for the file  |

Tips:

- The `<text>` of `expect` runs from the first character after the ID to the end of the line.
  Write `Count: 2` as it is, spaces included, without quotes.
- Steps run 0.2 seconds apart, so an app whose text changes right after a click needs no `wait`.
  When a value changes after an animation, add a `wait` that long (for example `wait 500`).
- Split scripts by feature (`uitests/login.txt`, `uitests/settings.txt`). Add
  `--script uitests/login.txt` to run one again.
- Make an `expect` on the start screen the first step: a later failure then cannot come from a
  wrong start state unnoticed.

## 4. Preparing the app code

### 4.1 Give views automation IDs

Scripts find views by **automation ID**. Give one to every view a test touches or reads:

```cpp
mIncrement.SetAutomationId("counter-increment");
mValueLabel.SetAutomationId("counter-value");
```

- Use lowercase kebab-case in a `screen-role` form (`login-submit`, `settings-volume-value`).
- Keep IDs unique on a screen. With duplicates the first view found is used.
- `expect` reads `Label`s only. Show the text you want to check in a `Label`.

### 4.2 Add the hook to an existing app

An app made with `create --template counter` is ready. Any other app needs three things:

1. **`CMakeLists.txt`** — after `add_executable(<app> ...)`, this block (`<app>` is the executable
   name):

   ```cmake
   # UI test hook (src/dali-uitest.h). Off by default: only the dali-desktop
   # uitest action builds with -DDALI_UITEST=ON, so no other binary carries it.
   option(DALI_UITEST "Build the UI test hook" OFF)
   if(DALI_UITEST)
     target_compile_definitions(<app> PRIVATE DALI_UITEST)
   endif()
   ```

2. **The file with `main()`** — an include at the top:

   ```cpp
   #include "dali-uitest.h"
   ```

3. **`main()`** — on the line right after the app controller is created:

   ```cpp
   AppController controller(application);
   DALI_UITEST_ENABLE(application);
   return application.MainLoop();
   ```

You do not write `src/dali-uitest.h` yourself: `uitest` writes it when it is missing and says so
in the result's warnings. When 1 or 3 is missing, `uitest` stops before building and lists the
exact lines to add. When only 2 (the include) is missing, the build fails with an error that
`DALI_UITEST_ENABLE` is not declared: add the include.

### 4.3 Test code does not ship

`DALI_UITEST_ENABLE` turns the hook on only in a build that defines `DALI_UITEST`; anywhere else
it is empty code (`((void)0)`).

| Build                   | Folder          | `DALI_UITEST` | Test code |
| ----------------------- | --------------- | ------------- | --------- |
| `uitest`                | `build-uitest/` | on            | included  |
| `build`, `run`, `debug` | `build/`        | off           | none      |
| `package` (RPM)         | GBS build root  | off, checked  | none      |
| Any other build         | its own folder  | off           | none      |

So the hook can stay in the source: there is no need to delete or comment it out.

## 5. Reading the result

### 5.1 Failure messages and what to do

On failure, `errors[0].details` has one line per problem: script name, step number and reason.

| Message                                                             | Meaning                                          | Try                                                                     |
| ------------------------------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------- |
| `expect … "A", got "B"`                                             | Different text                                   | Look at the screenshot. Stale text, or checked too early: add `wait`    |
| `click …: no view with this automation ID`                          | No view with that ID on screen                   | A typo, a missing `SetAutomationId`, or a screen not shown yet (`wait`) |
| `expect …: no label with this automation ID`                        | No such ID, or the view is not a `Label`         | Check the ID; show the value in a `Label`                               |
| `click …: the view is hidden`                                       | The view or a parent is hidden                   | Did the screen change before that step?                                 |
| `click …: the view is disabled`                                     | A disabled button (`SetClickable(false)` …)      | Is the app in another state than expected (for example `-` at 0)?       |
| `click …: the touch did not click it`                               | Touched, but no click followed                   | Check the screenshot for a view covering it                             |
| `capture …: give a file name …`                                     | The name holds `/`, a space or another character | Use letters, digits, `.`, `_` and `-` only                              |
| `capture …: give one file name, without spaces`                     | More than one word after `capture`               | Join the words with `-` or `_`                                          |
| `capture …: no PNG within 5s`                                       | DALi did not finish the capture                  | Check the log; the app may be busy or its window not shown              |
| `capture …: the PNG is empty` / `DALi could not capture the window` | The capture ran but wrote no picture             | Check the log and that `build-uitest/` is writable                      |
| `capture …: DALI_UITEST_SHOTS is not set`                           | The app ran outside `uitest`                     | Run the script with the `uitest` action                                 |
| `unknown step: …`                                                   | A typo in the script                             | Only `click`, `expect`, `wait` and `capture` exist                      |
| `no result within 60s; it stopped after step N`                     | The app hung or crashed                          | See 5.3                                                                 |
| `the app ended after step N without a result`                       | The app quit midway                              | Read the log tail; find the cause with the `debug` action               |
| `the app exited with … after its result`                            | Every step ran, then it failed while quitting    | Check shutdown code (destructors, clean-up)                             |
| `cannot read …`                                                     | The script file could not be read                | Check the `--script` path                                               |

A failed step does not stop the script, so one run shows every wrong step.

### 5.2 Screenshots and logs

- **Screenshots**: each failed step saves the window as
  `build-uitest/uitest-<script>-step<N>.png` and ends its line in `details` with
  `(screenshot: …)`. The pictures of the previous run are removed first.
- **Captures**: `capture <filename>` saves the window at that point of the script, pass or fail, as
  `build-uitest/<filename>` (`.png` is added when missing). The name may hold only letters, digits,
  `.`, `_` and `-`. The step waits up to 5 seconds for the file and fails when DALi writes none or
  an empty one; a file left by an earlier run is removed first. The result lists every capture in
  each script's `captures` (`step`, `path`), and on failure adds a `captured …` line per capture to
  `details`. Two scripts that capture the same name overwrite each other's file. `uitest` writes
  `src/dali-uitest.h` only when it is missing, so an app made before this step keeps a hook without
  it: a script with `capture` then stops before the build with a message to delete the header and
  run `uitest` again.
- **Logs**: each script's full output is in `build-uitest/uitest-<script>.log`. When the app ends
  without a result, `details` adds the end of the log, without the DALi `INFO` lines printed every
  frame.

### 5.3 When the app hangs or crashes

An app stuck in a loop or crashed prints no result line. `uitest` waits `--timeout` (default 60 s)
per script, then stops the app and returns `no result within …; it stopped after step N`. **The
step after N** is the one that caused it: `stopped after step 6` means step 7 hung or crashed.

On macOS the system crash reporter holds a crashed app for a while, and the app ignores even a kill
signal. `uitest` still returns within 5 seconds after `--timeout` and adds
`the app did not end when killed` to the reason. The leftover process goes away when the crash
reporter is done.

To find the cause, start the same app with the `debug` action and press that button yourself: it
gives the stack and variables at the crash
([DALi desktop development guide, section 5](dali-desktop-guide.en.md#5-debugging)).

If a long script needs more than 60 seconds, raise it, for example `--timeout 120`.

## 6. Working with the agent

The skill has the agent write UI tests **from the moment it creates an app**: it gives buttons and
value `Label`s automation IDs, adds steps to `uitests/` with each feature, and checks them with
`uitest`.

| You say                                           | The agent runs                               |
| ------------------------------------------------- | -------------------------------------------- |
| "Run the UI tests", "press the buttons and check" | `uitest`                                     |
| "Run the tests" (no kind given)                   | `test`, then `uitest` when `uitests/` exists |
| "Run only the login screen UI test"               | `uitest --script uitests/login.txt`          |
| "Add UI tests for the settings screen"            | IDs + `uitests/settings.txt` + `uitest`      |

On failure the agent shows the failed steps, the expected and actual text, and the screenshot paths.

## 7. Options

```
uitest --project <dir> [--script <file>] [--width <px>] [--height <px>] [--timeout <s>] [--workspace <dir>]
```

| Option                 | Default               | Description                                         |
| ---------------------- | --------------------- | --------------------------------------------------- |
| `--project`            | current folder        | App folder (the one with `CMakeLists.txt`)          |
| `--script`             | every `uitests/*.txt` | One script, relative to the app folder              |
| `--width` / `--height` | 1280 / 720            | Window size; set it when the layout depends on size |
| `--timeout`            | 60                    | Most seconds to wait for one script                 |
| `--workspace`          | `~/dali-workspace`    | Workspace that holds `dali-env`                     |

## 8. How it works

```mermaid
sequenceDiagram
  participant R as uitest (runner)
  participant A as App (build-uitest)
  participant H as dali-uitest.h hook
  R->>A: build with -DDALI_UITEST=ON, then start<br/>DALI_UITEST_SCRIPT=script
  A->>H: DALI_UITEST_ENABLE(application)
  loop one step every 0.2 s
    H->>A: find the view by automation ID
    H->>A: touch through EventFeeder / read the Label text
    H-->>R: UITEST ok|FAIL step N (stdout → log)
  end
  H-->>R: UITEST RESULT PASS|FAIL
  H->>A: quit the app
  R->>R: read the log → result JSON
```

- The hook's worker thread wakes the main thread every 0.2 seconds (`EventThreadCallback`) to run
  one step, because `Dali::Timer` never fires on macOS.
- Touches go through the same path as real input (`EventFeeder`), so a view covering a button
  stops the click, as it would for a user.

## 9. Limits

- Steps are `click`, `expect` (`Label` text) and `wait` only. Key input, scrolling, dragging and
  long presses are not supported yet.
- Only the app's first window is used.
- Verified on macOS (Apple Silicon). Ubuntu and Windows use the same common APIs but were not run.
- `uitest` writes `src/dali-uitest.h` **only when it is missing**. To get a newer hook after a
  plugin update, delete that file and run `uitest` again.
- Touching the window while a test runs can change the result.

## 10. Related documents

- [DALi desktop development guide](dali-desktop-guide.en.md) — setup, running, unit tests, debugging
- [DALi3 API lookup guide](dali-desktop-api-guide.en.md) — check a DALi3 API before writing code
- [DALi desktop nightly CI and pinned commits](dali-desktop-nightly-ci.en.md) — the daily run that
  UI-tests a sample app with the newest DALi on Xvfb
- Skill definition: [common/skills/tizen-dali-desktop/SKILL.md](../../common/skills/tizen-dali-desktop/SKILL.md)
