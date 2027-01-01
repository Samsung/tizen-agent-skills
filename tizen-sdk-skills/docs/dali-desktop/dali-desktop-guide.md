# DALi 데스크톱 개발 가이드

[English](dali-desktop-guide.en.md) | 한국어

`tizen-dali-desktop` 스킬은 개발자 PC(macOS, Ubuntu, Windows)에 DALi3 라이브러리를 빌드해 두고,
DALi C++ 앱을 **데스크톱 창에서 바로 만들고, 실행하고, 테스트하고, 디버깅**하게 해 줍니다. 개발하는
동안에는 에뮬레이터, 패키징, 서명이 필요 없습니다. 앱을 Tizen에 올릴 때가 되면 `package`가 같은
폴더로 Tizen RPM을 만듭니다.

이 문서는 무엇이 설치되는지, 얼마나 걸리는지, 무엇이 좋은지 설명하고, 앱 만들기, DALi3 API 찾기,
단위·UI 테스트, RPM 패키지, 디버깅까지 순서대로 따라갑니다.

| 호스트                | 상태                                         |
| --------------------- | -------------------------------------------- |
| macOS (Apple Silicon) | 검증됨                                       |
| macOS (Intel)         | 같은 경로(`x64-osx`)를 쓰지만 검증하지 않음  |
| Ubuntu                | **검증됨**                                   |
| Windows               | **검증됨** (`debug`의 lldb는 LLVM 설치 필요) |

## 1. 왜 데스크톱에서 개발하나

```mermaid
flowchart LR
  subgraph desktop["데스크톱 루프 (이 스킬)"]
    E1[코드 수정] --> R1[run<br/>빌드+창 표시 약 5초] --> E1
  end
  subgraph tizen["Tizen 루프 (에뮬레이터 또는 기기)"]
    E2[코드 수정] --> P2[package<br/>GBS로 RPM 빌드] --> I2[에뮬레이터나<br/>기기에 설치] --> L2[실행] --> E2
  end
```

| 장점                  | 내용                                                                                                                                                                                                                                         |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 빠른 수정–실행        | 코드를 고치고 `run`하면 빌드부터 창 표시까지 약 5초입니다(아래 측정값). 패키징, 설치, 에뮬레이터 부팅, 기기 연결이 없습니다.                                                                                                                 |
| 진짜 디버거           | 앱과 DALi 라이브러리가 모두 Debug로 빌드되어, 중단점에서 앱 코드뿐 아니라 DALi 내부(`dali-core`, `dali-ui`)까지 소스 줄로 따라 들어갈 수 있습니다.                                                                                           |
| 최신 DALi3            | dalihub의 DALi3(`dali-core`, `dali-adaptor`, `dali-ui`)를 씁니다. 기본은 runner에 고정된, 함께 빌드되는 것을 확인한 커밋이고, `--latest`를 주면 각 브랜치의 최신 커밋을 받습니다. SDK 에뮬레이터 이미지보다 새 API를 먼저 써 볼 수 있습니다. |
| Apple Silicon에서 RPM | Apple Silicon Mac에서도 GBS 환경(Colima 컨테이너)으로 같은 앱을 Tizen RPM으로 패키징합니다([4.7절](#47-tizen용-패키지-만들기-rpm)).                                                                                                          |
| UI 테스트             | DALi3의 이벤트 주입(`EventFeeder`)으로 실제 창의 View를 누르고 화면 글자를 확인합니다. macOS(Apple Silicon)에서 검증했습니다([4.6절](#46-ui-테스트)).                                                                                        |
| 정확한 DALi3 API      | `api`가 설치된 DALi 헤더에서 실제 시그니처를 찾아 주므로, 없는 API나 삭제된 API를 쓰는 오류를 미리 막습니다([4.4절](#44-앱-코드-작성-dali3-api-차이)).                                                                                       |
| 세 가지 사용 방식     | `api`를 뺀 모든 동작을 프롬프트(Claude Code 등), `tizen-sdk` CLI, VS Code 커맨드 팔레트에서 쓸 수 있습니다. `api`는 프롬프트와 CLI에서 씁니다.                                                                                               |

한계도 있습니다. 데스크톱 바이너리는 Tizen에서 실행되지 않습니다. Tizen에서는 `package`([4.7절](#47-tizen용-패키지-만들기-rpm))로 만든
RPM을 DALi3가 있는 기기나 에뮬레이터에 설치하세요(Tizen 10.0 에뮬레이터에는 DALi2만 있습니다). DALi2만
있는 대상이라면 Platform 프로젝트(`dali-demo`)를 GBS로 빌드하는 방법이 있지만, UI 코드를 `dali2-toolkit`에
맞춰 고쳐야 합니다([GBS 빌드](../platform-gbs-build.md)). C# NUI 앱은 다루지 않습니다.

## 2. 무엇이 설치되나

모든 것은 작업 폴더 `~/dali-workspace`(`--workspace`로 변경 가능) 아래에 들어갑니다. 시스템
폴더에 쓰는 것은 macOS의 Homebrew 패키지뿐입니다.

### macOS

| 구성 요소           | 내용                                                                                                                                                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Homebrew 패키지     | `autoconf`, `automake`, `autoconf-archive`, `libtool`, `gettext`, `pkg-config`, `cmake`, `ninja`, `efl`, `jpeg-turbo` — 이미 있는 것은 건너뜀. `dali-adaptor`의 macOS 빌드가 EFL(ecore)을 씁니다.                         |
| vcpkg               | `~/dali-workspace/vcpkg`에 클론·부트스트랩. Apple Silicon은 `arm64-osx`, Intel은 `x64-osx`                                                                                                                                |
| vcpkg 패키지 (21개) | `angle`, `bzip2`, `cairo`, `curl`, `expat`, `fontconfig`, `freetype`, `fribidi`, `gettext`, `giflib`, `glib`, `harfbuzz`, `libexif`, `libffi`, `libiconv`, `libjpeg-turbo`, `libpng`, `libwebp`, `pcre`, `pixman`, `zlib` |
| DALi 소스           | `dali-core`, `dali-adaptor`, `dali-ui`를 dalihub에서 받음. 기본은 runner에 고정된, 함께 빌드되는 것을 확인한 커밋만 받고(`--depth 1`), `--latest`를 주면 각 브랜치의 최신 커밋을 받음                                     |
| DALi 빌드 결과      | CMake + Ninja, `CMAKE_BUILD_TYPE=Debug`로 빌드해 `~/dali-workspace/dali-env`에 설치                                                                                                                                       |
| `setenv`            | 터미널에서 직접 빌드할 때 쓰는 환경 변수 파일 (`source ~/dali-workspace/setenv`)                                                                                                                                          |

### Ubuntu

[dalihub/dali-ci-env](https://github.com/dalihub/dali-ci-env)의 apt 패키지 목록을 확인합니다. 빠진
패키지가 있을 때 setup이 root로 실행되거나 `sudo -n`이 통하면(비밀번호 없는 sudo, 또는 sudo가 아직
비밀번호를 기억하는 경우) runner가 `apt-get update`와 `apt-get install -y --no-remove …`를 직접
실행하고, 출력은 `logs/apt.log`에 남깁니다. 그렇지 않으면 사용자가 실행할
`sudo apt-get install -y --no-remove …` 명령을 담은 `needs_action` 결과를 돌려줍니다.
`libefl-all-dev`는 `libcurl4-gnutls-dev`와 충돌하는 `libcurl4-openssl-dev`가 필요하므로, 앞의 것이
설치되어 있으면 `setup`이 먼저 `sudo apt-get remove -y libcurl4-gnutls-dev`를 담은 `needs_action`을
돌려줍니다. 설치한 뒤 `setup`을 다시 실행하면 됩니다.

### Windows

| 항목            | 내용                                                                                                                                                                                    |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 빌드 도구       | 없는 것만 `winget`으로 설치: Visual Studio 2022 Build Tools(C++ 워크로드 `Microsoft.VisualStudio.Workload.VCTools`), CMake(`Kitware.CMake`), Ninja(`Ninja-build.Ninja`), Git(`Git.Git`) |
| 의존 라이브러리 | [dalihub/windows-dependencies](https://github.com/dalihub/windows-dependencies)의 `install.ps1`                                                                                         |
| DALi 빌드       | 각 저장소의 `build\windows\build.ps1`                                                                                                                                                   |

`winget`(앱 설치 관리자)과 PowerShell은 미리 있어야 합니다. 시스템 전체에 설치하는
도구(Visual Studio Build Tools, CMake, Git)는 Windows 관리자 권한 확인(UAC) 창이 뜰 수 있으니 뜨면
승인하세요. Ninja는 사용자 폴더에 설치돼 창이 뜨지 않고, 터미널이 이미 관리자 권한이거나 PC 정책에
따라서는 아예 뜨지 않습니다. Visual Studio Build Tools는 수 GB를 받으므로 가장 오래 걸립니다. 이미
설치된 도구는 건너뜁니다.

### 디스크 사용량 (macOS, 측정값)

| 폴더        | 크기      | 설명                                                                                |
| ----------- | --------- | ----------------------------------------------------------------------------------- |
| `vcpkg/`    | 4.6 GB    | 그중 `buildtrees/`(중간 빌드 파일) 3.3 GB, `installed/` 929 MB, `downloads/` 336 MB |
| `build/`    | 1.1 GB    | DALi 세 저장소의 CMake 빌드 폴더 (Debug)                                            |
| `dali-env/` | 107 MB    | 설치된 DALi 라이브러리와 헤더                                                       |
| 소스        | 약 145 MB | `dali-core` 19 MB, `dali-adaptor` 25 MB, `dali-ui` 100 MB                           |

합계는 약 6 GB이고, Homebrew 패키지는 별도입니다.

## 3. 얼마나 걸리나

| 단계                                  | 시간             | 비고                                                              |
| ------------------------------------- | ---------------- | ----------------------------------------------------------------- |
| Homebrew 패키지                       | 수 분            | 이미 설치된 패키지 수와 네트워크에 따라 다름                      |
| vcpkg 의존성 빌드                     | 약 21분          | 처음 한 번만                                                      |
| DALi 세 저장소 Debug 빌드             | 약 8분 30초      | `dali-core` 2분 40초, `dali-adaptor` 2분 15초, `dali-ui` 3분 40초 |
| **첫 `setup` 합계**                   | **약 35–45분**   | 느린 PC는 30–90분까지 예상                                        |
| `setup` 다시 실행                     | 수 분            | 증분 빌드. 바뀐 것만 다시 빌드                                    |
| `create`                              | 0.04초           |                                                                   |
| 첫 `run` (configure + 빌드 + 창 표시) | 6.6초            | 창이 뜬 뒤 2초 동안 살아 있는지 확인하는 시간 포함                |
| 코드 수정 후 `run`                    | 5.2초            | 같은 2초 확인 포함                                                |
| `debug`로 중단점까지                  | 8.3초            | 빌드 + lldb 실행 + 중단점 + 보고                                  |
| `api` 찾기                            | 약 0.1초         | 호출마다 설치된 헤더를 읽음(고정 커밋 기준 833개)                 |
| `uitest`                              | 스크립트당 몇 초 | 첫 실행은 빌드 시간 추가                                          |

`setup`은 오래 걸리므로 Claude Code에서는 백그라운드로 실행합니다. 중간에 끊겨도 같은 명령을 다시
실행하면 이어서 증분 빌드합니다.

## 4. 시작하기

같은 동작을 세 가지 방식으로 쓸 수 있습니다.

| 동작      | 프롬프트 예                         | CLI                                                                      | VS Code 팔레트 (Tizen AI:)      |
| --------- | ----------------------------------- | ------------------------------------------------------------------------ | ------------------------------- |
| 상태 확인 | "DALi 개발 환경 확인해줘"           | `tizen-sdk dali-desktop --action check`                                  | DALi Desktop: Check Environment |
| 설치·빌드 | "맥에 DALi 개발 환경 만들어줘"      | `--action setup`                                                         | DALi Desktop: Set Up            |
| 앱 생성   | "HelloDali라는 DALi 앱 만들어줘"    | `--action create --name HelloDali --parent-path <폴더>`                  | DALi Desktop: Create App        |
| 실행      | "이 앱 데스크톱에서 실행해줘"       | `--action run --project <앱 폴더>`                                       | DALi Desktop: Run App           |
| 테스트    | "이 DALi 앱 테스트 돌려줘"          | `--action test --project <앱 폴더>`                                      | DALi Desktop: Run Tests         |
| UI 테스트 | "이 DALi 앱 UI 테스트 돌려줘"       | `--action uitest --project <앱 폴더>`                                    | DALi Desktop: Run UI Tests      |
| 디버깅    | "39번 줄에서 멈추고 mTarget 보여줘" | `--action debug --project <앱 폴더> --break main.cpp:39 --print mTarget` | DALi Desktop: Debug App         |
| API 찾기  | "DALi3에 View::SetPosition 있어?"   | `--action api --query View::SetPosition`                                 | —                               |
| 패키지    | "이 DALi 앱 RPM으로 패키징해줘"     | `--action package --project <앱 폴더>`                                   | DALi Desktop: Package as RPM    |

플러그인 안의 runner를 직접 쓸 수도 있습니다: `node <plugin>/lib/cli/dali-desktop-cli.js <동작> …`.

### 4.1 상태 확인 → 설치

```bash
tizen-sdk dali-desktop --action check
```

`result.dali_env_ready`가 `false`이면 `result.next_step`이 `setup`을 가리킵니다.

```bash
tizen-sdk dali-desktop --action setup            # 처음: 35–45분
tizen-sdk dali-desktop --action setup --skip-deps # Homebrew/vcpkg는 건너뛰고 DALi만 다시 빌드
tizen-sdk dali-desktop --action setup --latest    # 고정 커밋 대신 각 브랜치의 최신 커밋으로 클론
```

**어떤 커밋을 받나.** `setup`은 세 저장소를 함께 빌드되는 것으로 확인한 커밋으로 받습니다
(`dali-core`·`dali-adaptor`는 `master`, `dali-ui`는 기본 브랜치가 `devel`). 각 저장소의 최신 커밋은
서로 어긋날 때가 있어서입니다. 예를 들어 `dali-ui`가 GitHub에 아직 올라오지 않은 `dali-adaptor` API를
먼저 쓰면 컴파일되지 않습니다. 최신이 필요하면 `--latest`를 주세요. 이 경우 빌드가 실패할 수 있습니다. 실패하면 워크스페이스의
`dali-core`, `dali-adaptor`, `dali-ui` 폴더만 다른 곳으로 옮기고 `--latest` 없이
`setup --skip-deps`를 실행하세요. vcpkg 의존성은 그대로 두고 고정 커밋만 다시 받습니다.
이미 받아 둔 저장소는 건드리지 않으므로, 나중에 최신으로 올리려면 그 폴더에서 `git pull`을 한 뒤
`setup --skip-deps`를 다시 실행합니다. 내려받은 저장소가 이 플러그인의 고정 커밋에 있지 않으면(예: 예전
플러그인 버전이 만든 워크스페이스) `check`와 `setup`이 `result.pin_drift`에 그 저장소를 적고, `setup --skip-deps`
전에 옮길 폴더를 알려 주는 경고를 냅니다. 자동으로 옮기지는 않습니다. `--latest`나 `git pull`로 올린 뒤에는
이 경고가 나오는 것이 정상입니다(`setup --latest` 자체는 경고를 내지 않습니다). 고정 커밋을 nightly CI와
릴리스 때 갱신으로 최신에 가깝게 유지하는 방법은
[DALi 데스크톱 nightly CI와 고정 커밋 가이드](dali-desktop-nightly-ci.md)에 있습니다.

`check`와 `setup` 결과의 `revisions`에는 내려받은 저장소마다 URL, 브랜치, 태그, 커밋, 커밋 날짜,
커밋 제목이 들어 있습니다. 태그를 체크아웃한 저장소는 `branch`가 `null`이고 `tag`에 태그 이름이
들어갑니다. `result.message`에는 `dali-core master@ae9c8e3, …`처럼 한 줄로 요약됩니다.

```json
"revisions": {
  "dali-core": {
    "url": "https://github.com/dalihub/dali-core.git",
    "branch": "master",
    "tag": null,
    "commit": "ae9c8e311d60e70688214a74b43000ff940ad415",
    "date": "2026-12-14T06:50:24Z",
    "subject": "Merge \"hit-test: Update mapping actor task list only if we need\" into devel/master"
  },
  …
}
```

단계별 로그는 `~/dali-workspace/logs/<단계>.log`에 남습니다. 실패하면 결과 JSON의
`errors[0].message`에 로그 경로가, `details`에 마지막 로그 줄이 들어 있습니다.

Apple Silicon에서는 Node나 터미널이 Rosetta(x86_64)로 돌고 있어도 runner가 모든 빌드 도구를
`arch -arm64`로 실행합니다. 직접 빌드할 때도 x86_64 셸에서 빌드하지 마세요.

### 4.2 앱 만들기

```bash
tizen-sdk dali-desktop --action create --name HelloDali
```

앱은 `~/dali-apps/HelloDali`에 만들어집니다. 다른 곳에 만들려면 `--parent-path <폴더>`를 주세요.
앱 이름은 영문자로 시작하고 영문자, 숫자, `-`, `_`만 쓸 수 있습니다(최대 64자).

```text
HelloDali/
├── CMakeLists.txt        pkg-config로 dali3-ui-foundation, dali3-adaptor 연결 (Windows는 dali-env의 헤더·라이브러리 직접 연결)
├── src/main.cpp          dali-ui 예제: 노란 Layout 안에 파란 View와 빨간 버튼
└── .vscode/
    ├── launch.json       "DALi: Debug" (CodeLLDB)
    └── tasks.json        "DALi: Build" (Debug 빌드)
```

`main.cpp`는 창을 만들기 전에 `UiConfig::New().Apply()`를 호출합니다. 이 호출이 없으면 `dali-ui`가
창 생성 시점에 assert로 종료됩니다.

단위 테스트가 있는 앱이 필요하면 `--template counter`를 붙입니다. "-", "+", "Reset" 버튼으로 0부터
10까지 세는 카운터이며, 로직을 `main.cpp` 밖에 둡니다.

```text
CounterApp/
├── CMakeLists.txt                 앱과, DALi를 링크하지 않는 테스트 대상(CTest)
├── src/main.cpp                   창: 모델의 상태를 보여 주기만 함
├── src/counter_model.h            DALi 없는 로직
├── tests/counter_model_test.cpp   로직 검사, test 동작이 실행
└── .vscode/                       위와 같음
```

이 `main.cpp`의 컨트롤에는 모두 automation ID(`counter-increment` 등)와 접근성 이름·역할이 있습니다.
기본 템플릿은 5절의 디버깅 장면이 쓰는 위의 한 파일 예제 그대로입니다.

### 4.3 실행

```bash
tizen-sdk dali-desktop --action run --project ~/dali-apps/HelloDali
```

1280×720 창이 뜹니다. TV 에뮬레이터 해상도로 보려면 `--width 1920 --height 1080`을 주세요. 빨간 버튼을 누르면 파란 사각형이 초록으로
바뀝니다. `run`은 DALi 시작 로그를 확인하고, 2초 뒤에도 앱이 살아 있을 때만 성공을 돌려줍니다.
결과에는 `pid`, 로그(`build/run.log`), 종료 명령(`stop_command`)이 들어 있습니다. 앱은 계속 실행되므로
수정 후 다시 `run`하기 전에 종료하세요.

### 4.4 앱 코드 작성: DALi3 API 차이

DALi2 샘플 코드는 DALi3에서 컴파일되지 않는 경우가 많습니다. 기준은
`<workspace>/dali-env/include/dali3`의 헤더이고, `api`가 이 헤더에서 찾아 줍니다.

```
DALi3에 View::SetPosition 있어?
```

```bash
node <plugin>/lib/cli/dali-desktop-cli.js api --query View::SetPosition
```

| 질의                      | 결과                                                            |
| ------------------------- | --------------------------------------------------------------- |
| `View::SetRequestedWidth` | 선언, `#include` 줄, `@brief`. 부모 클래스까지 찾음             |
| `View`                    | 클래스, 부모 클래스, 모든 멤버 이름(`members`)                  |
| `Color::WHITE`, `Color`   | 네임스페이스 상수와 네임스페이스                                |
| `LayoutMode::STANDALONE`  | 열거값과 그 `///<` 설명                                         |
| `View::SetPosition`       | `deleted: true`와 경고. `View`에서 삭제됨(`= delete`)           |
| `Animation::SetLooping`   | `found: false`와 `Animation::SetLoopingMode` 같은 `suggestions` |

찾은 항목마다 `dali-ui/samples`의 사용 예를 최대 3개 함께 돌려줍니다. `api`는 `setup`이 설치한
고정 버전 DALi의 헤더를 읽으므로, 앱이 실제로 컴파일되는 버전과 결과가 같습니다. DALi를 바꾸는
`setup` 뒤에는 다음 `api` 호출부터 새 헤더를 봅니다. 한 번 찾는 데 1초도 걸리지 않습니다.
에이전트는 확인하지 않은 DALi 코드를 쓰기 전에 `api`를 실행합니다. 질의 방식과 결과 필드는
[DALi3 API 찾기 가이드](dali-desktop-api-guide.md)에 모두 있습니다.

자주 걸리는 차이:

| DALi2 방식                                 | DALi3                                                                                                                                                                          |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Color`를 타입으로 사용                    | `Color`는 `Vector4` 상수의 네임스페이스(`Color::WHITE`)이므로 색상 값은 `Vector4`로 씀                                                                                         |
| `view.SetPosition()`, `view.SetSize()`     | 레이아웃이 위치와 크기를 관리하므로 `View`에서 삭제됨. 크기는 `SetRequestedWidth`/`SetRequestedHeight`, 위치는 `LayoutMode::STANDALONE`과 함께 `SetRequestedX`/`SetRequestedY` |
| `animation.SetLooping(true)`               | `SetLoopCount(Animation::INFINITE_LOOP)`와 `SetLoopingMode(Animation::LoopingMode::RESTART)`(또는 `AUTO_REVERSE`)                                                              |
| `void`를 반환하는 `Timer::TickSignal` 콜백 | 시그널이 `bool()`이므로 계속하려면 `true`, 멈추려면 `false`를 반환                                                                                                             |
| macOS의 `Dali::Timer`                      | 울리지 않습니다. adaptor의 `TimerMac::Start()`가 새 타이머를 건너뜁니다. 반복 작업은 `src/dali-uitest.h`처럼 작업 스레드에서 `EventThreadCallback`으로 처리하세요              |

Windows에서도 앱을 `/vmg`로 컴파일하므로 멤버 함수 콜백을 다른 호스트와 똑같이 쓸 수 있습니다.

### 4.5 단위 테스트

```bash
tizen-sdk dali-desktop --action test --project ~/dali-apps/CounterApp
```

`test`는 앱과 테스트를 빌드한 뒤 CTest로 실행합니다. 창은 뜨지 않습니다. 결과로 `total`과
`passed`를 돌려줍니다. 검사가 실패하면 실패한 테스트 이름과 함께 `test_failed`를 돌려주고,
`errors[0].details`에 실패한 검사마다
`/Users/me/dali-apps/CounterApp/tests/counter_model_test.cpp:40: CHECK failed: model.Value() == 2`
같은 줄이 있습니다(소스 경로는 절대 경로).

창이 필요 없는 로직은 `src/counter_model.h`처럼 DALi를 include하지 않는 헤더에 두고 `tests/`에서
검사합니다. 테스트 파일을 더 만들면 앱의 `add_executable()` 뒤에 `add_executable()`과 `add_test()`를
추가합니다. `build`, `run`, `debug`가 첫 번째 `add_executable()`을 앱으로 읽으므로 앱이 맨 앞에
있어야 합니다. `enable_testing()`과 `add_test()`가 없는 프로젝트는 거부합니다. Windows에서 앱의 첫 `test`는 첫
빌드처럼 2분쯤 걸립니다.

### 4.6 UI 테스트

> 따라하기, 스크립트 작성 요령, 실패 메시지별 대처는
> [UI 테스트 가이드](dali-desktop-uitest-guide.md)에 자세히 있습니다.

```bash
tizen-sdk dali-desktop --action uitest --project ~/dali-apps/CounterApp
```

`uitest`는 실제 창에서 UI를 확인합니다. View를 누르고 화면에 보이는 값을 읽습니다.
`uitests/*.txt` 스크립트마다 한 줄에 한 단계씩 씁니다.

```
# uitests/counter.txt
expect counter-value Count: 0
click  counter-increment
click  counter-increment
expect counter-value Count: 2
```

| 단계                            | 하는 일                                                                  |
| ------------------------------- | ------------------------------------------------------------------------ |
| `click <automation-id>`         | 그 automation ID를 가진 View의 가운데를 누릅니다                         |
| `expect <automation-id> <text>` | 그 `Label`의 글자가 `<text>`와 같으면 통과합니다                         |
| `wait <ms>`                     | 애니메이션이나 이미지 로딩 등을 기다립니다                               |
| `capture <filename>`            | 그 순간의 창을 `build-uitest/<filename>`로 저장합니다 (`.png` 자동 추가) |

View는 automation ID로 찾으므로, 테스트에서 누르거나 읽는 View에는 ID를 붙이세요
(`button.SetAutomationId("counter-increment")`). 앱은 작은 훅으로 스크립트를 실행합니다.

- `main()`이 있는 파일에서 `src/dali-uitest.h`를 include
- `main()`에서 앱 컨트롤러를 만든 뒤 `DALI_UITEST_ENABLE(application);`
- `CMakeLists.txt`에 앱에 `DALI_UITEST`를 정의하는 `DALI_UITEST` 옵션(기본 꺼짐)

`create --template counter`는 이 셋과 `uitests/counter.txt`를 모두 만듭니다. 다른 앱은 `uitest`가
없는 `src/dali-uitest.h`를 써 주고, 나머지는 추가할 줄을 알려 줍니다.

`uitest`는 `build-uitest/`에서 `-DDALI_UITEST=ON`으로 빌드한 뒤 스크립트마다 앱을 한 번씩 실행합니다.
창이 뜨고, 단계가 1초에 5개쯤 진행되고, 끝나면 앱이 스스로 종료합니다. 결과로 `total`, `passed`와
스크립트별 `steps`를 돌려줍니다. 실패한 단계가 있으면 `test_failed`를 돌려주며, `errors[0].details`에
`counter.txt: step 4: expect counter-value "Count: 2", got "Count: 1"`처럼 실패한 단계가 들어
있습니다. 스크립트별 전체 출력은 `build-uitest/uitest-<스크립트>.log`에 있습니다.

실패는 다음처럼 알려 줍니다.

- `click`은 View가 숨어 있거나(`the view is hidden`) 비활성이면(`the view is disabled`) 실패하고,
  누른 터치가 그 View의 클릭으로 이어지지 않아도(`the touch did not click it`, 다른 View가 덮은 경우)
  실패합니다.
- 실패한 단계마다 그 순간의 창을 `build-uitest/uitest-<스크립트>-step<N>.png`로 저장하고,
  `details`의 그 단계 뒤에 `(screenshot: …)`로 경로를 붙입니다.
- 앱이 죽거나 멈춰 결과 없이 끝나면 `no result within 60s; it stopped after step 6`처럼 마지막으로
  지난 단계와 로그 끝부분(DALi `INFO` 줄 제외)을 돌려줍니다. macOS에서 죽은 앱은 시스템 크래시
  리포터가 잡고 있어 종료 신호에도 끝나지 않는데, 이때도 `--timeout` 뒤 5초 안에 결과를 돌려줍니다.

`build`, `run`, `debug`와 패키지 빌드는 `DALI_UITEST`를 정의하지 않으므로 매크로가 빈 코드가 되어,
테스트 코드가 그 바이너리에 들어가지 않습니다.

### 4.7 Tizen용 패키지 만들기 (RPM)

데스크톱 바이너리는 Tizen에서 실행되지 않습니다. `package`는 같은 앱 폴더를 GBS로 Tizen RPM으로
빌드하며, UI 테스트 hook은 넣지 않습니다.

```
~/dali-apps/MyDaliApp RPM으로 패키징해줘
```

```bash
node <plugin>/lib/cli/dali-desktop-cli.js package --project ~/dali-apps/MyDaliApp
```

GBS가 필요합니다. Ubuntu에서는 `gbs`를 설치하고, Mac에서는 `tizen-gbs-env`로 컨테이너를 한 번
구성합니다([macOS GBS 가이드](../platform-gbs-macos-guide.md)). Windows는 거부합니다. 먼저 없는 파일만
만들고, 있는 파일은 덮어쓰지 않습니다.

| 파일                   | 내용                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------- |
| `packaging/<앱>.spec`  | `-DDALI_UITEST=OFF` Release 빌드, `/usr/bin/<앱>` 설치, 바이너리에 hook이 있으면 실패 |
| `.gitignore`           | `/build/`, `/build-uitest/`. GBS는 git 트리를 묶으므로 데스크톱 빌드를 뺍니다         |
| `.gbs.conf` (프로젝트) | 프로젝트와 홈 폴더 어디에도 `.gbs.conf`가 없을 때만. Tizen snapshot 프로파일          |

DALi3(`dali3-ui-foundation`)는 Tizen snapshot에만 있으므로 GBS 프로파일이 snapshot 저장소를 써야
합니다. `result.created`에 만든 파일이, `result.rpm`에 패키지가 나옵니다. 예:
`~/GBS-ROOT-snapshot/local/repos/tizen_snapshot/x86_64/RPMS/MyDaliApp-1.0.0-1.x86_64.rpm`

RPM에는 `/usr/bin/<앱>`만 있고, 바이너리에 `DALI_UITEST_SCRIPT`나 `DaliUiTest` 문자열이 없습니다.

생성된 spec은 `-DDALI_UITEST=OFF`로 빌드하고 `%install`에서 `DALI_UITEST_SCRIPT`를 검사합니다.
GBS 빌드가 끝나면 `package`는 요청한 아키텍처의 앱 RPM을 선택하고 `/usr/bin/<앱>`이 있는지 확인합니다.
기존 spec을 사용한 경우에도 공유 라이브러리를 포함한 RPM 안의 모든 ELF 파일에서 같은 문자열을 검사합니다.
macOS에서는 `bsdtar`, Ubuntu에서는 `rpm2cpio`를 사용합니다. 앱 RPM이 없거나 RPM 내용을 읽을 수 없으면
실패합니다. hook이 있으면 `uitest_hook_in_package`와 해당 파일 경로를 반환합니다. `CMakeLists.txt`에서
`DALI_UITEST`를 해당 옵션 블록 안에서만 정의하세요.

spec의 `Version`(`1.0.0`)과 `License`(`Apache-2.0`)는 기본값이니 앱에 맞게 바꾸세요.
이미지 같은 다른 파일을 넣으려면 spec의 `%install`과 `%files`를 고치세요. RPM을 실행하려면 DALi3가
있는 에뮬레이터나 기기가 필요합니다. Tizen 10.0 에뮬레이터에는 DALi2만 있습니다.

#### 에뮬레이터나 기기에 설치하고 실행하기

`tizen-install-app` 스킬이 `result.rpm`의 RPM을 설치하고 실행합니다.

```
이 RPM 내 기기에 설치하고 실행해줘
```

```bash
# 에뮬레이터나 기기가 하나만 연결돼 있으면 자동으로 고름
node <plugin>/lib/cli/project-manager-cli.js install --package <result.rpm> --run

# 여러 대가 연결돼 있으면 목록을 보고 serial로 지정
node <plugin>/lib/cli/device-manager-cli.js list
node <plugin>/lib/cli/project-manager-cli.js install --package <result.rpm> --device-serial <serial> --run

# tizen-cli로 같은 작업
tizen-sdk install-app --package <result.rpm> --serial <serial> --run
```

| 대상       | RPM 빌드                                                      | 참고                                                      |
| ---------- | ------------------------------------------------------------- | --------------------------------------------------------- |
| 에뮬레이터 | `package`(기본 `--arch x86_64`)                               | `tizen-launch-emulator`로 먼저 실행                       |
| 기기       | 기기 CPU에 맞춰 `package --arch aarch64` 또는 `--arch armv7l` | USB로 연결하거나, 네트워크로 `tizen-remote-device`로 연결 |

실행기는 `sdb root on` 뒤 `rpm -ivh`로 설치하고, `--run`이면 `/usr/bin/<앱>`을 `owner` 사용자로
실행합니다. 플랫폼 앱은 홈 화면 아이콘이 없습니다. 다시 설치하지 않고 앱을 다시 실행할 수 있도록, macOS와
Linux에서는 호스트에 `~/bin/run-<앱>.sh`를 만들고, Windows에서는 앱을 실행하는 `sdb` 명령을 알려
줍니다. 앱이 시작하자마자 종료되면 envelope의 `warnings`에 기기 로그
줄(예: DALi3 런타임 패키지 없음)이 들어 있습니다.

## 5. 디버깅

앱과 DALi 라이브러리가 모두 Debug로 빌드되어 있어서, 디버거로 앱 코드와 DALi 내부 소스를 함께 볼
수 있습니다. 방법은 세 가지입니다.

| 방법                           | 맞는 상황                                                           |
| ------------------------------ | ------------------------------------------------------------------- |
| A. VS Code (CodeLLDB)          | 한 줄씩 실행, 변수 창, 여러 번 멈추기 — 대화형 디버깅               |
| B. 프롬프트·CLI (`debug` 동작) | "왜 죽는지", "여기서 값이 뭔지"를 한 번에 확인 — 결과가 JSON으로 옴 |
| C. 터미널 lldb                 | 스킬 없이 직접                                                      |

### A. VS Code에서 디버깅

**준비 (처음 한 번)**

1. VS Code에서 앱 폴더(`CMakeLists.txt`가 있는 폴더)를 엽니다.
2. 팔레트에서 **Tizen AI: DALi Desktop: Debug App**을 실행합니다.
3. CodeLLDB가 없으면 **Install CodeLLDB**가 나옵니다. 누르면 설치합니다. 설치가 끝나면
   **Reload Window**를 누르고, Debug App을 다시 실행합니다.

> **Apple Silicon 주의.** arm64 앱은 CodeLLDB의 **arm64판**만 디버깅할 수 있습니다. VS Code(또는
> code-server)가 Rosetta(x64)로 돌면 마켓플레이스가 x64판을 설치합니다. Debug App은 이 경우를
> 감지해 arm64판(`codelldb-darwin-arm64.vsix`)을 GitHub에서 받아 설치합니다.

`.vscode/launch.json`이나 `tasks.json`이 없는 기존 앱이면 Debug App이 만들어 줍니다. 이미 있는
파일은 덮어쓰지 않습니다. CLI로는 `tizen-sdk dali-desktop --action vscode --project <앱 폴더>`입니다.

**디버깅 장면**

1. `src/main.cpp`에서 버튼 콜백 안의 줄(`mTarget.SetBackgroundColor(UiColor(0x00FF00));`)을
   클릭해 중단점을 찍습니다.
2. **F5**를 누르거나 **DALi Desktop: Debug App**을 실행합니다. "DALi: Build" 작업이 Debug로
   빌드하고, 앱 창이 뜹니다.
3. 앱 창에서 빨간 버튼을 누릅니다. 실행이 중단점에서 멈춥니다. 멈춰 있는 동안 앱 창이 응답하지
   않는 것은 정상입니다.
4. 왼쪽 **변수** 창에서 람다의 `this`와 인자를 보고, **호출 스택**에서 클릭이 앱까지 오는 경로를
   따라갈 수 있습니다. DALi 프레임도 소스 줄이 보입니다.

   ```text
   main.cpp:39                     AppController::Create(...)::lambda
   callback.h:566                  Dali::FunctorDispatcher2<...>::Dispatch
   dali-signal.h:802               Dali::Signal<void (View, InputEvent)>::Emit
   interactive-trait-impl.cpp:471  Dali::Ui::Internal::InteractiveTraitImpl::OnClicked
   interactive-trait-impl.cpp:459  Dali::Ui::Internal::InteractiveTraitImpl::OnTap
   tap-gesture-detector-impl.cpp:282  Dali::Internal::TapGestureDetector::EmitTapGestureSignal
   tap-gesture-recognizer.cpp:260  Dali::Internal::TapGestureRecognizer::EmitSingleTap
   ```

5. F10(다음 줄), F11(안으로), F5(계속)로 진행합니다. 계속하면 사각형이 초록으로 바뀝니다.

### B. 프롬프트·CLI로 디버깅 (`debug` 동작)

`debug`는 앱을 Debug로 빌드하고 lldb 배치 모드로 실행합니다. 중단점이나 크래시에서 멈추면 멈춘
이유, 스택, 지역 변수, `--print` 식의 값을 모아 JSON으로 돌려주고 앱을 종료합니다.
Windows에서는 LLVM의 lldb가 필요합니다(`winget install --id LLVM.LLVM --exact`). 설치 프로그램은
`PATH`에 추가하지 않으므로, runner는 `PATH`와 `%ProgramFiles%\LLVM\bin`에서 lldb를 찾습니다.

```bash
tizen-sdk dali-desktop --action debug --project <앱 폴더> \
  [--break <파일:줄|함수>[,...]] [--print <식>[;...]] [--timeout <초>]
```

| 옵션        | 설명                                                                                      |
| ----------- | ----------------------------------------------------------------------------------------- |
| `--break`   | `main.cpp:39` 또는 `AppController::Create`. 여러 개는 쉼표로 구분. 없으면 크래시를 기다림 |
| `--print`   | 멈춘 시점에 계산할 C++ 식. 여러 개는 `;`로 구분                                           |
| `--timeout` | 멈출 때까지 기다리는 시간(기본 60초). 넘으면 앱을 종료하고 `timeout`                      |

| `result.status` | 뜻                                   | 함께 오는 값                                   |
| --------------- | ------------------------------------ | ---------------------------------------------- |
| `stopped`       | 중단점에서 멈춤                      | `frames`, `variables`, `prints`                |
| `crashed`       | 크래시 (`EXC_BAD_ACCESS`, 시그널 등) | `stop_reason`, `frames`, `variables`, `prints` |
| `exited`        | 멈추지 않고 종료                     | `exit_code`                                    |
| `timeout`       | 시간 안에 멈추지 않음                | 경고 메시지 (클릭이 필요한 코드인지 확인)      |

**장면 1 — "39번 줄에서 멈추고 mTarget 보여줘"**

39번 줄은 버튼 클릭 콜백 안에 있어서, 앱 창이 뜬 뒤 **사용자가 빨간 버튼을 눌러야** 멈춥니다.
스킬은 실행 전에 이 점을 알려 줍니다.

```bash
tizen-sdk dali-desktop --action debug --project ~/dali-apps/HelloDali \
  --break main.cpp:39 --print mTarget --timeout 120
```

결과(발췌):

```json
{
  "status": "success",
  "result": {
    "status": "stopped",
    "stop_reason": "breakpoint 1.1",
    "frames": [
      {
        "index": 0,
        "function": "HelloDali`AppController::Create(...)::'lambda'(Dali::Ui::View, Dali::Ui::InputEvent)::operator()(...) const",
        "location": "main.cpp:39"
      },
      {
        "index": 8,
        "function": "libdali3-ui-foundation.3.dylib`Dali::Ui::Internal::InteractiveTraitImpl::OnClicked(...)",
        "location": "interactive-trait-impl.cpp:471"
      },
      {
        "index": 9,
        "function": "libdali3-ui-foundation.3.dylib`Dali::Ui::Internal::InteractiveTraitImpl::OnTap(...)",
        "location": "interactive-trait-impl.cpp:459"
      }
    ],
    "prints": [
      {
        "expression": "mTarget",
        "value": "(Dali::Ui::View) $0 = { Dali::CustomActor = { Dali::Actor = { Dali::Handle = { Dali::BaseHandle ={...} } } } }"
      }
    ],
    "log": "<앱 폴더>/build/debug.log"
  }
}
```

**장면 2 — "앱이 시작하자마자 죽어, 원인 찾아줘"**

`--break` 없이 실행하면 크래시가 나는 지점에서 멈춥니다. 예를 들어 `Create()`에서 null 포인터에
쓰는 코드가 있으면:

```bash
tizen-sdk dali-desktop --action debug --project ~/dali-apps/CrashApp
```

```json
{
  "result": {
    "status": "crashed",
    "stop_reason": "EXC_BAD_ACCESS (code=1, address=0x0)",
    "frames": [
      {
        "index": 0,
        "function": "CrashApp`AppController::Create(...)",
        "location": "main.cpp:23"
      }
    ],
    "variables": ["(int *) bad = 0x0000000000000000", "(int) depth = 3"]
  }
}
```

`main.cpp:23`에서 `bad`가 null인 채로 역참조됐다는 것을 바로 알 수 있습니다.

**한계**

- 한 번 실행에 한 번 멈춥니다. 다음 지점을 보려면 다시 실행합니다. 한 줄씩 진행하려면 A(VS
  Code)를 쓰세요.
- 클릭이나 키 입력으로 실행되는 코드는 `--timeout` 안에 사용자가 앱 창에서 입력해야 합니다.
- 중첩된 멤버는 lldb 기본 표시 깊이를 넘으면 `{...}`로 접혀 나옵니다. 필요한 값은 더 구체적인 식으로
  `--print`하세요.
- 시간 초과 시 lldb, debugserver, 앱을 모두 종료합니다. 전체 lldb 출력은 `build/debug.log`에
  있습니다.

### C. 터미널에서 lldb 직접 쓰기

```bash
cd <앱 폴더>
source ~/dali-workspace/setenv
arch -arm64 cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Debug -DCMAKE_OSX_ARCHITECTURES=arm64
arch -arm64 cmake --build build
arch -arm64 lldb -- build/<앱 이름>
(lldb) settings set target.env-vars DYLD_LIBRARY_PATH=$DYLD_LIBRARY_PATH DALI_DATA_READ_ONLY_DIR=$DALI_DATA_READ_ONLY_DIR FONTCONFIG_FILE=$FONTCONFIG_FILE
(lldb) b main.cpp:39
(lldb) run
```

macOS의 `/usr/bin/lldb`는 보안(SIP) 때문에 `DYLD_*` 변수가 지워진 채 시작하므로, 환경 변수를
`settings set target.env-vars`로 앱에 넘겨야 합니다. Linux에서는 `arch -arm64`와
`CMAKE_OSX_ARCHITECTURES`를 빼고 `DYLD_LIBRARY_PATH` 대신 `LD_LIBRARY_PATH`를 씁니다.

## 6. 문제 해결

| 증상                                                                                                                      | 원인과 조치                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 앱이 `Assert (gCurrentConfig && UICONFIG_NOT_APPLIED_MESSAGE)`로 종료                                                     | 창을 만들기 전에 `UiConfig::New().Apply()`가 없음. `create`로 만든 템플릿에는 들어 있음                                                                                                                                                                                                                                                              |
| 빌드가 x86_64로 되거나 링크 오류                                                                                          | Rosetta 셸에서 직접 빌드함. runner를 쓰거나 `arch -arm64`를 붙임                                                                                                                                                                                                                                                                                     |
| 호출 스택의 DALi 프레임에 소스 줄이 없음                                                                                  | Debug 빌드 이전에 만든 `dali-env`. `setup --skip-deps`로 다시 빌드                                                                                                                                                                                                                                                                                   |
| Windows: 앱이 `InitSignal` 등 콜백에서 접근 위반(`0xC0000005`)으로 종료                                                   | 앱이 DALi와 달리 `/vmg` 없이 컴파일됨. `add_executable()` 뒤에 `target_compile_options(<앱> PRIVATE /vmg /utf-8)`를 추가. runner는 CMake 구성 후 컴파일 전에, 생성된 `build\<앱>.vcxproj`에 `/vmg`가 없는 Windows 앱을 거절함(하위 폴더, include 파일, 프리셋, `CXXFLAGS` 등 어디서 설정했든 실제 적용 여부로 판단)                                  |
| Windows: `Does not match the generator used previously`(또는 `platform used previously`)                                  | 이전 플러그인이 Ninja로 만든 `build` 폴더이거나, `-A Win32` 같은 다른 플랫폼으로 직접 구성한 폴더. runner가 생성기나 플랫폼이 다르면 CMake 캐시만 지우고 다시 구성함                                                                                                                                                                                 |
| Windows: `setup`이 `Installed but still not found: visual-studio-cpp`를 보고                                              | Visual Studio 2022 Build Tools가 C++ 도구 없이 설치되어 있어 `winget`이 건너뜀. Visual Studio Installer에서 수정을 눌러 "C++를 사용한 데스크톱 개발"(Build Tools는 "C++ 빌드 도구")을 추가한 뒤 `setup`을 다시 실행. 메시지가 재시작을 요청하면 먼저 Windows를 재시작. 앱 빌드가 `Visual Studio 17 2022` 생성기를 쓰므로 Visual Studio 2022만 인정함 |
| VS Code에서 디버깅이 시작되지 않음 (Apple Silicon)                                                                        | CodeLLDB x64판이 설치됨. Debug App을 실행해 arm64판으로 교체                                                                                                                                                                                                                                                                                         |
| 팔레트에 DALi 항목이 보이지 않음                                                                                          | 확장을 설치·업데이트한 뒤 창을 다시 불러오지 않음. **Developer: Reload Window**                                                                                                                                                                                                                                                                      |
| `debug` 결과가 `timeout`                                                                                                  | 클릭이 필요한 코드이거나 중단점 위치가 잘못됨. 경고와 `build/debug.log` 확인                                                                                                                                                                                                                                                                         |
| `A breakpoint matched no code` 경고                                                                                       | 파일 이름, 줄 번호, 함수 이름 확인                                                                                                                                                                                                                                                                                                                   |
| 로그에 `gpu-environment-gles.conf` 등 DALi ERROR                                                                          | DALi 캐시 파일 관련 메시지. 동작에는 영향 없음                                                                                                                                                                                                                                                                                                       |
| Ubuntu에서 `needs_action`                                                                                                 | 안내된 `sudo apt-get install -y …`를 직접 실행한 뒤 `setup` 다시 실행                                                                                                                                                                                                                                                                                |
| `package`가 `uitest_hook_in_package`로 실패                                                                               | `CMakeLists.txt`가 `DALI_UITEST` 옵션 밖에서 `DALI_UITEST`를 정의해 hook이 들어감. 정의를 `if(DALI_UITEST) ... endif()` 안에만 두세요. spec은 고치지 않습니다                                                                                                                                                                                        |
| `package`가 GBS 프로파일에 DALi3 패키지가 없다고 함                                                                       | `.gbs.conf` 프로파일이 Tizen 10.0(DALi2) 같은 릴리스 저장소를 씀. `[general] profile`을 Tizen snapshot 저장소 프로파일로 바꾸세요([예시](../platform-gbs-build.md#4-gbsconf))                                                                                                                                                                        |
| `package`가 `gbs_not_found`로 실패                                                                                        | 이 호스트에 GBS가 없음. Ubuntu: `gbs` 설치. Mac: `tizen-gbs-env` `setup` 한 번 실행(에이전트가 먼저 물어봄)                                                                                                                                                                                                                                          |
| 앱을 Native(SDK)로 빌드하면 Tizen 11에서 `dali_application.h`를 찾지 못하거나 `Dali::Application::New` 심볼이 없다고 실패 | 데스크톱 DALi 앱은 Native(SDK) 앱으로 빌드되지 않습니다. 대신 `package`(4.7절)로 RPM을 만드세요                                                                                                                                                                                                                                                      |

## 7. 관련 문서

- [DALi 데스크톱 앱 UI 테스트 가이드](dali-desktop-uitest-guide.md)
- [DALi3 API 찾기 가이드](dali-desktop-api-guide.md)
- [DALi 계층 구조와 Tizen API](dali-desktop-architecture.md)
- [DALi 데스크톱 nightly CI와 고정 커밋](dali-desktop-nightly-ci.md)
- [macOS GBS 가이드](../platform-gbs-macos-guide.md)
- 스킬 정의: [common/skills/tizen-dali-desktop/SKILL.md](../../common/skills/tizen-dali-desktop/SKILL.md)
- 스킬 레퍼런스: [SKILLS_REFERENCE.md](../SKILLS_REFERENCE.md) — 34. tizen-dali-desktop
- Tizen 기기용 네이티브 앱 디버깅: [debug/scenario-native-debug-walkthrough.md](../debug/scenario-native-debug-walkthrough.md)
