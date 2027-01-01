# DALi Layers and the Tizen API

English | [한국어](dali-desktop-architecture.md)

This document explains how the three DALi3 repositories (dali-core, dali-adaptor, dali-ui) are layered
and where the Tizen API is used among them. It also covers how much of the Tizen API you need to
know when you write a DALi app. For installing and running, see the
[DALi desktop development guide](dali-desktop-guide.en.md).

## 1. The three layers

DALi3 is made of three repositories: dali-core, dali-adaptor and dali-ui. There are two ways to
look at how they relate. One is code dependency (which repository uses which). The other is runtime
flow (the order calls pass through when the screen is drawn). The two give different orders, so
they are shown separately.

### 1.1 Code dependency

An arrow `A → B` means "A uses B (includes and links it)".

```
dali-ui ─────────→ dali-adaptor ───→ OS (windows, input, GL/EGL or Vulkan)
   │                    │
   └───→ dali-core ←────┘
```

- dali-core knows neither the adaptor nor ui, and never calls the OS directly.
- dali-adaptor uses core. The adaptor is the only layer that calls the OS directly.
- dali-ui uses both core and the adaptor. Apps also use all three (see 1.6).
- That is why the build order is core → adaptor → ui.

Core is at the bottom, but it does not sit on the OS. The layer that reaches the OS is the adaptor.

### 1.2 Runtime flow (one frame)

```
[Event thread]
  OS input → dali-adaptor → dali-core (hit-test; keys go to the Scene) → dali-ui → app callback
  app/ui change Actor properties → recorded in the dali-core scene tree

[Update/Render thread, run by dali-adaptor]
  dali-adaptor ── calls Update()/Render() ──→ dali-core
  dali-core ── calls the Graphics API ──→ dali-adaptor's implementation (GLES or Vulkan) ──→ OS/GPU
```

- For drawing alone, the order is ui → core → adaptor → OS. Core works out what to draw; the
  adaptor's implementation makes the actual GPU calls. Input goes the other way: OS → adaptor →
  core → ui.
- The adaptor starts each frame. Its Update/Render thread (`CombinedUpdateRenderController`) calls
  core's `Update()` and `Render()`.
- Core only defines the graphics interface (`dali/graphics-api/`). Its implementation is in the
  adaptor's `dali/internal/graphics/gles-impl/` (`vulkan-impl/` for Vulkan). That is how core draws
  through adaptor code without knowing the adaptor.

### 1.3 dali-core (engine)

The engine that works out what to draw and how. It never touches windows, the OS or GPU APIs, so
the same code runs on every platform.

- **Scene graph**: manages the `Actor` tree and each Actor's properties, such as position, size,
  color and opacity.
- **Animation**: `Animation` and `Constraint` change property values over time or to follow other
  values.
- **Event handling**: hit-tests the touch and wheel input passed in by the adaptor to find the Actor
  it lands on, and delivers it there. Key input is not hit-tested: it goes to the `Scene` key
  signals, and ui's focus management decides which view gets it. Core also recognizes gestures
  such as tap, pan and pinch and reports them as signals.
- **Render preparation**: `Renderer`, `Shader`, `Texture` and `RenderTask` decide what to draw, and
  core builds the draw commands for each frame. It never calls the GPU itself.
- **Two threads**: app code runs on the event thread. Values changed there are sent as messages to
  the Update/Render thread. The Update step computes animations and property values; the Render
  step builds the draw commands.
- **Contract with the adaptor**: core only defines the platform features it needs as interfaces
  (graphics in `dali/graphics-api/`, the rest in `dali/integration-api/`). The adaptor passes the
  implementations (`Graphics::Controller`, `PlatformAbstraction`, `RenderController`) when it
  creates `Integration::Core`.

### 1.4 dali-adaptor (platform layer)

The layer that connects core to the real OS. Each feature has a separate implementation per
platform (`dali/internal/<feature>/<platform>/`), and the build picks one of them.

- **App lifecycle and main loop**: `Application` handles app start, pause, resume and terminate,
  and runs the event loop. `Timer` also runs on this main loop.
- **Windows**: `Window` creates the OS window and handles its size, orientation and focus. Each
  window is tied to one core `Scene`.
- **Input delivery**: turns OS mouse, touch, key and IME events into DALi events and passes them to
  core.
- **Graphics**: implements core's graphics interface with GLES (`gles-impl`) or Vulkan
  (`vulkan-impl`), and owns the graphics context, such as EGL, and the output to the screen.
- **Frame driving**: runs the Update/Render thread (`CombinedUpdateRenderController`), which calls
  core's `Update()` and `Render()` every frame.
- **Resources and system features**: image decoding, fonts and text shaping (`FontClient`,
  `Shaping`), clipboard, drag and drop, screen capture (`Capture`), accessibility, sensors, and
  system settings such as language and font.
- The problem that `Dali::Timer` never fires on macOS comes from this layer's Mac implementation
  (`TimerMac`).

### 1.5 dali-ui (UI controls)

The UI library apps use directly to build the screen. It corresponds to DALi2's dali-toolkit. It
is split into three libraries.

- **dali-ui-foundation**: the base of the UI. It provides `View`, the base class of every UI
  element; basic views (`Label`, `ImageView`, `InteractiveView`, `ScrollView`); layouts
  (`FlexLayout`, `GridLayout`, `StackLayout`, `AbsoluteLayout`); focus management; styles; and
  visual effects.
- **dali-ui-components**: ready-made controls built on foundation: `TextButton`, `IconButton`,
  `CheckBox`, `Switch`, `ProgressBar`, `Dialog`, `Toast`, `Navigator`, charts and a Markdown view.
- **dali-ui-scene3d**: 3D views for models and cameras: `SceneView`, `Model3D` and `Camera3D`.
- `View` derives from core's `CustomActor`. So a screen built with ui ends up as core's Actor tree,
  and core does the drawing and hit-testing.
- The layout decides position and size, so `View::SetPosition`/`SetSize` are deleted.

### 1.6 Where each layer shows up in the counter app

Taking an app made with `create --template counter` as the example:

- `Application` and the main loop come from the adaptor.
- The `Label` that shows the number and the `InteractiveView`s used as buttons come from ui.
- `Vector4` color values, the Actor tree and drawing the screen are handled by core.

`setup` builds the three repositories in the build order from 1.1 (core → adaptor → ui) when it
creates `dali-env`.

## 2. Where the Tizen API is used

Within DALi, **only dali-adaptor** uses the Tizen API. Core and ui never call the Tizen API directly.

```
App ──────────────── (an app may call the Tizen C API directly if it wants)
dali-ui ─────────── no Tizen API
dali-core ───────── no Tizen API
dali-adaptor
 ├ common/            shared code
 ├ macos/ ubuntu/ windows/ android/   ← desktop builds use these
 └ tizen/ tizen-wayland/              ← Tizen builds use these, which call the Tizen API
─────────────────── below this line is the Tizen OS, not DALi
Tizen platform libraries
 ├ public Tizen C API   libdlog.so, libcapi-*.so, ...    ← called by apps and the adaptor
 └ platform-internal    app-core-ui-cpp, mm-sound, ...   ← called by platform code such as the adaptor
```

In the adaptor sources (`dali/internal/<feature>/<platform>/`), each feature has a separate
implementation per platform. The build picks one of them depending on the target platform. The
Tizen implementations in dali-adaptor are listed below (as of `master`, December 2026). Only `plugins/feedback` lives outside `dali/internal/`.

| Feature folder                                                     | What it does                                                | Tizen libraries it uses (from the `build/tizen` build files) |
| ------------------------------------------------------------------ | ----------------------------------------------------------- | ------------------------------------------------------------ |
| `adaptor/tizen`, `app-entity/tizen`                                | App lifecycle (create/pause/resume/terminate), main loop    | `app-core-ui-cpp`, `app-core-tcore-cpp`, `appcore-common`    |
| `window-system/tizen`                                              | Window management (Wayland)                                 | `ecore-wl2`, `tizen-core-wl`, `tizen-extension-client`       |
| `input/tizen-wayland`                                              | Touch, key and IME input                                    | Wayland family                                               |
| `clipboard/tizen-wayland`, `drag-and-drop/tizen-wayland`           | Clipboard, drag and drop                                    | Wayland family                                               |
| `graphics/tizen`                                                   | GPU output and native buffers                               | EGL, Tizen buffers                                           |
| `accessibility/tizen`                                              | Screen reader (AT-SPI)                                      | —                                                            |
| `sensor/tizen`, `system/tizen`                                     | Sensors, system settings such as language and font, logging | `capi-system-sensor`, `capi-system-system-settings`, `dlog`  |
| `plugins/feedback`                                                 | Haptics and sound effects                                   | `feedback`, `mm-sound`                                       |
| `imaging/tizen`, `vector-animation/tizen`, `canvas-renderer/tizen` | Image decoding, Lottie animation, vector drawing            | —                                                            |
| `trace/tizen`                                                      | Performance tracing                                         | —                                                            |

Because of this structure, the same app code (`Application`, `Window`, `View` and so on) works
unchanged on the desktop and on Tizen. Only the implementation under the adaptor changes.

`package` does not convert the desktop binary. It recompiles the same sources with GBS against the
DALi3 in the Tizen snapshot repositories and builds an RPM. So in principle the RPM runs on a Tizen
device that has DALi3. The desktop binary itself does not run on Tizen. The Tizen 10.0 emulator has
only DALi2, so the RPM does not run there.

An app may also call the Tizen C API directly (for example `dlog`, `app_control`, `system_info`).
But such an app builds only for Tizen, so it cannot run on the desktop.

### 2.1 Where the Tizen C API lives

The Tizen C API is part of the Tizen OS, not of DALi. Devices and emulators have the actual libraries
(`.so`) installed, and an app loads them at run time. On a development PC they are in the Tizen SDK
rootstrap, the set of headers and libraries for building native apps with the SDK. For the Tizen 10.0
64-bit emulator the folder is:

```
<Tizen SDK>/platforms/tizen-10.0/tizen/rootstraps/tizen-10.0-emulator64.core/usr/
```

| Feature               | Header (`include/`)    | Library (`lib64/`)             |
| --------------------- | ---------------------- | ------------------------------ |
| Logging               | `dlog/dlog.h`          | `libdlog.so`                   |
| Launching another app | `appfw/app_control.h`  | `libcapi-appfw-app-control.so` |
| Device information    | `system/system_info.h` | `libcapi-system-info.so`       |

The `.so` files in the rootstrap are **for linking an app only**. The libraries that run are on the
device or emulator. If you use `libdlog.so` from the Tizen 10.0 rootstrap on Ubuntu, the app links,
but it stops while loading the library, because the names of the external functions are erased in the
file. So even with the rootstrap, an app that uses the Tizen C API cannot run on the desktop.

The rootstrap does not contain DALi3. For a DALi app, use it to look up headers. The RPM of a DALi app
is built not with the rootstrap but with the DALi3 and the Tizen C API installed in the GBS build
environment (buildroot); see 2.3.

### 2.2 Calls from the adaptor and calls from an app

Both call libraries of the same Tizen OS. They differ in purpose and in what they can use.

|             | Called by dali-adaptor                                                                   | Called directly by an app                                                             |
| ----------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Purpose     | To run DALi on Tizen (windows, input, app lifecycle, sensors)                            | To use features DALi lacks (launching another app, device information, notifications) |
| Range       | Public C API and platform-internal libraries                                             | Usually the public C API only                                                         |
| In app code | Hidden behind `Window` and `Application`                                                 | You write calls such as `app_control_*()` yourself                                    |
| Desktop     | Replaced by that platform's implementation (for example `macos/`), so it works unchanged | Does not build                                                                        |

The Tizen 10.0 SDK rootstrap shows the difference in range:

- **Included (apps can use them too)**: `dlog`, `capi-system-sensor`, `capi-system-system-settings`,
  `feedback`, `ecore-wl2`
- **Not included (for platform code)**: `app-core-ui-cpp`, `app-core-tcore-cpp`,
  `tizen-extension-client`, `mm-sound`

Example call paths:

```
Show a window       app → DALi Window → dali-adaptor → ecore-wl2, ... → Tizen
Launch another app  app → app_control → Tizen            (does not go through DALi)
Logging             app → dlog, adaptor → dlog           (each calls the same API)
```

Use the DALi API for features DALi has, and call the Tizen C API directly only for those it lacks.

### 2.3 Using the DALi API and the Tizen C API in one app

One source file may include both, and one app may link both. The Tizen C API has no desktop
version (macOS, Ubuntu or Windows), though, so that code must be compiled only in the Tizen build. The
example below logs with `dlog` on Tizen and with `printf` on the desktop. `USE_TIZEN_API` is a name
chosen for this example, not a macro that Tizen provides, and `MyApp` is the app target name.

App code:

```cpp
#include <dali-ui-foundation/dali-ui-foundation.h>
#include <cstdio>

#ifdef USE_TIZEN_API
#include <dlog.h>
#endif

void LogClick()
{
#ifdef USE_TIZEN_API
  dlog_print(DLOG_INFO, "MYAPP", "clicked"); // Tizen
#else
  std::printf("clicked\n"); // desktop
#endif
}
```

`CMakeLists.txt` (add after `add_executable`):

```cmake
option(USE_TIZEN_API "Use the Tizen C API" OFF)
if(USE_TIZEN_API)
  find_package(PkgConfig REQUIRED)
  pkg_check_modules(TIZEN REQUIRED IMPORTED_TARGET dlog)
  target_link_libraries(MyApp PRIVATE PkgConfig::TIZEN)
  target_compile_definitions(MyApp PRIVATE USE_TIZEN_API)
endif()
```

`packaging/MyApp.spec` (add the `BuildRequires` line, and add `-DUSE_TIZEN_API=ON` to the existing
`cmake -S` line):

```spec
BuildRequires: pkgconfig(dlog)

cmake -S . -B build-rpm -DUSE_TIZEN_API=ON -DCMAKE_BUILD_TYPE=Release -DDALI_UITEST=OFF -DCMAKE_SKIP_BUILD_RPATH=ON
```

`package` creates this spec file only when it is missing and never overwrites it, so your changes
stay. For another API, replace `dlog` in the CMake and spec files with that API's pkg-config name
(for example `capi-appfw-app-control`), or add the name next to it.

The build compiles only the app sources. DALi and the Tizen C API are prebuilt libraries: the app
checks the function signatures in their headers and then links to them. If you turn `USE_TIZEN_API` on
for the desktop, the build stops at these steps:

| Step                                     | macOS                                       | Ubuntu                                    |
| ---------------------------------------- | ------------------------------------------- | ----------------------------------------- |
| CMake configure                          | Fails: no pkg-config file for `dlog`        | Fails: no pkg-config file for `dlog`      |
| Compile (SDK header paths given by hand) | Fails: Linux-only error numbers are missing | Works                                     |
| Link (rootstrap `.so` given by hand)     | Not possible: the file is for Linux         | Works, with linker warnings               |
| Run                                      | Not possible                                | Fails while loading the library (see 2.1) |

GBS does not use Ubuntu's libraries even when it runs on Ubuntu. It installs the Tizen packages listed
in `BuildRequires` into a separate Tizen build environment (buildroot) and builds there. So turn
`USE_TIZEN_API` on only for the GBS build.

Points to watch:

- **Do not mix APIs that do the same job.** DALi's `Application` and `Window` manage the app
  lifecycle, the main loop and the window. Do not also call Tizen functions such as `ui_app_main()`.
- **Change the UI only on the main thread.** If a Tizen callback runs on another thread, use
  `Dali::EventThreadCallback`. Create the object on the main thread in advance, and call only
  `Trigger()` from the Tizen callback. Change views such as `Label` in the function it calls on the
  main thread.
- **Some APIs need a privilege.** For example, launching another app with
  `app_control_send_launch_request()` needs `http://tizen.org/privilege/appmanager.launch`.
  The RPM that `package` creates contains only the app binary and declares no privileges. Using such
  an API needs extra packaging work, which this document does not cover.
- **Split the files when the Tizen code grows.** Moving it behind an interface, as in 3.2, reads
  better than `#ifdef` in many places.

## 3. Do app developers need to read the Tizen API?

Mostly no. It depends on the features you build.

### 3.1 When you do not need it (most UI apps)

- Screens, buttons, layouts, animation, touch handling, and app start and stop are all covered by
  the DALi API (`Application`, `Window`, `View`, `Label`, `Animation`). There is no need for the
  Tizen API.
- Build and test on the desktop, then use `package` to make an RPM for Tizen.

### 3.2 When you need it (device features DALi does not have)

- Logging (`dlog`), launching other apps (`app_control`), device information (`system_info`),
  network state, notifications, storage paths and privileges must be called through the Tizen C API
  directly.
- Putting such code straight into the app breaks the desktop build. Keep Tizen-only code behind a
  small interface: use a fake implementation on the desktop and put the real one in the Tizen build only.
  This is the same approach the counter template uses when it moves the logic into
  `counter_model.h`.

### 3.3 When it helps to know it

- Sometimes an app works on the desktop but fails only on a Tizen device. Problems with window size,
  input, fonts or the lifecycle usually come from the adaptor's Tizen implementation. In that case,
  read the code in dali-adaptor's `tizen/` folders rather than the Tizen API.

In short: for screen development, the DALi API is all you need. Look up the Tizen API only for the
part that matches a device feature you need.

## 4. Related documents

- [DALi desktop development guide](dali-desktop-guide.en.md)
- [DALi3 API lookup guide](dali-desktop-api-guide.en.md)
- [DALi desktop app UI test guide](dali-desktop-uitest-guide.en.md)
- [DALi desktop nightly CI and pinned commits](dali-desktop-nightly-ci.en.md) — how the pinned
  dali-core, dali-adaptor and dali-ui commits are tested and updated
