# DALi Layers and the Tizen API

English | [한국어](dali-desktop-architecture.md)

This document explains how the three DALi3 repositories (dali-core, dali-adaptor, dali-ui) are layered
and where the Tizen API is used among them. It also covers how much of the Tizen API you need to
know when you write a DALi app. For installing and running, see the
[DALi desktop development guide](dali-desktop-guide.en.md).

## 1. The three layers

DALi is built in three layers. Each layer uses only the layers below it; a lower layer knows
nothing about the layers above.

```
┌──────────────────────────────┐
│  App (e.g. CounterApp)        │
├──────────────────────────────┤
│  dali-ui      UI controls      │  View, Label, TextButton, layouts
├──────────────────────────────┤
│  dali-adaptor platform layer   │  Application, Window, Timer, input, GL/EGL
├──────────────────────────────┤
│  dali-core    engine           │  Actor, scene graph, Animation, rendering
└──────────────────────────────┘
        ↓ OS: macOS / Linux / Windows / Tizen
```

### 1.1 dali-core (engine)

- Handles the scene graph (the Actor tree), properties, Animation, Constraint, Renderer and touch
  hit-testing.
- Does not touch windows, the OS or GPU APIs directly. It only defines the interfaces it needs
  (the Integration API); the adaptor supplies their implementations.
- Runs on an event thread and an Update/Render thread.

### 1.2 dali-adaptor (platform layer)

- Implements the interfaces core defines, once per platform: windows, the graphics context
  (GL/EGL or Vulkan), the main loop, input events, Timer, image decoding, and font/text shaping.
- `Application` and `Window`, which apps use, live here.
- The problem that `Dali::Timer` never fires on macOS comes from this layer's Mac implementation
  (`TimerMac`).

### 1.3 dali-ui (UI controls)

- A UI control library built on core and the adaptor. It corresponds to DALi2's dali-toolkit.
- Provides `View`, `Label`, buttons and layouts (`SetRequestedWidth`, `LayoutMode`).
- The layout decides position and size, so `View::SetPosition`/`SetSize` are deleted.

### 1.4 Where each layer shows up in the counter app

Taking an app made with `create --template counter` as the example:

- `Application` and the main loop come from the adaptor.
- The `Label` that shows the number and the `InteractiveView`s used as buttons come from ui.
- `Vector4` color values, the Actor tree and drawing the screen are handled by core.

The build follows the same order: core → adaptor → ui. `setup` builds them in this order when it
creates `dali-env`.

## 2. Where the Tizen API is used

The Tizen API is used **only in dali-adaptor**. Core and ui never call the Tizen API directly.

```
App ──────────────── (an app may call the Tizen C API directly if it wants)
dali-ui ─────────── no Tizen API
dali-adaptor
 ├ common/            shared code
 ├ macos/ ubuntu/ windows/ android/   ← desktop builds use these
 └ tizen/ tizen-wayland/              ← Tizen builds use these, which call the Tizen API
dali-core ───────────── no Tizen API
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
unchanged on macOS and on Tizen. Only the implementation under the adaptor changes.

`package` does not convert the desktop binary. It recompiles the same sources with GBS against the
DALi3 in the Tizen snapshot repositories and builds an RPM. So in principle the RPM runs on a Tizen
device that has DALi3. The desktop binary itself does not run on Tizen. The Tizen 10.0 emulator has
only DALi2, so the RPM does not run there.

An app may also call the Tizen C API directly (for example `dlog`, `app_control`, `system_info`).
But such an app builds only for Tizen, so it cannot run on the macOS desktop.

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
- Putting such code straight into the app breaks the macOS build. Keep Tizen-only code behind a
  small interface: use a fake implementation on macOS and put the real one in the Tizen build only.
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
