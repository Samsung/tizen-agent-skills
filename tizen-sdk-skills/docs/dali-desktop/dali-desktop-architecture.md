# DALi 계층 구조와 Tizen API

[English](dali-desktop-architecture.en.md) | 한국어

이 문서는 DALi3의 세 저장소(dali-core, dali-adaptor, dali-ui)가 어떻게 쌓여 있는지, 그리고 Tizen API가
그중 어디에서 쓰이는지 설명합니다. DALi 앱을 만들 때 Tizen API를 얼마나 알아야 하는지도 정리합니다.
설치와 실행은 [DALi 데스크톱 개발 가이드](dali-desktop-guide.md)를 보세요.

## 1. 세 계층

DALi3는 dali-core, dali-adaptor, dali-ui 세 저장소로 이뤄집니다. 세 저장소의 관계는 두 가지로 볼 수
있습니다. 하나는 코드 의존 관계(누가 누구를 가져다 쓰는가)이고, 다른 하나는 실행 흐름(화면을 그릴 때
호출이 어떤 순서로 지나가는가)입니다. 두 그림의 순서가 다르므로 나눠서 봅니다.

### 1.1 코드 의존 관계

화살표 `A → B`는 "A가 B를 가져다 쓴다(include하고 링크한다)"는 뜻입니다.

```
dali-ui ─────────→ dali-adaptor ───→ OS (창, 입력, GL/EGL 또는 Vulkan)
   │                    │
   └───→ dali-core ←────┘
```

- dali-core는 adaptor도 ui도 모르고, OS도 직접 부르지 않습니다.
- dali-adaptor는 core를 씁니다. OS를 직접 부르는 것은 adaptor뿐입니다.
- dali-ui는 core와 adaptor를 모두 씁니다. 앱도 세 저장소를 모두 씁니다(1.6 참고).
- 그래서 빌드 순서는 core → adaptor → ui입니다.

core가 맨 아래에 있지만 OS 바로 위에 있는 것은 아닙니다. OS에 닿는 층은 adaptor입니다.

### 1.2 실행 흐름 (한 프레임)

```
[이벤트 스레드]
  OS 입력 → dali-adaptor → dali-core (터치 판정, 키는 Scene으로) → dali-ui → 앱 콜백
  앱·ui가 Actor 속성을 바꿈 → dali-core 장면 트리에 기록

[Update/Render 스레드, dali-adaptor가 돌림]
  dali-adaptor ── Update()·Render() 호출 ──→ dali-core
  dali-core ── Graphics API 호출 ──→ dali-adaptor의 구현 (GLES 또는 Vulkan) ──→ OS·GPU
```

- 그리기만 보면 ui → core → adaptor → OS 순서입니다. core는 무엇을 그릴지 계산하고, 실제 GPU
  호출은 adaptor의 구현이 합니다. 입력은 반대로 OS → adaptor → core → ui로 올라옵니다.
- 프레임을 시작하는 쪽은 adaptor입니다. adaptor의 Update/Render 스레드
  (`CombinedUpdateRenderController`)가 core의 `Update()`와 `Render()`를 부릅니다.
- core는 그래픽 인터페이스(`dali/graphics-api/`)만 정해 둡니다. 그 구현은 adaptor의
  `dali/internal/graphics/gles-impl/`(Vulkan은 `vulkan-impl/`)에 있습니다. 그래서 core는 adaptor를
  몰라도 adaptor 코드를 거쳐 그릴 수 있습니다.

### 1.3 dali-core (엔진)

무엇을 어떻게 그릴지 계산하는 엔진입니다. 창, OS, GPU를 직접 다루지 않으므로 모든 플랫폼에서 같은
코드가 돕니다.

- **장면 그래프**: `Actor` 트리와 각 Actor의 위치, 크기, 색, 투명도 같은 속성을 관리합니다.
- **애니메이션**: `Animation`과 `Constraint`로 속성 값을 시간에 따라, 또는 다른 값에 맞춰 바꿉니다.
- **이벤트 처리**: adaptor가 넘겨준 터치와 휠 입력은 어느 Actor에 닿았는지 판정해(hit-test) 그 Actor에
  보냅니다. 키 입력은 판정하지 않고 `Scene`의 키 시그널로 보내며, 어느 뷰가 받을지는 ui의 포커스 관리가
  정합니다. 탭, 팬, 핀치 같은 제스처도 인식해 신호로 알립니다.
- **렌더링 준비**: `Renderer`, `Shader`, `Texture`, `RenderTask`로 무엇을 그릴지 정하고, 프레임마다
  그리기 명령을 만듭니다. GPU를 직접 부르지는 않습니다.
- **두 스레드**: 앱 코드는 이벤트 스레드에서 돕니다. 여기서 바뀐 값은 메시지로 Update/Render 스레드에
  넘어갑니다. Update 단계가 애니메이션과 속성 값을 계산하고, Render 단계가 그리기 명령을 만듭니다.
- **adaptor와의 약속**: 필요한 플랫폼 기능은 인터페이스로만 정해 둡니다(그래픽은 `dali/graphics-api/`,
  나머지는 `dali/integration-api/`). adaptor가 `Integration::Core`를 만들 때 그 구현
  (`Graphics::Controller`, `PlatformAbstraction`, `RenderController`)을 넘겨 줍니다.

### 1.4 dali-adaptor (플랫폼 연결)

core를 실제 OS에 연결하는 층입니다. 기능마다 플랫폼별 구현이 따로 있고(`dali/internal/<기능>/<플랫폼>/`),
빌드할 때 그중 하나가 들어갑니다.

- **앱 생명주기와 메인 루프**: `Application`이 앱의 시작, 일시 정지, 재개, 종료와 이벤트 루프를
  맡습니다. `Timer`도 이 메인 루프 위에서 돕니다.
- **창**: `Window`가 OS 창을 만들고 크기, 방향, 포커스를 다룹니다. 창 하나가 core의 `Scene` 하나에
  연결됩니다.
- **입력 전달**: OS의 마우스, 터치, 키, IME 이벤트를 DALi 이벤트로 바꿔 core에 넘깁니다.
- **그래픽**: core의 그래픽 인터페이스를 GLES(`gles-impl`) 또는 Vulkan(`vulkan-impl`)으로 구현하고,
  EGL 같은 그래픽 컨텍스트와 화면 출력을 맡습니다.
- **프레임 구동**: Update/Render 스레드(`CombinedUpdateRenderController`)를 돌리며 프레임마다 core의
  `Update()`와 `Render()`를 부릅니다.
- **리소스와 시스템 기능**: 이미지 디코딩, 폰트와 텍스트 셰이핑(`FontClient`, `Shaping`), 클립보드,
  드래그 앤 드롭, 화면 캡처(`Capture`), 접근성, 센서, 언어·폰트 같은 시스템 설정을 제공합니다.
- 맥에서 `Dali::Timer`가 동작하지 않는 문제도 이 층의 Mac 구현(`TimerMac`)에서 생깁니다.

### 1.5 dali-ui (UI 부품)

앱이 화면을 만들 때 직접 쓰는 UI 라이브러리입니다. DALi2의 dali-toolkit에 해당합니다. 세 라이브러리로
나뉩니다.

- **dali-ui-foundation**: UI의 기본 틀입니다. 모든 UI 요소의 기본 클래스인 `View`, 기본 뷰(`Label`,
  `ImageView`, `InteractiveView`, `ScrollView`), 레이아웃(`FlexLayout`, `GridLayout`, `StackLayout`,
  `AbsoluteLayout`), 포커스 관리, 스타일, 시각 효과를 제공합니다.
- **dali-ui-components**: foundation 위에 만든 완성형 컨트롤입니다. `TextButton`, `IconButton`,
  `CheckBox`, `Switch`, `ProgressBar`, `Dialog`, `Toast`, `Navigator`, 차트, Markdown 뷰가 있습니다.
- **dali-ui-scene3d**: 3D 모델과 카메라를 보여 주는 `SceneView`, `Model3D`, `Camera3D`입니다.
- `View`는 core의 `CustomActor`를 상속합니다. 그래서 ui로 만든 화면은 결국 core의 Actor 트리가 되고,
  그리기와 이벤트 판정은 core가 합니다.
- 위치와 크기는 레이아웃이 정하기 때문에 `View::SetPosition`/`SetSize`는 막혀 있습니다.

### 1.6 카운터 앱에서 각 층이 쓰이는 곳

`create --template counter`로 만든 앱을 예로 들면 다음과 같습니다.

- `Application`과 메인 루프는 adaptor에서 옵니다.
- 숫자를 보여 주는 `Label`과 버튼으로 쓰는 `InteractiveView`는 ui에서 옵니다.
- `Vector4` 색상 값과 Actor 트리, 화면 그리기는 core가 맡습니다.

`setup`은 `dali-env`를 만들 때 1.1의 빌드 순서(core → adaptor → ui)대로 세 저장소를 빌드합니다.

## 2. Tizen API가 쓰이는 곳

Tizen API는 **dali-adaptor에서만** 씁니다. core와 ui는 Tizen API를 직접 부르지 않습니다.

```
앱 ──────────────── (원하면 앱이 Tizen C API를 직접 써도 됨)
dali-ui ─────────── Tizen API 없음
dali-core ───────── Tizen API 없음
dali-adaptor
 ├ common/            공통 코드
 ├ macos/ ubuntu/ windows/ android/   ← 데스크톱 빌드는 이쪽
 └ tizen/ tizen-wayland/              ← Tizen 빌드에서 이쪽이 Tizen API를 부름
```

adaptor 소스(`dali/internal/<기능>/<플랫폼>/`)를 보면, 같은 기능을 플랫폼마다 따로 구현해 두었습니다.
빌드할 때 어느 플랫폼으로 빌드하느냐에 따라 그중 하나가 들어갑니다. dali-adaptor의 Tizen 구현은
다음과 같습니다(2026년 12월 `master` 기준). `plugins/feedback`만 `dali/internal/` 밖에 있습니다.

| 기능 폴더                                                          | 하는 일                                               | 쓰는 Tizen 라이브러리 (`build/tizen` 빌드 설정 기준)        |
| ------------------------------------------------------------------ | ----------------------------------------------------- | ----------------------------------------------------------- |
| `adaptor/tizen`, `app-entity/tizen`                                | 앱 생명주기(create/pause/resume/terminate), 메인 루프 | `app-core-ui-cpp`, `app-core-tcore-cpp`, `appcore-common`   |
| `window-system/tizen`                                              | 창 관리 (Wayland)                                     | `ecore-wl2`, `tizen-core-wl`, `tizen-extension-client`      |
| `input/tizen-wayland`                                              | 터치, 키, IME 입력                                    | Wayland 계열                                                |
| `clipboard/tizen-wayland`, `drag-and-drop/tizen-wayland`           | 클립보드, 드래그 앤 드롭                              | Wayland 계열                                                |
| `graphics/tizen`                                                   | GPU 출력과 네이티브 버퍼                              | EGL, Tizen 버퍼                                             |
| `accessibility/tizen`                                              | 스크린리더(AT-SPI)                                    | —                                                           |
| `sensor/tizen`, `system/tizen`                                     | 센서, 언어·폰트 같은 시스템 설정, 로그                | `capi-system-sensor`, `capi-system-system-settings`, `dlog` |
| `plugins/feedback`                                                 | 진동, 효과음                                          | `feedback`, `mm-sound`                                      |
| `imaging/tizen`, `vector-animation/tizen`, `canvas-renderer/tizen` | 이미지 디코딩, Lottie 애니메이션, 벡터 그리기         | —                                                           |
| `trace/tizen`                                                      | 성능 추적                                             | —                                                           |

이 구조 덕분에 같은 앱 코드(`Application`, `Window`, `View` 등)를 맥에서도 Tizen에서도 그대로 쓸 수
있습니다. 바뀌는 것은 adaptor 아래쪽 구현뿐입니다.

`package`는 데스크톱 바이너리를 변환하지 않습니다. 같은 소스를 GBS로 Tizen snapshot 저장소의 DALi3에
맞춰 다시 컴파일해 RPM을 만듭니다. 그래서 원리상 DALi3가 있는 Tizen 기기에서 돕니다. 데스크톱 바이너리
자체는 Tizen에서 실행되지 않습니다. Tizen 10.0 에뮬레이터에는 DALi2만 있으므로 이 RPM이 돌지 않습니다.

앱 코드에서 Tizen C API(예: `dlog`, `app_control`, `system_info`)를 직접 부를 수도 있습니다. 하지만
그렇게 하면 그 앱은 Tizen에서만 빌드되므로 맥 데스크톱에서는 실행할 수 없습니다.

## 3. 앱 개발자가 Tizen API를 봐야 할까

대부분은 안 봐도 됩니다. 다만 어떤 기능을 만드느냐에 따라 달라집니다.

### 3.1 안 봐도 되는 경우 (대부분의 UI 앱)

- 화면, 버튼, 레이아웃, 애니메이션, 터치 처리, 앱 시작과 종료는 모두 DALi API(`Application`,
  `Window`, `View`, `Label`, `Animation`)로 해결됩니다. Tizen API를 쓸 일이 없습니다.
- 데스크톱에서 만들고 테스트한 뒤 `package`로 Tizen용 RPM을 만들면 됩니다.

### 3.2 봐야 하는 경우 (DALi에 없는 기기 기능)

- 로그(`dlog`), 다른 앱 실행(`app_control`), 기기 정보(`system_info`), 네트워크 상태, 알림, 저장소
  경로, 권한 같은 기능은 Tizen C API로 직접 불러야 합니다.
- 이런 코드를 앱에 그대로 넣으면 맥에서는 빌드가 안 됩니다. 그래서 Tizen 전용 코드는 작은 인터페이스
  뒤로 분리해 두는 것이 좋습니다. 맥에서는 가짜 구현을 쓰고, Tizen 빌드에서만 실제 구현을 넣는
  방식입니다. counter 템플릿이 로직을 `counter_model.h`로 분리해 둔 것과 같은 방식입니다.

### 3.3 알아 두면 좋은 경우

- 데스크톱에서는 잘 되는데 Tizen 기기에서만 문제가 생길 때가 있습니다. 창 크기, 입력, 폰트, 생명주기
  같은 문제는 대개 adaptor의 Tizen 구현 쪽에서 생깁니다. 이때는 Tizen API가 아니라 dali-adaptor의
  `tizen/` 폴더 코드를 보면 됩니다.

정리하면, 화면 개발은 DALi API만 보면 됩니다. Tizen API는 기기 기능이 필요할 때 그 기능에 해당하는
부분만 찾아보면 됩니다.

## 4. 관련 문서

- [DALi 데스크톱 개발 가이드](dali-desktop-guide.md)
- [DALi3 API 찾기 가이드](dali-desktop-api-guide.md)
- [DALi 데스크톱 앱 UI 테스트 가이드](dali-desktop-uitest-guide.md)
