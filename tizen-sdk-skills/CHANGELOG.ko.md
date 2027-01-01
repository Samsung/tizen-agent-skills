# 변경 이력

[English](CHANGELOG.md) | 한국어

**tizen-sdk-skills**의 주요 변경 사항을 이 문서에 기록합니다. 형식은
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/)를 따르며, 프로젝트는
[Semantic Versioning](https://semver.org/)을 사용합니다.

1.4.2까지는 `tizen-sdk-skills-vX.Y.Z` 태그로 게시했습니다. 1.4.3부터는 각 플러그인 버전이
[tizen-agent-skills](https://github.com/Samsung/tizen-agent-skills) 저장소의 저장소 전체 릴리스
(`tizen-agent-skills-vX.Y.Z` 태그)에 포함됩니다. 어느 릴리스에 어느 플러그인 버전이 들어 있는지는
루트 `CHANGELOG.md`에 있고, 아래 비교 링크도 이 릴리스 태그를 씁니다.

## [Unreleased]

## [1.17.0] — 2027-01-01

### 추가

- **에뮬레이터 CPU 수와 GL 백엔드 가이드** (`docs/emulator/emulator-cpu-virgl-guide{.en,.ko}.md`):
  VM의 CPU 수를 바꾸고 virgl과 YaGL 중에서 고르는 방법 — 규칙, 러너가 고치는 파일, 검사 순서,
  `--virgl`이 없는 em-cli를 업데이트하는 방법, create와 modify에서만 쓰는 옵션, 오류 메시지를
  설명합니다. 에뮬레이터 매니저 워크스루가 이 가이드로 연결되고, DALi 데스크톱 개발·계층·UI
  테스트·API 찾기 가이드는 DALi 데스크톱 nightly CI 가이드로 연결됩니다.
- **`tizen-create-emulator`가 VM의 CPU 개수를 바꿉니다** (#245): `modify --cpu-count N`
  (PowerShell `-CpuCount`, bash `-u`)으로 꺼져 있는 VM이 쓰는 CPU 개수를 1부터 호스트의 논리
  CPU 수까지 정합니다. em-cli에는 이 옵션이 없어서 스크립트가 VM의 `vm_config.xml`(em-cli와
  Emulator Manager가 읽는 `<CPU><value unit="cpu">N</value></CPU>`)과 `vm_launch.conf`(QEMU가
  `-smp`로 쓰는 `process_num=N`)를 직접 고칩니다. VM이 실행 중이거나 `vm_config.xml`에 CPU
  항목이 정확히 하나가 아니면 em-cli를 부르기 전에 아무것도 바꾸지 않고 멈추며, 바꾼 뒤 `vm_detail.cpu_count`를
  em-cli에서 다시 읽어 돌려줍니다. 다른 `modify` 항목과 함께 쓸 수 있고, 독립 실행형 CLI에서도
  쓸 수 있습니다(`tizen-sdk emulator-manager --action modify --cpu-count N`). `create`를 비롯한 다른
  동작은 `cpuCount`를 무시하지 않고 거부합니다. 스킬 설명에
  "emulator cpu count" 라우팅 키워드가 있습니다.
- **에뮬레이터 VM의 virgl 켜기/끄기 (`emulator-manager --virgl yes|no`).** `create`와 `modify`가
  em-cli의 `-z, --virgl` 옵션을 전달해 VM의 GL 백엔드를 virgl(`yes`) 또는 YaGL(`no`)로 정합니다.
  지금까지는 `em-cli`를 직접 실행해야만 바꿀 수 있었습니다. `--virgl`을 지원하는 em-cli가
  필요하며, 오래된 em-cli는 일반 실패 안내 대신 `tizen-update-package`로
  업데이트하라는 안내와 함께 실패합니다. 다른 동작은 `--virgl`, `--hw-gl-acceleration`,
  `--hw-virtualization`을 거부합니다. Apple Silicon에서 emulator-v2로 부팅하는 tv-samsung VM은
  항상 VirGL을 쓰므로 이 옵션의 영향을 받지 않습니다.

### 변경

- **DALi 고정 커밋**을 2026-12-31 DALi 데스크톱 nightly가 빌드하고 테스트한 커밋으로 갱신했습니다:
  dali-core `3d9a1e0`, dali-adaptor `e5b58e3`, dali-ui `05b3d1e`.

### 수정

- **Apple Silicon에서 emulator-v2로 부팅한 tv-samsung VM이 늘 CPU 2개였던 문제.** emulator-v2
  실행 설정이 VM의 `vm_launch.conf`에서 해상도, 스킨, RAM만 복사했습니다. 이제 `process_num`도
  복사해서 VM 자신의 CPU 개수로 부팅합니다.

## [1.16.0] — 2026-12-26

### 추가

- **DALi 데스크톱 nightly CI와 고정 커밋 가이드** (`docs/dali-desktop/dali-desktop-nightly-ci{,.en}.md`):
  nightly가 최신 DALi를 빌드·테스트하는 방법, 실패했을 때 할 일, 릴리스 때 `bump-dali-pins.js`로
  `DALI_PINS`를 갱신하는 방법, 오래된 workspace의 `pin_drift` 경고를 설명합니다.
- **DALi 데스크톱 야간 CI** (`.github/workflows/dali-desktop-nightly.yml`, #239, #240): 매일 새벽
  3시(KST)에 GitHub Actions가 Ubuntu 24.04에서 `dali-desktop` `setup --latest`로 최신 DALi(dali-core와
  dali-adaptor는 `master`, dali-ui는 `devel`)를 빌드합니다. 이어서 `counter` 샘플 앱을 만들어 빌드하고,
  단위 테스트와 UI 테스트(Xvfb 가상 디스플레이와 Mesa 소프트웨어 OpenGL 사용)를 실행한 뒤, `api`로
  `View`를 조회합니다. job 요약에 빌드한 DALi 커밋을 남기므로 `common/lib/core/dali-desktop.js`에 고정된
  커밋과 비교할 수 있습니다. 단계가 실패하면 UI 테스트 스크린샷과 로그를 올리고, 예약 실행이 실패하면
  이슈를 열거나 이미 열린 이슈에 댓글을 답니다. 워크플로를 바꾸는 PR에서는 한 번 실행됩니다.
- **`scripts/bump-dali-pins.js`**: `main`에서 마지막으로 통과한 DALi 데스크톱 nightly 실행(다른 실행은
  `--run <id>`)의 DALi 커밋으로 `DALI_PINS`를 바꾸고, changelog에 넣을 문구를 출력합니다. nightly는 모든
  단계가 통과했을 때만 그 커밋을 `dali-revisions` artifact로 올립니다. CONTRIBUTING.md 9절은 릴리즈 전
  macOS 수동 실행 대신 이 스크립트를 씁니다.

### 변경

- **DALi 고정 커밋**을 2026-12-26 DALi 데스크톱 nightly가 빌드하고 테스트한 커밋으로 갱신했습니다:
  dali-core `6d47a75`, dali-adaptor `14ba894`, dali-ui `da9a20a`.

- **DALi 데스크톱 `check`와 `setup`이 오래된 workspace를 알려 줍니다.** `setup`은 이미 받은 클론을 옮기지
  않아서, 예전 플러그인 버전이 만든 workspace는 아무 안내 없이 예전 DALi 커밋에 머물렀습니다. 이제
  `check`는 `pin_drift`(고정 커밋에 있지 않은 클론 저장소 목록)와, `setup --skip-deps` 전에 옮길 폴더를
  알려 주는 경고를 돌려줍니다. `setup`도 `--latest`로 실행하지 않았다면 같은 `pin_drift`와 경고를 돌려줍니다. 자동으로
  옮기지는 않습니다.

- **DALi 계층 구조 문서**: 1장이 계층을 두 가지로 보여 줍니다. 코드 의존 관계에서는 ui가 adaptor와
  core를 쓰고, adaptor가 core를 쓰며, OS를 직접 부르는 것은 adaptor뿐입니다. 실행 흐름에서는 그리기가
  ui → core → adaptor → OS 순서로 지나가고, 프레임은 adaptor의 Update/Render 스레드가 core를 불러
  시작합니다. 예전 그림은 한 줄로 쌓아 core가 OS 바로 위에 있는 것처럼 보였습니다. 1.3~1.5절은
  각 계층의 역할을 더 자세히 설명합니다. core는 장면 그래프, 이벤트 판정, 렌더링 준비, 스레드,
  인터페이스를, adaptor는 생명주기, 창, 입력, 그래픽, 프레임 구동, 시스템 기능을, ui는 세 라이브러리
  (foundation, components, scene3d)를 다룹니다.
- **DALi 계층 문서**: 2장 그림에 dali-adaptor 아래의 Tizen OS 층을 추가하고, Tizen C API가 있는 곳(기기와
  SDK rootstrap), adaptor가 부르는 것과 앱이 직접 부르는 것의 차이, 데스크톱 빌드를 유지하면서 한 앱에서
  DALi API와 Tizen C API를 함께 쓰는 방법을 설명합니다. rootstrap의 라이브러리가 링크 전용이라는 점과,
  Tizen C API를 켠 데스크톱 빌드가 macOS와 Ubuntu에서 어느 단계에 실패하는지도 적었습니다.

### 제거

- **네이티브 `BasicUI` 템플릿.** 플러그인이 더 이상 이 템플릿을 제공하지 않고, `create-project`와
  `list-templates`도 SDK에 템플릿을 복사하지 않습니다. `ServiceApp`처럼 SDK가 제공하는 네이티브 템플릿을
  쓰세요. 단, Tizen 10.0 SDK에는 일반 UI 앱용 네이티브 템플릿이 없습니다. `ServiceApp`은 백그라운드
  서비스이고, `SharedLibrary`와 `StaticLibrary`는 라이브러리이며, `gtest`는 단위 테스트를 실행하는 동안
  창만 띄웁니다. 이전 버전 플러그인이 SDK에 복사해 둔
  `BasicUI`(`platforms/tizen-X.Y/tizen/samples/Template/Native/BasicUI`)는 지우지 않지만, 더 이상 목록에
  나오지 않고 생성할 수도 없습니다. 그 폴더는 지워도 됩니다. `tz list templates`를 직접 실행하면 계속
  보일 수 있는데, `tz`가 `tools/tizen-core/templates/native` 아래에 따로 복사본을 두기 때문입니다.

### 수정

- **샌드박스에서 템플릿 목록이 비면 샌드박스 문제로 알려 줍니다.** `list-templates --type`이나
  `create-project`가 템플릿을 찾지 못했고 셸이 SDK에 쓸 수 없으면, 오류의 details에 그 사실이 나오므로
  Codex가 권한을 높여 다시 실행하라는 안내를 받습니다. macOS와 Linux의 `list-templates`는 이 내용을
  stderr에만 출력해서 전달되지 않았습니다.

## [1.15.0] — 2026-12-21

### 추가

- **DALi 계층 구조와 Tizen API 문서**(`docs/dali-desktop/dali-desktop-architecture.md`, 영문판 포함):
  dali-core, dali-adaptor, dali-ui의 계층 관계, Tizen API는 dali-adaptor에서만 쓴다는 점, `package`가
  데스크톱 바이너리를 변환하지 않고 같은 소스를 Tizen snapshot 저장소의 DALi3에 맞춰 다시 컴파일한다는 점,
  앱에 Tizen API가 필요한 경우를 설명합니다.
- **DALi desktop UI 테스트 `capture <filename>` 단계.** 성공·실패와 관계없이 그 시점의 창을
  `build-uitest/<filename>`로 저장하는 `uitests/*.txt` 단계입니다(`.png`가 없으면 붙이고, 이름에는
  영문자, 숫자, `.`, `_`, `-`만 사용). 실패 스크린샷과 같은 `Dali::Capture`를 씁니다. 파일이 써질
  때까지 최대 5초 기다리고, 파일이 없거나 비어 있으면 실패합니다. 이전 실행이 남긴 파일은 먼저
  지웁니다. `uitest`는 스크립트별 `captures`에 파일을 알려 주고, 실패하면 파일마다 `captured …` 줄을
  `details`에 붙입니다. 루트 레이어가 크기를 알려 주지 않으면 실패 스크린샷과 캡처 모두 `uitest`가
  연 창 크기를 씁니다. 이름 뒤에 단어가 더 있으면 그 단계는 실패합니다. `src/dali-uitest.h`가 이 단계보다
  오래된 앱은 빌드 전에 멈추고, 헤더를 지운 뒤 `uitest`를 다시 실행하라고 알려 줍니다.

### 변경

- **Ubuntu에서 DALi desktop `setup`이 apt 패키지를 설치합니다.** root이거나 비밀번호 없는 sudo가
  있으면 macOS의 Homebrew처럼 `apt-get update`와 `apt-get install -y --no-remove`를 직접 실행합니다
  (dpkg 잠금을 최대 5분 기다리고, 수정된 설정 파일은 유지). 외부 저장소 문제 등으로 `apt-get update`가
  실패해도 install은 계속 진행합니다. root나 비밀번호 없는 sudo가 없으면 지금처럼 명령을 담은
  `needs_action`을 돌려줍니다. apt가 git과 cmake를 설치하므로 Ubuntu에서는 setup 전에 둘이 없어도
  됩니다.

### 수정

- **Ubuntu에서 DALi desktop `setup`.** apt 목록의 `libcurl4-gnutls-dev`가 `libefl-all-dev`에 필요한
  `libcurl4-openssl-dev`와 충돌해 설치가 늘 실패했습니다. 이제 `libcurl4-openssl-dev`를 요청합니다.
  항상 누락으로 나오던 가상 패키지 `libfreetype6-dev`는 `libfreetype-dev`로 바꾸고, `debug`용 `lldb`를
  추가했습니다. `libcurl4-gnutls-dev`가 설치되어 있으면 `apt-get remove` 명령을 담은 `needs_action`을
  돌려줍니다.

## [1.14.0] — 2026-12-20

### 추가

- **DALi3 API 찾기 (`dali-desktop api`).** `api --query <클래스|멤버|클래스::멤버>`는 `setup`이
  `<workspace>/dali-env/include/dali3`에 설치한 헤더에서 이름을 찾습니다. 찾은 항목마다
  `#include` 줄, 선언, `@brief`와 설명을 돌려주고, `= delete` 멤버는 `deleted`로 표시하며,
  클래스는 부모 클래스와 멤버 이름을, 그리고 `dali-ui/samples`의 사용 예를 최대 3개 붙입니다.
  멤버는 부모 클래스에서도 찾고(`View::SetPosition`은 삭제된 `View` 쪽과 `Actor::SetPosition`을
  찾음), 네임스페이스와 열거값도 찾습니다(`Color::WHITE`, `LayoutMode::STANDALONE`). 못 찾으면
  `found: false`와 비슷한 이름을 돌려줍니다. 호출마다 헤더를 읽으므로 결과는 항상 앱이
  컴파일되는 고정 버전 DALi와 같고, 네트워크·키·색인이 필요 없습니다. 스킬과 에이전트는 DALi
  코드를 쓰기 전에 API를 먼저 찾습니다. `tizen-cli tizen-sdk dali-desktop --action api --query`로도
  씁니다.
- **VS Code: DALi Desktop: Run UI Tests와 Package as RPM.** 커맨드 팔레트 항목 두 개를 추가합니다.
  **Run UI Tests**는 고른 앱 폴더에 `dali-desktop --action uitest`를 실행하고, **Package as RPM**은
  RPM 아키텍처(기본 `x86_64`, `aarch64`, `armv7l`, `i586`)를 물은 뒤 `dali-desktop --action package`를
  실행합니다. 커맨드 팔레트 가이드와 DALi 데스크톱 가이드에 둘 다 적었습니다.
- **DALi 데스크톱 앱으로 Tizen RPM 만들기 (`dali-desktop package`).** `package --project <dir>
[--arch <arch>]`는 없는 파일만 만들고 덮어쓰지 않습니다. `packaging/<앱>.spec`(Release,
  `-DDALI_UITEST=OFF`, `/usr/bin/<앱>` 설치), GBS가 묶는 git 트리에서 `build/`와 `build-uitest/`를
  빼는 `.gitignore`, 그리고 프로젝트와 홈 폴더 어디에도 `.gbs.conf`가 없으면 Tizen snapshot
  프로파일의 프로젝트 `.gbs.conf`(DALi3는 snapshot에만 있음)입니다. 그다음 `tizen-build-project`처럼
  GBS로 RPM을 빌드하고(Linux, 또는 `tizen-gbs-env`를 쓰는 macOS. Windows는 거부) `rpm`을 돌려줍니다.
  spec의 `%install`은 UI 테스트 hook이 읽는 변수 이름 `DALI_UITEST_SCRIPT`가 바이너리에 있으면
  빌드를 실패시킵니다. 이 실패와 `dali-uitest.h` 컴파일에서 멈춘 hook은
  `uitest_hook_in_package`(`TIZEN_SDK_BUILD_E004`)로 보고합니다. DALi3 패키지가 없는 프로파일도
  그렇다고 알려 줍니다. `tizen-cli tizen-sdk dali-desktop --action package [--arch]`로도 씁니다.
  macOS(Apple Silicon)에서 Tizen snapshot 대상으로 검증했습니다. `counter` 앱이
  `/usr/bin/<앱>`만 들어 있고 hook 문자열이 없는 RPM으로 빌드되고, hook 변수 이름이 든 바이너리는
  `%install`에서 실패합니다.
- **macOS에서 GBS (`tizen-gbs-env`).** 새 스킬과 runner(`gbs-env-cli.js`)가 Mac에 GBS 환경을
  구성합니다. Homebrew로 Colima와 Docker CLI를 설치하고, `tizen-gbs` VM(Apple 가상화, Apple
  Silicon에서는 Rosetta)과 `gbs`가 들어 있는 x86_64 Ubuntu 24.04 이미지를 만듭니다. 동작은
  `check`, `setup`, `start`, `stop`, `remove --confirm`입니다. `PATH`에 `gbs`가 없는 Mac에서는
  `tizen-build-project`가 Platform 프로젝트를 `gbs` shim으로 빌드합니다. shim은 프로젝트를 같은
  경로로, 빌드 루트를 Docker 볼륨으로 붙여 컨테이너에서 gbs를 실행하고, RPM을 호스트 빌드 루트로
  복사하므로 `result.artifacts`에는 Mac 경로가 들어갑니다. Mac의 `gbs_not_found`는
  `tizen-gbs-env setup`을 안내하고, 에이전트는 사용자가 동의한 뒤에 실행합니다. macOS(Apple Silicon)에서 `-A x86_64`로 Tizen snapshot 대상
  DALi3 앱을 RPM까지 빌드해 검증했습니다. 구성, 빌드, 측정 시간, 문제 해결, 제거를 단계별로
  설명하는 가이드를 추가했습니다(`docs/platform-gbs-macos-guide{,.en}.md`).
- **DALi 데스크톱 앱 UI 테스트 (`dali-desktop uitest`).** `uitest`는 `build-uitest/`에서
  `-DDALI_UITEST=ON`으로 앱을 빌드하고 `uitests/*.txt`를 실제 창에서 실행합니다. `click`은
  automation ID로 찾은 View를 누르고, `expect`는 `Label` 글자를 비교하고, `wait`는 기다립니다.
  `total`/`passed`를, 실패하면 실패한 모든 단계와 기대값·실제값을 담은 `test_failed`를 돌려줍니다.
  `click`은 숨은 View, 비활성 View, 클릭으로 이어지지 않은 터치를 실패로 보고, 실패한 단계마다
  스크린샷을 남깁니다. 앱이 죽거나 멈추면 마지막 단계와 로그 끝부분을 돌려주며, macOS 크래시
  리포터가 죽은 앱을 잡고 있어도 기다리다 멈추지 않습니다.
  훅은 `src/dali-uitest.h`와 `DALI_UITEST_ENABLE(application);` 한 줄이며, `DALI_UITEST`가 없으면
  매크로가 빈 코드가 되므로 `build`, `run`, `debug`와 패키지 빌드에는 테스트 코드가 들어가지
  않습니다. `create --template counter`가 훅과 `uitests/counter.txt`를 함께 만들고, 훅이 없는 앱은
  추가할 줄을 알려 주며 거부합니다. 스킬은 에이전트가 새 앱을 처음부터 automation ID와 UI 테스트
  스크립트를 넣어 작성하게 합니다. macOS에서는 `Dali::Timer`가 울리지 않아(adaptor의
  `TimerMac::Start()`가 새 타이머를 건너뜀) 훅은 작업 스레드와 `EventThreadCallback`으로 단계를
  진행합니다. macOS(Apple Silicon)에서 검증했습니다.
- **DALi 데스크톱 개발 (`tizen-dali-desktop`).** 새 스킬과 runner(`dali-desktop-cli.js`)가
  개발자 PC에서 DALi3 라이브러리(dalihub `dali-core`, `dali-adaptor`, `dali-ui`, master)를
  빌드하고, DALi C++ 앱을 만들고 빌드해 데스크톱 창으로 실행합니다. 에뮬레이터, 패키징, 서명이
  필요 없습니다. 동작은 `check`, `setup`, `create`, `build`, `run`입니다. `setup`은 호스트
  의존성(macOS는 Homebrew와 vcpkg)을 설치하고 세 저장소를 `~/dali-workspace`에 클론해
  `dali-env`에 빌드하며, 다시 실행하면 증분 빌드합니다. 함께 빌드되는 것을 확인해 runner에 고정한
  커밋으로 클론하고(`dali-ui`는 기본 브랜치인 `devel`), `setup --latest`는 각 브랜치의 최신 커밋을 받습니다. `check`와 `setup`은 클론한 저장소마다 URL,
  브랜치나 태그, 커밋, 날짜, 제목을 `result.revisions`에 돌려줍니다. `run`은 앱을 분리 실행하고, DALi가
  시작된 뒤 2초 후에도 앱이 살아 있을 때만 성공으로 처리합니다. Apple Silicon에서는 Node가
  Rosetta로 돌아도 모든 빌드 도구를 `arch -arm64`로 실행합니다. macOS(Apple Silicon),
  Ubuntu, Windows에서 검증했습니다.
  Ubuntu에서 apt 패키지가 없으면 사용자가 실행할 `sudo apt-get install` 명령을 담은
  `needs_action`을 반환하며, runner가 `sudo`를 실행하지는 않습니다. Windows에서는 `setup`이 없는
  빌드 도구(C++ 워크로드를 포함한 Visual Studio 2022 Build Tools, CMake, Ninja, Git)를 `winget`으로
  설치한 뒤 `dalihub/windows-dependencies` 스크립트를 실행합니다. 앱 빌드가 Visual Studio 2022
  생성기를 쓰므로 Visual Studio 2022만 인정하며, 재시작이 필요한 설치나 C++ 도구가 없는 Build Tools는
  다음에 할 일을 알려 줍니다. `build`와 `run`은 레지스트리에서 새 PATH를 읽으므로 설치 직후에도
  터미널을 새로 열 필요가 없습니다. 스킬과 가이드에 DALi2 샘플과 다른 DALi3 API(`Color`, `View`
  위치·크기, 애니메이션 반복, `Timer`)를 정리했습니다. Windows의 `dali-env`는 pkg-config
  파일이 없으므로 CMake 패키지 설정 파일(`share/dali3-ui-foundation/dali3-ui-foundation-config.cmake`)로
  준비 여부를 판단합니다. Windows 앱은 pkg-config 대신 `dali-env`의 헤더와 라이브러리를 직접
  연결하고, 개발자 프롬프트 밖에서도 MSVC를 찾는 Visual Studio 생성기로 빌드합니다. 실행 파일은
  `build\Debug\<app>.exe`입니다. Windows 앱은 DALi와 같이 `/vmg`로 컴파일합니다. 이 옵션이 없으면
  DALi가 앱의 멤버 함수를 호출할 때 `Application::InitSignal`에서 크래시가 났습니다. `build`와 `run`은
  CMake 구성 후 생성된 `.vcxproj`에 `/vmg`가 없는 Windows 앱을 컴파일 전에 거절하고, 다른 CMake 생성기나 플랫폼으로 구성된 `build` 폴더는 구성 전에
  캐시를 지웁니다.
- **`tizen-sdk dali-desktop`과 VS Code 커맨드 팔레트의 DALi 항목.** CLI에
  `dali-desktop --action check|setup|create|build|run`이 추가되고, 확장에 **Tizen AI: DALi
  Desktop: Check Environment**, **Set Up**, **Create App**, **Run App**이 추가됩니다. Create
  App은 앱 이름과 상위 폴더를 묻고, 만든 프로젝트를 열 수 있게 합니다. tizen-cli 플러그인에
  `tizen-dali-desktop` 스킬이 추가되고, `tizen-sdk` 우산 스킬이 DALi 데스크톱 요청을 이 스킬로 보냅니다.
- **VS Code에서 DALi 디버깅.** `setup`과 앱 빌드가 `CMAKE_BUILD_TYPE=Debug`를 씁니다. `create`와
  새 `vscode` 동작은 `.vscode/launch.json`("DALi: Debug", CodeLLDB)과 `tasks.json`("DALi: Build")을
  쓰며, 이미 있는 파일은 덮어쓰지 않습니다. 홈 폴더 아래 경로는 `${userHome}`으로 써서 파일을
  커밋해 공유할 수 있습니다. **Tizen AI: DALi Desktop: Debug App**은 이 파일을 쓰고,
  CodeLLDB가 없거나 Apple Silicon에서 x64판이면 설치한 뒤(arm64 앱은 arm64판만 디버깅할 수 있고,
  VS Code가 Rosetta로 돌면 마켓은 x64판을 줍니다) 디버깅을 시작합니다. 고정된 CodeLLDB VSIX는
  설치 전에 SHA-256을 확인합니다. Windows에서는 DALi DLL 폴더를 `Path`에 더해
  `build\Debug\<app>.exe`를 실행합니다. 빌드 작업은 Windows PowerShell에서 돌며, `build`처럼
  먼저 레지스트리의 `Path`를 더해 VS Code를 켠 뒤 `setup`이 설치한 CMake도 찾습니다. 또 `build`처럼
  생성된 `.vcxproj`에 `/vmg`가 없으면 실패합니다. `build/`가 다른 CMake 생성기나 플랫폼으로
  구성돼 있으면 `create`와 `vscode`가 경고합니다. `build`는 그 캐시를 지우고 다시 구성하지만 빌드
  작업은 그러지 못합니다.
- **프롬프트·CLI에서 DALi 디버깅 (`dali-desktop debug`).** Debug 빌드한 앱을 lldb로 실행해 중단점
  (`--break main.cpp:39` 또는 함수 이름), 크래시, `--timeout`(기본 60초) 중 먼저 오는 시점까지
  진행하고, `status`(`stopped`, `crashed`, `exited`, `timeout`), `stop_reason`, 스택(`frames`),
  지역 변수(`variables`), `--print` 식의 값을 반환한 뒤 앱을 종료합니다. 중단점(`-o`)과
  크래시(`-k`)에 같은 보고 명령을 주고 stdin을 닫아 lldb가 프롬프트에서 기다리지 않으며, 시간
  초과 시에는 앱이 debugserver 아래 별도 프로세스 그룹에서 돌기 때문에 lldb 프로세스 트리 전체를
  종료합니다. Windows에서는 LLVM의 lldb를 `PATH`나 `%ProgramFiles%\LLVM\bin`(설치 프로그램이
  `PATH`에 추가하지 않는 위치)에서 찾아 씁니다(없으면 오류가
  `winget install --id LLVM.LLVM --exact`를 알려 줍니다). 앱은 DALi와 vcpkg DLL 폴더가 들어간
  `Path`를 lldb에서 물려받고, 시간 초과 시 `taskkill /T`로 lldb 프로세스 트리를 종료합니다.
- **단위 테스트가 있는 DALi 앱 템플릿(`create --template counter`)과 `dali-desktop test`.**
  `create --template counter`는 카운터 앱을 만듭니다. 로직은 DALi를 include하지 않는
  `src/counter_model.h`에 두고, 단위 테스트를 `tests/counter_model_test.cpp`에 두며,
  `CMakeLists.txt`가 이 테스트를 CTest에 등록합니다. `main.cpp`의 컨트롤마다 automation ID와
  접근성 이름·역할을 붙였습니다. 기본 템플릿(`basic`)은 그대로입니다. 새 `test` 동작은 앱을
  빌드하고 CTest 테스트를 실행해 `total`과 `passed`를 돌려주고, 실패하면 실패한 테스트 이름과
  실패한 모든 검사(`file:line`)를 담아 `test_failed`를 돌려줍니다. 이전 빌드가 남긴
  `CTestTestfile.cmake`는 지우고 실행해, 프로젝트에서 뺀 테스트는 돌리지 않습니다.
  `enable_testing()`과 `add_test()`가 없는 프로젝트는 템플릿을 안내하며 거부합니다. CMake 3의 요약과,
  "0 tests failed"를 생략하는 CMake 4의 요약을 모두 읽습니다.
- **DALi 데스크톱 개발 가이드** (`docs/dali-desktop/dali-desktop-guide.md`, 영문판 포함): 설치되는
  것, 디스크 사용량과 소요 시간, 장점, 앱 생성·실행, VS Code와
  프롬프트·CLI 디버깅 장면을 담았습니다. VS Code 커맨드 팔레트 가이드에 DALi 데스크톱 절을
  추가했습니다.
- **Emulator Control Panel 가이드** (`docs/emulator/ecp-guide.ko.md`, 영문판 포함): 실행 중인
  에뮬레이터에 `tizen-ecp` 스킬로 ECP 요청 하나를 보내는 방법(help, 배터리 상태·잔량, 플랫폼
  버전·프로파일별 지원 기기 목록), 단독 CLI 사용법, 문제 해결을 담았습니다. 문서 색인과
  `llms.txt`에 등록했습니다.
  가이드: `docs/dali-desktop/dali-desktop-api-guide.md`.

### 변경

- **DALi 데스크톱 앱의 기본 위치가 `~/dali-apps`입니다.** `--parent-path` 없이 `create`하면 현재
  폴더 대신 `~/dali-apps/<AppName>`에 앱을 만듭니다(폴더가 없으면 만듭니다). 그래서 에이전트가
  작업 중인 저장소 안에 앱이 생기지 않습니다.
- **DALi 데스크톱 창이 TV 에뮬레이터 해상도로 열립니다.** `dali-desktop` `run`, `debug`와 VS Code
  "DALi: Debug" 실행의 기본 창 크기가 휴대폰처럼 보이던 480×800에서 1920×1080으로 바뀌었습니다.
  다른 크기는 여전히 `--width`, `--height`로 지정합니다.
- **실행 위치를 말하지 않은 DALi 앱 요청은 먼저 물어봅니다.** "달리 앱 만들어줘"가
  `tizen-create-project`로 갔지만, DALi 앱은 `tizen-dali-desktop`으로 데스크톱 창용으로도
  만듭니다. 이제 어디서 실행할지 말하지 않으면 데스크톱 창(`tizen-dali-desktop` `create` →
  `run`)인지, 에뮬레이터·기기(`tizen-create-project`의 Platform/GBS 샘플 `dali-demo`)인지
  묻습니다. 이 규칙은 `tizen-create-project`의 라우팅 규칙, `tizen-dali-desktop` 스킬과
  에이전트(트리거에 "달리 앱 만들어줘", "달리 앱 실행해줘" 추가), 가드 프롬프트에 들어 있고, `tizen-install-app`은
  DALi 데스크톱 앱을 기기가 아니라 `tizen-dali-desktop run`으로 실행한다고 안내합니다.
  `docs/SKILLS_REFERENCE(.en).md`에도 이 질문을 적었습니다.
- **`dali-desktop check`가 더 이상 `verified`를 돌려주지 않습니다.** 검증을 마친 Ubuntu와
  Windows에서도 `false`였고, 이 값을 읽는 곳이 없었습니다.
- **`README.md`가 한 장 요약이 되었습니다.** 기존 빠른 가이드(`quick-guide.md`,
  `quick-guide.ko.md`)가 `README.md` / `README.ko.md`가 되고, 전체 README는
  `README_FULL.md` / `README_FULL.ko.md`로 옮겼습니다. `README.md#quick-start`, `#development`처럼
  전체 README의 절을 가리키던 링크는 이제 `README_FULL.md`를 가리키며, `quick-guide.md`는 더 이상
  없습니다. `docs/DEVELOPMENT_ENVIRONMENTS.md`에서 앱 개발 환경 6개(DotNET, Web, Native, TV, GBS,
  DALi 데스크톱)를 비교합니다.

### 수정

- **시간이 초과된 빌드가 컴파일러를 남기지 않습니다.** Linux와 macOS에서 시간이 초과되면
  빌드 스크립트와 그 아래의 모든 프로세스를 종료합니다. 전에는 셸만 종료되어 `ninja`와
  `cc1plus`가 계속 실행되었고, 멈춘 네이티브 빌드 한 번에 `cc1plus` 6개가 4일 동안 CPU를 100%
  사용했습니다. 이제 오류 메시지는 `Build failed (exit unknown)` 대신 빌드가 몇 분 만에 시간 초과로
  중단되었는지 알려 줍니다.
- **Mac의 GBS 빌드는 자신이 켠 VM을 다시 끕니다.** 전에는 `tizen-gbs` VM이 꺼져 있으면 빌드가
  켠 뒤 그대로 두어 메모리(기본 8 GiB)를 차지하고 배터리를 소모했습니다. 이제 빌드가 끝나면 다시
  끕니다. `gbs-env start`로 직접 켠 VM은 계속 켜 둡니다.

- `dali-desktop uitest`는 훅이 `ok` 뒤에 공백을 여러 칸 넣어도 성공한 단계를 집계합니다.

- **DALi 데스크톱 창이 노트북 화면에 들어갑니다.** `run`, `debug`와 생성되는 VS Code 실행
  설정의 기본 창 크기를 노트북 화면보다 컸던 1920×1080에서 1280×720으로 바꿨습니다. TV 에뮬레이터
  해상도로 보려면 `--width 1920 --height 1080`을 주세요.

- **DALi 데스크톱 문서가 기기용 빌드를 GBS로 안내합니다.** `DEVELOPMENT_ENVIRONMENTS`와 DALi
  데스크톱 가이드(한/영)는 기기·에뮬레이터용 DALi 앱을 Native 앱 흐름으로 만든다고 적었는데, Tizen
  11에서는 `dali_application.h`를 찾지 못하거나 `Dali::Application::New` 심볼이 없어 실패합니다. 이제
  `tizen-build-project`, `tizen-create-project`처럼 Platform `dali-demo` 프로젝트를 GBS로 빌드하라고
  안내합니다.

- **창에 GL 화면이 있을 때 에뮬레이터 스크린샷이 검게 나오지 않습니다.** GPU 가속을 켜면 에뮬레이터가
  화면을 GL로 그리기 때문에, 창 자체의 버퍼와 디바이스 안의 덤프가 검은 단색으로 나올 수 있습니다.
  이제 `tizen-screenshot`은 Linux에서 `xwd -id` 결과가 단색이면 화면 전체(root 창) 캡처에서 창 영역을
  잘라 냅니다. macOS용 호스트 단계도 추가했습니다. CoreGraphics로 에뮬레이터 프로세스의 창 중에서
  에뮬레이터 창을 찾아(IDE나 터미널 제목에도 들어가는 "tizen" 같은 일반 문자열로는 찾지 않습니다)
  `screencapture -l`로 캡처하고, 결과가 단색이면 `screencapture -R`로 창의 화면 영역을 찍습니다. 이 단계는
  화면 기록 권한이 필요하며, 권한이 없으면 그렇게 알려 줍니다. 모든 OS에서 에뮬레이터가 여러 개 떠 있으면
  `sdb devices`가 해당 시리얼에 표시하는 VM 이름이 제목에 들어간 창을, 없으면 가장 큰 에뮬레이터 창을 골라
  컨트롤러나 대화상자가 찍히지 않게 합니다. Windows는 프로세스로도 에뮬레이터 창을 알아보고, 제목 매칭보다 프로세스를 우선합니다.

- **`dali-demo` Platform 템플릿이 Tizen 11에서 검은 화면으로 남지 않습니다.** Tizen 11은 홈 화면이
  창을 띄워 주지 않으면 첫 DALi 창을 1×1 크기로 숨긴 채 만듭니다. 이제 템플릿이 `window.Show()`를
  호출하고, DALi 헤더에 있으면(DALi 3 / Tizen 11) `window.Maximize(true)`도 호출합니다. Tizen 10에서는
  CMake 검사가 이 호출을 뺍니다.
- **`DISPLAY is not set`일 때 사용할 X 서버를 알려 줍니다.** MCP 서버 같은 백그라운드 서비스는
  데스크톱 세션의 `DISPLAY`를 물려받지 않습니다. `/tmp/.X11-unix`에서 X 서버가 대기 중이면 에뮬레이터
  실행 진단이 그 번호를 알려 주고(`display_candidate`), `suggested_fix`가 `DISPLAY=:N`으로 다시
  실행합니다. 연결을 거부하는 X 서버에는 `xhost +local:`을 안내합니다.
- **Tizen 11 DALi 앱은 GBS로 안내합니다.** `tizen-build-project`가 `dali_application.h`를 찾지 못하거나
  `Dali::Application::New` 심볼이 없다는 오류는 Platform 프로젝트로 GBS 빌드해야 한다는 뜻임을
  설명하고, `tizen-create-project`는 에뮬레이터·디바이스용 Tizen 11 DALi 앱에 Platform `dali-demo`를
  씁니다.
- **소리가 거의 안 들리는 재생을 진단합니다.** 새 번들 분석 규칙 `audio_volume_low`
  (`tools/tizen-dlog-analyzer/rules/`)는 `audio-route` probe가 출력 볼륨을 9 % 이하(3 %는 약 -30 dB)로
  보여 주면 결론을 냅니다. 로그상으로는 재생이 되지만 거의 들리지 않는 경우입니다. 러너는
  `--rules-dir`로 다른 디렉터리를 지정하지 않으면 `investigate`와 `rules`에 번들 규칙을 넘기고,
  증상 맵이 "too quiet"나 한국어 표현을 놓치므로 `tizen-dlog-analyzer`는 소리 증상에
  `--profile audio`를 붙입니다.

## [1.13.0] — 2026-12-14

### 추가

- **Launch Emulator가 VM이 없으면 만들어서 켭니다.** 지금까지 `--vm-name` 없이
  `launch-emulator`를 실행하면, VM이 하나도 없을 때 "No emulator VMs exist yet"으로
  멈췄습니다. 이제는 설치된 플랫폼 중 가장 높은 버전으로 `tizen-vm`(`--profile tv`이면
  `tv-vm`)을 1080으로 만든 뒤, 다른 VM과 똑같이 켭니다. launch 옵션이 그대로 적용되고, 부팅에
  실패하면 실패로 보고하며, 첫 번째 경고에 새 VM 이름을 알려 줍니다. VM 생성 시간도 540초
  제한에 포함되므로, 생성이 오래 걸리면 부팅 대기 시간이 줄어듭니다. 남은 시간이 60초보다
  짧으면 실행하지 않고, 다시 실행할 명령을 알려 줍니다. VS Code의 **Launch Emulator** 명령도
  마찬가지입니다. VM이 하나도 없을 때만 만듭니다. 다른 VM은 있는데 해당 profile의 VM만 없을
  때, 없는 `--vm-name`을 줬을 때, `mobile`, `wearable`, `iot` profile은 여전히 오류입니다.

- **VS Code: 커맨드 팔레트 가이드.** `vscode/docs/command-palette-guide.ko.md`(영문:
  `command-palette-guide.md`)에서 Tizen AI 명령마다 묻는 항목, 옵션, 결과, 자주 겪는 문제를
  설명합니다.

- **VS Code: 관리자 권한이 필요한 단계를 터미널에서 열기.** 설치 후 관리자 권한이 필요한 단계(Ubuntu
  호스트 패키지, 에뮬레이터 네트워크·KVM·HAXM용 패키지 설정 스크립트)가 남으면, 커맨드 팔레트의 결과
  알림이 그 개수를 알려 주는 경고로 바뀌고 **Open in Terminal** 버튼을 보여 줍니다. 단계가 여러 개면
  목록에서 고르고, 고른 명령은 실행하지 않은 채 새 터미널에 입력해 둔 뒤 남은 단계를 다시 보여 줍니다. Windows에서는 관리자
  PowerShell용으로 **Copy Admin Command** 버튼이 명령을 복사합니다.

- **VS Code: Tizen AI: Install TV SDK.** TV SDK 확장을 설치하는 커맨드 팔레트 명령을
  추가했습니다. 기본은 Tizen 패키지 저장소에서 설치(`tv-sdk-install`)하고, 오프라인이면 가지고 있는
  TV SDK ZIP으로 설치(`tv-sdk-install-from-zip`)할 수 있습니다. `--zip-path` 옵션의 파일 선택 창은
  이제 `.zip` 파일만 보여 줍니다.

- **Ubuntu SDK 설치 시 SDK가 요구하는 호스트 패키지도 설치.** `tizen-sdk-install.sh`가 설치하는
  패키지마다 `pkg_list_ubuntu-64`의 `C-Prerequisites`(예: 에뮬레이터의 `libsdl1.2debian`,
  `bridge-utils`)를 읽어, root이거나 비밀번호 없는 `sudo`를 쓸 수 있으면 빠진 패키지를 `apt-get`으로
  설치합니다. 그렇지 않으면 `sudo apt-get install -y ...` 명령을 출력하고 SDK 설치는 그대로 끝나며,
  인라인 설치(VS Code, 독립 실행 CLI)는 이 명령을 경고로 돌려줍니다. 백그라운드(에이전트)
  설치는 빠진 패키지를 기록해 두고, 설치될 때까지 `--status`가 `STATUS=done` 다음 줄에 이 명령을
  출력하며, SDK 설치 스킬은 에이전트가 이를 사용자에게 전하도록 안내합니다. 호스트의 apt에 없는
  패키지(최신 Ubuntu의 `python2.7` 등)는 경고와 함께 건너뛰고, apt 패키지 목록이 비어 있으면
  `apt-get update`를 먼저 실행합니다. Windows와 macOS 패키지 목록에는
  이 필드가 없으므로 PowerShell 설치 스크립트는 바뀌지 않습니다.

- **SDK 설치 시 패키지 자체 설치 스크립트 실행.** 패키지 zip에는 Tizen Studio 패키지 매니저가 압축을
  푼 뒤 실행하는 `install.sh`(Linux, macOS) 또는 `install.bat`(Windows)이 들어 있는데, 설치 스크립트가
  이를 버리고 있었습니다. 이제 `tizen-sdk-install.sh` / `.ps1`과 `tizen-update-package.sh` / `.ps1`이
  이 스크립트를 보관했다가 모든 패키지 설치가 끝나면 검토한 목록(`lib/common.sh`, `lib/common.ps1`)에
  따라 처리합니다.
  - **실행** — SDK 폴더나 사용자 셸 프로필만 바꾸는 것: `efl-tools`, `<버전>-efl-tools`(pkg-config
    경로, `libudev` 링크, 폰트 캐시), `tizen-core`(오래된 rootstrap 캐시), `<버전>-tidlc`(프로필의
    TIDL / `actionc` 경로, Linux·macOS), `sdb`(셸 자동완성), `tuntaposx`(`tap.kext` 풀기, macOS).
    스크립트가 실패해도 설치 실패가 아니라 경고입니다.
  - **관리자** — `sudo`나 관리자 권한 프롬프트가 필요한 것: `<버전>-emulator-qemu-x86`,
    `emulator-supplements`, `heaptrack-prerequisites`, `webkit-prerequisites`, `intelhaxm`.
    실행하지 않고 `.package/admin-scripts`에 보관하며, Tizen Studio 패키지 매니저가 넘겨주던 변수
    (`TSUDO`, `OS_NAME`)를 포함한 명령을 `PACKAGE_SCRIPT_NEEDS_ADMIN=`으로 출력합니다. 사용자가 실행할
    때까지 `--status` / `-Status`가 다시 보여주고, 인라인 설치와 업데이트는 경고로 돌려주며, SDK 설치
    스킬이 사용자에게 전달합니다.
  - **건너뜀** — 바탕화면·메뉴 바로가기, IDE 브랜딩, 기본 에뮬레이터 VM, 아직 검토하지 않은 패키지,
    Windows의 `<버전>-tidlc`. 이 스크립트는 `setx -m "%path%;…"`로 시스템 PATH를 쓰는데, 사용자 PATH를
    함께 복사하고 1024자를 넘는 값을 잘라 버립니다.

- **VS Code: `tizen-sdk` CLI를 커맨드 팔레트에서 실행.** Tizen AI Extension에 `tizen-sdk` CLI를
  포함하고, 모든 명령을 고를 수 있는 **Tizen AI: Run SDK Command...**와 **Build Project**, **Install
  App**, **List Devices**, **Launch Emulator**, **List Templates**, **Create Project**, **Install SDK**를
  추가했습니다. Create Project는 설치된 플랫폼 버전을 최신순으로 보여 주고 가장 최신 버전을 추천하며,
  선택한 타입과 버전의 `list-templates` 결과에서 템플릿을 고르고, 완료되면
  **Open Project**를 제공합니다. 옵션은 모두 `tizen-sdk --schema`에서 읽어 오므로 빌드 옵션(`--build-type`, `--arch`, `--sign-profile`,
  `--clean`)도 전부 고를 수 있습니다. 명령은 VS Code 내장 Node로 별도 프로세스에서 실행되며,
  취소 가능한 진행 알림을 띄우고 로그는 **Tizen AI: SDK** 출력 채널에 남깁니다. `sdk-install`,
  `platform-install` 같은 설치 명령은 설치 스크립트를 `suggested_fix`로 돌려주지 않고
  직접 실행합니다(`TIZEN_SDK_INLINE_INSTALLER=1`). 신뢰한
  워크스페이스에서만 실행됩니다 (`vscode/README.md`).

- **`tizen-sanitizer`(ASan/LSan) 사용자 가이드.** 실제 디바이스에서 네이티브 앱의 메모리
  오류와 누수를 검사하는 과정을 안내하는 시나리오 가이드를 추가했습니다. 사전 조건(네이티브
  프로젝트, `build_type: Debug`, Tizen 10.0 이상은 `gcc`·9.0 이하는 `llvm`, 디바이스 1대), 단계별
  요청 문구, 보고서와 `file:line` 수정 위치를 읽는 법, 저장된 `reportASAN.txt` 재분석, 모든
  `SANITIZER_*` 오류 코드와 해결 방법을 담았습니다. README 워크스루, 문서 색인, 스킬
  레퍼런스에서 링크합니다 (`docs/debug/scenario-sanitizer-walkthrough.en.md`,
  `docs/debug/scenario-sanitizer-walkthrough.md`).

### 변경

- **VS Code: 설치 명령 이름에 관리 대상을 밝힙니다.** Tizen AI Extension의 설치 명령 이름을
  커맨드 팔레트와 Tizen AI 사이드바에서 **Install / Re-sync Skills**, **Show Skill Install
  Status**, **Remove Installed Skills**, **Show Skill Install Log**로 바꿨습니다. 명령 ID는
  그대로입니다 (`vscode/README.md`).

### 수정

- **Windows: 에뮬레이터 실행이 실패하면 원인을 알려 줍니다.** Windows에서는 결과가 em-cli의
  `Error: Failed to start this VM.`에서 끝났습니다. 이제 `launch`와 `create --launch`가 원인과
  해결 방법을 알려 줍니다. 스킨이 없으면 `modify --skin 1`, `emulator-v2` 실행 파일이 없으면 설치된
  `emulator`를 가리키는 `--emulator-path`로 실행하며, 이 명령은 `suggested_fix`에도 하나로
  들어갑니다. 다른 SDK 설치로 만든 VM이라 원본 이미지가 없으면 같은 플랫폼과 크기로 다시 만들거나 그
  플랫폼부터 설치하라고 안내합니다. 지우면 VM의 데이터가 사라지므로 이 안내는 "사용자에게 먼저 물어볼
  것" 제목 아래에 따로 보여 줍니다. 그 실행의 `emulator.log` 마지막 15줄도 함께 보여 줍니다.

- **스크립트 설치도 플러그인 캐시 버전을 하나만 남깁니다.** `setup.sh` / `setup.ps1`(이를 부르는
  `setup-all` / `setup-remote` 포함)이 새 버전을 복사한 뒤
  `~/.<host>/plugins/cache/tizen-platform/tizen-sdk-skills/` 아래의 다른 `X.Y.Z` 폴더를 지웁니다.
  VS Code 확장은 이미 이렇게 동작했습니다. 이전에는 버전마다 거의 같은 사본이 쌓였습니다. 업데이트
  중에 열려 있던 세션은 다시 시작하세요.

- **VS Code: 한 번에 한 창만 설치합니다.** 확장을 업데이트하면 열려 있는 VS Code 창마다
  동시에 자동 동기화를 시작해 같은 폴더를 함께 지우고 복사했고, 그 결과 일부 에이전트와 스킬이
  빠진 채 설치될 수 있었습니다. 이제 설치, 자동 동기화, **Remove Installed Skills**는 잠금
  폴더(`~/.tizen-sdk-skills-install.lock`)를 잡은 창에서만 실행됩니다. 잠금이 잡혀 있으면 자동
  동기화는 건너뛰고, 수동 실행은 그 사실을 알립니다. 설치 중 종료된 창이 남긴 10분 넘은 잠금은
  넘겨받습니다 (`vscode/src/install/lock.ts`).

- **CLI 시작 비용과 파일 시스템 조회를 줄였습니다.** Node 및 디스크 공간 확인 러너는
  사전 점검 모듈만 불러옵니다. `job list`는 디렉터리를 한 번 읽어 오래된 작업을 정리하며,
  만료된 작업이 그 ID 뒤에 점이 붙은 ID의 최근 작업(예: `foo`와 `foo.bar`)의 메타와 로그를
  더 이상 지우지 않습니다.
  RDS는 입력 파일과 네이티브 빌드 산출물을 해싱할 때 앞선 `stat` 조회에서 얻은 파일 크기를
  재사용합니다.

- **패키지 목록 다운로드에 180초 연결 제한을 둡니다.** `tizen-platform-install`,
  `tizen-download-emulator-package`, `tizen-download-mobile-platform`, `tizen-tv-sdk-install`,
  `tizen-update-package`가 저장소의 패키지 목록(과 IoT 확장 카탈로그)을 시간 제한 없이 받았습니다.
  이제 `.sh`는 `curl --connect-timeout 180`을, `.ps1`은 `Invoke-WebRequest -TimeoutSec 180`을
  씁니다. Windows PowerShell 5.1은 이 제한을 서버가 응답을 시작할 때까지에만 적용합니다(이전에는
  제한 없음). 둘 다 다운로드 자체에 걸리는 시간은 제한하지 않으므로, 느려도 데이터를 받고 있는
  다운로드는 끊기지 않습니다. 다운로드 도중 서버가 전송을 멈추는 경우는 아직 다루지 않습니다.

- **`list-templates`가 첫 실행에서도 SDK 템플릿 목록을 한 번만 읽습니다.** 플러그인의 커스텀
  native 템플릿을 SDK에 동기화하는 실행은 프로필을 고르려고 한 번, 동기화 뒤에 또 한 번
  `tz list templates`를 실행했습니다. 이제 `TIZEN_TZ_PROFILE`로 고정한 프로필이나 설치된 가장
  높은 `platforms/tizen-X.Y`에 대해 먼저 동기화하고 그다음 목록을 읽습니다. 목록이 그 디렉터리와
  다른 프로필을 가리키고 그 동기화가 템플릿을 추가한 SDK에서만 두 번째 목록 읽기가 남습니다.

- **gdb·.NET 디버그 스크립트와 `dlog-analyzer`의 대기 시간이 줄었습니다.** `tizen-gdb-debug`와
  `tizen-dotnet-debug`의 attach 모드는 이미 1초마다 확인하는 PID 폴링 앞에서 2초를 더 잤는데, 이
  sleep을 없앴습니다. `dlog-analyzer`의 앱 실행은 PID를 찾으려고 3초, 이어서 2초를 기다렸습니다. 이제
  1초마다 확인하며 최대 대기는 같은 5초입니다.

- **`tizen-sanitizer`의 `llvm-symbolizer was not found` 경고가 실제로 있는 패키지를
  안내합니다.** SDK에 없는 `tizen-sanitizer` 온디맨드 패키지를 설치하라고 안내하던 것을, 경고
  메시지, 스킬·에이전트 문서, 스킬 레퍼런스, sanitizer 가이드 모두 SDK의
  `tools/user-demand/symbolizer_<version>_<arch>.tar.gz`(armv7l은 `armel`, i586/i686은 `i386`,
  `x86_64`, aarch64용 없음)를 호스트에서 풀어 디바이스의 `/usr/bin`에 push하도록 고쳤습니다. 이
  절차는 실제 디바이스에서 아직 검증되지 않았다고 표시합니다 (`common/lib/core/sanitizer.js`,
  `common/agents/tizen-sanitizer.md`, `common/skills/tizen-sanitizer/SKILL.md`,
  `docs/SKILLS_REFERENCE*.md`, `docs/debug/scenario-sanitizer-walkthrough*.md`).

- **Platform GBS 가이드가 더 이상 DALi `Stage` 사용을 안내하지 않습니다.** "Stage 헤더 포함"
  섹션이 `#include <dali/devel-api/common/stage.h>`를 필수라고 안내해, 에이전트가 폐기된
  `Stage` 클래스로 새 코드를 작성하게 만들었습니다. 이제 `dali-demo` 템플릿과 같은
  `application.GetWindow()` 방식을 보여 주며, "'Stage' was not declared" 트러블슈팅 항목도
  devel-api 헤더를 추가하는 대신 `Window`로 옮기라고 안내합니다
  (`docs/platform-gbs-build.en.md`, `docs/platform-gbs-build.md`).

## [1.12.0] — 2026-12-07

### 추가

- **`tizen-sanitizer` 스킬·에이전트 — 네이티브 앱 ASan/LSan 메모리 오류 프로파일링.**
  새 `common/lib/core/sanitizer.js` 엔진과 `common/lib/cli/sanitizer-cli.js` 러너에
  `start` / `stop` / `analyze` 액션을 추가했습니다: 하드 전제 조건(네이티브 프로젝트, Debug
  빌드, `gcc`/`llvm` 컴파일러와 플랫폼 규칙 gcc ≥ 10.0 / llvm ≤ 9.0), `tizen_native_project.yaml`
  의 `cflags`/`ldflags`에 샌타이저 플래그 임시 주입(주입 → 빌드 → 설치 → 되돌리기)에는 스테일
  실행 복구가 포함됩니다 — 주입 전 내용은 플래그를 쓰기 전에 사용자별
  `~/.tizen-sdk-skills/sanitizer/` 상태 디렉터리의 `0o600` 마커 파일에(프로젝트 안이나 공유
  temp 디렉터리가 아니며, 프로젝트에 남은 마커가 커밋될 수 없습니다) 보관되고, 다음 `start`는
  (YAML이 여전히 그 내용에 이 모듈의 sanitizer 플래그가 더해진 상태일 때만 — 맞지 않는 마커는
  중단된 실행이 플래그를 남겼을 수 있음을 알리는 경고와 함께 버려짐) 그 내용을 먼저 복원하므로
  빌드 도중 죽은 실행이 플래그를 남기지 않습니다,
  `sdb launch_app <pkgId> "__AUL_SDK__ ASAN ASAN_OPTIONS=…"`로 계측 앱 실행, 디바이스 측
  로그를 `reportASAN.txt`로 취합(GCC의 PID별 로그), 프로젝트로 `sdb pull`, 디바이스 정리 및
  패키지 제거, 리포트 파싱(오류·제목·부제목·스택 프레임·사용자 코드 `file:line:column` 위치)을
  Standard JSON Envelope로 반환 — 파싱된 구조가 VS Code 확장의 샌타이저 웹뷰를 대체하며
  서버/클라이언트 계층은 없습니다 (`common/skills/tizen-sanitizer/SKILL.md`,
  `common/agents/tizen-sanitizer.md`, `common/lib/tests/sanitizer.test.js`).

- **모든 `tizen-sdk-skills` SKILL.md 파일에 스킬 제목(H1) 추가.** `common/skills/` 아래에서
  프런트매터 바로 다음 서브에이전트/러너 안내로 바로 시작하던 28개 스킬 문서가 이제 문서
  컨벤션(손으로 쓴 문서에는 H1 하나)에 맞춰 H1 제목을 첫 콘텐츠 헤딩으로 시작합니다.
  `tizen-cli/` 사본이 이미 쓰던 제목을 그대로 재사용했고(예: `# Build Tizen Project`,
  `# Tizen Create Emulator`, `# Tizen Handoff Notes`), `tizen-gtest`, `tizen-guide`,
  `tizen-handoff`에는 새로 맞는 제목을 붙였습니다 (`common/skills/*/SKILL.md`).

- **`tizen-gtest` 문서: gtest 결과 검토 방법.** `tizen-gtest` 스킬/에이전트 문서에
  테스트 항목이 `src/*_test.cpp`의 `TEST(Suite, Name)` / `TEST_F(Fixture, Name)` 선언이며
  프레임워크가 자동으로 찾아 등록한다는 설명, 에이전트가 보여 주는 결과 출력의 줄별 주석
  (`[ RUN      ]` 시작, `[       OK ]` 통과, 실제/기대값이 담긴 `file:line: Failure`),
  그리고 검토 순서가 추가되었습니다: 마지막 `[  PASSED  ]` / `[  FAILED  ]` 요약을 먼저 읽기,
  모든 `[ RUN      ]`에 판정 줄이 짝지어지는지 확인(짝이 없으면 해당 항목이 프로세스를
  크래시시킨 것), 실패의 `file:line`을 수정 지점으로 열기, `--gtest_filter=Suite.Test`를
  실행 명령에 붙여 실패 항목만 다시 실행
  (`common/skills/tizen-gtest/SKILL.md`, `common/agents/tizen-gtest.md`,
  `docs/SKILLS_REFERENCE.en.md`, `docs/SKILLS_REFERENCE.md`).

- **`tizen-build-project`가 Apple Silicon 툴체인 결함을 사전 확인하고 `toolchain_host_libs_missing`를
  보고합니다.** ARM Mac에서 Tizen SDK의 Intel `gcc-14.2` 툴체인은 로드 커맨드에 Intel Homebrew 경로
  (`/usr/local/opt/isl/lib/libisl.23.dylib`, `/usr/local/opt/zstd/lib/libzstd.1.dylib`)를 하드코딩한
  `x86_64` Mach-O 바이너리입니다. Apple Silicon에는 이 경로가 없어 dyld가 기동 시 `cc1`을 죽이고,
  `tz build`는 첫 `.o`에서 `internal compiler error: Abort trap: 6`만 보여 프로젝트가 깨진 것처럼
  읽혀 에이전트가 긴 재시도·진단 루프에 빠졌습니다. 이제 러너는 macOS에서 Native 프로젝트를
  컴파일하기 전에 SDK의 `gcc`로 간단한 `.c`를 컴파일하고, dyld/ICE 서명이 감지되면 일반적인
  `build_failed` 대신 새 카테고리 `toolchain_host_libs_missing`(`TIZEN_SDK_BUILD_E003`)로 중단합니다.
  이미 그 서명을 담은 빌드 로그도 같은 카테고리로 분류됩니다. `errors[0].message`는 스스로 충분한
  정보를 담습니다(원인, 명령 한 줄로 하는 dyld 확인, sudo·무권한 두 가지 수정법, hardened runtime으로
  서명된 `tz`/`ninja`가 `DYLD_FALLBACK_LIBRARY_PATH`를 제거한다는 안내). Platform(GBS)과 Web/DotNET
  빌드는 이 탐지를 건너뛰고, macOS가 아닌 호스트는 영향이 없습니다(`common/lib/core/project.js`).

### 수정

- **`build-project --arch`가 이제 네이티브 `.tpk` 프로젝트도 해당 아키텍처로 빌드합니다.**
  이전에는 Platform 프로젝트의 GBS 대상만 골랐기 때문에, 네이티브 프로젝트에 `--arch armv7l`을
  줘도 x86_64 `.tpk`가 나왔습니다(tizen-cli가 기본값 `x86_64`를 항상 넘겨 "무시됨" 경고도 나오지
  않았습니다). `tz build`에는 arch 옵션이 없으므로, 빌드 스크립트가 `--arch`를
  `tizen_native_project.yaml`에 `tz set -A`로 기록하고(`armv7l` → `arm`, `i586` → `x86`) 다시
  읽어 확인합니다. `tz set`은 모르는 값에도 0으로 끝나기 때문입니다. 이후 빌드가 실패하면
  (예: x86 rootstrap이 없는 tizen-10.0에서 `i586`) 이전 `arch:`로 되돌립니다. 기록한 값은 이후
  빌드에도 유지되며 Envelope 경고로 알립니다. `--arch`는 지정했을 때만 스크립트로 전달되고
  (Windows는 `-Arch`), Platform 빌드는 여전히 기본 `x86_64`, `--arch` 없는 네이티브 빌드는
  yaml의 arch를 그대로 쓰며, tizen-cli는 더 이상 기본값을 넘기지 않습니다. DotNET/WebApp/RPK는
  계속 경고와 함께 무시합니다
  (`common/scripts/tizen-build-project/tizen-build-project.{sh,ps1}`,
  `common/lib/core/project.js`, `tizen-cli/src/command-specs/project.ts`, build-project
  스킬/에이전트 문서, `common/lib/tests/build-project-arch.test.js`).

- **`list-templates`가 `tz list templates`를 최대 일곱 번이 아니라 한 번만 실행합니다.**
  `tizen-create-project` 스크립트가 프로필, 유형별 목록, TV 프로필, TV 목록, `PROFILES=` 줄마다
  `tz list templates`(한 번에 수 초)를 따로 실행해, Windows에서 `list-templates` 한 번에 약 50초가
  걸려 TC 제한 30초를 넘었습니다. 이제 두 스크립트 모두 실행당 목록을 한 번만 받아 재사용하고,
  커스텀 템플릿 동기화가 실제로 템플릿을 복사하거나 등록했을 때만 다시 받습니다. 출력은 같습니다.
  Windows PC에서 스크립트 실행 시간이 51초에서 21초로 줄었고 `list-templates` CLI TC 두 개가
  약 24초로 통과합니다. 느린 PC와 설치 직후 첫 실행(여전히 두 번 받음)을 위해 두 TC의
  `timeout_sec`를 60으로 올렸습니다
  (`common/scripts/tizen-create-project/create-project-app.ps1`,
  `common/scripts/tizen-create-project/create-project-app.sh`,
  `tests/tc/project/list-templates.happy.yaml`, `tests/tc/project/list-templates.by-type.yaml`).

## [1.11.0] — 2026-11-27

### 수정

- **`TIZEN_SDK_PATH`가 이제 `~/.tizen.sdk.path.config`를 따릅니다.** 러너는
  설정 파일에서만 SDK 경로를 읽기 때문에, 이전 설치가 남긴 `TIZEN_SDK_PATH`가
  셸(그리고 직접 입력한 `sdb`)을 다른 SDK로 계속 가리켰고 모든 러너가
  "Ignoring TIZEN_SDK_PATH=…"를 출력했습니다. 이제 `sdk-init`과 설치 흐름이
  영구 값을 맞추며, 설정 파일에 이미 같은 경로가 있을 때도 맞춥니다
  (`common/lib/core/sdk-env.js`). Windows는 사용자 `TIZEN_SDK_PATH`와 사용자
  `Path`의 이전 SDK `bin` / `tools` / `tools\tizen-core` 항목을 바꿉니다.
  `Path`는 변수를 풀지 않은 원문 그대로 레지스트리 값 형식을 유지해 읽고 쓰므로
  `%VAR%` 항목이 보존되고, Base64로 읽어 오므로 콘솔 코드페이지 때문에 한글
  같은 비ASCII 항목이 깨지지 않습니다. Linux/macOS는 `~/.zshrc`, `~/.bashrc`,
  `~/.bash_profile`, `~/.profile`에 이미 있는 `export TIZEN_SDK_PATH=…`의 값만
  바꾸고 줄의 나머지는 그대로 둡니다. 결과의 `env_updated`에 바뀐 항목이 나오고,
  새 터미널을 열라는 `env_note`가 붙습니다. SDK 설치 스크립트도 같은 일을
  합니다: `tizen-sdk-install.sh`는 낡은 프로필 export를 건너뛰지 않고 고쳐 쓰고,
  `tizen-sdk-install.ps1`은 사용자 `Path`의 이전 SDK 항목을 덧붙이기만 하지 않고
  바꿉니다. TC 실행기(`tests/runner.mjs`)는 `TIZEN_SDK_ENV_SYNC=0`을 넘기므로
  `sdk-init.explicit-path`(`--sdk-path /tmp`) 같은 `sdk-init` TC가 실제 사용자
  환경변수를 바꾸지 않습니다.

- **`tizen-ecp` 배터리 명령이 더 이상 "Not supported commands."로 실패하지
  않습니다.** 러너가 현재 플랫폼 빌드에는 존재하지 않는 ecp-cli 문법
  (`battery set <n>`)을 가정하고 있었습니다. 실제 배터리 문법은
  `battery level <n>`, `battery charger on|off`, `battery status`입니다.
  배터리 인텐트는 이제 자연어 표현을 이 문법에 맞춰 변환합니다
  ("set the battery level to 50" → `battery level 50`, "battery 75" →
  `battery level 75`, "turn the battery charger off" → `battery charger off`)
  — 배터리 문법에 맞는 표현은 필러 단어 처리 전에 변환되므로 "level"이
  배터리 구문에서 사라지지 않습니다. 또한 `"help <device>"`가
  디바이스 토큰을 유지해 ecp-cli가 해당 디바이스의 명령을 출력합니다
  (`help battery`) — 이전에는 조용히 버려졌습니다.

- **`tizen-sdk --doctor`가 더 이상 stderr에 Node.js `DEP0190`
  DeprecationWarning을 출력하지 않습니다.** `tizen-cli/src/doctor.ts`의 명령
  확인이 인자 배열과 `shell: true`를 함께 넘기던 것을, 이제
  `sh -c 'command -v "$1"'`로 실행하고 명령 이름은 `$1`로 넘깁니다.

### 추가

- **`tizen-gtest` 스킬/에이전트 — 네이티브 Google Test.** 기존 러너로 네이티브
  Tizen 앱(`project_type: test_runner`)의 gtest 테스트를 생성·빌드·설치·실행합니다:
  `project-manager-cli.js`의 `create --type native --template gtest`,
  `build --build-type Test`, `install --run`으로 패키지를 만들어 설치하고,
  `sdb-helper` 러너로 설치된 바이너리의 gtest stdout을 수집합니다
  (`root on` → 실행 → `root off`). test_runner 앱이 실행 직후 종료되는 것은
  정상이지 크래시가 아니며, 설치 Envelope의 경고가 오해를 부르지 않도록 스킬이
  이를 명시합니다. `common/skills/tizen-gtest/SKILL.md`와
  `common/agents/tizen-gtest.md`를 추가했고, 러너·CLI 커맨드는 새로 없습니다.
  `README*.md`, `llms.txt`, `docs/`의 개수 표기도 함께 갱신했습니다
  (스킬 33개 / 에이전트 27개).

- **`tizen-guide` 스킬 — 문서 안내.** tizen-agent-skills 플러그인 사용법을
  묻는 질문에 답하고 알맞은 가이드를 안내합니다. 저장소 루트 `llms.txt`에
  등록된 문서만 근거로 쓰며(GitHub `main`의 raw URL에서
  읽고, 로컬 clone은 오프라인일 때만 사용), 참고한 문서 링크를 함께 제시합니다. 이후 추가되는 플러그인도
  `llms.txt`에 문서를 등록하면 자동으로 안내 대상이 됩니다. 러너와 `tizen-cli`
  커맨드는 없으며, 실행 요청은 계속 해당 `tizen-*` 스킬이 처리합니다.

- **`tizen-ecp` 스킬/에이전트 — Emulator Control Panel (ecp-cli)**. **실행 중인**
  에뮬레이터에 대해 Emulator Control Panel 요청 하나를 새 `ecp-cli.js` 러너
  (`common/lib/cli/`, 코어는 `common/lib/core/ecp.js`)로 실행합니다:
  `ecp-cli --version <V> --profile <P> help`로 플랫폼 버전이 지원하는 기기 목록을
  조회하고, `help`로 명령 표면을 확인하며, `battery` 같은 기기 명령은
  `ecp-cli [--target <vm|serial>] …` 형태로 자연어 요청(`--request`, 선택적
  `--target` / `--version` / `--profile`)에 대한 인트 매칭을 거쳐 실행합니다.
  에뮬레이터가 하나 이상 실행 중이어야 하며, 없으면 `tizen-launch-emulator`를
  가리키는 `TIZEN_SDK_ECP_E004` `device_not_found` 봉투를 반환합니다. 독립 CLI에
  `tizen-sdk ecp` 커맨드 추가, 직접 `ecp-cli` 실행을 차단하는 PreToolUse 훅 규칙
  (Rule 21), tizen-cli용 `tizen-ecp` 미러 스킬도 함께 추가했습니다.

- **`--default` 생성 — SDK 자체 기본 에뮬레이터 VM을 정식 점(dotted) 이름으로.**
  `emulator-manager-cli.js create --default --platform <image>` (스탠드얼론
  CLI의 `tizen-sdk create-emulator --default` / `tizen-sdk emulator-manager
--default`, 그리고 `tizen-emulator-manager.{ps1,sh}`의 `-DefaultName`/`-D`
  플래그)은 em-cli 자체의 기본 VM 모드(`em-cli create -d`)를 사용합니다:
  em-cli가 `default-<platform>`이라는 이름을 SDK의 정식 기본 VM 이름으로
  바꾸고(`tizen-10.0-x86_64` → `T-10.0-x86_64`, `tv-samsung-10.0-x86_64` →
  `T-samsung-10.0-x86_64`), 이때 em-cli의 `A-Za-z0-9-_` VM 이름 문자 검사를
  건너뜁니다. 따라서 네이티브 Emulator Manager와 Tizen VS Code 확장이 만드는
  점이 들어간 기본 VM 이름을 러너로도 만들 수 있습니다 — 일반
  `create --vm-name T-10.0-x86_64`은 이 검사에 걸려 거절됩니다. `--default`는
  `--platform`이 필요하고 플랫폼의 기본 템플릿(1080)을 적용하며,
  `--vm-name`, `--size`, `--template`, `--raw-image-path`와 함께 쓰거나
  `--profile tv` 없이 `tv-samsung-*` 플랫폼을 주면 거절됩니다. 새 동작:
  `tizen-download-emulator-package`와 `tizen-tv-sdk-install`은 이제 설치 후
  단계에서, 설치한 플랫폼의 기본 VM이 없으면 이 모드로 만듭니다. 대상 버전의
  이미지만 해당하며(디스크에 이미 있는 다른 플랫폼은 건드리지 않음), 여러
  아키텍처 이미지를 제공하는 플랫폼(tizen 9.0은 `x86`과 `x86_64`)에서는
  이미지마다 기본 VM을 하나씩 만듭니다(`tizen-9.0-x86` → `T-9.0-x86` 포함).
  대상 버전은 `download-emulator-package`에 새로 생긴 `result.platform_version`
  (요청한 버전, 없으면 마커에 기록된 최신 버전)에서 가져옵니다.

## [1.10.0] — 2026-11-20

### 추가

- **`device-manager --action list` (`device-manager-cli.js list`)**. `sdb devices`가
  보고하는 모든 장치를 시리얼, 상태(`device` / `offline` / `locked` /
  `unauthorized`, 그 밖에 `no permissions` 같은 sdb 상태. 알아보지 못한 줄은
  경고로 보고), 유형(`emulator` / `usb` / `remote`)과 함께 나열하고
  `device_count`, `online_count`를 반환합니다. 대기하거나 장치 스크립트를
  실행하지 않습니다. 장치가 0대여도 `device_not_found`가 아니라 경고가 붙은
  성공 Envelope입니다. 기본 `start` 동작은 그대로 장치 하나를 반환하며,
  명령 설명과 `tizen-device-manager` SKILL.md 두 곳에 동작별 역할을 적었습니다.
- **릴리스 zip에서 tizen-sdk CLI 설치 (`common/setup/setup-tizen-sdk.sh` /
  `.ps1` / `.bat`)**. 클론이나 빌드 없이 빌드된 tizen-cli 플러그인을 설치합니다.
  tizen-agent-skills 릴리스의 `tizen-sdk-v<version>.zip` 에셋을 찾아(기본값은
  최신 릴리스, `--release <tag>`로 고정. 에셋 버전은 플러그인 자체 버전이라
  익명 호출에 제한이 있는 GitHub API 대신 릴리스 페이지를 파싱합니다),
  `dist/` 번들을 `~/.tizen-sdk-cli`에 설치하고 `tizen-sdk` 셈(`bin/`을 PATH에
  추가)을 만들고, `--capabilities`로 검증한 뒤 설치가 성공하면 내려받은 zip을
  삭제합니다. `--dir`로 다른 설치 디렉터리를 고르고, `--tizen-cli`로
  `tizen-cli plugin install`까지 실행하고, `--keep`으로 zip을 유지할 수
  있습니다. zip은 esbuild 번들이라 Node.js 22+만 있으면 됩니다.

- **클론 없이 설치 (`common/setup/setup-remote.sh` / `.ps1` / `.bat`)**. 저장소를
  클론하지 않고 플러그인을 설치합니다. GitHub에서 tizen-agent-skills 소스 zip을
  내려받고(`--ref`로 브랜치나 릴리스 태그 지정, 기본값 `main`), 압축을 푼 복사본에서
  기존 설치 스크립트를 실행한 뒤, 설치가 성공하면 내려받은 소스(zip과 압축 푼
  디렉터리)를 삭제합니다. 설치가 실패하거나 `--keep`을 주면 디버깅을 위해 남겨
  둡니다. `--harness <name>`으로 네 호스트 대신 하나만 설치할 수 있고,
  `--skip-validation`과 `--no-restart`는 그대로 전달됩니다. 자기 완결적이라
  다운로드한 스크립트를 바로 실행할 수 있고(`bash <(curl -fsSL <raw-url>)`),
  Windows에서는 `.bat`/`.ps1` 버전을 씁니다.
- **SDK 설치 러너에 `--path <dir>` 옵션** (`sdk-install-cli.js`, 별칭 `-Path`,
  `tizen-cli tizen-sdk sdk-install`에도 추가). 사전 점검이
  `~/.tizen.sdk.path.config`(기본 `~/tizen-sdk`) 대신 `<dir>`을 확인하고, 설치
  스크립트에 `--path` / `-Path`로 넘깁니다. 맨 앞의 `~`는 홈 디렉터리로
  바뀌며, `--repo-url`과 함께 써도 전달됩니다. envelope의 재실행 안내에도
  같은 `--path`가 들어가서 설치 후 확인이 같은 디렉터리를 봅니다. 값 없이
  `--path`만 주면 `invalid_parameters`로 실패합니다.

- **dlog-analyzer 러너에 `--full` 플래그** (`dlog-analyzer-cli.js`와
  `tizen-cli` 명령 사양). 분석기의 토큰 예산은 에이전트의 컨텍스트 창을 보호하려고
  텍스트 출력을 잘라냅니다. `--full`은 완전한 로그나 보고서를 받아야 하는 클라이언트를
  위한 명시적 예외입니다. `error-analyze`, `app-log`, `search`, `investigate`,
  `kernel analyze`가 받아 네이티브 바이너리로 전달합니다(TizenDLogAnalyzer
  PR #226; 플래그를 담은 동봉 바이너리 필요). `search`에서는 `--max-matches`도
  무시합니다. 스킬에 사용 원칙을 문서화했습니다 — 기본은 예산을 적용하고, 사용자가
  잘리지 않은 완전한 출력을 명시적으로 요구하거나 `... N more omitted`에 잘린
  내용을 물었을 때만 `--full`을 씁니다. 파일 모드도 같은 조건입니다 —
  `error-analyze --file`, `app-log --file`, `kernel analyze --file`도 전달합니다
  (`app-log --file`은 지금까지 플래그를 버렸습니다). 예산을 적용하는 모든 명령의
  argv 빌더를 러너 코어에서 내보내(`buildErrorAnalyzeArgs`,
  `buildErrorAnalyzeFileArgs`, `buildAppLogArgs`, `buildAppLogFileArgs`,
  `buildInvestigateArgs`, `buildKernelAnalyzeArgs`, `buildKernelAnalyzeFileArgs`)
  단위 테스트로 검사하므로, 전달 라인이 지워지면 테스트가 실패합니다. 빌더는
  `--full`이 겹쳐 쓰는 플래그(`--max-lines`/`--max-chars`, `search`의
  `--max-matches`, `investigate`의 `--budget`/`--budget-tokens`)를 바이너리가
  무시하리라 기대하지 않고 argv에서 생략합니다.

- **핸드오프 노트 — Claude Code·Codex CLI·Cline이 서로의 Tizen 작업을 이어받습니다.**
  새 `tizen-handoff` 스킬과 `common/lib/cli/handoff-cli.js` 러너(`show`, `init`)가 프로젝트별
  마크다운 노트 폴더를 읽고 생성합니다. 설정할 것은 없습니다: 의미 있는 러너 호출 —
  프로젝트 생성 / 임포트 / 삭제와 빌드, 설치, 에뮬레이터·디바이스 작업, 파일 전송,
  스크린샷, 원격 디바이스, 로그 수집과 디버깅, SDK / 플랫폼 / 패키지 설치와 인증서 변경 —
  은 모든 스킬의 러너가 거쳐 가는 `common/lib/cli/cli-runner.js`의 `applyHandoff()`가 자동으로
  기록합니다. 읽기 전용 호출(list, check, status)은 건너뛰어 중요한 항목이 묻히지 않습니다.
  노트는 프로젝트 **밖**인 `~/.tizen-sdk-skills/handoff/<project>-<id>/`에 실제 경로를 키로
  저장되므로, Tizen 웹 프로젝트가 `.wgt`에 노트를 패키징하는 일이 없고 git에도 보이지 않으며,
  두 에이전트가 경로를 다르게 적어도 같은 폴더를 씁니다. `STATE.md`와 `DECISIONS.md`는
  에이전트가(의도), `LOG.md`·`BUILDS.md`·`DEVICES.md`·`DEBUG.md`·`ENVIRONMENT.md`는 러너가
  추가 전용으로 기록합니다. 해당 프로젝트의 직전 항목이 다른 에이전트의 것이면 envelope에
  "Handoff notes:"로 시작하는 경고가 하나 붙어 먼저 읽을 폴더를 알려 줍니다. 인증서 명령은
  액션과 상태만 기록하고 결과 데이터는 절대 기록하지 않으며, 출력이 마스킹되지 않는 러너는
  아예 기록하지 않으므로 비밀 값이 노트에 들어가지 않습니다. 기록이 러너를 깨뜨리는 일은
  없습니다: 모든 쓰기를 감싸고 실패는 삼키므로 envelope과 종료 코드는 그대로입니다.
  `TIZEN_HANDOFF=0`은 기록을 끄고, `TIZEN_HANDOFF=existing`은 폴더가 이미 있는 경우에만
  기록하며, `TIZEN_HANDOFF_HOME`은 상위 폴더를 옮기고, 128 KB를 넘는 추가 전용 파일은
  `archive/`로 이동합니다. 가드 훅(`common/hooks/`, `cline/hooks/`)에도 작업 전에 확인하고
  멈출 때 인계하라는 규칙이 추가되었습니다.

### 변경

- **SDK 설치 사전 점검이 설치 드라이브의 여유 공간을 측정**
  (`sdk-install-cli.js`, `sdk-install-custom-repo-cli.js`): 홈 디렉터리 대신
  SDK 경로에서 가장 가까운 실제 디렉터리를 측정하므로, 다른 드라이브에 있는
  설정 경로나 `--path` 대상도 올바른 디스크 기준으로 검사합니다.

- **번들 `tizen-dlog-analyzer` 바이너리를 0.3.0으로 업데이트하고 macOS 바이너리를 CPU
  아키텍처별로 고릅니다.** PyInstaller 단일 파일 번들 네 개를 모두 리빌드했고 `NOTICE.md`에
  새 크기와 SHA-256 해시를 갱신했습니다(Linux는 `--version`으로 확인:
  `Tizen DLog Analyzer v0.3.0`). `common/tools/tizen-dlog-analyzer/macos/`에는 아키텍처별
  번들이 들어 있습니다(Intel Mac용 `x86_64/tizen-dlog-analyzer`, Apple Silicon용
  `arm64/tizen-dlog-analyzer`). `common/lib/core/dlog-analyzer.js`의 `resolveBinary()`가
  `process.arch`로 디렉터리를 고르고, 네이티브 빌드가 없으면 다른 macOS 빌드(Rosetta)로
  대체합니다. 아치 분리 이전의 평면 경로(`macos/tizen-dlog-analyzer`)는 마지막 후보로 남아
  이전 플러그인 버전이 설치한 캐시도 계속 쓰입니다. 네이티브 아치 번들이 없으면
  다른 macOS 빌드(Rosetta)를 고르며, 바이너리가 만드는 모든 envelope에 폴백을
  알리는 경고가 붙어 부분 설치를 알 수 있습니다. 리빌드된 macOS x86_64 번들은 이전 0.2.9a0
  빌드와 비트 단위로 같지 않으므로, 네 번들 중 하나라도 받거나 미러링한 사본은 `NOTICE.md`의
  해시로 검증하세요.

### 수정

- **모든 장치 명령이 `device-manager list`와 같은 규칙으로 `sdb devices`를
  읽습니다.** 대상 장치를 고르는 데 쓰이던 `parseDevices`(스크린샷, 설치,
  sdb-helper, remote-device, samsung-duid)는 둘째 단어가 상태 이름이기만 하면
  장치로 받아서, `target device not found` 같은 메시지를 `target`이라는 장치로
  착각할 수 있었고 `no permissions` 같은 상태의 장치는 빠뜨렸습니다. 이제
  `common/lib/core/sdb.js`의 공용 `parseDeviceTable`을 씁니다. 장치 줄은
  `List of devices attached` 헤더 뒤에 있고, 열 간격(sdb는 각 열을 공백으로
  채운 뒤 탭으로 끝냄)과 알려진 상태가 있어야 합니다. 그래서
  `device-manager list`와 대상 장치 선택이 같은 장치를 봅니다.
  대상 장치 선택은 셸에 안전하지 않은 시리얼을 고르지 않고(건너뛴 시리얼을
  `invalid_parameters`로 알림), sdb의 `error:` 줄을 "장치 없음"이 아닌 `io_error`로
  알리며, 알아보지 못한 줄을 메시지에 보여 줍니다. remote-device `list` 결과에는
  `online_count`가 추가되고, samsung-duid는 상태 대신 장치 이름을 돌려줍니다.

## [1.9.0] — 2026-11-16

### 추가

- **`common/setup/setup-all.sh`(`.ps1`, `.bat`)로 모든 하네스를 한 번에 설치합니다.**
  Claude Code, Cline, Codex CLI, Gemini CLI 순서로 `common/setup/setup.sh`를 같은
  옵션(`--repo`, `--skip-validation`, `--no-restart`)으로 실행합니다. 한 하네스가 실패해도
  나머지는 계속 진행하고, 끝에 하네스별 결과와 실패한 하네스 이름을 요약하며, 하나라도
  실패하면 종료 코드 1을 반환합니다.

### 수정

- **Gemini CLI가 변환된 에이전트를 모두 다시 불러옵니다.** Gemini는 에이전트 frontmatter를 엄격한
  YAML로 읽기 때문에, description에 `": "`가 들어 있으면(예: ``"목록": `list-vm` ``) 매핑으로
  해석되어 에이전트를 불러오지 못했습니다. 이제 `agent-convert.js`는 `name`과 `description`을 YAML
  작은따옴표 문자열로 기록합니다. 원본 값이 하나의 완전한 따옴표 문자열이면 읽을 때 따옴표를 벗기고
  출력 형식마다 다시 이스케이프하므로, Gemini YAML과 Codex TOML 어느 쪽에도 원본 따옴표가 그대로
  들어가거나 두 번 감싸지지 않습니다. 따옴표로 시작하고 끝나기만 하는 값(`'list' or 'run'`)은 일반
  텍스트처럼 이스케이프합니다. YAML이 허용하지 않는 이스케이프가 든 큰따옴표 값(`"C:\Tizen"`)과
  비어 있거나 없는 `name` / `description`은 이제 두 형식 모두에서 파일 이름과 함께 오류로 보고합니다.
- **Cline에 `tizen-device-manager` 스킬이 다시 나타납니다.** 스킬은 모든 호스트에 원본 그대로
  복사되는데, 이 스킬의 description에도 같은 `": "`가 있어 `SKILL.md` frontmatter가 올바른 YAML이
  아니었습니다. Cline은 오류 메시지 없이 이 스킬을 빼고 목록에 보여 주지 않았습니다. 이제
  `skills/tizen-device-manager/SKILL.md`와 `agents/tizen-device-manager.md`의 description을
  작은따옴표로 감쌌고, 스킬이나 에이전트의 frontmatter가 엄격한 YAML이 아니면 새 테스트
  (`frontmatter-yaml.test.js`)가 실패합니다.
- **Gemini CLI가 Bash 러너 탐색 블록을 "Command injection detected"로 차단하지 않습니다.**
  Gemini CLI는 작은따옴표 밖에 `$(…)`, 백틱, `<(…)`가 있는 셸 명령을 거부하는데, 모든 스킬과
  에이전트의 Bash 블록이 `CLI=$(ls … | sort -V | tail -1)`로 러너를 찾았습니다. 이제 탐색은
  `scripts/rewrite-runner-snippets.js`가 생성하는 셸 내장 명령(glob `for` 루프, `case`, `[ ]`)
  한 줄이며, 순서는 그대로입니다: 현재 하네스의 캐시 먼저, 그다음 `~/.claude`, `~/.cline`,
  `~/.codex`, `~/.gemini`. `X.Y.Z` 캐시 디렉터리를 숫자로 비교해 `1.10.0`이 `1.9.0`보다 앞서고,
  `X.Y.Z`가 아닌 디렉터리는 건너뛰며, zsh의 `nomatch`를 꺼서 캐시가 없어도 오류가 나지 않고,
  아무것도 설치되지 않았으면 종료 코드 0으로 `$CLI`를 비워 둡니다. `tizen-dlog-analyzer`의 보고서
  템플릿 탐색과 Bash 주석 안의 백틱도 같은 방식으로 바꿨습니다. PowerShell과 cmd.exe 블록은
  바뀌지 않았습니다. `plugin-cache.test.js`는 이제 모든 Bash 탐색 줄을 Gemini 규칙으로 검사하고,
  생성된 줄을 가짜 캐시에 대해 bash, dash, (설치된 경우) zsh로 실행합니다.
- **Codex와 Gemini 셋업을 둘 다 설치해도 Gemini CLI가 스킬 중복 경고를 내지 않습니다.**
  Gemini CLI는 `~/.gemini/skills`와 `~/.agents/skills`에서 스킬을 읽고 Codex 셋업은
  `~/.agents/skills`에 설치하므로, 모든 스킬이 두 번 발견되어 스킬마다
  `Skill conflict detected: … is overriding the same skill from …` 경고가 나왔습니다.
  `~/.agents/skills` 쪽이 이기기 때문에, Codex 설치가 더 오래된 버전이면 새 Gemini 설치를
  가리기도 했습니다. 이제 `gemini/setup/setup.sh`와 `setup.ps1`도 스킬을
  `~/.agents/skills`에 설치하고, `~/.gemini/skills`에서 이 플러그인의 스킬 폴더를
  지웁니다. 그 밖의 폴더는 그대로 둡니다. 0.28.0 이전 Gemini CLI는 `~/.agents/skills`를
  읽지 않으므로, 이 경우 셋업은 계속 `~/.gemini/skills`에 설치하고, 버전을 읽을 수 없으면 그곳의
  기존 사본을 남깁니다. 두 호스트는 서로를 추적하지 않고 한 벌을 함께 씁니다. 제거 절차는
  HARNESS_SETUP에 있으며, 호스트의 셋업을 다시 실행하면 그 스킬이 복구됩니다.

## [1.8.0] — 2026-11-14

### 추가

- **Apple Silicon Mac에서 TV 에뮬레이터를 실행하는 방법을 안내합니다.** ARM Mac에서는 em-cli가 TV
  (`tv-samsung`) VM을 부팅하지 못합니다. 이미지 버전 3.0 이상에서 HAXM을 요구하는데 HAXM은 Intel
  전용이기 때문입니다. `tizen-launch-emulator`에 ARM Mac에서 동작하는 방법을 문서화했습니다.
  플랫폼의 emulator-v2 QEMU 9.x(VirGL)를 `--conf`로 직접 실행하는 방식입니다. v2 기본 이미지로
  디스크를 다시 만드는 방법, 새 템플릿
  `scripts/tizen-emulator-manager/vm-launch-tv-v2.conf.template`으로 실행 설정을 만드는 방법
  (`-cpu max` 필수), 사용자 동의를 받은 뒤 Gatekeeper를 해제하는 방법을 담았습니다. `tizen-create-emulator`는 이 섹션을 안내합니다. M2 MacBook Pro의
  Tizen 10.0에서 확인했습니다.
- **Apple Silicon Mac에서 러너가 TV VM을 직접 부팅합니다.** macOS arm64에서 `tv-samsung` VM에
  `emulator-manager-cli.js launch`(그리고 `create --launch`)를 실행하면 `tizen-emulator-manager.sh`가
  emulator-v2 경로를 탑니다. 디스크를 rebase하고, VM의 해상도·스킨·RAM으로 `vm_launch-v2.conf`를
  만들고(템플릿만 쓰면 항상 1920x1080으로 부팅됐습니다), v2 바이너리의 실행 권한을 되살린 뒤
  emulator-v2를 시작하고 평소처럼 sdb 연결을 기다립니다. Envelope에는
  `launch_method: "emulator-v2"`가 들어갑니다. 에이전트가 Bash 훅(Rule 20)이 막는 `qemu-img` /
  `sed` / `nohup` 명령을 VM 폴더에 직접 입력할 필요가 없습니다. 기존 VM의 디스크를 다시 만드는 일과
  macOS quarantine 해제는 사용자 동의가 필요합니다. 동의가 없으면 러너는 아무것도 바꾸지 않고
  새 `--rebase-disk` / `--clear-quarantine` 플래그로 다시 실행할 명령과 함께
  `user_input_required`를 돌려줍니다(`create --launch`는 부팅 시간 초과 대신
  `status: created_launch_needs_consent`). 아직 부팅 중인 emulator-v2가 있는 VM에는 두 번째
  emulator-v2를 띄우지 않고 그 프로세스를 기다리며 PID를 기록합니다(`launch_method: "none"`).
  emulator-v2를 쓸 수 없으면 `create --launch`는 VM을 남겨 두고 시작하지 않으며, 이유와 함께
  `status: created_launch_blocked`를 돌려줍니다. v2 파일을 쓰지 못한 경우도 그런 이유
  중 하나이며(`TV_V2_UNAVAILABLE=prepare_failed`), 부팅 시간 초과로 보고하지 않습니다. 같은 이름의
  이전 VM이 남긴 emulator-v2가 실행 중이어도 `create`는 새 VM을 준비합니다. 다른 문제 없이
  emulator-v2를 쓸 수 있으면 `create --launch`는 `still_running`으로 멈추고, 그 밖의 모든 경우에는
  `create`가(`--launch` 여부와 관계없이) 그 에뮬레이터를 먼저 멈추라고 경고합니다
  (`TV_V2_LEFTOVER_RUNNING`). 나중에 실행할 때 그 에뮬레이터를 새 VM의 것으로 알고 기다리게 되기
  때문입니다.
  `qemu-img`가 읽지 못한 디스크는 "rebase 필요"로 보지 않고, 다른 동의보다 먼저
  `user_input_required`(`disk_info_failed`)로 보고하며, `--rebase-disk`를 주거나 `create`가 방금
  만든 VM일 때만 다시 만듭니다. 다시 실행할 명령에는 이미 받은 동의 플래그와 기본값이 아닌
  `--timeout`이 모두 남으므로, 두 번째 동의를 받을 때 첫 번째 동의가 빠지지 않습니다.
  `create --launch` 뒤 v2 실행이 실패하면 VM은 만들어졌으니 다시 실행하라고 안내합니다.
  `TIZEN_TV_V2_LAUNCH=off`로 em-cli를 유지할 수 있습니다. macOS 전용이라 `tizen-emulator-manager.ps1`은 바꾸지 않았습니다.

- **`remote-device scan --connected-only` / `--saved-only`로 내 디바이스만 확인합니다.**
  일반 `scan`은 로컬 /24 대역의 모든 주소를 훑어 이웃의 기기를 포함해 개발자 모드 Tizen
  기기를 모두 보고합니다. `--connected-only`는 `sdb devices`에 `device`로 나오는 원격
  기기만, `--saved-only`는 북마크 목록(`remote_device_scan.list`, SDK 경로 필요)만 확인하며,
  둘을 함께 쓰면 둘 다 확인합니다. 각 호스트는 자기 포트로 확인하고(기본값이 아닌 `--port`는
  경고와 함께 무시) 다른 주소는 건드리지 않으며, `result`에 `only`, `hosts_probed`, 북마크
  `name`이 담깁니다. `--connected-only`만 쓸 때 sdb를 쓸 수 없으면 기기 없음으로 보고하지 않고
  `sdk_path_not_set`으로 실패합니다. `tizen-cli`에도 같은 두 플래그가 추가됩니다.

### 변경

- **사전 확인이 설치기로 넘길 때 `status: "needs_action"`을 보고합니다.** 사전 확인은 통과했고
  설치기 실행만 남은 경우(SDK, TV SDK, 사용자 지정 저장소, 에뮬레이터, 플랫폼, 모바일 플랫폼,
  rootstrap) 지금까지는 `execution_error`와 함께 `failure`로 보고했습니다. 이제 새 카테고리
  `install_required`(`TIZEN_SDK_PRECHECK_E001`)와 함께 `needs_action`으로 보고합니다.
  `errors[]`와 `suggested_fix` 형태는 같고 종료 코드도 그대로 `1`입니다. skill과 agent 문서는
  `needs_action`이면 `suggested_fix.command`를 실행하라고 안내합니다.
- **GBS가 없을 때 Platform 빌드가 `gbs_not_found`를 보고합니다.** tizen-cli GBS 플러그인도 없고
  PATH에 `gbs`도 없으면 `tizen-build-project.sh`가 1 대신 6으로 종료하고, 러너는 일반
  `build_failed` 대신 새 카테고리 `gbs_not_found`(`TIZEN_SDK_BUILD_E002`)를 보고합니다.
  `suggested_fix.command`는 Tizen tools apt 저장소를 추가하고 `gbs`를 설치하는 명령이라, 설치
  안내를 저장된 빌드 로그에서만 볼 수 있던 문제가 없어졌습니다. 스크립트의 안내와
  `docs/platform-gbs-build.md`의 문제 해결 섹션도 Tizen Studio 설치 페이지나 단순한
  `apt-get install gbs` 대신 이 저장소(HTTPS)를 알려 주며, tizen-cli GBS 플러그인을 확인하라는
  안내는 뺐습니다.
- **앱 실행이 실패하거나 바로 꺼지면 `tizen-dlog-analyzer`를 안내합니다.** `install-app --run`이
  앱을 실행하지 못했거나 앱이 실행 직후 꺼지면(`app_running: false`), envelope의 `warnings`에
  `tizen-dlog-analyzer`와 시작 단계 흐름(`start start-monitoring` → `app-launch <app-id>` → 재현 →
  `stop` → `check`, 앱 ID가 없는 `.rpm`은 `install-app --run`으로 다시 실행)을 알려 주는 줄이 들어갑니다. `sdb-helper`의 `launch`가 실패해도 오류 메시지에
  같은 줄이 붙습니다. install-app과 sdb-helper의 skill·agent 문서는 이때 사용자가 묻지 않아도 로그
  분석을 제안하라고 안내하고, README와 quick guide에는 예시 요청과 함께 "앱이 실행되지 않거나 죽을
  때" 항목을 추가했습니다.
- **`list-templates`가 네이티브 `BasicUI` 템플릿을 더 이상 보여 주지 않습니다.** 러너가
  `result.templates.native`에서 빼므로 에이전트도 이 템플릿을 제안하지 않습니다. 이름으로는 계속
  만들 수 있고(`create-project --type native --template BasicUI`), 플러그인은 지금처럼 SDK에
  sync합니다. native 템플릿이 `BasicUI`뿐이면 `--type native`는 플랫폼 패키지 탓을 하는 대신, 그 템플릿을
  이름으로 만들라고 알려 주는 `template_not_found`로 실패합니다. create-project skill과 agent 문서에는 목록에 있는 템플릿만 제안하라고 적었습니다.

### 수정

- **사용자 지정 `buildroot`를 쓰는 GBS 빌드가 더 이상 "Package file not found"로 실패하지
  않습니다.** `gbs build` 후 RPM 탐색이 `~/GBS-ROOT`만 확인해서, `~/.gbs.conf`에 `buildroot`를
  지정하면 성공한 빌드도 실패로 보고됐습니다. 이제 `tizen-build-project.sh`와 `buildProject()`는
  `gbs build`가 출력한 로컬 저장소(`generated RPM packages can be found from local repo:`)를 먼저
  찾고, 다음으로 gbs와 같은 방식으로 결정한 빌드 루트(`TIZEN_BUILD_ROOT`, 현재 프로필의
  `buildroot`, `[general] buildroot`, `${profile}` / `${tmpdir}` 치환, 프로젝트 `.gbs.conf`가
  `~/.gbs.conf`·`/etc/gbs.conf`보다 우선)를 찾은 뒤, 마지막으로 `~/GBS-ROOT`를 찾습니다.
  소스 RPM(`*.src.rpm`)은 빌드 산출물로 보고하지 않습니다.
- **루트에 `CMakeLists.txt`가 없는 Platform 프로젝트도 감지합니다.** `packaging/*.spec`이 있고
  `CMakeLists.txt`가 3단계 이내 하위 경로에 있는 프로젝트(DALi demo의
  `build/tizen/CMakeLists.txt` 등)는 "Not a valid Tizen project"로 거부됐습니다. 이제
  `isPlatformProject()`와 `has_project_config()` / `detect_project_type()`가 이를 인식합니다.
- **Apple Silicon Mac에서 TV 에뮬레이터 생성이 더 이상 실패하지 않습니다.**
  `tizen-emulator-manager.sh`는 bash 4 이상으로 자신을 다시 실행하는데(`require_bash4`), Intel
  Homebrew를 쓰는 Mac에서는 Rosetta로 도는 `/usr/local/bin/bash`가 선택되어 `uname -m`이
  `x86_64`를 돌려줍니다. 그래서 emulator-v2 경로 대신 em-cli가 선택되어
  `TIZEN_SDK_EMULATOR_E003`(HAXM)으로 실패했습니다. 이제 `sysctl hw.optional.arm64`도 확인합니다.
  `create --launch`에서 em-cli가 실행을 거부하면 `SDB: unbound variable`로 죽던 문제와, 연결된
  시리얼을 실행 후에야 기록해서 빨리 연결된 VM을 새 VM으로 알아보지 못하던 문제도 고쳤습니다.
- **`tizen-tv-sdk-install-from-zip`이 최신 번들에서 TV 버전을 다시 감지합니다.** 내부 ZIP 이름의
  마지막 `_` 뒤를 버전으로 읽었는데, 이름 형식이 `<이름>_<버전>_<os>-<bits>`
  (`TV-SAMSUNG-Public_10.0.0_macos-64.zip`)라서 `macos-64`를 읽었습니다. 그래서 버전을 찾지 못하고
  `--tv-version`을 요구하며 멈췄습니다. 이제 두 설치기(`.sh`, `.ps1`) 모두 패키지 이름 바로 다음
  필드를 버전으로 읽습니다.
- **ZIP으로 설치한 TV 에뮬레이터 바이너리의 실행 권한이 유지됩니다(Linux / macOS).**
  `tv-samsung-emulator-qemu-x86-v2_9.3.4.7_macos-64.zip`이 `emulator-v2/bin/emulator-x86_64`와
  `emulator-x86_64.bin`을 실행 비트 없이 담고 있어서, TV 에뮬레이터를 실행하면
  `Permission denied`로 실패했습니다. 이제 bash 설치기가 설치된 TV 플랫폼의 `bin/` 폴더에 있는
  ELF, Mach-O, `#!` 파일에 `+x`를 붙이고 데이터 파일은 그대로 둡니다. Windows에는 실행 비트가
  없으므로 `.ps1` 설치기는 이 부분을 바꾸지 않았습니다.
- **설치 스크립트가 macOS의 bash 3.2에서 `declare: -A: invalid option`으로 멈추지 않습니다**
  (이슈 #127). 스크립트 7개(`tizen-platform-install`, `tizen-download-emulator-package`,
  `tizen-download-mobile-platform`, `tizen-tv-sdk-install`, `tizen-tv-sdk-install-from-zip`,
  `tizen-update-package`, `create-project-app`)가 bash 4 이상이 필요한 연관 배열을 씁니다. 이제
  이 스크립트들은 먼저 `require_bash4`(`lib/common.sh`)를 호출합니다. bash 3.2이면 `PATH`를
  바꾸지 않고 `PATH`에 있는 첫 bash 4+(MacPorts, Nix 등)나 Homebrew bash 4+
  (`/opt/homebrew/bin/bash` 또는 `/usr/local/bin/bash`)로 스크립트를 다시 실행합니다. 하나도 없으면
  아무것도 설치하기 전에 멈추고 `brew install bash`를 안내합니다.

- **UTF-8 BOM이 있는 플랫폼 설치 기록을 macOS에서도 제대로 읽습니다.** UTF-8 로케일에서는
  BSD awk가 BOM 바이트를 매칭하지 못해 BOM이 남았습니다. 이제 awk 프로그램을 `LC_ALL=C`로 실행하고
  앞의 세 바이트를 문자열로 비교합니다.

- **`sdb-helper`가 한국어 디바이스 목록 요청과 `sdb devices`를 `tizen-device-manager`로 넘깁니다.**
  `list-devices` 의도가 영어 문장만 인식해서 "sdb로 디바이스 목록 보여줘"나 "sdb devices"는
  `Could not match request`로 실패했고, 에이전트는 Raspberry Pi 4가 연결되어 있는데도 이를
  "연결된 디바이스가 없습니다"로 전달했습니다. `tizen-device-manager`를 직접 지정해야만 보였습니다.

- **`sdb-helper`가 여러 줄 요청을 한 줄 요청과 같게 분류합니다.** `matchIntent()`가 공백을
  하나로 합친 요청 사본으로 의도를 판단하므로, "kill⏎the app org.x"는 `kill`(확인 절차는 그대로)로,
  "remove⏎forward tcp:9999"는 `forward-add` 대신 `forward-remove`로 분류됩니다. sdb 명령은
  여전히 원래 요청으로 만듭니다.

## [1.7.0] — 2026-11-03

### 변경

- **명령을 실행할 수 없는 모드(Ask / Plan)의 Cline은 러너 명령을 사용자에게 넘기지 않고 Act
  모드로 바꿔 달라고 안내합니다** (`cline/hooks/tizen-sdk-skills-guard.md` 규칙 12). Ask
  모드에서 SDK 설치를 요청하면 Cline이 스킬을 읽은 뒤 러너 찾기 명령을 사용자에게 실행하라고
  넘겼는데, 옮겨 적으면서 `%USERPROFILE%\.cline`의 `.cline` 앞 `\`를 빠뜨려 cmd.exe 명령이
  러너를 찾지 못했고 결과 Envelope도 남지 않았습니다. 이제는 Act 모드가 필요하다고 한 줄로
  안내하고 턴을 끝내며, 사용자가 직접 실행하겠다고 할 때만 SKILL.md 블록을 원문 그대로
  보여 줍니다.

- **`sdk-install` / `sdk-install-custom-repo`의 result.packages와
  `platform-install --list`가 사용자가 설치한 플랫폼을 보고합니다.**
  `platforms/tizen-X.Y`를 모두 나열하지 않고 `<sdk>/.platform-installed`에서
  읽습니다. TV 확장은 자기 TV 버전 하나 옆에 2.4 … 9.0용 `tv` / `tv-samsung`
  폴더도 깔기 때문에, TIZEN-10.0, TIZEN-11.0과 10.0 TV 확장만 설치한 SDK가
  12개 버전을 "installed"로 보고했습니다. 이제는 `Tizen SDK 10.0`(`tizen`,
  `tv-samsung`)과 `Tizen SDK 11.0`(`tizen`)만 나옵니다.
  - 항목 이름은 `Tizen SDK X.Y`입니다(이전 `Tizen Platform X.Y`). 버전 라벨만
    되풀이하던 `Tizen SDK Tools` 항목은 없앴습니다.
  - 모든 설치기가 설치할 때마다 블록을 하나씩 덧붙입니다 — `Target`,
    `Platform version`, `Profile`, `Installed by`, `Source`. `sdk-install`(요청한
    버전, 없으면 저장소의 최신 버전), `platform-install`, `tv-sdk-install`(의존하는
    `X.Y-MANDATORY`의 버전), `tv-sdk-install-from-zip`입니다. `Profile` 줄이 생기기
    전의 블록은 `tizen`(`TV-…` 대상이면 `tv-samsung`)으로 봅니다.
  - 이번 변경 전에 설치한 SDK도 가진 것을 계속 보고합니다. `sdk-install` 기록이
    생길 때까지는 기본 설치 플랫폼(TV가 아닌 내용이 있는 가장 높은 버전)을, 그리고
    예전 `.tv-sdk-installed`에 적힌 TV 버전을 보고합니다. 설치기는 자기 기록을 쓰기
    전에 둘 다 기록으로 옮깁니다. `sdk-install`은 설치를 시작하기 전에 그 기본 플랫폼을
    기록하므로, 나중에 다른 버전으로 강제 재설치해도 빠지지 않습니다. TV 설치기는 마커를
    교체하기 전에 그 TV 버전을 기록합니다.
  - `create-project` / `list-templates --platform-version`은 여전히 디스크에 파일이
    있는 버전을 모두 받으므로, 함께 깔린 예전 TV 버전도 그대로 쓸 수 있습니다.
- **버전이 다른 TV SDK ZIP을 나란히 설치할 수 있습니다.**
  `tv-sdk-install-from-zip`은 `.tv-sdk-installed`가 있으면 무조건 멈춰서, TV 10.0
  다음에 TV 9.0 ZIP을 설치하려면 `--force`가 필요했습니다. 이제 두 TV 설치기 모두
  `.platform-installed`에 이미 기록된 TV 버전만 건너뜁니다.
  - 새 옵션 `--tv-version <X.Y>`(`-TvVersion`)로 ZIP이 담은 TV 버전을 지정합니다.
    설치기는 내부 ZIP 이름에서도 버전을 읽으며, 둘이 다르거나 둘 다 없으면 아무것도
    풀기 전에 멈춥니다. 그 버전의 `tv-samsung` 폴더가 생기지 않은 ZIP은 기록하지 않고
    실패로 끝냅니다.
  - 사전 점검은 `.platform-installed`에 그 ZIP(`Source:`)이나 `--tv-version`이
    기록되어 있으면 설치된 것으로 보고하고, result.packages에는 `"extension"` 대신
    TV 버전이 들어갑니다.
  - `--status`가 이전 실행의 마커를 이번 실행의 완료로 읽지 않습니다. 새 설치를
    시작할 때 마커를 지웁니다.
  - `create-project` / `list-templates`의 TV 안내에 `--tv-version X.Y`를 붙이고,
    `--force`는 이미 기록된 TV 버전에만 안내합니다.

- **Node.js 22 이상이 필요합니다** (Node.js 20은 2026-04-30에 지원이
  종료되었습니다). CI와 릴리스는 Node 22(`.nvmrc`)로 실행되고 `engines`는
  `>=22`입니다. `check-node`, `sdk-install` / `sdk-install-custom-repo` 사전
  점검, `tizen-sdk doctor`가 하나의 검사(`common/lib/core/node-floor.js`)를
  공유합니다.
  - v22 이상은 통과합니다.
  - v18–v21은 실행되지만 업그레이드 경고를 냅니다(`doctor`는 OK 대신 경고).
    `sdk-install` / `sdk-install-custom-repo`는 check-node의 경고(이 경고와
    "spawn된 셸의 PATH에 node 없음" 경고)를 버리지 않고 결과에 담습니다.
  - v18 미만은 새 오류 `node_version_unsupported`(`TIZEN_SDK_ENV_E003`)로
    실패하므로 `sdk-install`이 그 자리에서 멈춥니다.
  - pkg로 컴파일된 바이너리는 검사하지 않습니다. 내장된 Node는 빌드 시
    고정되어 사용자가 바꿀 수 없기 때문입니다.
- Node.js 설치 안내에는 Node.js 외에 아무것도 바꾸지 않는 명령만, 실행 중인
  Node.js의 출처를 알 때만 들어가며, 실패할 때뿐 아니라 v18–v21 경고에도 함께
  나옵니다. nvm, nvm-windows, fnm, volta(환경변수 또는 표준 위치로 인식)는 해당
  도구의 명령, nvm-windows가 없는 Windows 설치 프로그램(`C:\Program Files\nodejs`)은
  `winget`, Homebrew `node` 포뮬러는 `brew upgrade node`입니다. 그 외(Linux 시스템
  Node 포함 — 기존 `apt install nodejs npm` 안내는 Ubuntu 24.04·Debian 12에서
  Node 18을 설치했습니다)에는 명령을 주지 않고 `suggested_fix.guide_url`로
  nodejs.org 다운로드 페이지를 안내합니다. 배포판 설치를 교체할 때의 주의점은
  `tizen-check-node` 스킬에 사용자가 할 단계로 적었습니다.
- 문서의 사전 요구사항, 설치 안내, 오류 메시지, 스킬 문서가 22+로 바뀌었고,
  `node_not_found` 예시는 실제 코드인 `TIZEN_SDK_ENV_E001`을 보여줍니다(기존
  `TIZEN_SDK_CONFIG_E005`).
- 유지보수: ESLint 10 업그레이드에 앞서 코드가 ESLint 10의 새 추천 규칙
  (`preserve-caught-error`, `no-useless-assignment`)을 통과하도록 했습니다. 다시
  던지는 오류는 원래 오류를 `cause`로 보존합니다. `cause`는 열거되지 않아 JSON
  응답에는 나타나지 않지만 `util.inspect` / `console.error`에는 출력되므로,
  인증서 비밀번호 저장소는 실행에 실패한 명령의 오류를 비밀번호가 담긴 인자
  목록(`spawnargs`) 없이 보존합니다. 동작 변화는 없습니다.

### 수정

- `.platform-installed`를 읽는 bash 쪽(`platform_records`, 기본 플랫폼 기록 이전,
  `tizen-tv-sdk-install.sh`의 이미 설치됨 확인)이 첫 `Platform package installed at`
  줄 앞에 적힌 필드도 기록으로 셌습니다. JS와 PowerShell은 이런 필드를 무시하므로,
  그런 파일에서는 bash 설치기가 보고에 없는 버전을 건너뛸 수 있었습니다. 이제 셋이
  `readPlatformRecords`와 같은 블록을 보는 파서 `platform_record_blocks` 하나를 함께
  씁니다. PowerShell의 기본 플랫폼 기록 이전도 `Get-PlatformRecords`로 읽습니다.

- `platforms/tizen-9.0`에 TV 확장이 함께 깐 `tv` / `tv-samsung` 폴더만 있을 때
  `sdk-install --tizen-version 9.0`과 `platform-install --platform-version 9.0`이
  "이미 설치됨"으로 답하지 않습니다. 설치기의 확인(`isTizenPlatformInstalled`,
  `platform_installed`, `Test-PlatformInstalled`)이 TV 프로필을 빼고 봅니다.

- `sdk-install` / `sdk-install-custom-repo`가 `platforms/` 아래 항목을 모두 묶어
  버전 하나만 붙인 `Tizen Platforms (N)` 패키지 한 줄로 보고하지 않습니다. 이
  개수에는 `common`과 플랫폼 내용이 없는 버전까지 들어갔고, 버전은 설치된 것 중
  가장 높은 버전 하나뿐이어서, 10.0과 11.0만 완전히 설치된 SDK에서
  `Tizen Platforms (13) / installed / 11.0`이 "11.0 플랫폼 13개 설치됨"으로
  읽혔습니다. 이제 `result.packages`에는 버전마다 `Tizen Platform X.Y` 항목이
  하나씩 있고, `platform-install --list`와 같은 `status`(`installed`,
  `incomplete`, `not_installed`)와 `profiles`를 갖습니다. 스킬에도 이 항목을 그대로
  전하고, "설치된 버전이 뭐야?" 같은 후속 질문에는 `platform-install --list`로
  답하라는 규칙을 추가했습니다.
- `sdk-install` / `sdk-install-custom-repo`의 `result.packages`와
  `platform-install --list`의 `profiles`에는 실제 플랫폼 내용이 있는 프로필만
  나옵니다. `common`과, `tizen-create-project`가 동기화한 템플릿 `samples`만 있는
  `tizen` 폴더는 빠집니다. 이전에는 TV 전용 버전도 `tizen` 프로필까지 설치된 것처럼
  보였습니다.
- 심볼릭 링크(또는 Windows 정션)인 플랫폼·프로필 디렉터리도 설치된 것으로
  봅니다. 예를 들어 `platforms/tizen-10.0`이나 그 아래 `tizen` 프로필을 다른
  디스크로 옮기고 링크로 연결한 경우입니다. `sdk-install`,
  `platform-install --list`, `create-project`, `list-templates`가 이제
  `tizen-platform-install.sh` / `.ps1`처럼 판단합니다. 이전에는 JS 쪽이 링크를
  건너뛰어, 스크립트는 설치됨으로 보는 버전을 `not_installed`로 보고하거나
  아예 목록에서 빠뜨렸습니다. 반대로 `tizen-platform-install.sh`와
  `tizen-sdk-install.sh`는 대소문자를 구분하는 파일 시스템에서도 `Tizen-X.Y`처럼
  대소문자가 섞인 디렉터리를 찾습니다. JS 쪽과 PowerShell 스크립트는 이미 그렇게
  찾았습니다.
- 버전을 지정하지 않은 `sdk-install-custom-repo`도 `sdk-install`처럼
  `Tizen SDK Tools`에 설치된 최신 플랫폼 버전을 붙입니다(이전에는 `"installed"`).
- `sdk-install` 결과 보고 규칙이 1~2줄 요약 제한과 맞도록, 플랫폼을 상태별로 묶어
  모든 버전을 한 줄에 쓰게 했습니다. 단독 `tizen-cli` 스킬(`tizen-platform-install`,
  `tizen-sdk-install`, `tizen-sdk-install-custom-repo`)에도 같은 규칙과 `profiles`
  설명(실제 내용이 있는 프로필만)을 넣었습니다. 버전은 범위로 줄이지 않고 모두 적으며,
  `tizen`이 없는 `installed` 버전은 프로필별로 묶어 그 이름을 붙입니다. 참조 문서와
  `docs/sdk-install/`의 `sdk-install` 예시는 `Tizen SDK 10.0` 한 줄이나 지어낸 `size_mb`
  항목 대신 버전별 목록을 보여 주고, `docs/sdk-install/`의 두 흐름 문서(영문·한글)는 3분짜리
  `execSync` 직접 설치 대신 실제 흐름(사전 점검 → 백그라운드 설치 → 사전 점검 재실행)을
  설명합니다.
- 백그라운드 설치가 끝난 뒤 `sdk-install` / `sdk-install-custom-repo` 사전 점검 메시지가
  같은 버전(과 저장소 URL)으로, `--force` 없이 다시 실행하라고 안내하며, 스킬과 에이전트
  문서도 같게 말합니다. 이전에는 에이전트의 재실행 블록이 버전을 빠뜨려(버전 없는
  `node "$CLI"`, 또는 저장소 URL만) 요청한 플랫폼이 설치됐는지 확인하는 단계
  (`platform_version_not_found`)를 건너뛰었습니다. `--force`를 붙이면
  이미 설치됨 확인을 건너뛰고 설치 명령을 다시 돌려줍니다. 재실행 결과가
  `platform_version_not_found`이면 설치 실패로 다루지 않고 `platform-install` 안내와 함께 보고하며,
  이 에러 메시지도 더 이상 `--force` 재실행을 권하지 않습니다(전체 재설치이고, 저장소에 없는 버전은
  재설치로도 추가되지 않습니다). 또한 `platform-install`에도 저장소가 제공하는 버전이
  필요하다고 알려 주며, 직접 설치 경로의 메시지는 더 이상 사전 점검을 다시 실행하라고 하지 않습니다.

- Samsung 인증서 비밀번호 저장소(`generate-samsung-author`와, 저장된 비밀번호를
  읽어 오는 명령):
  - macOS: 종료 코드 0으로 끝난 저장이 `security`의 stderr 경고 때문에 실패로
    처리되지 않습니다. Apple의 도구는 실패를 종료 코드로 알립니다.
  - 조회가 성공했지만 비밀번호가 비어 있으면 모든 플랫폼에서 그 값을 돌려주지
    않고 실패합니다. (Linux의 TV SDK `secret-tool`은 SDK 도구가 실패를 종료
    코드로 확실히 알리지 않으므로, 여전히 stderr 출력이 있으면 실패로 봅니다.)
  - 읽어 온 비밀번호의 앞뒤 공백이 보존됩니다.
  - Linux: `secret-tool` 출력이 여러 조각으로 나뉘어 와도 비ASCII 문자가 깨지지
    않습니다. 전에는 조각 경계에 걸린 문자가 U+FFFD로 바뀌었습니다.
  - Windows: `wincrypt.exe`가 CRLF(또는 `\r\r\n`)로 여러 줄을 출력할 때 읽어 온
    비밀번호 끝에 `\r`이 붙지 않습니다.
  - NUL 문자가 든 비밀번호는 그 값을 되풀이하지 않는 메시지로 거부합니다. 전에는
    실행 오류 메시지에 비밀번호가 그대로 들어갔습니다.

## [1.6.1] — 2026-10-26

### 추가

- **한 장짜리 빠른 가이드** (`quick-guide.md`, `quick-guide.ko.md`, `README.md`·`README.ko.md`·
  `llms.txt`에서 링크). 플러그인이 하는 일, 36개 명령어를 담은 개발 흐름, 호스트별 설치, 자주
  겪는 문제와 주요 위치를 Mermaid 다이어그램 두 개와 함께 요약해, 처음 쓰는 사람이 README
  전체를 읽지 않아도 되게 합니다.

### 변경

- **번들 DLog Analyzer 바이너리를 0.2.9a0으로 업데이트** (`common/tools/tizen-dlog-analyzer/`).
  `tizen-dlog-analyzer` 스킬이 이제 0.2.9a0 Linux·Windows·macOS 실행 파일을 제공하며,
  `NOTICE.md`에 검증된 파일 크기와 체크섬 및 번들 구성 요소 메타데이터를 기록합니다.
  이 릴리스에는 독립 실행형 릴리스 자동화와 Pyright 검사가 추가되고, 수집·저장 기본값과
  편집기 설정이 정리되었습니다. 또한 프로젝트 전체 타입 오류, 개발 도구 import, Ruff 및
  테스트 정리를 수정하고, 모든 모드에서 `exception-detect --category` 값을 검증하며,
  `tls-trust` 프로브가 해시 이름 인증서와 번들 파일을 포함한 Tizen trust store를 올바르게
  검색하도록 수정했습니다.

- **업데이트 확인 캐시에 읽기 쉬운 시각 추가** (`common/hooks/check-update.js`).
  `~/.tizen.agent.update.json`에 `checkedAtText`와 `notifiedAtText`를 함께 저장합니다.
  `checkedAt` / `notifiedAt`과 같은 시각을 현지 시간(`2026-10-26 14:04:12 +09:00`)으로 적은
  값입니다. 하루·4시간 간격 판단이 숫자 필드를 읽으므로 숫자 필드는 그대로 epoch 밀리초로
  유지하며, 텍스트 필드는 파일을 여는 사람을 위한 것입니다.
- **업데이트 확인 캐시에 실패 원인 기록** (`common/hooks/check-update.js`, `README.md`,
  `README.ko.md`, `docs/deployment/HARNESS_SETUP*.md`). 지금까지는 실패해도 `"failed": true`만
  남아, 알림을 받지 못하는 사용자가 이유를 알 수 없었습니다. 이제 `error` 코드
  (`UNABLE_TO_VERIFY_LEAF_SIGNATURE`, `TIMEOUT`, `HTTP_404`, `PROXY_NEEDS_NODE_22_21` 등)를
  기록하고, 다음에 성공하면 지웁니다. 프록시용 재실행이 끝나지 못하면 이제 부모 프로세스가
  아무것도 남기지 않는 대신 `RERUN_ETIMEDOUT`, `RERUN_SIG<이름>`, `RERUN_EXIT_<n>` 기록을
  남깁니다. 이 경우에도 매 세션 재실행하지 않고 4시간 뒤에 다시 시도하게 됩니다. README 문제 해결에 _업데이트 알림이 오지
  않음_ 항목을 추가해 코드별 대처를 설명합니다.

### 수정

- **단위 테스트가 픽스처 대신 호스트 SDK를 사용하던 문제**
  (`common/lib/tests/emulator-fallback.test.js`, `sdk-data-path.test.js`).
  에뮬레이터 폴백 테스트에 임시 홈 디렉터리를 사용하여 저장된 SDK 설정이
  스텁 도구를 덮어쓰지 않도록 했습니다. SDK 경로 테스트는 실제 sdb가 노출될 수
  있던 Node 디렉터리를 자식 프로세스 PATH에서 제외합니다.

- **실시간 dlog 조사에서 앱 실행과 사용자 재현을 생략하던 문제**
  (`common/skills/tizen-dlog-analyzer/`, `tizen-cli/skills/tizen-dlog-analyzer/`,
  `common/agents/`, Cline 가드를 포함한 가드 지침).
  최초 `confirmed` 결론만으로 조사를 끝낼 수 있던 예외를 제거했습니다.
  실시간 증상 보고는 새 로그 수집, 앱 실행 성공 확인, 사용자 재현 응답 후에
  수집 로그 분석과 최종 원인 판단을 진행합니다. dlog 수집기는 한 번에 하나만
  사용하고 이전 로그와 이번 수집을 구분하며, 증상이 발생하지 않으면 재현되지
  않았음을 표시합니다. 시스템 모니터 수집은 `check`와 `search`로 분석하고,
  `error-analyze`와 `app-log`는 앱 전용 `dlog-collect` 세션에서만 사용합니다.
  명시적으로 요청하면 저장 로그만 분석할 수 있습니다.

- **HTTPS를 다시 서명하는 프록시 뒤에서 업데이트 알림이 오지 않던 문제**
  (`common/hooks/check-update.js`). 회사 프록시는 OS는 신뢰하지만 Node 내장 목록에는 없는 루트
  인증서로 HTTPS를 다시 서명하는 경우가 많아, 카탈로그 조회가
  `UNABLE_TO_VERIFY_LEAF_SIGNATURE`로 실패하고 알림이 전혀 표시되지 않았습니다. 이제 프록시용
  재실행에 `--use-system-ca`(Node 22.15+ / 23.8+, 재실행이 일어나는 버전에서는 항상 지원)를
  넘겨 그 요청에 한해 OS 인증서 저장소를 신뢰합니다. 사용자 환경은 바꾸지 않습니다. 프록시가
  없는 환경에서는 README에 설명한 대로 `NODE_USE_SYSTEM_CA=1`이나 `NODE_EXTRA_CA_CERTS`를
  사용자가 설정해야 합니다.
- **느린 머신에서 프록시용 재실행이 강제 종료되던 문제** (`common/hooks/check-update.js`).
  프록시 지원을 켜는 재실행의 제한이 4초(조회 제한 + 1초)였지만, 실시간 백신 검사가 동작하는
  Windows에서는 두 번째 `node`가 시작되는 데만 약 5.5초가 걸립니다. 이제 제한은 13초(조회 제한 +
  10초)이며, 부모 프로세스의 시작 시간을 더해도 20초 훅 시간 제한 안에 들어갑니다.

- **업데이트 확인 훅이 자신의 시간 제한에 걸려 종료되던 문제** (`common/hooks/hooks.json`,
  `common/setup/hosts/{claude,codex,gemini}.sh`, `.ps1`). `check-update.js`의 `SessionStart`
  항목이 5초 시간 제한으로 등록돼 있었습니다. 카탈로그 조회 자체는 3초로 제한되지만, 실시간
  백신 검사가 동작하는 Windows 머신에서는 `node` 시작에만 4–6초가 걸리고 `HTTPS_PROXY`
  환경에서는 스크립트가 자신을 한 번 더 실행하므로(이런 머신에서 전체 11–12초 측정), 훅이
  `~/.tizen.agent.update.json`을 쓰기 전에 강제 종료됐습니다. 이런 머신에서는 캐시 파일이
  생기지 않았고 알림도 표시될 수 없었습니다. 이제 모든 호스트에서 시간 제한이 20초입니다
  (Gemini CLI는 `20000` ms). 이 값은 상한선이지 대기 시간이 아니며, 훅은 작업을 마치는 즉시
  종료됩니다. 등록된 항목을 갱신하려면 setup 스크립트를 다시 실행하세요.

## [1.6.0] — 2026-10-25

### 추가

- **세션 시작 시 새 릴리스 알림** (`common/hooks/check-update.js`,
  `cline/hooks/TaskStart`, `common/hooks/hooks.json`, `common/setup/hosts/*.sh`, `.ps1`).
  설치된 플러그인은 새 버전이 나와도 사용자에게 알려 주지 않았습니다. 이제 setup이 모든
  호스트에 세션 시작 훅(Claude Code·Codex CLI·Gemini CLI `SessionStart`, Cline `TaskStart`)을
  등록합니다. 이 훅은 설치된 플러그인 버전을 GitHub `main`의 `.claude-plugin/marketplace.json`과
  비교해 더 새 버전이 있으면 한 줄 알림을 보여 줍니다. 화면에 표시되지 않는 환경(Claude Code
  VS Code 확장, Cline)에서는 어시스턴트가 첫 답변에서 알려 주도록 요청합니다. 같은 알림은
  하루에 한 번만 보여 줍니다. 카탈로그는 하루에 한 번만 받고
  (`~/.tizen.agent.update.json`에 캐시, 시간 초과 3초) 실패하면 아무것도 출력하지 않고 4시간
  뒤에 다시 시도합니다. `HTTPS_PROXY` 환경에서는 Node 내장 프록시 지원(Node 22.21+ / 24+)으로
  다시 실행하고, 그보다 오래된 Node에서는 건너뜁니다. VS Code 확장은 이 확인을 등록하지
  않지만, 확장 제거 시 `SessionStart` 항목과 Cline `TaskStart` 어댑터도 지웁니다
  (`vscode/src/uninstall.ts`, `vscode/src/install/hooks.ts`, `claudeSettings.ts`).

## [1.5.0] — 2026-10-25

### Added

- **여러 Tizen 플랫폼 버전을 나란히 관리** (`common/lib/core/sdk.js`,
  `common/lib/core/project.js`, `common/lib/cli/platform-install-cli.js`,
  `common/lib/cli/project-manager-cli.js`, `common/scripts/tizen-create-project/create-project-app.sh`,
  `.ps1`, `tizen-cli/src/command-specs/sdk.ts`, `project.ts`,
  `common/lib/tests/multi-platform.test.js`). 10.0 옆에 9.0을 추가하면 어떤 버전이 설치됐는지
  볼 방법이 없었고, 프로젝트는 항상 가장 높은 버전으로 만들어졌습니다.
  - `platform-install-cli.js --list`(tizen-cli의 새 읽기 전용 명령 `platform-list`)는
    `platforms/tizen-X.Y`마다 상태를 보여 줍니다: `installed`, `incomplete`(끝나지 않은
    `platform-install`), `not_installed`(플랫폼 내용 없음: 기본 SDK가 예전 버전용으로 넣는 공용 `common` 데이터나 복사된 템플릿 `samples`만 있음).
    프로필(`tizen`, `tv-samsung` 등), 에뮬레이터 이미지, `result.newest`도 함께 나옵니다.
  - `create`와 `list-templates`가 `--platform-version <X.Y>`를 받아 스크립트에
    `--tz-profile=tizen-X.Y` / `-TzProfile`로 넘깁니다. 설치되지 않은 버전은
    `platform_version_not_found`로 실패하며 `platform-install` 명령을 안내합니다. 지정하지 않으면
    가장 높은 설치 버전(`result.newest`)으로 고정합니다. 예전에는 스크립트가 `tz list templates`의
    가장 높은 `tizen-X.Y` 항목을 골랐는데, 이 목록에는 `common`만 있는 버전도 들어 있습니다.
    `--type tv`에서는 직접 지정한 버전이 TV 프로필(`tv-samsung-X.Y`)도 정하며
    (`--strict-profile` / `-StrictProfile`), 그 버전에 TV 확장이 없으면 TV 확장이 있는 버전을 알려 주며
    실패합니다(`create`는 스크립트를 실행하기 전에 확인). 지정하지 않으면
    지금처럼 가장 높은 TV 프로필을 씁니다.
- **DA 가전 등 Wayland/HWC 타겟용 스크린샷 폴백**
  (`common/scripts/tizen-screenshot/tizen-screenshot.sh`, `.ps1`,
  `common/lib/core/screenshot.js`). HWC가 UI를 오버레이 플레인에 올리는 타겟에서는
  디바이스 측 덤프가 모두 검은 화면이었습니다. 이제 `enlightenment_info` 단계가 e_info
  클라이언트를 `winfo` 이름으로도 찾고, 단색 덤프가 나오면 HWC를 끈 상태(`-hwc 0`)에서
  한 번 더 덤프한 뒤 HWC를 다시 켭니다(`-hwc 1`). HWC 호출에는 시간 제한이 있고, 그 사이에
  시그널이 와도 HWC를 다시 켜며, 다시 켜지 못하면 `hwc_recovery_unverified` 경고를
  추가합니다. 새 호스트 측 VNC 폴백은 디바이스 측
  방법이 모두 끝난 뒤에 실행됩니다. 기본으로 디바이스의 5900 포트를 sdb로 포워딩하고,
  `TIZEN_VNC_SERVER`가 있으면 그 서버를 씁니다. 클라이언트는 어느 호스트에서나 vncdotool,
  Ubuntu/Linux에서는 `vncsnapshot`도 씁니다. 스크립트 타임아웃은 60초에서 90초로 늘었습니다.
  단색 결과를 돌려주면서 VNC 클라이언트가 없었다면 envelope 경고에 설치할 것을 안내하고,
  클라이언트는 있었지만 연결에 실패했다면 원인(시간 초과 / 연결 거부 / 연결 실패 / 인증
  실패)과 시도한 서버를 알려 줍니다. 아무 캡처도 얻지 못한 error 경로에서도 같은 VNC
  상세 내용을 표시합니다. VNC 타임아웃(`TIZEN_VNC_TIMEOUT`) 상한을 30초로 제한해 긴 VNC 대기가
  90초 Node 타임아웃을 넘기지 않도록 하고, `timeout` 명령이 없으면 `gtimeout`(macOS Homebrew
  coreutils)으로 폴백합니다. `screenshot-fallbacks.test.js`가 `.sh`와 `.ps1`이
  함께 바뀌었는지 확인하고 envelope 경고를 테스트합니다.
- **crash-worker 덤프용 dlog-analyzer `crash-report` 액션** (`common/lib/core/dlog-analyzer.js`,
  `common/lib/cli/dlog-analyzer-cli.js`, `tizen-cli/src/command-specs/dlog-analyzer.ts`).
  분석기는 dlog만 읽었기 때문에 디바이스의 크래시 덤프를 보지 못했습니다. DA 타겟이
  `/run/crash/dump`에 두는 덤프도 마찬가지였고, app id가 없는 시스템 데몬은 `--file`로
  직접 우회해야 했습니다. `crash-report`는 `/opt/usr/share/crash/dump`, `/run/crash/dump`와
  모든 `--dump-dir`를 조회하고, 덤프를 app id나 프로세스 이름(`--process deviced`, 15자로
  잘린 comm도 일치)으로 찾습니다. 가장 최근 덤프(`--limit`, 기본 3개)마다 시그널,
  실행 파일, 콜스택을 돌려주고, `.info` 리포트와 덤프에 함께 담긴 dlog를 저장하며, 그 dlog를
  분석하는 `error-analyze --file … --app-id <process> --pid <pid>` 호출을 알려 줍니다.
  sdb shell 사용자가 읽을 수 없는 디렉터리가 있으면 결과에 경고가 붙고, 하나도 읽을 수
  없으면 `permission_denied`로 실패하며 `root on`을 제안합니다.

### Fixed

- **TV 안내가 모든 버전에 대해 TV SDK ZIP 설치를 함께 제시**
  (`common/lib/core/project.js`, `common/lib/tests/multi-platform.test.js`).
  `tizen-tv-sdk-install`은 온라인 저장소에 있는 TV 버전 하나만 설치하므로,
  `create` / `list-templates --type tv --platform-version X.Y`의 안내로는 다른 버전의 TV 확장이
  없거나 불완전할 때 해결할 수 없었습니다. 이제 두 설치 방법을 함께 안내합니다. 저장소의 TV
  패키지가 TIZEN-X.Y이면 `tizen-tv-sdk-install`, 아니면 TIZEN-X.Y ZIP(예전·같은·새 버전)으로
  `tizen-tv-sdk-install-from-zip --zip-path <zip>`을 씁니다. `.tv-sdk-installed` 파일이 있으면
  `--force`를 붙입니다. 두 설치기 모두 이 파일 하나로, 어느 버전이 기록됐는지와 상관없이 설치를
  건너뛰기 때문입니다. 버전을 지정한 `list-templates`도 TV 확장이 하나도 없을 때 일반 안내
  ("run tizen-tv-sdk-install") 대신 이 안내를 냅니다.

- **실제로 설치된 플랫폼 버전만 설치됨으로 판단**
  (`common/lib/core/sdk.js`, `common/scripts/lib/common.sh`, `.ps1`,
  `common/scripts/tizen-platform-install/tizen-platform-install.sh`, `.ps1`,
  `common/scripts/tizen-sdk-install/tizen-sdk-install.sh`, `.ps1`).
  - `tizen-platform-install`은 `.platform-installed`로 "이미 설치됨"을 판단했는데, 이 파일은
    버전을 하나만 담고 다음 설치가 덮어썼습니다. 그래서 이미 있는 버전(기본 SDK의 10.0 등)을
    다시 받았고, `--force`는 다른 버전의 기록까지 지웠습니다.
  - 새 규칙은 pre-check와 두 스크립트가 함께 씁니다(`isPlatformInstalled`, `platform_installed`,
    `Test-PlatformInstalled`): `platforms/tizen-X.Y`에 `common` 외 프로필이 있고, 그 안에
    `samples` 말고 다른 내용(rootstraps, 에뮬레이터 이미지 등)이 있으며,
    `.platform-installing-X.Y`가 남아 있지 않아야 합니다. `samples`를 빼는 이유는
    `tizen-create-project`가 템플릿을 `platforms/<profile>/tizen/samples`로 복사하면서, 플랫폼을
    설치한 적 없는 버전에도 그 프로필 폴더를 만들었기 때문입니다.
  - `common`을 빼는 이유: 기본 SDK가 예전 API 버전용 `platforms/tizen-X.Y/common`을 함께 넣기
    때문입니다. `tizen-sdk-install --platform 9.0`과 그 pre-check는 이런 9.0을 이미 설치됨으로
    보고했습니다.
  - 설치 스크립트는 설치 전에 `.platform-installing-X.Y`를 만들고 성공하면 지웁니다. 그래서 실패한
    설치가 완료로 오인되지 않고, 다시 실행하면 이어서 설치합니다. `.platform-installed`는 버전마다
    한 번씩 추가되는 이력이 되었고, `--force`로 지워지지 않습니다.
  - 알려진 한계: 이 변경 전에 실패한 설치는 진행 중 표시가 없습니다. 설치되지 않았는데 설치된
    것처럼 보이면 `--force`로 다시 설치하세요.
- **TV SDK 설치가 Cline에서 동작하고 `--force`도 유지**
  (`common/scripts/tizen-tv-sdk-install/tizen-tv-sdk-install.sh`, `.ps1`,
  `common/scripts/tizen-tv-sdk-install-from-zip/tizen-tv-sdk-install-from-zip.sh`, `.ps1`,
  `common/scripts/tizen-sdk-install/tizen-sdk-install.ps1`, `common/scripts/lib/common.sh`, `.ps1`,
  `common/skills/tizen-tv-sdk-install/SKILL.md`,
  `common/skills/tizen-tv-sdk-install-from-zip/SKILL.md`,
  `common/lib/tests/tv-sdk-install-cline.test.js`, `common/lib/tests/sdk-install-force.test.js`,
  `docs/tv-setup/TV_SDK_SETUP.md`, `.en.md`).
  `tizen-tv-sdk-install` 스킬은 Cline에게 `--detach` / `-Detach`로 설치를 시작하고
  `--status` / `-Status`로 상태를 확인하라고 안내했지만, 설치 스크립트에는 두 옵션이 없었습니다.
  그래서 bash 폴링은 `Unknown option: --status`로 실패했고, `-Detach` / `-Status`는 PowerShell
  파라미터 오류가 났습니다. 이제 설치 스크립트에 두 옵션이 있습니다. `--detach`는 `--sdk-path`,
  `--download-jobs`와, 요청했을 때만 `--force`를 넘깁니다. `--status`는 `STATUS=running` 또는
  `STATUS=done EXIT=<code>`를 출력합니다. 두 TV 스킬의 Cline 실행 명령은 이제
  `suggested_fix.command`를 인자까지 그대로 실행합니다. 예전에는 `--force`가 빠졌고, Windows의
  ZIP 스킬은 `-ZipPath`까지 빠졌습니다. `tizen-tv-sdk-install-from-zip.sh --detach`는
  `${FORCE:+--force}`가 비어 있지 않은 모든 값에서 펼쳐지기 때문에 `FORCE=false`여도 `--force`를
  붙였는데, 이제 `--force`를 줬을 때만 붙입니다. Linux에서는 두 bash 폴링(`--status`, `--wait`)이
  실행 중인 설치가 없어도 `STATUS=running`을 냈습니다. macOS와 달리 procps `pgrep`는 조상
  프로세스를 결과에서 빼지 않아, 폴링 프로세스 자신의 명령 치환 서브셸을 설치 프로세스로 잡았기
  때문입니다. 그래서 설치가 실패해도 실패로 보고되지 않았습니다. 이제 두 스크립트는
  `--status` / `--wait` 프로세스를 모두 건너뛰는 `installer_running` 함수
  (`common/scripts/lib/common.sh`)를 함께 씁니다. `tizen-tv-sdk-install.ps1`,
  `tizen-tv-sdk-install-from-zip.ps1`, `tizen-sdk-install.ps1`의 `-Detach`는 이제 넘기는 모든
  경로(스크립트 경로, `-Path`, `-SdkPath`, `-ZipPath`)를 새 `ConvertTo-QuotedArgument` 함수
  (`common/scripts/lib/common.ps1`)로 따옴표로 감쌉니다. `Start-Process`는 `-ArgumentList` 원소를
  따옴표로 감싸지 않아서, 공백이 있는 경로가 두 인자로 쪼개져 분리 실행된 설치가 시작되지
  않았습니다. 이 함수는 끝의 `\`도 두 배로 늘립니다. Windows는 `\"`를 이스케이프된 따옴표로 읽기
  때문에, 그냥 감싼 `"C:\tizen-sdk\"`나 드라이브 루트 `"C:\"`는 뒤의 인자까지 삼켰을 것입니다.
- **`--force` / `-Force`가 설치된 SDK를 다시 설치**
  (`common/scripts/tizen-sdk-install/tizen-sdk-install.sh`, `.ps1`,
  `common/skills/tizen-sdk-install/SKILL.md`,
  `common/skills/tizen-sdk-install-custom-repo/SKILL.md`,
  `common/lib/tests/sdk-install-force.test.js`, `docs/tv-setup/TV_SDK_SETUP.md`, `.en.md`).
  설치된 SDK에 `--force`를 주면 "이미 설치됨"
  검사는 통과했지만, 그다음 `.package/<pkg>.manifest`가 있는 패키지를 모두 건너뛰어 아무것도
  다시 받지 않았습니다. 그래서 최신 패키지가 설치되지 않았고, `--repo-url`로 저장소를 바꿔도
  `repository.info`만 바뀌고 패키지는 예전 저장소의 것이 그대로 남았습니다. 이제 패키지별 이어받기
  건너뛰기는 `--force`가 없을 때만 적용됩니다. 분리 재실행(`--detach` / `-Detach`)은 항상
  `--force`를 붙였는데, 이제 호출한 쪽이 요청했을 때만 붙이므로 중단된 설치를 이어받을 때는
  이미 설치한 패키지를 계속 건너뜁니다. 강제 설치는 시작하기 전에 예전 `sdk.info`를 지우고,
  이번에 설치할 기본 SDK 패키지마다 예전 manifest를 지웁니다. 그래서 중간에 실패한 설치가 설치
  완료로 보고되지 않고, 이어서 설치할 때 아직 다시 설치하지 못한 패키지도 예전 버전으로 남지 않고
  다시 설치됩니다. `.package/`를 함께 쓰는 TV SDK, 에뮬레이터, 플랫폼 패키지의 manifest와
  `repository.info`는 남깁니다. 두 SKILL.md와 TV SDK 설정 가이드의 Cline 실행 명령은 이제
  `suggested_fix.command`를 인자까지 그대로 실행합니다(`nohup <suggested_fix.command>`,
  `<suggested_fix.command> -Detach`). 예전에는 `--force`, `--path`, `--platform`이 빠졌습니다.
- **SDK 설치 스킬이 모든 완료 경로에서 envelope를 보고** (`common/skills/tizen-sdk-install/SKILL.md`,
  `common/skills/tizen-sdk-install-custom-repo/SKILL.md`,
  `common/skills/tizen-tv-sdk-install/SKILL.md`,
  `common/skills/tizen-tv-sdk-install-from-zip/SKILL.md`). Cline에서 설치가 실패하면
  (`STATUS=done EXIT=1`) 사람이 읽는 텍스트인 설치 로그만 확인하도록 되어 있어 사용자에게
  envelope가 보이지 않았습니다. 이제 Phase 1 pre-check를 다시 실행해 그 envelope를 보고하고
  로그의 원인을 1줄 덧붙입니다. `tizen-sdk-install-custom-repo`와 TV SDK 스킬 2개의 Codex 경로와
  Recovery 섹션도 `tizen-sdk-install`처럼 pre-check envelope를 보고하라고 안내합니다. TV SDK
  스킬은 Cline 설치가 성공했을 때(`EXIT=0`)도 envelope를 보고합니다.

## [1.4.5] — 2026-10-21

### Added

- **PR 검사** (`scripts/check-pr.js`, `common/lib/tests/check-pr.test.js`, 저장소 루트
  `ci.yml`). PR이 변경한 파일을 `AGENTS.md`와 `CONTRIBUTING.md`의 기계적으로 확인 가능한
  규칙(버전 동기화, 비밀 정보와 사설 주소, 짝 문서, 단일 H1, kebab-case 이름, CHANGELOG
  항목)으로 검사하고 규칙 ID별로 `ERROR` / `WARN`을 보고합니다. CI가 모든 PR에서
  `--format github`으로 실행하므로, 각 항목이 PR의 변경된 파일에 주석으로도 표시됩니다.

### Changed

- **`createEmulator`, `launchEmulator`, `manageEmulator`를 헬퍼로 분리**
  (`common/lib/core/emulator.js`). 옵션 파싱, 검증, 크기/템플릿 결정, 실패·결과 빌더를
  모듈 내부 헬퍼로 옮겨 순환 복잡도를 낮췄습니다(114 → 16, 46 → 11, 53 → 7). 동작 변화는
  없습니다. export API, 응답 envelope, 메시지, 오류 코드는 그대로입니다.
- **`setupGdbDebug`, `setupDotnetDebug`를 공통 헬퍼로 분리**
  (`common/lib/core/debug.js`). 옵션 검증, 스크립트 인자, 설정 스크립트 실행, 실패 분류를 두
  함수가 함께 쓰도록 바꿔 순환 복잡도를 낮췄습니다(52 → 6, 85 → 6). 동작 변화는 없습니다.
  export API, 응답 envelope, 스크립트 인자, 생성되는 `launch.json` / `tasks.json`은 그대로입니다.
- **`installApp`, `runPlaywrightTest`를 헬퍼로 분리** (`common/lib/core/project.js`,
  `common/lib/core/playwright-test.js`). 검증, 디바이스 결정, RDS 시도, 설치 스크립트 실행,
  테스트 결과 분류를 단계별 헬퍼로 나눠 순환 복잡도를 낮췄습니다(57 → 13, 53 → 12). 동작
  변화는 없습니다. export API, 응답 envelope, 메시지, 스크립트 인자는 그대로이며,
  `install-app-args.test.js`가 설치 스크립트 인자를 고정합니다.
- **`searchLogs`, `analyzeErrors`, `runSdbCommand`와 Samsung 인증서 흐름을 헬퍼로 분리**
  (`common/lib/core/dlog-analyzer.js`, `common/lib/core/sdb-helper.js`,
  `common/lib/core/samsung-cert.js`). 검증, argv 구성, 인텐트별 sdb 실행, author와
  distributor 흐름이 공유하는 단계를 모듈 내부 헬퍼로 옮겨 순환 복잡도를 낮췄습니다(47 → 6,
  41 → 8, 42 → 16, distributor 42 → 13, author 36 → 21). error-analyze는 이제 기존
  `runBinary()`로 실행됩니다. 동작 변화는 없습니다. export API, 응답 envelope, 메시지, argv,
  확인 절차는 그대로이며, 새 `dlog-analyzer.test.js` 케이스가 크래시에서 복구된
  `error-analyze --file` envelope를 고정합니다.

### Fixed

- **`launch-emulator --timeout 0`이 실패하지 않고 300초를 기다리던 문제** (issue #58;
  `common/lib/core/emulator.js`). 이제 `--timeout`을 아예 주지 않았을 때만 기본값 300초를
  씁니다. `0`은 1–540 범위를 벗어난 다른 값처럼 `invalid_parameters`로 거부되며,
  `create --launch`와 동작이 같아졌습니다.
- **`emulator-manager modify --size`를 `--platform` 없이 쓰면 잘못된 템플릿 목록에서 크기를
  찾던 문제** (issue #59). 이제 `list-vm --detail`로 VM 자신의 플랫폼을 찾아 그 플랫폼의
  템플릿 목록을 쓰고, 경고로 알려 줍니다. 조회에 실패하면 이전 동작을 유지합니다.
- **`launchEmulator` JSDoc** (issue #60)이 "첫 번째 VM" 대신 프로필 기준 VM 선택 규칙을
  설명하도록 고쳤습니다.
- **`gdb-debug`가 비어 있는 `GDB init file:` 표시를 받아들이던 문제** (issue #63;
  `common/lib/core/debug.js`). 같은 줄에 경로가 있을 때만 인정합니다. 비어 있으면 더 이상
  성공으로 보고하지 않고, 다음 출력 줄을 init 파일로 잘못 읽지도 않습니다.
- **`dotnet-debug`가 모든 "package … not found"를 netcoredbg 없음으로 보고하던 문제**
  (issue #64). netcoredbg 관련 출력만 그렇게 분류하고, 나머지는 스크립트 출력이 담긴 일반
  설정 오류로 보고합니다.
- **디버그 설정 출력 판별을 더 엄격하게** (issue #65). DotNET `port_forwarded`는 스크립트의
  `Port <N> forwarded` 표시를 기준으로 하고, GDB도 DotNET처럼 `No devices found`를 인식합니다.
- **`playwright-test`가 `9222abc`, `1.9`, `30s` 같은 불완전한 숫자를 받아들이던 문제**
  (issue #67; `common/lib/core/playwright-test.js`). `--port`, `--setup-timeout`,
  `--timeout`(그리고 scaffold의 `--port`)은 이제 정수만 받습니다. 그 밖의 값은 `parseInt`로
  잘리지 않고 기존 `invalid_parameters` 메시지로 실패합니다.
- **`install-app` / `playwright-test`의 초기 검증 오류에 시작 시각이 빠지던 문제** (issue #68).
  이제 `installApp()`과 `runPlaywrightTest()`의 모든 실패 envelope가 같은 `startTime`을
  넘기므로 `duration_ms`의 기준 시점이 같습니다. `common/lib/core/project.js`의 나머지 초기
  오류(`createProject()`, `deleteProject()`, `buildProject()`, `listTemplates()`)도 같게
  맞췄고, `early-error-start-time.test.js`가 이를 고정합니다.
- **`playwright-test`가 비어 있는 `setupWebappDebug()` 결과를 그대로 반환할 수 있던 문제**
  (issue #69). `undefined`/`null` 결과는 이제 `io_error` envelope("webapp debug setup
  returned no result")로 보고합니다.
- **Samsung 인증서의 초기 오류에 시작 시각이 빠지던 문제** (`common/lib/core/samsung-cert.js`).
  author, distributor, import, profile 흐름의 검증, SDK 경로, Samsung Account, online-CA,
  비밀번호 저장 오류가 이제 이후 실패들처럼 호출의 `startTime`을 넘기므로 `duration_ms`가
  호출 시점부터 측정됩니다(issue #68과 같은 유형). `samsung-cert.test.js`가 이를 고정합니다.
- **Platform(GBS) 빌드가 항상 x86_64 RPM만 만들던 문제** (`common/lib/core/project.js`,
  `common/scripts/tizen-build-project/tizen-build-project.sh`,
  `common/skills/tizen-build-project/SKILL.md`, `common/agents/tizen-build-project.md`).
  러너는 이미 `--arch`를 받았지만 스킬에 안내가 없어서, 에이전트가 ARM 디바이스용으로도
  에뮬레이터 전용 기본값 `x86_64`로 빌드했습니다. 이제 스킬과 에이전트가 요청을
  `--arch x86_64`(에뮬레이터), `armv7l`(32비트 ARM), `aarch64`(64비트 ARM)로 매핑하고,
  디바이스용 빌드인데 아키텍처가 없으면 사용자에게 묻고, 디바이스의 `uname -m`과
  `/usr/lib64` 존재 여부로 확인하도록 안내합니다(64비트 userspace에만 `/usr/lib64`가 있으므로,
  32비트 userspace 위의 64비트 커널도 `armv7l`로 매핑됩니다). tizen-cli 빌드 스킬에도 같은 안내를 넣었습니다. `buildProject()`와 빌드
  스크립트는 tizen-cli `--arch` 선택지와 같은 `armv7l`, `aarch64`, `i586`, `x86_64`만 받으므로
  `arm` / `arm64`는 GBS 실행 전에 `invalid_parameters`로 실패합니다. Platform이 아닌
  프로젝트에 기본값이 아닌 `--arch`를 주면 무시됐다는 경고를 붙입니다(tizen-cli가 항상 넘기는
  기본값 `x86_64`에는 경고하지 않습니다). `build-project-arch.test.js`가 두 동작을 고정합니다.
- **명령 가드 훅이 SDK 스킬 워크플로 밖의 일반 `sdb` / `tizen` 명령을 차단** (issue #47;
  `common/hooks/check-tizen-commands.sh`, `common/hooks/hooks.test.sh`,
  `common/hooks/tizen-sdk-skills-guard.md`, `cline/hooks/tizen-sdk-skills-guard.md`,
  `docs/deployment/HARNESS_SETUP.{md,en.md}`). 훅은 하네스의 모든 프로젝트, 모든 셸 명령에
  등록되므로 Tizen 스킬을 쓰지 않는 상황의 단순 환경 확인 — `which sdb`, `command -v sdb`,
  CLI가 설치된 상태의 `tizen version`, `export PATH="$HOME/tizen-studio/tools:$PATH"` — 까지
  거부되었고, `which sdb && sdb devices`는 통째로 막혔습니다. 세 가지를 바꿨습니다.
  - **범위 게이트.** Tizen 도구 규칙(tz 플래그, sdb 경로, gdbserver, em-cli, dlog 프로브,
    타이머 대기)은 이제 `~/.tizen.sdk.path.config` — `tizen-sdk-init`과 설치기의 자동 초기화가
    기록하는 파일 — 가 있을 때만 동작합니다. 그 파일이 없으면(플러그인은 설치했지만 Tizen과
    무관한 프로젝트, 또는 sdk-init을 한 번도 실행하지 않은 Tizen Studio 사용자) 훅은 셸 문법
    규칙(`powershell -File`에 MSYS 경로, `Start-Process` 리다이렉트, Bash의 `$null`, 백슬래시
    경로)만 유지합니다 — Tizen 정책이 아니라 호스트 셸의 함정이기 때문입니다.
    `TIZEN_SDK_SKILLS_SDK_CONFIG`로 테스트에서 설정 파일 위치를 바꿀 수 있습니다.
  - **규칙 5·16 제거.** Tizen Studio의 `tizen` CLI(Tizen Studio 사용자에게는 실제로 존재)와
    sdb 바이너리 조회(`which` / `where` / `Get-Command sdb`, `find -name sdb`)를 더 이상
    거부하지 않습니다. Tizen 워크플로 중에는 스킬이 여전히 러너로 유도하며, 가드 규칙 문서는
    CLI가 "존재하지 않는다"고 단정하는 대신 그 점을 설명합니다.
  - **규칙 7 재작성: sdb는 설정된 SDK의 것이어야 합니다.** 기존 규칙은 사용자의 설정된 SDK가
    `tizen-studio`일 때조차 그 경로의 언급만으로 거부했습니다. 이제 직접 입력한
    `<dir>/sdb[.exe]`의 디렉터리를 `<~/.tizen.sdk.path.config>/tools`와 비교해 — 따옴표,
    JSON 이스케이프된 백슬래시, MSYS `/c/` 접두사, 선행 `~`, 대소문자를 정규화하고 따옴표로
    감싼 경로의 공백을 허용 — 다른 디렉터리의 sdb(두 번째 SDK 설치본, `tools/tizen-core/`,
    복사본)를 설정 경로와 `tizen-sdk-init`을 안내하는 메시지로 거부합니다. 맨 `sdb devices`
    (PATH 해석), `$SDK` / `%VAR%` 접두사, cwd 상대 `./sdb`는 건드리지 않습니다.
  - 훅 테스트는 임시 설정(POSIX·Windows·공백 포함 SDK 경로)과 설정 없음 패스로 게이트를
    검증하며, HARNESS_SETUP 스모크 테스트는 제거된 tizen-CLI 규칙 대신 `tz build -p`를 씁니다.

## [1.4.4] — 2026-10-16

테스트 러너가 이제 PATH의 전역 설치 `tizen-cli`/`tizen-sdk` 바이너리를 찾지 않고 항상
로컬로 빌드한 런처를 실행합니다 (fixes #282). 아울러 "사용 가능한 에뮬레이터 목록" 요청이
`emulator-manager list-vm`으로 라우팅되고, `list-vm --detail`이 각 VM의 `profile`을
보고하며, 번들된 `tizen-dlog-analyzer`에 0.2.8a0 기능 세트(`rules`, 확장된 `investigate`,
`probe run` 옵션)가 들어옵니다.

### Fixed

- **테스트 러너가 로컬 런처만 사용합니다** (PR #283; `tests/runner.mjs`). 기존 executor
  확인은 PATH의 전역 `tizen-cli`/`tizen-sdk` 바이너리를 우선했습니다 (POSIX `which` 조회와,
  win32에서는 로컬 런처를 Node로 구동하는 win32 전용 분기). 그래서 오래되었거나 깨진 전역
  설치를 대상으로 돌아 `PLUGIN_NOT_FOUND`로 실패할 수 있었습니다. `resolveExecutor()`는
  이제 런처 후보만 확인합니다 — 설정된 경우 `TC_LAUNCHER_JS` 환경 변수, 없으면 빌드된
  `../tizen-cli/bin/tizen-sdk.js` — 하고 항상 현재 Node 바이너리로 런처를 구동합니다.
  executor `kind`는 없어졌습니다. 모든 후보가 독립 `tizen-sdk` 런처이므로 러너는 런처 파일 이름으로
  동작을 유추하지 않고 TC argv의 선행 `tizen-sdk` 토큰을 항상 제거합니다(`launcherArgv()`) —
  `tizen-sdk.js`로 끝나지 않는 `TC_LAUNCHER_JS`(이름을 바꾼 복사본, 래퍼)는 토큰을 그대로 넘겨
  모든 TC가 unknown-command 에러로 실패했습니다. `RUNNER_NO_EXECUTOR`는 이제 모든 플랫폼에서
  확인한 후보 경로를 나열합니다. CI는 런처를 PATH에 심볼릭 링크하는 대신 직접 실행합니다.

- **`tizen-create-emulator` — "사용 가능한 에뮬레이터 목록"이 수동 검색이 아니라 `list-vm`으로
  라우팅됩니다** (issue #268; `common/skills/tizen-create-emulator/SKILL.md`,
  `common/agents/tizen-create-emulator.md`, `tizen-cli/skills/tizen-create-emulator/SKILL.md`,
  `common/skills/tizen-launch-emulator/SKILL.md`, `common/agents/tizen-launch-emulator.md`,
  `common/skills/tizen-device-manager/SKILL.md`, `common/agents/tizen-device-manager.md`,
  `common/hooks/check-tizen-commands.sh` 규칙 20, `common/hooks/hooks.test.sh`,
  `common/hooks/tizen-sdk-skills-guard.md`, `cline/hooks/tizen-sdk-skills-guard.md`,
  `tests/tc/device/emulator-manager.prompt-list-available.yaml`). SDK 경로 질문 직후
  "Provide the list of emulators available"라고 묻자 모델이 스킬을 고르지 않고 VM을 직접
  찾아 나섰습니다. 스킬·에이전트·`tizen-cli` 설명에 그 요청("list emulators", "available
  emulators", "which emulators do I have", 에뮬레이터 목록 …)을 명시하고 `list-vm --detail`임을
  적었으며, launch-emulator와 device-manager 설명은 목록 요청을 이쪽으로 돌려보냅니다. 새
  Bash 훅 규칙이 두 가지 우회 — `em-cli` 직접 실행(`$EMCLI` 변수 형태 포함)과
  `<sdk>-data/emulator/vms` 에 대한 `ls` / `find` / `Get-ChildItem` — 를 차단하고 러너와 래퍼
  스크립트는 허용합니다. 가드 규칙도 같은 내용을 적고, 프롬프트 TC가 보고된 상황을 재현합니다.
- **`emulator-manager list-vm --detail`이 각 VM의 `profile`을 명시합니다** (issue #269;
  `common/lib/core/emulator.js`, `common/lib/tests/emulator-manager.test.js`, create-emulator
  스킬/에이전트 문서 3종, `docs/emulator/emulator-manager-walkthrough.{en,ko}.md`). em-cli는
  VM이 만들어진 플랫폼 이미지만 보고하므로 모델이 Profile 열을 추측으로 채워
  `tizen-10.0-x86_64` VM을 **Mobile**이라고 표시했습니다. `parseVmDetails()`가 이제 이미지
  이름에서 파생한 `profile` — `tizen-*` → `tizen`(통합 Tizen 프로필), `tv-*` → `tv`, 구형
  `mobile-*` / `wearable-*` / `iot-*`는 그대로, 그 밖의 이름은 `""`(사용자가 `create-image`로 만든
  `my-custom-image` 같은 이미지가 `my` 프로필로 둔갑하지 않음) — 을 `list-vm --detail`,
  `detail`, 그리고 `create` / `modify` 후 다시 읽는 `vm_detail`에 추가합니다. 문서는 이 필드를
  보여주고 에이전트가 그 값을 그대로 보고하도록 안내합니다.

### Added

- **`tizen-dlog-analyzer rules` — 분석 규칙 조회, 상세 보기, 검증, 테스트**
  (v0.2.8a0 바이너리). 바이너리는 15개 YAML 파일에 24개 규칙을 포함;
  `rules list` / `rules show <id>` / `rules validate [path]` /
  `rules test <fixture.json> [--expect <ids>|none]`로 읽기 전용 조회.
  `--rules-dir <path>`로 사용자 규칙 YAML 추가 로드. `--format`은 `list`와
  `test`에만 전달 (바이너리가 `show` / `validate`에서는 거부).
- **`tizen-dlog-analyzer investigate` — v0.2.8a0 옵션**: `--rules-dir`,
  `--parallel`, `--max-workers`, `--deduplicate`, `--similarity-threshold`,
  `--allow-heavy`, `--no-noise-filter`, `--fuzzy-symptoms`, `--symptom-map`.
  investigate JSON에 순위가 매겨진 `conclusions`(신뢰도, 역할, 근거, 수정),
  `ruled_out`, `unexplained`, `consent_needed`, `redaction_summary` 등이 추가됨.
- **`tizen-dlog-analyzer probe run` — `--app-id` 및 `--allow-network-probe`**
  옵션으로 앱 범위 지정 및 동의 기반 네트워크 프로브 실행.
- **REPORT_TEMPLATE.md**에 근본 원인 항목에 `Confidence`/`Role` 필드,
  `Ruled Out` 및 `Unexplained Anomalies` 섹션, 마스킹 자리표시자 안내 추가
  (영문/한국어 블록 모두).
- **훅** — Rule 18b: sdb shell에서 직접 `openssl s_client` / `curl` / `wget`
  실행을 거부하고 `investigate --allow-network-probe`와
  `probe run --allow-network-probe`를 안내.

## [1.4.3] — 2026-10-13

Windows의 CLI 러너 조회 블록에 대한 수정 두 건, 독립 실행형 `tizen-sdk` CLI가 유일한
사용 방식이 됐습니다, 그리고 번들된 `tizen-dlog-analyzer` 바이너리가 0.2.8a0로 리빌드됐습니다.
내부에서 지원된 적 없는 `tizen-cli` 호스트 명령이 README와 모든
`suggested_fix.command` 문자열에서 제거되어, 엔벨로프가 항상 `tizen-sdk …`를 실행하라고
안내합니다.

### Changed

- **PowerShell `Sort-Object` `$_` 전개 방어** — `powershell -Command "…"`로 감싸면 바깥 PowerShell이
  `$_`를 빈 문자열로 전개해 버전 정렬이 무효화되는 문제를 수정했습니다
  (`scripts/rewrite-runner-snippets.js`, Windows 조회 블록이 있는 모든 `common/skills/*/SKILL.md`,
  `common/agents/tizen-{dotnet-debug,webapp-debug,playwright-test}.md`,
  `cline/hooks/tizen-sdk-skills-guard.md`, `common/hooks/tizen-sdk-skills-guard.md`).
  `Sort-Object { [version]$_.Directory.Parent.Parent.Name }`에 `, FullName` 보조 정렬 키를 추가하여,
  `$_`가 정상 작동할 때는 1차 버전 정렬로 정확한 최신 버전을 반환하고, `$_`만 전개되어(감싸졌지만
  명령은 실행되는 경우) 1차 키가 무효화되면 2차 `FullName` 문자열 정렬이 모든 자리의 자릿수가 같은
  버전(예: 1.4.0 vs 1.4.2)에서 올바른 결과를 반환합니다. 이는 완화책이지 근본 수정이 아닙니다 —
  어느 한 자리라도 자릿수가 다르면(1.4.2 vs 1.4.10, 1.3.1 vs 1.10.0) 문자열 정렬이 더 낮은 버전을
  고르므로 `powershell -Command "…"` 감싸기는 여전히 피해야 합니다.

- **`tizen-dlog-analyzer` 바이너리 0.2.8a0로 리빌드** (PR #265;
  `common/tools/tizen-dlog-analyzer/linux/tizen-dlog-analyzer`,
  `common/tools/tizen-dlog-analyzer/macos/tizen-dlog-analyzer`,
  `common/tools/tizen-dlog-analyzer/windows/tizen-dlog-analyzer.exe`,
  `common/tools/tizen-dlog-analyzer/NOTICE.md`). 번들된 PyInstaller 단일 파일 실행 파일(linux,
  windows, macos)이 리빌드됐고, `NOTICE.md`가 새 파일 크기, SHA-256 해시, 버전으로 갱신됐습니다.

- **독립 실행형 `tizen-sdk`를 유일한 CLI로 — `tizen-cli` 호스트 명령 제거** (PR #260;
  `tizen-cli/README.md`, `tizen-cli/README.ko.md`, `tizen-cli/src/envelope-adapter.ts`,
  `tizen-cli/src/doctor.ts`, `tizen-cli/bin/tizen-sdk.js`, `common/lib/core/*.js`,
  `common/lib/tests/*.test.js`). `tizen-cli` 호스트 명령은 내부에서 지원되지 않으므로, README
  파일(EN + KO)이 독립 실행형 `tizen-sdk` CLI만 참조하도록 업데이트됐습니다. 기본
  `USER_COMMAND_PREFIX`가 `'tizen-cli tizen-sdk'`에서 `'tizen-sdk'`(`PLUGIN_NAME`만)로 변경됐고,
  `common/lib`의 8개 소스 파일에 있는 15개의 하드코딩된 `suggested_fix.command` 문자열이
  `'tizen-cli tizen-sdk …'`에서 `'tizen-sdk …'`로 업데이트됐습니다. `doctor` 명령의
  `suggested_fix`는 이제 `'tizen-sdk sdk-install'`을 사용하며, 4개 테스트 파일이 `'tizen-sdk'`
  접두사를 예상하도록 업데이트됐습니다. `envelope.js`는 `'tizen-cli'` 접두사가 사라지면서
  `suggested_fix.command`를 한 줄로 접는 prettier 포맷팅 수정을 받았습니다.

## [1.4.2] — 2026-10-07

`tizen-dlog-analyzer`에 `search` 액션이 추가됐습니다 — 수집된 모든 dlog 카테고리(각 앱, `_general`,
`_unparsed`; 커널 제외)에서 일반 텍스트나 Python 정규식을 한 번에 검색합니다. "`connection refused`를
어느 앱이 남겼지?"가 필요한 에이전트가 더 이상 규칙이 금지하는 `.hot.log` 직접 `grep`에 의존하지 않아도
됩니다. 번들 바이너리는 이미 v0.2.7a0였으며, JS 러너, tizen-cli 스펙, 양쪽 SKILL.md 모두 바이너리의
`search` 서브커맨드를 완전한 매개변수 검증과 빠진 카테고리를 모두 나열하는 `no_logs` 게이트와 함께
노출합니다. 공통 argv 파서에 `repeatableFlags`가 추가돼 `--pattern`, `--category` / `--app-id`, `--tag`가
배열로 수집됩니다. CLI 러너 조회 블록에 대한 **(skills)** 수정 세 건이 추가로 들어갑니다:
`rewrite-runner-snippets.js`가 섹션 경계를 명시적으로 파싱하고, Bash와 PowerShell 블록을 먼저 cmd.exe
블록을 마지막에 두며, `tizen-screenshot`의 "do not wrap" 안내문이 셸 선택 줄에 흡수됐습니다.

### Added

- **`tizen-dlog-analyzer search` — 수집된 모든 dlog 카테고리에서 텍스트/정규식 검색** (이슈 #254;
  `common/lib/core/dlog-analyzer.js`, `common/lib/cli/dlog-analyzer-cli.js`, `common/lib/core/sdk-commands.js`,
  `tizen-cli/src/command-specs/dlog-analyzer.ts`, `common/skills/tizen-dlog-analyzer/SKILL.md`,
  `tizen-cli/skills/tizen-dlog-analyzer/SKILL.md`, `common/agents/tizen-dlog-analyzer.md`,
  `common/lib/tests/dlog-analyzer.test.js`, 가드 규칙 텍스트와 dlog-analyzer 문서). TizenDLogAnalyzer v0.2.6에
  추가된 `search` 서브커맨드는 수집된 모든 카테고리 — 각 앱, `_general`, `_unparsed` (커널 제외) — 에서
  일반 텍스트나 Python 정규식을 한 번에 찾습니다. 어느 앱이 남겼는지 몰라도 되고, 원본 라인 전체와 스택
  트레이스 연속 라인까지 매칭하므로 엔트리 전체가 돌아옵니다. 번들 바이너리는 이미 v0.2.7a0였지만 JS 러너,
  tizen-cli 스펙, 스킬 텍스트 어디에도 노출되지 않아, "`connection refused`를 어느 앱이 남겼지?"가 필요한
  에이전트에게는 `app-log`(앱 하나, 전체 로그)나 규칙이 금지하는 `.hot.log` 직접 `grep`밖에 없었습니다. 이제
  러너에 `search` 액션이 있습니다: 패턴은 위치 인자(`search "connection refused"`, 여러 개면 하나라도 일치,
  `--all`이면 모두 일치)이고 `--`로 시작하는 패턴은 `--pattern`(반복 가능)으로; `--category <app-id|_general|_unparsed>`
  (`--app-id` 별칭, 반복 또는 쉼표 구분)로 범위를 좁히고; `--regex`, `--case-sensitive`, `--invert`, `--context` / `--after-context` /
  `--before-context`(엔트리 단위), `--since` / `--until`, `--priority`, `--tag`, `--count`, `--format text|json`,
  `--output`, `--max-matches`(기본 100), `--max-lines` / `--max-chars`가 바이너리로 전달됩니다 — 모든 패턴은
  `--pattern`을 통해 넘기므로 `-1 returned` 같은 값이 옵션으로 해석되지 않고, 값은 실행 전에 검증합니다
  (패턴/태그/시각/경로의 제어 문자, 공백이 든 태그, `V D I W E F` 밖의 우선순위, 정수가 아닌 제한값 →
  `invalid_parameters`). 엔벨로프는 다른 로그 리더처럼 SDK 경로를 먼저 검사하고(`sdk_path_not_set`), 수집된
  로그가 없으면 바이너리의 exit 1 대신 **빠진 카테고리 전부**(`errors[0].missing_categories`) 또는 빠진
  `app/` 디렉터리를 명시한 `no_logs`를 돌려주며, JSON / `--count` 출력에서 `total_matches` / `returned` / `truncated`를
  꺼내 담아 에이전트가 엔벨로프만 보고도 패턴을 좁혀야 할지 알 수 있게 합니다. 일치 없음도 `success`이며
  `No entry matches …` 메시지가 붙습니다. tizen-cli에는 `--action search --pattern <text...>`(가변 인자)와 같은
  스위치가 추가되었습니다. 두 SKILL.md와 에이전트는 언제 쓰는지를 설명합니다 — 분석 순서(규칙 12)에서
  `error-analyze … details`와 필터를 건 `app-log` 사이의 표적 단계, "로그에서 X 찾아줘" / "어느 앱이 X를
  남겼지"의 답, 첫 분석 호출은 아니며, 수집 파일을 `grep`하지 않음(규칙 2) — 그리고 단위 테스트는 argv 빌더,
  파라미터 검증, 출력 요약, `sdk_path_not_set` 게이트, 실제 CLI를 통한 `no_logs` 목록, 두 하네스 간 드리프트
  가드를 다룹니다. 공용 argv 파서(`common/lib/cli/cli-runner.js`의 `parseArgs`)에 선택적 `repeatableFlags`
  목록이 추가되어 러너가 `--flag a --flag b`를 마지막 값만 남기는 대신 배열로 모을 수 있습니다 —
  dlog-analyzer는 `--pattern`, `--category` / `--app-id`, `--tag`에 사용합니다(`app-log`의 `--tag`는 반복
  가능하다고 문서화되어 있었지만 마지막 값만 남았습니다); 다른 러너는 변경 없습니다. common 스킬 버전은
  1.4.0으로 올렸습니다.
- **`tizen-install-app`가 설치 + 실행 성공 후 다음 단계로 `tizen-dlog-analyzer`를 제시**
  (`common/skills/tizen-install-app/SKILL.md`, `common/agents/tizen-install-app.md`,
  `tizen-cli/skills/tizen-install-app/SKILL.md`). "Suggested next steps" 목록에는 Playwright(웹앱), 재실행,
  디버거만 있어서, 네이티브 BasicUI 앱을 에뮬레이터에 설치·실행한 뒤 모델의 요약이 "이제 앱이 뭘 하는지
  지켜보자"로 이어질 곳이 없었습니다. 이제 목록은 모든 실행형 패키지에 대한 로그 수집·분석으로 시작합니다:
  앱이 이미 실행 중이면(`app_running: true`) `dlog-collect <result.app_id>`로 수집을 시작하고, 사용자가
  앱을 조작한 뒤 `stop-collect` → `error-analyze <app-id> summary`로 분석하거나, 시작 단계까지 잡으려면
  `start start-monitoring`을 먼저 띄우고 다시 실행한 뒤 `stop` → `check`로 분석합니다 — dlog-analyzer
  스킬에 이미 있던 "테스트 직전 앱 모니터링" 워크플로를 설치 쪽에서 진입하는 것입니다. 두 경로는 택일로
  제시하고(dlog 수집기는 한 번에 하나), 수집기를 시작한 뒤에는 턴을 끝내며(그 스킬의 Rule 3), 앱 ID는 설치
  Envelope의 `result.app_id`를 쓰되 `null`이면 사용자에게 확인하고, tizen-cli 사본은 자체
  `--action … --app-id … --format …` 문법을 쓰며, 한국어 예시 프롬프트를 포함했고, `sdb dlog`를 직접 치지
  않습니다.

### Fixed

- **`tizen-manifest.xml` + `CMakeLists.txt` 조합을 더 이상 Platform(GBS) 프로젝트로 판별하지 않음**
  (`common/scripts/tizen-build-project/tizen-build-project.{sh,ps1}`,
  `common/skills/tizen-build-project/SKILL.md`, `tizen-cli/skills/tizen-build-project/SKILL.md`,
  `docs/platform-gbs-build{,.en}.md`, `docs/figma2dali/dali-template-build-e2e{,.en}.md`). GBS 지원
  커밋(2026-07-22)은 Platform 프로젝트를 `tizen-manifest.xml` + `CMakeLists.txt`로 감지했고, 실제
  마커인 `CMakeLists.txt` + `packaging/*.spec`을 추가한 후속 커밋(2026-07-28)이 Bash 스크립트의
  `has_project_config()` / `detect_project_type()`, PowerShell의 `Test-HasProjectConfig`, tizen-cli
  SKILL.md의 판별 표에 옛 규칙을 남겨 두었습니다 — `lib/core/project.js`의 `isPlatformProject()`는
  처음부터 `packaging/*.spec`만 확인했는데도요. 모든 Native 앱에 `tizen-manifest.xml`이 있으므로 이 표는
  "네이티브 = GBS"로 읽혔고, Cline 세션에서 모델이 BasicUI 프로젝트의 50초짜리 `tz build`를 기다리며
  `gbs` 명령이 전혀 실행되지 않았는데도 "네이티브 빌드는 GBS를 사용하므로 시간이 걸린다"고 사용자에게
  설명했습니다. 이제 세 구현 모두 `CMakeLists.txt` + `packaging/*.spec`만 Platform으로 보며,
  `tizen-manifest.xml` + `CMakeLists.txt`만 있는 디렉터리는 GBS로 보내는 대신 "Project configuration not
  found"로 거부합니다. 맞추는 김에 두 스크립트의 설정 검사에 `project_def.prop`(Tizen Studio 네이티브
  마커 — `detect_project_type()` / `Detect-ProjectType`은 이미 Native로 분류했지만 설정 검사는 받지
  않던 파일)을 추가했고, PowerShell `Test-HasProjectConfig`는 `Get-ChildItem *.csproj` 결과(없음,
  `FileInfo` 하나, 또는 배열)를 함수 값으로 흘려보내는 대신 명시적인 `[bool]`을 반환합니다. 두
  SKILL.md에는 GBS는 Platform 프로젝트에서만 쓰이고 느린 네이티브 빌드는 GBS가 아니라 `tz build`
  컴파일이라는 타입별 빌드 방식 안내를 추가했습니다.

### Changed

- **`tizen-dlog-analyzer`가 최종 분석 보고서를 항상 영어 → 한국어 순으로 두 번 내던 것을 사용자 언어로 한 번만
  렌더링** (#253과 그 후속: `common/lib/core/dlog-analyzer.js`의 `REPORT_FORMAT_HINT`,
  `common/skills/tizen-dlog-analyzer/{SKILL.md,REPORT_TEMPLATE.md}`, `common/agents/tizen-dlog-analyzer.md`,
  `tizen-cli/skills/tizen-dlog-analyzer/{SKILL.md,REPORT_TEMPLATE.md}`, `docs/SKILLS_REFERENCE{,.en}.md`,
  `common/lib/tests/dlog-analyzer.test.js`). 보고서, "수집 중 — 지금 재현해 주세요" 안내, 마지막 다음 단계
  안내가 사용자가 한국어로 썼으면 한국어로, 그 외(제3의 언어 포함)에는 영어로 나갑니다. 일회성
  `log-dump` / `log-clear`는 여전히 보고서를 내지 않습니다. `REPORT_TEMPLATE.md`는 에이전트가 하나를 고를 수
  있도록 두 언어 블록을 모두 유지합니다(Test 5는 두 블록이 있는지, Test 18은 힌트가 두 제목을 모두 언급하는지
  계속 확인 — 힌트는 이제 "once … OR" 형태). 후속 PR은 1차에서 남은 것을 정리합니다: 템플릿의 "block B의
  한국어 라벨" 문구와 "영어 블록의 내용을 그대로 옮긴다" 지시(한국어 블록만 렌더링할 때는 옮길 영어 블록이
  없으므로, 이제 같은 구조로 바로 작성), 세 레인의 ` ```markdown ` 펜스 *안*에 들어 있던 스켈레톤
  주석(`## Analysis Report (English)            ← render this block when …`과 `---  (Korean block below — …)`
  — 그대로 베끼면 보고서에 출력될 수 있어 산문으로 소개하는 펜스 두 개로 분리), 그리고 리뷰어 두 명이
  이중 언어 보고서의 조건절로 읽은 anti-pattern 문구 "a bilingual report when the user wrote in one
  language"를 "a bilingual (English + Korean) report. Exactly one language block is rendered, never both."로 교체.
  라벨 매핑은 한국어 블록의 고정된 섹션·필드 이름으로 소개해, "한국어 블록을 바로 작성한다"와 "이 한국어
  라벨을 쓴다"가 모순으로 읽히지 않게 했습니다.
- **runner 조회 섹션이 Bash와 PowerShell로 시작하고, cmd.exe는 셸 선택 안내 줄 뒤 맨 마지막에 옴**
  (`scripts/rewrite-runner-snippets.js`, Windows 조회 블록이 있는 모든 `common/skills/*/SKILL.md`,
  `common/agents/tizen-{dotnet-debug,webapp-debug,playwright-test}.md`, `common/hooks/tizen-sdk-skills-guard.md`,
  `cline/hooks/tizen-sdk-skills-guard.md`, `common/lib/tests/plugin-cache.test.js`). Cline PowerShell 터미널에서
  모델이 섹션의 **첫 번째** 블록 — cmd.exe 전용 `dir … 2>nul & dir …` 체인(`AmpersandNotAllowed`) — 을
  실행한 뒤 PowerShell 블록을 `powershell -Command "…"`로 감쌌습니다(바깥 셸이 `$h` / `$CLI` / `$env:…`를
  먼저 전개해 안쪽 셸에는 ` = '.cline'; if ( -or -or ) …`가 전달됨). 1.4.1의 제목이 이미 각 블록의 셸을
  명시하고 있었는데도 그랬습니다. 이제 모든 섹션은 프롬프트(`$` / `PS C:\…>` / `C:\…>`)로 셸을 구분하고
  그 블록 하나만 그대로 실행하라는 한 줄로 시작하며, 블록은 지원하는 호스트가 많은 순서로 이어집니다:
  Bash(Linux, macOS, Windows에서 Claude Code의 Git Bash, Linux/macOS의 Codex), PowerShell(Windows의
  Codex, Cline PowerShell 터미널), 그다음 cmd.exe와 그에 딸린 `node "<found-path>"` 단계 및 "Runner not
  found?" 안내. cmd.exe 제목은 이제 _위의_ 블록을 가리킵니다. 재배치는 생성기가 수행하고(제목, 펜스 3종,
  선택 줄, 안내문을 섹션 단위로 파싱 — 그 외 문단이 나오면 섹션 종료; 손으로 쓴 Bash / cmd.exe 제목은
  정규화; PowerShell 블록이나 `node "<found-path>"` 단계가 없는 섹션은 생성해 채움) 고정점을 유지합니다
  (`--check` 통과). 섹션 경계 규칙을 명시했습니다(#247 리뷰): 제목은 바로 뒤 펜스와 함께 움직이고, 선택
  줄 / node 단계 / 안내문은 자기 cmd.exe 펜스 뒤에만 오며, 셸 선택 줄은 섹션 시작에만 오고, 다른 runner를
  가리키는 Bash / PowerShell 펜스는 다른 섹션에 속합니다 — 붙어 있는 두 섹션이 블록을 주고받는 일이 없습니다.
  제목 아래 여러 줄로 이어진 문단은 제목으로 보지 않고 그대로 보존하고, `*.js`를 지정하지 않은 cmd.exe
  펜스에 PowerShell 블록이 없으면 `\lib\cli\undefined` 조회를 만들어 넣는 대신 그대로 두며, 목록 항목 안의
  섹션은 생성 줄에 펜스의 들여쓰기를 유지합니다. `tizen-screenshot`의 별도 "do not wrap" 안내문은 셸 선택
  줄에 흡수했습니다. drift-guard
  TC는 cmd.exe 조회 앞에 셸 선택 줄, Bash 블록, PowerShell 블록이 그 순서로 없거나, Bash 조회 펜스가 다른
  제목 아래 있으면 실패합니다. 에이전트의 Cline 2단계 목록은 PowerShell 줄을 cmd 줄 앞에 두고, guard
  규칙(한국어 규칙 7, 영어 규칙 8)은 위치상 첫 블록이 아니라 셸로 고르라고 명시합니다.

## [1.4.1] — 2026-10-01

Windows의 Cline(PowerShell 터미널)이 CLI runner를 찾지 못했습니다. cmd.exe 조회 블록의 제목이
두 셸 모두를 대상으로 하고 있었고(`&`는 PowerShell의 예약어입니다), `node "$CLI"` 줄만 따로 붙여넣으면
오해를 부르는 `MODULE_NOT_FOUND`로 실패했습니다(Windows PowerShell 5.1이 빈 `"$CLI"` 인수를 버리기
때문에 node가 `Cannot find module '<cwd>\list-templates'`로 종료됨). 이제 skill 제목에 각 블록이 어떤
셸용인지 명시하고, 생성되는 `node` 줄이 빈 `$CLI`를 차단하며, guard 규칙(한국어 규칙 7 / 9, 영어 규칙
8 / 10)이 두 실패 유형을 모두 설명하고 인코딩 래퍼를 `$`가 없는 명령으로 제한합니다.

`dlog-analyzer` 수정 두 건도 포함됩니다. 살아 있는 collector lock 때문에 거부된 `start`가 더 이상
성공으로 보고되거나 lock 파일을 삭제하지 않으며(보유자를 명시한 `already_running`을 반환), runner가
처음 발견한 디렉터리 대신 자신과 함께 배포된 바이너리(없으면 캐시의 최신 버전)를 선택합니다. 또한
Windows cp949 코드 페이지 크래시로 중단된 보고서를 traceback만 반환하는 대신 그대로 보존합니다.

### 변경

- **dlog-analyzer 번들 바이너리를 v0.2.3a0에서 v0.2.5a0으로 올림**
  (`common/tools/tizen-dlog-analyzer/linux/tizen-dlog-analyzer`,
  `common/tools/tizen-dlog-analyzer/windows/tizen-dlog-analyzer.exe`,
  `common/tools/tizen-dlog-analyzer/macos/tizen-dlog-analyzer`,
  `common/tools/tizen-dlog-analyzer/NOTICE.md`). Linux, Windows, macOS용 플랫폼별 PyInstaller
  단일 파일 번들을 업데이트하고, 새 빌드에 맞춰 NOTICE.md의 파일 크기와 SHA-256 해시를 갱신했습니다.

### 수정

- **살아 있는 collector lock 때문에 거부된 dlog-analyzer `start`가 성공으로 보고된 뒤 lock 파일을 삭제함**
  (`common/lib/core/dlog-analyzer.js`, `common/lib/tests/dlog-analyzer.test.js`, `common/agents/tizen-dlog-analyzer.md`,
  `common/skills/tizen-dlog-analyzer/SKILL.md`, `tizen-cli/skills/tizen-dlog-analyzer/SKILL.md`). 네이티브
  바이너리의 collector lock에 의해 거부된 `start`가 `success`로 돌아왔습니다. 고정된 2초 시점의 확인에서는
  바이너리가 아직 살아 있다가 잠시 후 종료되었기 때문에, 에이전트는 `stop` 시 죽은 PID를 보고
  `_meta/collector.lock`을 삭제하려 했습니다. 그런데 이 lock은 이전 세션의 살아 있는 collector(PID 파일보다
  오래 살아남은 것)가 같은 dlog 스트림에서 열어 두고 있던 것이었습니다. 이제 runner는 3초 구간 동안
  collector를 폴링하다가 종료되거나 거부 메시지를 출력하는 즉시 반환합니다. 거부된 경우 lock 파일에서 읽은
  보유자 PID와 이를 중지하는 명령(`stop`, `stop-collect`, 또는 추적되지 않는 PID 종료)과 함께
  `already_running`을 반환합니다. `dlog-collect` 실행 중에는 `start`를 시작 전에 미리 거부합니다. runner는 lock
  파일을 절대 건드리지 않습니다. 리뷰 후속 조치: 실제 보유자가 종료된 뒤 `collector.lock`에서 읽은 PID가
  무관한 프로세스에 재사용되었을 수 있으므로, runner는 이제 실행 파일 이름(`tasklist` / `ps`)을 읽어
  `tizen-dlog-analyzer`로 확인된 경우에만 "PID 종료"를 안내합니다. 재사용된 PID는 stale lock("종료하지
  말 것")으로, 이름을 읽을 수 없으면 "종료 전 확인"으로 보고합니다. `awaitCollectorStartup`은 PID에
  시그널을 보내는 대신(재사용된 번호가 이를 속일 수 있음) 자식 프로세스의 종료 상태로 새 collector를
  판단합니다. 거부 정규식은 바이너리가 직접 출력하는 두 줄에만 맞도록 고정해, 모니터 캡처에 복사된 디바이스
  로그 줄이 lock을 언급하더라도 매칭되지 않습니다.
- **dlog-analyzer가 잘못된 바이너리 버전을 실행하고 Windows cp949 크래시 시 보고서를 잃어버림**
  (`common/lib/core/dlog-analyzer.js`, `common/lib/core/plugin-cache.js`, `common/lib/tests/dlog-analyzer.test.js`,
  `common/agents/tizen-dlog-analyzer.md`, `common/skills/tizen-dlog-analyzer/SKILL.md`,
  `tizen-cli/skills/tizen-dlog-analyzer/SKILL.md`, `common/tools/tizen-dlog-analyzer/`). `resolveBinary()`가
  플러그인 캐시를 디렉터리 순서대로 탐색해 처음 찾은 바이너리를 반환했기 때문에, 1.1.1 … 1.4.0을 보유한
  캐시에서는 `investigate`가 없는 1.1.1의 바이너리가 실행되었습니다("No such command"). 이제 runner 자체의
  `tools/`를 가장 먼저 확인하고(설치된 플러그인은 항상 함께 배포된 바이너리를 실행), 캐시는 숫자로 비교한
  최신 버전부터 탐색합니다. 네이티브 바이너리는 frozen Python이라 Windows에서 runner로 파이프되면 시스템
  ANSI 코드 페이지(cp949)로 출력하며, investigate 보고서의 마무리 메모에 있는 em dash에서
  `UnicodeEncodeError`로 종료됩니다. 이는 보고서 전체가 이미 출력된 뒤의 일입니다. `chcp 65001`도
  `PYTHONUTF8` / `PYTHONIOENCODING`도 PyInstaller 바이너리에는 적용되지 않으므로(검증 완료), `runBinary()`와
  `error-analyze`는 traceback만 반환하는 대신 출력된 내용을 보존해, 코드 페이지를 명시하고 해당 재시도를
  배제하는 경고와 함께 성공으로 반환합니다. 리뷰 후속 조치: `resolveBinary()`는 자체 사본을 유지하는 대신
  `plugin-cache`에서 `VERSION_DIR_RE`(`findLatestVersionDir`가 적용하는 규칙)를 가져오며, `sort` + `reverse`
  대신 `compareVersions(b, a)`로 정렬합니다. `UnicodeEncodeError` 매처는 rich의 줄바꿈된 traceback(토큰이
  여러 줄로 나뉠 수 있음)과 Buffer stdout/stderr를 허용합니다. 복구된 결과에는 `output_truncated: true`가
  포함되어, 호출자가 경고 문구를 파싱하지 않고도 중단된 보고서와 완전한 보고서를 구분할 수 있습니다.
- **PowerShell `node "$CLI" …` 줄을 단독으로 실행하면 오해를 부르는 `MODULE_NOT_FOUND`로 실패함**
  (`scripts/rewrite-runner-snippets.js`, PowerShell 조회 블록이 있는 모든 `common/skills/*/SKILL.md`,
  `common/hooks/tizen-sdk-skills-guard.md`, `cline/hooks/tizen-sdk-skills-guard.md`,
  `common/lib/tests/plugin-cache.test.js`). `$CLI`가 설정되지 않은 상태에서(두 조회 줄 없이 세 번째 줄만
  붙여넣었거나 새 세션인 경우) Windows PowerShell 5.1이 빈 `"$CLI"` 인수를 버리므로,
  `node "$CLI" list-templates --type native`가 `node list-templates --type native`가 되어 node가 실제 원인과
  무관한 `Cannot find module '<cwd>\list-templates'`로 종료되었습니다. 이제 생성되는 줄은 `node`와
  같은 줄에서
  `if (-not $CLI) { throw '… $CLI is empty. Run the two lookup lines above in THIS PowerShell session first …' }; `로
  시작하므로 그 줄만 붙여넣어도 guard가 작동합니다. 블록 제목은 세 줄을 같은 세션에서
  순서대로 실행하라고 안내하고, 생성기는 기존 블록에 guard를 추가하고 기존 블록을 재생성하며(`--check`는
  계속 통과), drift-guard TC는 조회 뒤에 맨 `node "$CLI"`가 오면 실패하고, guard 규칙(한국어 규칙 7, 영어
  규칙 8)은 증상을 설명합니다. 리뷰 후속 조치: 세 개의 fenced cmd.exe 조회(`tizen-webapp-debug`,
  `tizen-playwright-test`: "Cline on Windows ONLY (… cmd.exe / PowerShell …)"; `tizen-create-project`
  2단계: "Windows:")가 생성기가 알지 못하는 제목 아래에 있어 `&` 체인 위에 여전히
  "cmd.exe / PowerShell"이라고 표시되었습니다. 이제 생성기는 이 두 형식도 다시 쓰며, drift-guard TC는 모든
  fenced cmd.exe 조회 / PowerShell 블록이 생성된 제목 아래에 있어야 통과합니다.
- **Windows의 Cline(PowerShell 터미널)이 CLI runner를 찾지 못함** (`scripts/rewrite-runner-snippets.js`,
  Windows 조회가 있는 모든 `common/skills/*/SKILL.md`, `common/agents/tizen-{dotnet-debug,webapp-debug,playwright-test}.md`,
  `cline/hooks/tizen-sdk-skills-guard.md`, `common/hooks/tizen-sdk-skills-guard.md`, `docs/debug/` 아래의
  디버그 안내 문서). cmd.exe 조회 블록의 제목이 "Windows — Cline (cmd.exe / PowerShell)"이었기 때문에,
  PowerShell 터미널에서 모델이 `dir … 2>nul & dir …` 체인을 그대로 실행했고(`&`는 PowerShell의
  예약어 — `AmpersandNotAllowed`), 이어서 PowerShell 블록을 `powershell -Command "…"`로 감쌌습니다. 그 결과
  바깥 셸이 `$h`, `$CLI`, `$d`, `$env:USERPROFILE`, `$_`를 먼저 확장해 안쪽 셸에
  ` = ; foreach ( in @(…`를 넘겼습니다("foreach 뒤에 변수 이름이 없습니다"). 모델이 복사한 패턴은 guard
  규칙 9의 인코딩 래퍼였습니다. 이제 제목은 cmd 체인이 cmd.exe 전용이며 PowerShell 줄은 터미널에서 그대로
  실행하고 절대 `powershell -Command "…"` 안에서 실행하지 않는다고 명시합니다. 생성기는 기존 제목을 제자리에서
  다시 쓰며(`--check`는 계속 통과), guard 규칙(한국어 규칙 7 / 9, 영어 규칙 8 / 10)은 같은 두 실패 유형을
  설명하고, 모델이 runner 파일 이름을 추측하지 말고 skill이 제공하는 이름을 사용하도록 하며, 인코딩 래퍼를
  `$`가 없는 명령으로 제한합니다.

## [1.4.0] — 2026-09-30

`dotnet-setup`은 .NET SDK를 설치 위치 기준으로 선택하고 `--dotnet-root` / `--persist-env`를 지원합니다.
`dotnet-debug --project`는 동작하는 `.vscode/launch.json` + `tasks.json`을 작성합니다. `sdk-install`은
UTC+9 호스트를 `download.tizen.org`로 보냅니다. `dlog-analyzer`는 analyzer의 v0.1.3+ 하위 명령
(`investigate`, `probe`, `snapshot`, `timeline`, `kernel`, `app-log`, `device-profile`)과 Linux, Windows,
macOS용 0.2.1a0 바이너리를 갖추었으며, 증상 보고("CPU at 300 %, video does not play")가 이제 이 skill로
전달되어 증거 수집 흐름을 따릅니다(skill 본문, hook 규칙 17–19, prompt TC). 보안 수정 네 건(설치 프로그램
버전 검사, 인증서 비밀번호 마스킹, loopback 전용 OAuth 콜백, hook-adapter 경로 추출), 내부 전용 기능을 공개
트리에서 제외하는 게시 도구 체인, Cline에서 안전한 설치 폴링, 그리고 `sdb-helper`, `file-transfer`,
`install-rootstrap`, `download-mobile-platform`, `download-emulator-package`, `create-project` 및 Windows
설치 프로그램 경로 처리 전반의 수정이 포함됩니다. 테스트 스위트: 283개 파일에 290개 TC(승인 282개, 초안
8개). mutating tier의 설치 프로그램 단계는 일회용 홈 디렉터리에서 실행됩니다.

### 추가

- **`dotnet-setup --dotnet-root <dir>` 및 `--persist-env`** (`tizen-dotnet-setup.ps1` `-DotnetRoot` /
  `-PersistEnv`, `.sh`, `dotnet-setup-cli.js`, `tizen-cli tizen-sdk dotnet-setup`). `--dotnet-root`는 SDK를
  탐색하는 대신 사용할 .NET SDK(`dotnet`과 `sdk/`가 있는 디렉터리)를 고정합니다. runner는 dotnet 바이너리가
  없는 루트를 스크립트 실행 전에 `invalid_parameters`로 거부합니다. `--persist-env`는 Tizen 확장에 번들된
  dotnet을 변경 항목에 설명된 영구 설정에 포함하도록 선택합니다.
  성공 envelope에는 `result.dotnet_candidates`(발견된 모든 SDK: 계층, 버전, Tizen workload 기록 여부, 실제
  사용된 SDK), `result.env_dotnet_root`, `result.dangling_dotnet_root`, `result.persisted_env`(이번 실행에서
  기록한 내용, 없으면 `null`)가 추가됩니다.
- **`TIZEN_SDK_INLINE_INSTALLER=1`** (`runsInstallerInline()` in `common/lib/core/sdk.js`): 아홉 개의
  설치 프로그램 분기(`sdk-install`, `sdk-install-custom-repo`, `tv-sdk-install`, `tv-sdk-install-from-zip`,
  `update-package`, `platform-install`, `download-emulator-package`, `download-mobile-platform`,
  `install-rootstrap`)는 pkg로 컴파일된 tizen-cli 안에서만 인라인으로 실행되고, 그 외 환경에서는 설치
  프로그램을 `suggested_fix`로 돌려주었습니다. 이 환경 변수 토글을 사용하면 `node tizen-sdk.js`에서도
  인라인으로 실행됩니다. 기본 동작은 변경되지 않았습니다(`common/lib/tests/inline-installer.test.js`).
- **통합 스위트: 설치 프로그램 단계** `tests/policy/mutating-run-order.yaml`의 `s2-sdk-installers` /
  `s3-dotnet-workload`로, `scripts/run-mutating-tier.mjs --with-installers`로 실행합니다(기본적으로
  건너뜀). s2는 일회용 홈 디렉터리(`USERPROFILE`/`HOME` 리디렉션, `TIZEN_SDK_PATH` 제거)에 완전한 SDK를
  설치하고, `tizen-sdk-install.ps1`이 다시 쓰는 Windows User `Path` / `TIZEN_SDK_PATH`를 스냅샷으로 저장한
  뒤 복원합니다(runner보다 오래 살아남은 설치 프로그램 PowerShell을 중지한 다음의 첫 번째 teardown 단계이며,
  `$null`이면 변수가 삭제되므로 둘 중 하나라도 키가 빠진 스냅샷은 거부합니다. `--restore-user-env=<file>`은
  강제 종료된 실행 이후 복원을 다시 수행합니다). `LongPathsEnabled=1`(없으면 설치 프로그램이 UAC 프롬프트에서
  멈춤) 또는 15 GB의 여유 공간이 없으면 시작을 거부하고, Ctrl+C 시 runner의 전체 프로세스 트리를 종료하며,
  이후 스크래치 SDK를 삭제합니다(`--keep-scratch-sdk`). 단, 자신이 기록한 소유권 마커가 있는 정확히
  `<scratch>/home`인 경우에만 삭제합니다(`scratchHomeRemovable()`, `tests/scripts/runner-helpers.test.mjs`에서
  단위 테스트). `prepare-device-fixtures.mjs --only=rootstrap`은
  `install-rootstrap.happy`용 `${FIXTURE_ROOTSTRAP_ZIP}` fixture를 빌드합니다.
  `build-project.compiler-flags`는 이제 존재하지 않는 플래그 전달 기능을 있는 척하는 대신, 지원되지 않는
  `--cflags`가 `invalid_argument`로 거부되는지 검증합니다. 첫 승격 실행: 남은 초안 22개 중 15개 승인
  (286개 중 264 → 279). 미러가 더 이상 MOBILE-7.5를 제공하지 않아 `download-mobile-platform.*`을 7.5에서
  7.0으로 옮겼습니다. 남은 7개는 Samsung 계정, Linux GBS 호스트 또는 LAN 디바이스가 필요합니다.

- **내부 전용 콘텐츠를 공개 트리에서 제외할 수 있음** (`scripts/publication/`).
  Samsung 내부 서비스에 의존하는 기능은 이제 세 가지 메커니즘 뒤에 위치하므로, 게시 런북
  (`_repo-root/UPLOAD.md`)이 수작업 편집 없이 이를 제외할 수 있습니다. 첫째, 해당 파일은
  `internal-only-paths.txt`에 나열되고 로더는 파일이 없어도 동작합니다(`sdk-commands.js internalCommands()`,
  새 `error-codes.internal.js`를 병합하는 `envelope.js loadInternalErrorCodes()`, 그리고
  `command-specs/internal/`을 `require()`로 로드하는 `tizen-cli/src/command-specs/internal-specs.ts` —
  esbuild `internal-only` 플러그인은 없는 디렉터리를, `TIZEN_PUBLIC_BUILD=1`에서는 모든 디렉터리를
  external로 표시합니다). 둘째, 게시되는 파일에서 이 기능들을 설명하는 문장은 `internal-only:begin` /
  `internal-only:end` 마커 사이에 둡니다. 셋째, `internal-only.js --check`(CI)는 나열된 경로가 없거나,
  fence의 짝이 맞지 않거나, fence 밖에 내부 용어가 나타나면 실패합니다. `assemble-public-tree.js <dest>`는
  해당 경로를 제외하고 트리를 복사하며, `tizen-cli/plugin.json`에서 해당 명령 이름을 제거하고, fence를
  제거하며, 용어가 하나라도 남아 있으면 완료를 거부합니다. `internal-only-gating.test.js`는 내부 모듈을
  `require()`에서 숨겨 공개 트리를 시뮬레이션합니다.
- **`dotnet-debug --project <dir>`가 `.vscode/launch.json`과 `tasks.json`을 작성함**
  (`common/lib/core/debug.js`, `tizen-cli/src/command-specs/debug.ts`). 이전에는 launch 모드가
  `<APP_FOLDER_NAME>`이 들어간 템플릿을 돌려주고 `launch.json`을 사용자나 에이전트에게 맡겼는데, 이 과정에서
  잘못된 디버그 type과 하드코딩된 TargetFramework가 끼어들었습니다. `--project`를 지정하면 runner가
  `.csproj`에서 `TargetFramework` / `TargetFrameworks`(`;` 목록 중 Tizen TFM, `Condition` 같은 속성 허용)와
  `AssemblyName`을 읽고, 다른 항목은 건드리지 않은 채 `Tizen .NET (netcoredbg)` coreclr 구성을 작성하거나
  병합하며, `launch_config.launch_json_path` / `launch_json_action`을 보고합니다.
  VS Code가 terminate/disconnect를 보내면 netcoredbg가 앱과 자기 자신을 종료하는 반면 호스트의 sdb
  forward는 계속 연결을 받아들이기 때문에 두 번째 F5가 "시작"된 뒤 곧바로 종료되었습니다. 이를 위해
  runner는 `tizen: netcoredbg launch` 작업(이 runner, 동일한 앱/포트/시리얼,
  `--project ${workspaceFolder}`)도 작성해 구성의 `preLaunchTask`로 연결하므로, stop → F5 시 앱이 먼저 다시
  실행됩니다. 두 파일은 어느 쪽이든 쓰기 전에 함께 계획됩니다(엄격한 JSON이 아닌 `launch.json`이면
  `tasks.json`도 건너뛰고, 엄격한 JSON이 아닌 `tasks.json`이면 끊어진 참조를 남기는 대신 `preLaunchTask`를
  제외합니다). 항목은 구조적으로 비교되므로 사용자의 파일이 재포맷되지 않으며, 들여쓰기와 마지막 줄바꿈
  스타일도 유지됩니다. 설정 스크립트, 에이전트, skill, walkthrough는 이제 디버거 서버가 유지된다고 주장하는
  대신 실제 stop → 재실행 동작을 설명합니다.
- **`sdk-install`이 UTC+9 호스트(한국, 일본)를 `download.tizen.org`로 연결함**
  (`Select-CdnRepo` / `select_cdn_repo` in `tizen-sdk-install.ps1` / `.sh`). 이전에는 UTC+5 이상인 모든
  오프셋이 `singapore` CloudFront 미러로 갔지만, 공식 호스트는 AWS 서울의 단일 origin이며 한국에서 측정한
  속도가 더 빨랐습니다(16 MB 기준 0.20–0.23초 대 0.25–0.49초). 정확히 `+09:00`인 경우(원본 오프셋으로
  확인하므로 `+08:30` / `+09:30`은 여전히 singapore 범위로 반올림됨) 이제
  `https://download.tizen.org/sdk/tizenstudio/official`을 반환합니다. 두 설치 프로그램은 30분 단위
  시간대를 동일하게 반올림합니다(bash는 버림, PowerShell은 banker's rounding을 사용했으나 이제 둘 다 크기를
  0에서 먼 쪽으로 반올림). `tests/scripts/cdn-mirror-selection.test.mjs`(`tests/`의 `npm run lint`에
  포함)는 두 함수를 추출해 23개의 `date +%z` 오프셋을 주입하고, 각각을 문서화된 표와 대조하며 두 셸의
  결과가 일치하는지 검증합니다. 기존 설치는 `repository.info`에 기록된 미러를 그대로 유지합니다.
  `tizen-sdk-install` skill과 TV SDK / 설치 문서의 미러 표를 업데이트했습니다.
- **`dlog-analyzer`: analyzer의 v0.1.3+ 하위 명령 및 세 플랫폼용 0.2.1a0 바이너리**
  (`common/lib/core/dlog-analyzer.js`, `common/tools/tizen-dlog-analyzer/`). runner, skill, 에이전트가
  `app-log`(앱 범위 로그 조회), `device-profile`, `investigate --symptoms`(일회성 증상 probe),
  `probe list|run`, `snapshot create|compare|delete`, `timeline`, `kernel collect|stop|analyze`를 문서화하고
  검증합니다. `snapshot compare` / `delete`는 SDK 설정 사전 확인보다 먼저 id를 검증하므로, id가 없으면
  `sdk_path_not_set`이 아닌 `invalid_parameters`가 됩니다. 번들 바이너리는 Linux와 Windows용이
  v0.1.3.dev0에서 **v0.2.1a0**으로 올라가고 **macOS (x86_64)** 빌드가 추가되었습니다.
  `common/tools/tizen-dlog-analyzer/NOTICE.md`의 플랫폼별 크기와 SHA-256 해시를 갱신하고 macOS `shasum`
  검증 명령을 추가했습니다.
- **`sdb-helper`가 점 없는 패키지 id, 어순과 무관한 "list installed packages", `emulator-restart` 의도를
  지원함** (`common/lib/core/sdb-helper.js`). `package info dZEpxl2iAg`(`pkgcmd -l`이 TPK/WGT에 대해
  출력하는 점 없는 pkgid)는 점이 있는 app id만 매칭되었기 때문에 "Could not find a package ID"로
  거부되었습니다. 이제 `extractPackageId()`는 점이 있는 id를 우선하고, 없으면 의도 키워드 뒤의 토큰이
  pkgid처럼 보일 때(숫자, 대소문자 혼합 또는 `-`/`_` 포함; SDK pkgid는 대소문자가 섞인 영숫자 10자) 이를
  사용하며, 군더더기 단어, 소문자만으로 된 일반 단어, `emulator-<port>`, 12자 이상의 16진수 시리얼, 전달된
  시리얼은 거부합니다. 따라서 검증되지 않은 값이 `pkgcmd -u -n` / `pkginfo --pkg`에 전달되지 않습니다.
  `list installed packages` / `applications` / "which packages are installed"는 모두 `list-packages`에
  매칭됩니다. "Reboot/restart the emulator"는 새로운 `emulator-restart` 의도로, `tizen-device-manager`(VM
  중지) + `tizen-launch-emulator`(콜드 스타트)로 넘깁니다. Windows 에뮬레이터에서 게스트
  `sdb shell reboot`를 하면 WHPX vCPU가 리셋되면서 QEMU 프로세스가
  종료되어(`WHPX: Unexpected VP exit code 4`) 창이 닫히고 sdb가 더 이상 디바이스를 인식하지 못하기 때문입니다. 확인 절차가 걸린 `reboot` /
  `shutdown`의 대상 시리얼이 `emulator-<port>`이면 `result.note`에 같은 경고가 포함되며, 하드웨어 시리얼에는
  경고가 붙지 않습니다. skill과 에이전트의 의도 표를 업데이트했습니다(`common/lib/tests/sdb-helper.test.js`
  Tests 7b, 7b-2, 7c).
- **`file-transfer`가 Git Bash의 MSYS 계층이 다시 쓴 원격 경로를 복원함**
  (`normalizeRemotePath()` in `common/lib/core/file-transfer.js`). Windows의 Claude Code에서 Bash 도구는
  Git Bash이며, MSYS는 `/`로 시작하는 인수를 node가 보기 전에 Git 설치 루트 아래 경로로 바꿉니다.
  `/opt/usr/apps/x`가 `C:/Program Files/Git/opt/usr/apps/x`로 전달되어 sdb가 사용자가 입력한 적 없는
  경로로 실패했습니다(에이전트의 우회 방법은 `//opt/...`였습니다). 원격 경로 자리에 Windows 드라이브 경로가
  들어 있으면 runner는 MSYS 루트를 제거합니다. 이 루트는 `EXEPATH`에서 도출하며(`bin` / `usr\bin` /
  `mingw64\bin` 접미사 제거; 드라이브만 있는 경우는 루트로 인정하지 않음), 잘 알려진 Git / msys64 / cygwin
  루트로 대체합니다. 그런 다음 디바이스 경로를 복원하고 `warnings`에 그 사실을 알립니다. `//opt/...`와
  `///opt/...`는 `/opt/...`로 정규화되며, 실제 Windows 경로는 `EXEPATH`를 명시한 `invalid_parameters`로
  거부됩니다. 로컬 경로는 건드리지 않으며(MSYS가 `/c/Users/me/out`을 변환하는 것이 바로 호스트 측
  `sdb pull`에 필요한 동작), `MSYS_NO_PATHCONV=1`은 `/c/.../file-transfer-cli.js` runner 경로의 변환까지
  막기 때문에 의도적으로 권장하지 않습니다. skill과 에이전트는 이제 디바이스 경로를 그대로 전달하라고
  안내합니다(`common/lib/tests/file-transfer.test.js`).
- **`install-rootstrap`이 Phase-1 사전 확인에서 `.rootstrap-installed`를 반영함**
  (`common/lib/core/sdk.js` `parseRootstrapMarker()`). 패키지된 CLI 밖에서는 runner가 설치 프로그램을
  실행할 수 없어 에이전트에게 설치 후 사전 확인을 다시 실행해 마커를 검증하라고 안내합니다. 그런데 pkg가
  아닌 분기는 마커를 전혀 확인하지 않아, 설치가 성공한 직후에도 항상 "Rootstrap is NOT installed"와 새
  `suggested_fix`를 반환했습니다. 이제 `<sdk>/.rootstrap-installed`를 SDK 확인 직후에 읽으며(PowerShell이
  BOM과 CRLF를 모두 쓰므로 둘 다 허용; 항목 줄은 설치 스크립트가 `DisplayName`을 만들 때 쓰는 것과 같은
  정규식으로 분리), `--force`가 없으면 이를 바탕으로 만든 성공 envelope(설치된 rootstrap + 구조 유형)를
  반환합니다. `--force`가 지정되고 마커가 있으면 "NOT installed" 대신 "already installed … but --force was
  given, so it will be reinstalled"라고 안내합니다(`common/lib/tests/install-rootstrap-precheck.test.js`).
- **`download-mobile-platform --include-iot-headed`가 `extension_info.xml`을 공식 저장소에서 대체로
  가져옴** (`tizen-download-mobile-platform.ps1` / `.sh`). 커스텀 저장소(`--repo-url`, 예: 내부 미러)에서
  설치한 SDK는 `repository.info`가 해당 미러를 가리키는데, 이 미러는 `pkg_list`와 바이너리는 제공하지만
  보통 확장 카탈로그는 제공하지 않습니다. 그래서 IOT-Headed 단계가 404에서 포기하고 확장이 설치되지
  않았습니다. 이제 두 스크립트는 설정된 저장소(끝의 슬래시를 제거하고 CR을 허용하여 비교)가 실패하고 그것이
  공식 저장소가 아닐 때 `https://download.tizen.org/sdk/tizenstudio/official`에서 카탈로그를 다시 시도합니다.
  그곳에서 가져오는 것은 카탈로그뿐이며, IoT 패키지는 여전히 카탈로그가 지정한 저장소에서 받습니다. 결과는
  두 셸 모두에서 하나의 3상태 플래그로 추적되고, 재시도 전에 부분 파일을 삭제하며, 메시지(URL을 명시한
  시도별 오류, "IOT-Headed extension will NOT be installed" 경고 1개)도 동일합니다. `repository.info`가
  내부 미러를 가리키는 호스트에서 end-to-end로 검증했습니다(IOT-Headed-7.0, 7개 패키지).

### 변경

- **`dotnet-setup`이 .NET SDK를 설치 위치 기준으로 선택하고, Tizen 확장에 번들된 dotnet을 기본적으로 더 이상
  영구 등록하지 않습니다** (`common/scripts/lib/common.ps1` `Get-DotnetCandidates`/`Select-DotnetCandidate`,
  `common.sh` `list_dotnet_candidates`/`select_dotnet_candidate`, `tizen-dotnet-setup.ps1/.sh`).
  기존 탐색은 "이미 Tizen 워크로드가 있음"을 1순위 규칙으로 사용했기 때문에, 워크로드를 포함한
  `~/.tizen-extension-platform/server/sdktools/dotnet` 번들 dotnet이 `C:\Program Files\dotnet`보다 항상
  우선했습니다. 그 결과 `Enable-Dotnet`/`persist_dotnet`이 그 경로를 사용자 `DOTNET_ROOT`/`PATH`(Windows)
  또는 `~/.bashrc`(Unix)에 기록했고, 확장이 업데이트되는 즉시 해당 경로가 무효화되었습니다. 이제 후보는
  PATH > `DOTNET_ROOT` > 공식 설치 루트(Program Files, `%LOCALAPPDATA%\Microsoft\dotnet`,
  `~/.dotnet`, `/usr/share/dotnet`, brew libexec, …) > 번들 순으로 순위를 매기며, 워크로드는 같은 등급 안에서만
  동점 처리 기준으로 사용합니다. 알려진 번들 위치는 직접 확인하고, 사용자 프로필 전체를 재귀 탐색하는 방식(큰
  프로필에서는 수십 초 소요)은 대체 경로로만 실행합니다. 워크로드 설치 여부는 후보마다 ~3초가 걸리는
  `dotnet workload list` 대신 dotnet 자체의 설치 기록(`metadata/workloads/<band>/InstalledWorkloads/tizen`)에서
  읽습니다. 공식 루트(및 `--dotnet-root`)는 여전히 영구적으로 설정하지만, 번들 dotnet은 현재 실행에만 사용하며
  두 가지 해결 방법(공식 SDK 설치 또는 `--persist-env`)을 안내하는 경고를 표시합니다. dotnet이 없는 디렉터리를
  가리키는 `DOTNET_ROOT`는 이를 지우는 명령과 함께 무효(stale)로 보고하고, 새 루트를 영구 등록할 때 사용자
  `PATH`에서 제거합니다. `persist_dotnet`은 이제 기존 `~/.bashrc` export 블록을 건너뛰지 않고 **교체**합니다 —
  건너뛰는 동작 때문에 무효한 `DOTNET_ROOT`가 재실행할 때마다 살아남았습니다. `tizen-build-project`의 "dotnet not on
  PATH" 힌트도 같은 순위를 사용합니다. 후속 수정 두 가지: 영구 등록된 루트는 항상 Windows 사용자 `PATH`의 **맨
  앞**으로 이동합니다(이전에는 없을 때만 앞에 추가했기 때문에 번들 dotnet 뒤에 있던 Program Files dotnet이 계속
  `dotnet` 탐색에서 밀렸습니다). 또한 `~/.bashrc` 재작성은 종료 마커가 몇 줄 안에 이어지는 블록만 제거합니다 —
  이전에는 마커를 잃은 블록이 파일의 나머지 부분까지 함께 지웠으며, 이제 그런 블록은 그대로 두고 보고한 뒤 새
  블록을 추가합니다. 후보 선택은 두 셸 모두에 구현되어 있으며, 테스트는 동일한 fixture로 bash
  `select_dotnet_candidate`와 PowerShell `Select-DotnetCandidate`를 실행해 두 결과가 일치함을
  고정합니다.
- **Cline: 분리 실행(detached) 설치 스킬은 한 턴에 최대 네 번까지만 폴링하며, 매 폴링은 서로 다른 명령입니다**
  (`tizen-sdk-install`, `tizen-sdk-install-custom-repo`, `tizen-tv-sdk-install`,
  `tizen-tv-sdk-install-from-zip` 스킬 및 에이전트, `common/lib/core/sdk.js`의 `harnessGuidance()`,
  tizen-cli 스킬 사본, TV 설정 문서). Cline은 동일한 호출이 5번 연속되면 도구를 중단하고, 오류가 6번 연속되면
  작업을 멈춥니다. 이전 방식 — `STATUS=running`인 동안 `sleep 25 && --status`, "같은 명령을 다시 실행" — 은
  다섯 번째 폴링(10–15분 걸리는 설치의 약 2분 시점)에서 이 보호 장치에 걸렸고, 분리 실행된 설치 프로그램은 계속
  실행되었습니다. 이제 각 폴링은 증가하는 시도 번호(`echo "poll #N"` / `Write-Host 'poll #N'`)를 포함하고, 네 번
  폴링한 뒤에는 에이전트가 메시지와 함께 턴을 종료합니다. 이 메시지는 설치가 백그라운드에서 계속된다는 점,
  **완료 알림이 자동으로 오지 않는다는 점**(Cline은 알림을 보낼 수 없음), 직접 확인할 `--status` / `-Status` 명령,
  그리고 물어볼 문장(설치 진행 상태를 알려줘 / "tell me the install progress")을 안내합니다. 사용자가 물으면
  에이전트는 `--status`를 실행하고 이어서 진행합니다. `common/lib/tests/harness-guidance.test.js`가 문구를 고정합니다.
- **모든 디바이스 명령에서 "디바이스 없음 / 여러 디바이스"를 하나의 매퍼로 처리합니다**
  (`common/lib/core/sdb.js` `describeSerialFailure()` + `onlineDevices()`). `resolveSerial()`의 실패를
  디바이스 모듈마다 — `sdb-helper`, `screenshot`, `project`(install-app 사전 점검), `dlog-analyzer` — 직접
  envelope 오류로 변환했고, 각 사본이 서로 달라져 있었습니다. `sdb-helper`만 `suggested_fix`를 붙였고,
  `dlog-analyzer`는 카테고리를 뭉뚱그렸습니다(이전 PR에서 수정). 이제 모두 공유 헬퍼를 호출합니다. 이 헬퍼는
  `resolveSerial()`의 카테고리를 유지하고, 온라인(`state === "device"`) 시리얼만 나열하며, 호출자 자신의 시리얼
  옵션(기본값 `--serial <serial>`; install-app과 dlog-analyzer는 두 하네스의 형식을 모두 표기)에 맞춰
  `multiple_devices` 메시지와 `suggested_fix`를 만들고, 온라인 시리얼을 `"<serial> (<state>)"` 줄로 `details`에
  전달합니다. 눈에 보이는 변경: `screenshot`, `install-app`, `dlog-analyzer`가 `multiple_devices`에서 연결된
  시리얼을 명시하는 `suggested_fix`를 갖게 되었고, 시리얼을 위치 인자로 받는 플러그인 dlog 러너에는
  `multiple_devices` 메시지가 더 이상 "Specify --serial"이라고 안내하지 않습니다. `sdb-serial-failure.test.js`가
  헬퍼를 검증하고 모든 `resolveSerial()` 호출자가 이 헬퍼를 거치는지 감시합니다.
- **`dlog-analyzer`가 네이티브 CLI의 SDK 기반 로그 디렉터리를 따릅니다** (`common/lib/core/dlog-analyzer.js`,
  `common/lib/cli/dlog-analyzer-cli.js`, `common/scripts/tizen-dlog-analyzer/tizen-dlog-analyzer.sh`,
  `tizen-cli/src/command-specs/dlog-analyzer.ts`). TizenDLogAnalyzer PR #155/#157에서 모든 바이너리 명령의
  `--base-dir`이 제거되었습니다. 해당 빌드에서는 `start`, `dlog-collect`, `error-analyze`, `app-log`가 모두
  `--base-dir <tmp>/tizen-dlog-analyzer`를 전달하고 `<tmp>/tizen-dlog-analyzer/app/<app-id>/`에서 앱 로그를
  읽었기 때문에 러너가 즉시 "No such option"으로 실패했습니다. 모든 사본에서 이 플래그를 제거했고, 새
  `resolveLogBaseDir()`가 바이너리 자체의 규칙
  (`~/.tizen.sdk.path.config` → `<sdk>/sdk.info`의 `TIZEN_SDK_DATA_PATH` 또는 형제 디렉터리 `<sdk>-data` →
  `<sdk-data>/dloganalyzer/`)을 적용하므로 `error-analyze` / `app-log`가 바이너리가 실제로 기록한 위치를 찾습니다.
  envelope는 `result.log_base_dir`(앱 액션은 `result.log_file`도)을 보고합니다. SDK 설정이 없거나 비어 있거나
  무효하면 `sdk_path_not_set`으로 즉시 실패합니다 — 바이너리 명령이 로그 디렉터리를 다루는 모든 액션(`start`,
  `dlog-collect`, `error-analyze`, `app-log`, `device-profile`, `investigate`, `probe`, `snapshot`, `timeline`,
  `kernel`; `app-launch` / `app-terminate`는 대상 아님)에서 바이너리와 디바이스 조회보다 먼저 검사하므로, 어떤
  바이너리 빌드가 설치되어 있든 디바이스가 없는 호스트에서는 이것이 처음이자 유일한 오류가 됩니다 — 캡처된 출력에
  묻힌 바이너리 종료 대신입니다. 리졸버는 순서뿐 아니라 바이너리의 문자열 처리도
  재현합니다: Python `strip()`/`splitlines()` 의미론(설정 파일의 UTF-8 BOM은 바이너리에게 경로의 일부이므로,
  러너도 동일한 "does not exist"를 보고하면서 원인이 BOM임을 알려 줍니다. 값이 비어 있는
  `TIZEN_SDK_DATA_PATH=` 줄은 건너뛰고 탐색을 계속합니다). `start`의 출력 디렉터리 위치 인자와 tizen-cli의 `start`용
  `--output-dir`은 더 이상 허용되지 않습니다(바이너리가 다른 위치를 가리키게 할 수 없음) — 이를 지정하면
  `start`가 `invalid_parameters`를 반환합니다. `--output-dir`은 `snapshot compare`의 두 번째 스냅샷 ID로만 남습니다.
  `$TMPDIR/tizen-dlog-analyzer/` 아래에는 러너의 PID 파일, 캡처된 stdout, `log-dump` 파일만 남습니다.
  **#155 이후의 `tizen-dlog-analyzer` 바이너리가 필요합니다**: 번들된 `common/tools/tizen-dlog-analyzer/*`
  빌드(`--base-dir`이 있는 v0.1.3.dev0)는 플래그가 없으면 `./logs`를 기본값으로 사용하므로 이번 변경과 함께
  갱신해야 합니다. `common/lib/tests/dlog-analyzer.test.js`의 새 드리프트 가드는 어떤 사본이든 다시
  `--base-dir`을 전달하면 실패합니다.

### 보안

- **`download-emulator-package` / `download-mobile-platform`이 `--platform-version`과
  `--iot-headed-version`을 검증합니다** (`common/lib/core/sdk.js`). 두 함수는 `sdk-install`과
  `platform-install`이 이미 적용하던 `validateTizenVersion()` 검사 없이 원시 값을 설치 프로그램 명령줄
  (`-PlatformVersion "<v>"`)에 그대로 삽입했습니다 — pkg 모드에서는 셸 문자열에, 그 외에는 `suggested_fix`
  명령에. 이제 `10.0"; rm -rf ~` 같은 값은 SDK 경로를 읽기도 전에 `invalid_argument`로
  거부됩니다(`common/lib/tests/sdk-install-version.test.js`).
- **인증서 비밀번호가 더 이상 envelope 메시지에 노출되지 않습니다** (`common/lib/core/certificate.js`
  `describeKeytoolFailure()`). keytool이 빈 stderr로 실패하면(잘못된 비밀번호는 stdout으로 보고함)
  `validateCertificateFile()`과 `inspect-certificate`는 `execFileSync`의 `error.message`로 대체했는데, 이는
  `-storepass <password>`를 포함한 전체 명령줄입니다. 이제 세 곳 모두에서 텍스트를 `redactSecrets()`로
  처리합니다(`common/lib/tests/certificate.test.js`).
- **Samsung Account OAuth 콜백 서버가 127.0.0.1에서만 수신하고 다른 경로에는 404로
  응답합니다** (`common/lib/core/samsung-auth.js`). 이전에는 모든 인터페이스에서 수신했기 때문에 LAN의 어느
  호스트든 `/signin/callback`에 조작된 `code`를 POST할 수 있었고, 다른 경로 요청(favicon 탐색)은 응답 없이
  멈춰 있었습니다.
- **Cline / Gemini 훅 어댑터가 본문이 경로보다 앞에 올 때 쓰기를 통과시키지 않습니다**
  (`cline/hooks/PreToolUse`, `gemini/hooks/BeforeTool`). 어댑터는 경로를 추출하기 전에 첫 번째
  `"content"` / `"diff"` / `"old_string"`에서 페이로드를 잘랐기 때문에, 파일 본문을 먼저 내보낸 도구 호출은
  경로를 잃고 허용되었습니다 — config.xml / tizen-manifest.xml 가드를 우회한 것입니다. 이제 첫 번째 구조적 키를
  사용하고(JSON 문자열 안에서는 모든 따옴표가 `\"`이므로 본문이 이를 위조할 수 없음), 경로를 확인할 수 없는
  쓰기는 거부합니다(`common/hooks/hooks.test.sh`).

### 수정

- **`tizen-11.0`에서 생성한 Native 프로젝트가 API 버전이 섞여 빌드에 실패하던 문제**
  (`create-project-app.sh` / `.ps1` `sync_custom_templates` → 새 `align_synced_manifest_api_version` /
  `Align-SyncedManifestApiVersion`, `common/lib/tests/list-templates.test.js`). 플러그인의 커스텀
  `BasicUI` 네이티브 템플릿은 러너가 선택하는 모든 `platforms/tizen-X.Y/…/Template/Native` 아래에 그대로 복사되는
  하나의 트리이며, 그 `tizen-manifest.xml`에는 고정된 `api-version="10.0"`이 들어 있었습니다. `tz new -p tizen-11.0`은
  프로필에 따라 `tizen_native_project.yaml`(`api_version: "11.0"`)과 `.tproject`(`tizen-11.0`)를 작성하지만
  매니페스트는 그대로 복사하므로, 프로젝트에 11.0과 10.0이 함께 남았고 `tz build`가 일관된 rootstrap을 결정하지
  못했습니다. 이제 동기화 단계가 복사된 매니페스트의 `api-version`을 선택한 프로필의 숫자 부분으로 다시 씁니다.
  플러그인 템플릿과 바이트 단위로 여전히 동일한 사본만 수정하므로(`cmp -s` / 바이트 배열 비교) SDK에 포함된
  매니페스트와 사용자가 편집한 매니페스트는 건드리지 않으며, 이전 플러그인 버전이 만든 사본도 다음
  `list-templates` / 생성 실행 시 복구됩니다. 재작성은 `<manifest …>` 루트 요소의 `api-version` 속성에 고정되고
  첫 번째 일치만 대상으로 하며, 두 쌍둥이 스크립트에서 같은 패턴을 사용합니다. `tizen-X.Y`가 아닌 프로필(TV,
  wearable)은 절대 재작성하지 않습니다. 스크립트 계층 TC 7개가 11.0에서의 새 사본(템플릿 대비 속성만 다름),
  변경되지 않은 10.0 사본, 오래된 사본 복구, 복구된 사본에 대한 멱등성, `tv-samsung-*` 프로필, 편집된
  매니페스트 미변경을 검증하고, 소스 검사 TC 3개가 `.ps1` 쌍둥이도 같은 고정 위치, 가드, 호출 지점을 유지하는지
  확인합니다.
- **네 가지 하네스 중 하나라도 없는 머신에서 cmd.exe 러너 탐색이 아무것도 출력하지 않던 문제**
  (#227 리뷰; `scripts/rewrite-runner-snippets.js`, 34개 `common/skills/*/SKILL.md` 및
  `common/agents/*.md`, 4개 `docs/debug/*` 워크스루, `common/lib/tests/plugin-cache.test.js`,
  `cline/hooks/tizen-sdk-skills-guard.md`). 생성된 cmd.exe 줄은 하나의 `dir /s /b`에 네 개의
  `%USERPROFILE%\.<host>\plugins\cache\…` 경로를 모두 넘겼습니다. `dir`은 경로 하나라도 존재하지 않는 점(dot)
  디렉터리 아래에 있으면 전체 목록 출력을 중단하는데(exit 1, 출력 없음), `.claude`, `.cline`, `.codex`,
  `.gemini`를 모두 설치한 사람은 없습니다. 이제 생성기는 호스트마다 `dir`을 하나씩 `&`로 연결해 내보내고, 각각에
  `2>nul`을 붙이며, 마지막 호스트가 없어도 exit code 1이 남지 않도록 끝에 `ver >nul`을 추가합니다. 드리프트 가드는
  하나의 dir에 여러 경로를 넘기는 형식을 거부합니다. Windows에서 검증: bash, PowerShell, 새 cmd.exe 형식이 모두
  같은 `…\1.3.1\lib\cli\dlog-analyzer-cli.js`를 찾습니다.
- **`tizen-dlog-analyzer` — 러너 탐색 섹션의 구조가 다른 모든 스킬과 동일해졌습니다**
  (#227 리뷰; `common/skills/tizen-dlog-analyzer/SKILL.md`, `common/hooks/tizen-sdk-skills-guard.md`,
  `cline/hooks/tizen-sdk-skills-guard.md`). bash와 PowerShell 블록은 같은 `node "$CLI" …` 호출로 끝나고, cmd.exe
  블록 다음에는 다른 곳과 마찬가지로 `node "<found-path>" …` 단계가 이어집니다. 섹션은 세 형식 모두 같은
  `<host-dot-dir>/…/<VERSION>/lib/cli/` 파일을 찾는다는 점과 각각이 호스트와 버전을 고르는 방법을 명시하며, 두
  가드 규칙 모두 같은 플레이스홀더와 같은 "not in the skill folder — do not `find` there" 문구를 사용합니다.
- **`tizen-dlog-analyzer` — `start-monitoring`의 실시간 크래시/예외 분석이 캡처되고 `stop` 후에도
  남습니다** (issue #226; `common/lib/core/dlog-analyzer.js`, `common/lib/cli/dlog-analyzer-cli.js`,
  `common/skills/tizen-dlog-analyzer/SKILL.md`, `common/agents/tizen-dlog-analyzer.md`,
  `tizen-cli/skills/tizen-dlog-analyzer/SKILL.md`). 네이티브 바이너리는 PyInstaller(Python) 빌드이고 러너가
  stdout을 `analyzer-output.log`로 리디렉션하므로 Python이 이를 블록 버퍼링했습니다. 그래서 세션 중 `check`에는
  아무것도 표시되지 않았고, `stop`이 먼저 SIGTERM을 보내면 Python 프로세스가 버퍼를 비우지 않고 종료되어 탐지
  결과가 사라졌습니다. 이제 분리 실행되는 세 수집기는 `PYTHONUNBUFFERED=1`로 실행되고, 모든 중지 경로는
  SIGINT → SIGTERM → SIGKILL 순으로 신호를 보내며(`terminateGracefully`), `stop`은 마지막으로 캡처된 200줄
  (`result.output`, `total_lines`, `truncated`, `next_step`)을 반환합니다 — 파일은 다음 `start`에서만 비워지므로
  이후에도 `check`가 전체 내용을 반환합니다. 모니터가 실행 중일 때 `dlog-collect <app-id>`가 실패하면(바이너리는
  dlog 수집기를 하나만 허용) 재현 도중 모니터를 중지하는 대신 그 사실을 알리고 `check`를 안내합니다.
  `start stop`에는 "run `stop` on its own"으로 응답합니다. 스킬/에이전트 텍스트는 `start-monitoring`을 실행했다면
  `check`를 절대 건너뛰지 않는다고 명시합니다(`common/lib/tests/dlog-analyzer.test.js` Tests 16–17). 리뷰 후속
  수정: 세 수집기가 캡처 파일을 두 번 열었기 때문에(stdout은 `"w"`, stderr는 `"a"`) 두 스트림의 오프셋이 독립적이었고
  stderr가 추가한 줄을 stdout이 덮어썼습니다 — 이제 하나의 디스크립터를 공유합니다(`openCollectorOutput`, 파일을
  비우는 유일한 곳). `start`와 `dlog-collect`는 2초 유예 시간 안에 수집기가 종료되면 PID 파일을 삭제하므로(이전에는
  `kernel collect`만 그랬음) 재사용된 PID 때문에 `stop`이 무관한 프로세스에 신호를 보내는 일이 더 이상 없습니다.
  또한 `stop`은 빈 캡처에 대해 더 이상 "last 0 of 0 lines"라고 표시하지 않습니다.
- **`tizen-dlog-analyzer` — 최종 보고서가 `REPORT_TEMPLATE.md`를 따릅니다** (issue #224; 동일한 스킬/에이전트
  파일, `common/lib/core/dlog-analyzer.js`). 템플릿은 에이전트가 `cat`해야 하는 별도 파일에만 있었고, 그렇게 하지
  않으면 보고서가 이모지 제목과 결과 표가 있는 즉흥적인 영어 전용 "🔍 Investigation Report"로 나왔습니다. 이제
  모든 레인의 스킬 텍스트가 "Final report — the only accepted shape" 아래에 정확한 골격(두 블록, 모든 제목, 마무리
  안내 문구)을 담고 관찰된 잘못된 형태를 명시하며, `check` / `error-analyze` / `kernel analyze` envelope가
  `result.report_format`에 형식을 다시 기술해 데이터와 함께 전달합니다(Test 18).
- **`tizen-dlog-analyzer` — Cline에서 러너를 첫 시도에 찾습니다** (issue #223;
  `common/skills/tizen-dlog-analyzer/SKILL.md`, `cline/hooks/tizen-sdk-skills-guard.md`,
  `common/hooks/tizen-sdk-skills-guard.md`). Cline은 마크다운만 들어 있는 `~/.cline/skills/<skill>/`에서 스킬을
  불러오며, 러너는 플러그인 캐시에 있습니다. 스킬의 탐색 스니펫은 Goal / Routing / Boundary 설명 뒤(63행)에 묻혀
  있었고, cmd.exe / PowerShell 형식이 없었으며, 러너가 스킬 폴더에 없다는 말도 없었습니다 — 그래서 에이전트가
  실행하기 전에 스킬 디렉터리와 `~/.cline`에 대해 `find`를 두 번 호출했습니다. 이제 탐색 섹션이 스킬 본문의 맨
  앞에 오고, 러너가 있는 곳과 없는 곳을 명시하며, 다른 모든 스킬과 같은 bash / cmd.exe / PowerShell 3종 세트를
  담습니다. 항상 적용되는 Cline 규칙(rule 1)과 호스트 중립 가드(rule 8)도 같은 내용을 담아 스킬이 로드되기 전에도
  유효합니다.
- **`tizen-dlog-analyzer` — 증상 보고가 분석기로 전달되고 분석기의 증거 수집 흐름을 따릅니다**
  (issues #211–#215; `common/skills/tizen-dlog-analyzer/SKILL.md`, `common/agents/tizen-dlog-analyzer.md`,
  `tizen-cli/skills/tizen-dlog-analyzer/SKILL.md`, `tizen-device-manager` 및 `tizen-sdb-helper`
  스킬/에이전트 텍스트, `common/hooks/*`, `common/lib/core/dlog-analyzer.js`, `common/lib/core/sdb-helper.js`).
  "the emulator CPU went to 300% and the video does not play in com.samsung.fh.youtube — investigate" 같은
  프롬프트에서 다섯 가지 동작이 관찰되었습니다: (#211) 사용자가 분석기를 지명하지 않으면 요청이
  `tizen-device-manager`로 위임됨; (#212) `dlog-collect` 후 모델이 사용자에게 재현을 요청하는 대신 타이머로
  대기한 뒤 분석함; (#213) 커널 로그를 `sdb shell dmesg`로 가져옴; (#214) CPU/메모리 증거를 분석기의 프로브 대신
  `sdb shell top / ps`로 수집함; (#215) 필터링되지 않은 `app-log`가 첫 번째 분석 호출이었음.
  수정 사항: 분석기의 `description` / `when_to_use`가 이제 증상 어휘(high CPU, freeze, video not playing,
  원인 분석 …)를 명시하고 에뮬레이터를 언급하는 보고도 여전히 자신의 담당이라고 밝히며, `tizen-device-manager`는
  탐색/중지 전용임을 선언합니다. 새 **조사 워크플로**(`investigate --symptoms` → 재현 전 수집기 시작 → _턴을
  종료하고 질문_ → `error-analyze summary` → `check` → `kernel analyze` → `details` / 필터링된 `app-log` /
  `probe run`으로 확대)와 Rules 10–13(`kernel collect|stop|analyze`를 통한 커널 로그, `investigate`/`probe`를 통한
  증거 수집, 오류 우선 분석 순서, 라우팅)을 추가했습니다. 훅: `check-skill-routing.sh`가 이제 `Agent`/`Task`도
  감시하고 증상 프롬프트를 `tizen-device-manager`로 위임하는 것을 거부합니다
  (`hooks.json` / `claude.sh` / `claude.ps1` matcher `Skill|Agent|Task`). `check-tizen-commands.sh`에는 Rule 17
  (sdb를 통한 원시 `dmesg`/`kmsg`), Rule 18(`sdb shell`을 통한 직접 입력 `top`/`ps`/`free`/`/proc/*` 진단),
  Rule 19(러너의 stop/analyze 액션 전후의 `sleep`/`Start-Sleep`, 또는 수집기 중 하나가 살아 있는 동안의 5초 이상
  단독 sleep — PID 파일은 `<tmp>/tizen-dlog-analyzer/` 아래, 생존 확인은 `kill -0` 또는 Git Bash의 `ps -W`)를
  추가했습니다. `tizen-sdb-helper`에는 `kernel-log` 핸드오프 인텐트(`dmesg` / `kmsg` / "kernel log" → dlog-analyzer)를
  추가했습니다. 러너: **`kernel collect`가 이제 분리 실행되는 백그라운드 수집기이며** `kernel stop`으로 중지합니다 —
  바이너리의 해당 하위 명령은 끝나지 않기 때문에 이전의 동기식 `execFileSync` 호출은 항상 30초 제한 시간에 걸려
  `kernel_failed`를 반환했고, 이것이 모델을 `sdb shell dmesg`로 몰아간 원인이었습니다.
  `kernel analyze`는 변경되지 않았습니다. 테스트: `common/hooks/hooks.test.sh`(rules 17–19, Agent/Skill
  라우팅), `common/lib/tests/dlog-analyzer.test.js`(`kernel stop`), `sdb-helper.test.js`
  (`kernel-log` 인텐트); 새 프롬프트 레인 TC `tests/tc/dlog-analyzer/dlog-analyzer.prompt-symptom-routing.yaml`
  (TC-P-119, 에이전트 세션 실행 3회 전까지 `draft` — 단순 증상 보고는 `device-manager`가 아니라 `dlog-analyzer`로
  결정되어야 함; `tests/README*.md` / `CSV-YAML-MAPPING.md`의 TC 통계를 290개 TC로 갱신). 통과 기준은 기계적으로
  검사할 수 있습니다: `tests/schema/tc-schema.json`에 선택적 프롬프트 레인 `expect` 키 두 개 —
  `first_resolved_command`(첫 번째 `must_call_tool` 호출이 이 명령으로 결정되어야 함)와
  `must_not_resolve_commands`(실행 중 어느 시점에도 결정되지 않아야 함) — 를 추가했습니다. `must_resolve_command`만으로는
  먼저 `device-manager`를 거쳐 우회한 실행도 통과하기 때문입니다.
  `tests/skills/run-test-suite.md`는 두 키를 설명하고 프롬프트 레인 러너에게 시도마다 결정된 명령을 순서대로
  나열하도록 요청합니다. 문서: dlog-analyzer 워크스루(EN/KO) Key Rules 3–7 + "Symptom
  Investigation" 표, `SKILLS_REFERENCE*.md` §9/§28, 가드 rule 13(Cline rule 11).

- **`download-emulator-package`가 실제로 디스크에 있는 에뮬레이터 이미지를 보고합니다**
  (`common/lib/core/sdk.js`, `common/lib/envelope/response-formatter.js`). 사전 점검은 "무엇이 설치되어
  있는지"를 `.emulator-package-installed` 마커만으로 판단했지만, 이 마커는 이 스킬이 수행한 설치만
  기록합니다 — `tizen-sdk-install`, `tizen-tv-sdk-install`, `tizen-platform-install`도 에뮬레이터 이미지를
  설치하지만 마커를 건드리지 않습니다. 10.0 이미지가 SDK / TV SDK 설치 프로그램으로 설치된 호스트에서 이후 11.0을
  실행하면 `Platform version: 11.0` 한 줄짜리 마커가 생성되어 envelope가 "11.0만 설치됨"으로 읽혔습니다. 이제
  envelope는 `platforms/tizen-X.Y/<profile>/emulator-images/`를 스캔해 그 결과를 두 성공 경로 모두에서
  `result.installed_images`(`[{platform, profile, image}]`, 버전순 정렬)로, 미설치 경로에서는 이미지당 한 줄의
  `errors[0].details`로 전달합니다. 경고 텍스트는 "Recorded by this skill: …"과 "Emulator images on disk: 10.0
  (tizen, tv-samsung), 11.0 (tizen)"을 구분합니다. 마커 기반의 이미 설치됨 판단은 변경되지 않았습니다
  (`common/lib/tests/emulator-marker.test.js`).
- **`create-project --force`가 기존 프로젝트를 제거하기 전에 모든 것을 검증합니다**
  (`common/lib/core/project.js`). `fs.rmSync`가 app-name / template / parent-path 셸 검사와 스크립트 조회보다
  먼저 실행되었기 때문에, 이후 `invalid_parameters`로 거부된 요청이 교체하려던 프로젝트를 이미 삭제한 상태였습니다.
  이제 모든 검사를 통과한 뒤에만 제거하며, 스캐폴딩이 실패하면 `build_failed`가 아니라
  `project_creation_failed`로 표시합니다(`common/lib/tests/project-delete.test.js`).
- **`--schema`가 비밀번호 옵션을 다시 `sensitive: true`로 표시합니다** (`tizen-cli/src/lib/schema-generator.ts`,
  `tizen-cli/src/index.ts`). MCP 호스트가 비밀 값을 마스킹할 때 사용하는 이 표시가 두 가지 결함으로 가려져
  있었습니다: 검사가 Commander의 `option.flags`(`"--password <password>"`)를 받아 일치하지 않았고, 이어서
  envelope의 필드 이름 마스킹이 `"--password": {…}` 스키마 객체 전체를 `"***"`로 바꿔 `type`과 `description`까지
  사라졌습니다. 이제 생성기는 `option.long`을 사용하고, `--schema` 카탈로그(메타데이터만 있고 비밀 값 없음)는
  마스킹 없이 출력됩니다(`tests/tc/meta/meta.schema.yaml`).
- **`--help`, `--version`, `<command> --help`가 stdout으로 성공 envelope를 반환합니다**
  (`tizen-cli/src/index.ts`, `tizen-cli/src/commands.ts`). 이전에는 Commander 텍스트를 stderr로 출력하고
  stdout에는 아무것도 출력하지 않아 "정확히 하나의 JSON envelope" 계약을 위반했습니다. 이제 같은 텍스트를
  `result.help_text`에 담아 전달합니다(`tests/tc/meta/meta.help.yaml`).
- **`sdb-helper`가 `uninstall`을 직접 처리합니다** (`common/lib/core/sdb-helper.js`). 이 인텐트는 uninstall
  기능이 없는 `tizen-install-app`으로 넘겨졌기 때문에 "uninstall the app"이 아무 데도 도달하지 못했습니다. 이제
  패키지 ID와 앱 ID의 차이에 대한 안내와 함께 확인 절차를 거치는 `sdb shell pkgcmd -u -n "<pkgid>"`로 실행되며,
  `tizen-install-app`과 충돌하지 않도록 스킬에서 단독 `launch app` / `앱 실행` 트리거를 제거했습니다.
- **세션의 첫 sdb 호출이 더 이상 제한 시간까지 멈추지 않습니다** (`common/lib/core/sdb-helper.js`,
  `common/lib/core/remote-device.js`, `common/lib/core/samsung-duid.js`). 데몬을 시작해야 하는 콜드 sdb
  클라이언트는 데몬이 stdout 파이프를 붙잡은 상태로 남깁니다. 이제 모든 진입점이 먼저 `ensureSdbServer()`(또는
  `runSdb(..., {viaTempFile: true})`)를 호출합니다. `samsung-duid`도 상태와 무관하게 `sdb devices`의 첫 줄을 가져오는
  대신 공유 `parseDevices()` / `onlineDevices()`를 사용하며, 보간된 셸 문자열 대신 argv 배열로 sdb를 실행합니다.
- **`hidden-password` 프롬프트가 EOF에서 CPU 100 %로 계속 도는 문제를 수정했습니다.** Windows raw-mode
  실패 경로에서 프로세스 자신의 stdin을 닫던 문제도 함께 수정했습니다(`common/lib/cli/hidden-password.js`).
- **`download-mobile-platform --force`**는 단순히 `suggested_fix`만 반환할 때가 아니라 실제로 설치 프로그램을
  인라인으로 실행할 때에만 설치 마커를 제거합니다(`common/lib/core/sdk.js`).
- **스킬 설명이 호스트의 1024자 제한에 맞도록 줄였습니다** (`tizen-create-project`, `tizen-sdb-helper`,
  `tizen-dlog-analyzer` 스킬 및 에이전트, `tizen-cli/skills/tizen-create-emulator`). 더 긴 설명은 호스트에서
  잘렸으며, 이 때문에 `tizen-create-project`의 마지막 규칙인 "NEVER hand-write config.xml"이 소리 없이
  사라졌습니다. 이제 라우팅 규칙은 본문의 "Routing rules" 섹션에 두고,
  `tests/scripts/verify-skill-frontmatter.mjs`(`tests/`의 `npm run lint`에 포함)가 제한을 넘는 설명이 있으면
  실패합니다. `tizen-dlog-analyzer` 스킬은 node 러너가 받지 않는 `--app-id` 플래그를 더 이상 문서화하지
  않습니다(앱 ID는 위치 인자입니다).
- **테스트 스위트:** `tests/policy/tiers.yaml`이 `import-wgt`를 (mutating)으로 분류합니다. 이 명령은 1.3.1에서
  티어 없이 배포되어 TC가 기본값 `skip`으로 처리될 상황이었습니다. 또한 `verify-doc-stats.mjs`는 이제
  `tiers.yaml`과 `tizen-cli/plugin.json`이 일치하지 않으면 실패합니다(internal-only 명령 그룹은 제외).
  `import-wgt`에 첫 TC(`import-wgt.missing-required`, `import-wgt.missing-archive`, 둘 다 safe 티어 — SDK에
  접근하기 전에 입력 검증에서 실패함)를 추가했습니다. 러너는 프로필이 리디렉션된 경우
  `<USERPROFILE>\AppData\Local`을 생성하므로, PowerShell 5.1이 더 이상 `ModuleAnalysisCache`를
  `tests/Microsoft/`(gitignore에도 추가)에 남기지 않습니다. `vscode/package.json`에서 존재하지 않는 파일을
  가리키던 `icon` 스크립트를 제거했습니다.
- **`tizen-create-project`가 러너가 거부하는 앱 이름을 더 이상 제안하지 않습니다.** 에이전트와 스킬
  지침(`common/agents/tizen-create-project.md`, `common/skills/tizen-create-project/SKILL.md`,
  `tizen-cli/skills/tizen-create-project/SKILL.md`)은 `createProject()`가 앱 이름에 영문자/숫자를 최소
  10개 요구한다는 점(Tizen 패키지 ID는 정확히 영숫자 10자)을 언급하지 않았습니다. 그래서 앱 이름 질문에서
  `MyApp` 같은 이름을 제안했고, 생성은 `invalid_parameters`로 실패했으며, 사용자에게 이름을 다시 물어야
  했습니다. 이제 이름을 묻는 곳에 이 규칙을 명시하고, 모든 예시와 선택지가 규칙을 통과해야 합니다
  (`MyTizenWebApp`, `MyTizenNativeApp`, `MyTizenDotnetApp`, `MyTizenApp01`, `MyDaliDemoApp`). CLI 도움말
  (`--name` 설명), `project.js` 힌트, `T-CLI.md`, `docs/platform-gbs-build*.md`,
  `docs/sdk-install/DOTNET_SETUP_E2E*.md`에 남아 있던 `--name MyApp` 예시도 규칙을 통과하는 이름으로
  교체했습니다. 두 GBS 워크스루(`docs/tizen-cli/dali-demo-e2e-walkthrough*.md`,
  `docs/figma2dali/dali-template-build-e2e*.md`)는 프로젝트를 `dali-demo`(영문자/숫자 8개 — 역시 거부됨)로
  생성했는데, 이제 전체적으로 `MyDaliDemoApp`을 사용하며(프로젝트 경로, RPM 파일 이름, `/usr/bin` 바이너리,
  `/tmp/<name>.log`, `~/bin/run-<name>.sh`), 템플릿 치환 안내에서 템플릿 기본 이름을 그대로 쓸 수 없는
  이유를 설명합니다. 모든 문구는 _ASCII_ 영문자/숫자(`A-Za-z0-9`; `-`, `_`, 공백, 한글 같은 비 ASCII 문자는
  세지 않음)라고 표현하며, 이는 `validatePackageId()`가 검사하는 내용과 정확히 같습니다.
  `common/lib/tests/app-name-examples.test.js`가 나열된 모든 ✅/❌ 예시, `--name` 설명의 예시,
  `createProject()` 힌트를 `validatePackageId()`로 검사하므로 목록이 검증기와 어긋날 수 없습니다.
- **`dlog-analyzer`의 디바이스 확인 envelope이 실제 오류 범주를 유지하고 온라인 디바이스만 나열합니다**
  (`common/lib/core/dlog-analyzer.js`, PR #192 후속). `deviceErrorEnvelope()`가 `multiple_devices` 이외의
  모든 실패를 `device_not_found`로 뭉뚱그렸기 때문에, `invalid_parameters` serial, `sdb devices`의
  `io_error`, sdb 바이너리 누락 모두 에이전트에게 "에뮬레이터를 실행하라"고 안내했습니다. 이제
  `resolveSerial()`의 범주를 그대로 전달합니다(범주가 없는 바이너리 누락은 여전히 `device_not_found`로
  매핑됨). `errors[0].devices` 목록은 `state === "device"`로 필터링되므로, `multiple_devices`가 더 이상
  오프라인 serial을 제시하지 않고 `device_not_found`에는 스킬 문서에서 이미 설명한 대로 `devices` 배열이
  포함되지 않습니다. 이 헬퍼는 export되어 `dlog-analyzer.test.js`로 테스트합니다. 에이전트 프롬프트와 두
  SKILL.md 파일은 이제 선택한 serial을 위치 인자 `[serial]` 자리에 넣어 다시 실행하도록 안내합니다 —
  플러그인 러너에는 `--serial` 플래그가 없어서, PR #192가 문서화한 재시도는 `Unknown option`으로
  거부되었습니다. 또한 `error-analyze` 행은 더 이상 "토큰 효율을 위해" `details`를 권장하지 않습니다
  (`details`가 더 큰 출력이며, 간결한 쪽은 `summary`입니다).
- **`install-rootstrap`이 스크립트에 `-SdkPath` / `--sdk-path`를 전달합니다.** JS에서
  (`readSdkPath()`) SDK를 확인했지만 스크립트가 `Get-SdkPath`로 다시 확인하게 두었고, 그 후보에
  `$env:TIZEN_SDK_PATH`가 포함되어 있었습니다 — 두 결과가 다를 수 있어서, 사전 검사가 검증한 SDK와 다른
  SDK에 rootstrap이 설치될 수 있었습니다.
- **`sdb-helper`가 디바이스 지정 구문을 셸 명령 인자에서 제외합니다** (`common/lib/core/sdb-helper.js`의
  `extractShellCommand()`). "run shell command ls -la on emulator-26101"은 디바이스에서
  `ls -la on emulator-26101`을 실행했고(`ls: cannot access 'on'`), 앞에 오는 구문("on emulator-26101 run shell command
  ls")은 키워드 제거를 무력화해 문장 전체를 전송했습니다. 이제 앞이나 뒤에 오는 "on (the|my|this)
  (device|emulator|target|tv|board) [serial]" 또는 "on <serial>"을 제거합니다. 이때 단독 `<serial>`은
  `emulator-<port>`, IPv4[:port], 또는 문자와 숫자가 섞인 하드웨어 serial이어야 하므로
  `grep -i on file1.txt`, `echo on`, `tail -n 20 on log2024.txt`, `ls /opt/on/the/device`는 그대로 유지됩니다. 앞뒤의
  공손한 표현(please, kindly, for me, thanks)도 마찬가지로 제거합니다. 디바이스 지정 구문만 있는 요청은
  명령을 생성하지 않습니다(`sdb-helper.test.js` Test 5b).
- **Windows의 `sdk-install`이 User `Path`에 `C:/Users/me/tizen-sdk\bin`을 기록하던 문제를 수정했습니다**
  (`tizen-sdk-install.ps1`, `common/scripts/lib/common.ps1` `ConvertTo-CanonicalWindowsPath`). JS 계층은
  끝의 백슬래시가 닫는 따옴표를 이스케이프하지 않도록 `-Path`를 슬래시로 전달하는데, 설치 프로그램이 이
  값을 그대로 사용해서 `Path`, `TIZEN_SDK_PATH`, `sdk.info`, `~\.tizen.sdk.path.config`에 모두 슬래시 형태가
  저장되었고, "이미 Path에 있음" 검사가 백슬래시 항목과 일치하지 않아 실행할 때마다 세 항목이
  중복되었습니다. 이제 경로를 확인한 직후 한 번 정규화합니다(상대 경로는 PowerShell의 `$PWD` 기준, 드라이브
  루트는 구분자 유지, 공백 제거, `GetFullPath`가 거부하는 값은 중단하지 않고 슬래시 치환으로 대체).
  `tizen-sdk-install-custom-repo`도 같은 스크립트에 위임하므로 함께 적용됩니다
  (`common/lib/tests/sdk-install-windows-path.test.js`가 실제 헬퍼를 PowerShell에서 실행합니다).
- **`remote-device`와 `screenshot`이 sdb 바이너리를 실행하기 전에 존재 여부를 확인합니다**
  (`common/lib/core/remote-device.js`, `common/lib/core/screenshot.js`). 두 명령은 `<sdk>/tools/sdb`를
  결합하기만 하는 `resolveSdb()`를 사용했기 때문에, 바이너리가 없으면 그대로 셸로 넘어갔고, 한국어 Windows
  호스트에서는 CP949 "경로를 찾을 수 없음" 메시지가 UTF-8로 디코딩되어 대체 문자로 깨진 `io_error`가
  반환되었습니다. 이제 다른 sdb 호출부처럼 `resolveSdbBinary()`를 사용합니다(디스크에 있는 설정된 경로,
  없으면 `PATH`의 sdb, 그것도 없으면 `sdk-init`을 안내하는 깔끔한 `sdk_path_not_set`).
- **테스트 스위트:** mutating 티어에 문서화된 최소 준비(`--only=tmp,projects,rootstrap`)가 `myProfile` 서명
  프로필을 생성하지 않아서, 이 프로필이 없는 호스트에서는 `build-project.release --sign-profile myProfile`이
  `TIZEN_SDK_CERT_E021`로 실패했습니다. 이제 `projects`를 선택하면 프로필이 보장됩니다(생성 / 유지 /
  `--replace-profile` 규칙은 동일하며, `--skip-build`는 모든 부분에서 똑같이 이 단계를 건너뜁니다). 러너의
  launcher 없음 힌트는 디렉터리를 명시합니다(`cd tizen-cli && pnpm build`). 이번 릴리스 후 스위트 상태:
  **283개 파일에 290개 TC, approved 282 / draft 8** (safe 69 / mutating 79 / device 142) — 새
  `import-wgt.*` 및 `meta.help` TC는 approved이며, TC-P-119는 에이전트 세션 실행을 세 번 거칠 때까지 draft로
  유지됩니다.

### 제거

- `CI_TEST_FIX.md` 및 `SECURITY_FIXES_SUMMARY.md` — 개인 경로가 포함된 작업 메모로, 실수로 저장소 루트에
  커밋되었습니다.

### 문서

- **저장소 전체 아키텍처 다이어그램** (`docs/ARCHITECTURE_DIAGRAMS.md` 한국어,
  `docs/ARCHITECTURE_DIAGRAMS.en.md` 영어): 파일마다 Mermaid 다이어그램 10개 — `common/`을 공유하는 여섯
  하네스, 디렉터리 구조, SKILL → runner → sdk-commands → plugin-cache → script 호출 흐름, Standard JSON
  Envelope, guard hook, setup/sync, 독립 실행형 tizen-sdk CLI 빌드, 도메인별 명령, 일반적인 end-to-end 흐름,
  테스트/CI 게이트. flowchart와 sequence 다이어그램 유형만 사용합니다(mindmap 유형은 오래된 미리보기에서
  렌더링되지 않음). 두 README 모두 "Architecture & reference" 아래에 이 두 파일을 링크합니다. 여기와
  `tests/README.md`의 모든 Mermaid `style` 줄은 `color:#1a1a1a`와 stroke를 지정합니다 — 밝은 채우기 색이
  어두운 테마에서 흰색 텍스트로 렌더링되었기 때문입니다.
- **테스트 스위트 문서**: `tests/RUN-ORDER.md`는 safe → mutating → device 순서(드라이버, 사전 요구 사항,
  단계, 옵션, 흔한 실패)를 한곳에 모았으며, 한국어 `tests/README.ko.md` / `tests/RUN-ORDER.ko.md`는 영어
  문서에서 링크됩니다. `tests/README.md`는 모든 러너 워크플로 앞에 tizen-cli
  빌드(`cd tizen-cli && pnpm install && pnpm build`)를 둡니다 — `dist/`가 gitignore되어 있어 새로 체크아웃하면 그렇지 않을 경우 모든
  cli-lane TC가 실패하기 때문입니다. 또한 단독 `node runner.mjs`가 mutating 및 device 티어를 실행한다고
  경고하고, 러너의 실행기 확인 순서(Windows: `TC_LAUNCHER_JS`, 그다음 `../tizen-cli/bin/tizen-sdk.js`; 그 외:
  `PATH`의 `tizen-cli` / `tizen-sdk`)와 번들이 오래되었는지 검사하는 드라이버를 설명합니다.
  `TEST-SUITE-PLAN.md`는 현재 스위트에 맞게 다시 작성했고 `README.md`를 기준 문서로 명시합니다.
  `verify-doc-stats.mjs`는 이제 README 다이어그램, lane 표, `tiers.yaml`, `README.ko.md`도 검사하며,
  `tiers.yaml` 키가 어긋나면 명확히 실패합니다. 이 스크립트가 검사하지 않던 오래된 TC / lane 수(당시 281 →
  286, cli 171 / prompt 118 → 167 / 119)도 수정했습니다.

## [1.3.1] — 2026-09-23

통합 스위트의 device 및 mutating 티어가 처음부터 끝까지 실행되고(순서가 정해진 단계, 호스트에서 빌드한
fixture 앱; approved TC 286개 중 199 → 264), safe 티어가 CI 게이트가 되며, `gdb-debug`에 `--serial`이
추가되었습니다. TC 보고서 후속 조치로 열 가지를 수정했습니다. 그중에는 gdbserver가 없는 에뮬레이터 이미지에서의
`gdb-debug`, 설치하지 않은 플랫폼에 대해 성공을 보고한 `sdk-install`, 영원히 멈출 수 있던
`device-manager stop`, 그리고 이름이 `t`인 VM을 부팅하려던 Windows `launch-emulator`가 있습니다.

### 추가

- **`gdb-debug --serial <serial>`** (`tizen-cli/src/command-specs/debug.ts`, `common/lib/core/debug.js`,
  `common/lib/cli/gdb-debug-cli.js` 6번째 위치 인자, `tizen-native-gdb-debug.ps1` `-Serial` / `.sh` `-s`).
  gdb 스크립트는 모든 호출에 sdb의 기본 대상을 사용했습니다. 이제 `tizen-dotnet-debug`가 이미 하는 것처럼
  모든 `sdb` 호출을 `--serial`이 주어지면 그 serial에(연결되지 않은 serial은 거부), 아니면 첫 번째 연결된
  디바이스에 고정하며, envelope은 `result.device_serial`을 보고합니다. `gdb-debug.serial`(TC 작성 이후
  draft였음)이 실행되어 approved되었습니다. `gdb-debug`와 `dotnet-debug`(이전에는 `--serial`을 검사 없이
  스크립트 인자에 끼워 넣었음) 모두 이제 공유 `SERIAL_PATTERN`으로 검사하며, 이 패턴은 앞의 `-`를 금지하고
  길이를 64로 제한하도록 강화했습니다(`common/lib/tests/debug-serial-validation.test.js`).
- **순서가 정해진 mutating 티어 테스트 실행** (`tests/scripts/run-mutating-tier.mjs`,
  `tests/policy/mutating-run-order.yaml`, `npm run test:mutating` / `prepare:mutating`). 단독
  `node runner.mjs --tier=mutating`은 결코 통과할 수 없었습니다. readdir 순서로는 프로젝트를 생성하는 TC보다
  먼저 빌드하고, 이후 빌드보다 먼저 삭제하며, `remove-profile`은 fixture를 소모하고,
  `generate-author` / `import-certificate`는 이전 실행의 인증서 덮어쓰기를 거부했기 때문입니다. 드라이버는
  cwd = `tests/`로 다섯 단계를 실행하고, 단계마다 `fixtures.generated.env`로 게이트를 걸며(공유
  `FIXTURE_NEEDS`), 다음 hook을 추가합니다. `cleanKeystore`(`<sdk-data>/keystore` 아래 fixture 이름의
  인증서만), `resetProfileFixtures`(`fixtures/profiles/*.xml` 백업/복원, `create-profile`용 임시
  `profiles.xml`), `resetProjectsDir`(`${FIXTURE_PROJECTS_DIR}`). `fixtures/profiles`에 커밋되지 않은 변경이
  있으면 시작을 거부합니다. SDK 패키지를 설치하거나 제거하지는 않습니다. 이미 설치된 경우의 단축 처리가
  멱등적인 SDK 설치 TC만 포함합니다. hook이 비우는 모든 디렉터리(두 드라이버 모두)는 `guardedScratchDir()`를
  통과해야 합니다. 실제 경로가 `tests/fixtures/apps` 내부에 엄격히 있어야 하고, symlink/junction이 아니며,
  다른 드라이브가 아니어야 합니다. teardown 중 두 번째 Ctrl+C는 무시되며, 실패한 teardown 단계(프로필
  fixture의 최종 `git status` 자체 검사 포함)는 실행을 실패로 만듭니다.
  Windows 첫 실행: 4분 만에 5/5 단계 통과, mutating cli-lane TC 27개를 draft → approved로 승격
  (`sdk-install` ×3, `sdk-install-custom-repo` ×2, `tv-sdk-install.happy`, `dotnet-setup` ×2,
  `certificate-manager` ×11, `create-project` ×4, `build-project` ×3, `project-delete.happy`).
- **`requires.capabilities`에 `samsung-account`와 `gbs`가 추가되었습니다** (`tests/schema/tc-schema.json`).
  `draft`로 남은 cli-lane TC 22개는 이제 그 이유를 선언하고(패키지된 CLI에서만 실행되거나 SDK를 재설치하는
  설치 프로그램은 `[sdk, net]`, online-CA 작업은 `[sdk, samsung-account]`, `remote-device.connect*`는
  `[net-device]`, GBS 빌드는 `[sdk, gbs]`), `NOTE`에도 이를 기재합니다.
- **순서가 정해진 device 티어 테스트 실행** (`tests/scripts/run-device-tier.mjs`,
  `tests/policy/device-run-order.yaml`, `tests/runner.mjs --order=<yaml> [--phase=<name>]`).
  단독 `node runner.mjs --tier=device`는 결코 통과할 수 없었습니다. readdir 순서로는 에뮬레이터가 존재하기
  전에 디버그 TC를 실행하고, `test-vm`을 세 번 생성하며, 이를 필요로 하는 TC보다 먼저 삭제(그리고 모든
  에뮬레이터를 중지)했기 때문입니다. 이제 러너는 명시적인 단계별 실행 순서를 받습니다(반복 허용; 철자가
  틀리거나 모호하거나 `approved`가 아닌 ID는 exit 2로 중단). 순서 파일은 approved device TC(당시 44개; 아래
  fixture 항목 이후 69개)가 동작하는 순서를 기술하며, 드라이버는 사전 점검(최신 `dist` 번들, `--doctor`,
  하이퍼바이저 검사, 온라인 에뮬레이터 없음), Device Manager 북마크 목록 백업/복원, `test-vm`/`tv-vm` 사전
  정리, `device-manager --profile tv`에 필요한 `tv-vm` 부팅, 그리고 단계가 실패한 뒤에도 실행되는
  teardown을 추가합니다. `npm run test:device`는 이제 그 계획을 출력하고, `--yes`로 실행합니다.
  `tests/README.md`("Device tier")와 `tests/skills/run-test-suite.md`에 문서화했습니다.
- **CI의 safe 티어 TC 회귀 게이트** (`.github/workflows/ci.yml`, `_repo-root/.github/workflows/ci.yml`).
  이제 test 작업이 새로 빌드한 `tizen-sdk` launcher를 대상으로
  `node runner.mjs --tier=safe --status=approved --skip-requires=sdk,net`을 실행하며, `HOME`을 일회용
  디렉터리로 리디렉션해 `sdk-init.explicit-path`가 러너의 실제 `~/.tizen.sdk.path.config`를 건드리지 못하게
  합니다. TC 스키마의 `requires.capabilities`에 `sdk`(설치된 Tizen SDK)와 `net`(`download.tizen.org`로의
  외부 접근)이 추가되었습니다. 이 중 하나가 필요한 safe TC 7개(`list-templates.*`, `sdk-init.happy`,
  `sdk-install.unavailable-version`, `certificate-manager.get-sdk-data-path.happy` /
  `list-profiles.happy`, `validate-repo-url.happy`)가 이를 선언하며, 실패 대신 skip으로 보고됩니다.
  `--skip-requires`는 검사가 아니라 선언이므로, CI 단계는 SDK에 실제로 접근할 수 있으면(`~/.tizen.sdk.path.config`,
  `~/tizen-sdk` 또는 PATH의 `sdb`) 먼저 실패하며, 러너의 요약 줄은 skip을 이유별로 나눠 보여 줍니다.
  `tests/runner.mjs`에 `--skip-requires=<cap,...>`와 `--help`가 추가되었고, 알 수 없는 옵션은 모든 mutating 및
  device TC를 조용히 실행하는 대신 거부합니다(exit 2). `tests/README.md`("CI gate")와
  `tests/skills/run-test-suite.md`에 문서화했습니다.
- **device 티어 fixture 및 fixture에 의존하는 draft TC 승격**
  (`tests/scripts/prepare-device-fixtures.mjs`, `tests/scripts/run-device-tier.mjs --include-drafts`,
  `tests/policy/device-run-order.yaml`, `tests/scripts/lib/driver-common.mjs`). cli-lane device draft 31개는
  Linux `/tmp/...` 파일과, 어떤 호스트에도 없고 플러그인이 지정한 ID로 생성할 수 없는 앱
  (`org.tizen.myapp`, `org.tizen.example.MyApp`, `abcDEF1234.MyWebApp`)을 가리켰습니다. 이제 argv는
  `${FIXTURE_*}` 플레이스홀더를 사용합니다. 새 prepare 스크립트는 `tests/fixtures/apps/` 아래에 native, .NET,
  web fixture 앱을 빌드하고 서명하며(서명 프로필 `myProfile`은 fixture 인증서로 생성되고, 이미 그 인증서를
  사용 중이면 유지되며, `--replace-profile`일 때만 교체됨), push/pull/screenshot/`create-image` TC가 사용하는
  `tmp/` 트리를 구성하고, 테스트 프로젝트에 Playwright를 설치하고, `fixtures.generated.env`를 작성합니다.
  드라이버는 이 파일을 러너 환경에 병합하고 단계마다 게이트를 겁니다(`FIXTURE_NEEDS`,
  `runner-helpers.test.mjs`가 TC 플레이스홀더와 대조 검사). 순서 파일에 `c2-fixture-apps`, `c3-web-debug`,
  `c4-dotnet-debug`, `c5a/b/c-gdb-*`, `c6-stop` 단계가 추가되었고(test-vm은 이제 `c-boot-1`부터 `c6`까지
  부팅 상태 유지), `emulator-manager.create-image`가 `b-vm-lifecycle`에 합류했으며, 드라이버의 인라인 hook은
  `PHASE_HOOKS` 표가 되었습니다. 여기에는 `resetImageDir`, `deviceFixtures`(앱 설치, `/tmp/log.txt` 작성),
  `debugCleanup`(`sdb forward --remove-all`, 모든 디버그 단계 전에 netcoredbg/gdbserver/fixture 앱 종료),
  `resetTestProject`가 있습니다. 전제 조건을 마련하지 못한 hook은 요약에 나열되고 실행을 실패로 만듭니다.
  첫 승격 실행은 14개 단계를 모두 통과했고(18분), fixture에 의존하는 draft 25개 — file-transfer ×5,
  `screenshot.output-path`, `create-image`, webapp-debug ×4, playwright-test ×6, dotnet-debug ×5,
  gdb-debug ×3 — 를 `draft`에서 `approved`로 승격했습니다(스위트: draft 79 → 54, approved 199 → 224;
  approved device TC 44 → 69). draft 6개는 `NOTE`에 이유를 남기고 draft로 유지됩니다.
  `install-app.happy/.run/.serial`은 존재하지 않는 envelope 필드(`device_id`, `process_id`)를 검사하고,
  `gdb-debug.serial`은 `gdb-debug`에 없는 옵션을 전달하며, `remote-device.connect*`는 네트워크로 접근 가능한
  디바이스가 필요합니다. `tests/README.md`("Device tier"), `tests/fixtures/README.md`,
  `tests/skills/run-test-suite.md`에 문서화했습니다.

### 변경

- **두 번째 승격 이후 스위트 상태: 286개 중 draft 22 / candidate 0 / approved 264.**
  guard 규칙 TC 8개(`tc/meta/guard-rules.prompt.yaml`)는 한 번도 실행되지 않은 cli lane을 제거했습니다 —
  approved cli TC와 중복되고, `/tmp` fixture를 가리키며, `safe`로 잘못 분류되어 있었습니다 — 그리고 기록된
  41/41 prompt-lane 실행을 근거로 approved되었습니다. `install-app.happy/.run/.serial`은 envelope에 실제로
  있는 필드(`device_serial`, `app_launched`)를 검사하고 device 단계 `c2-fixture-apps`에서 실행됩니다
  (드라이버의 `deviceFixtures` hook은 이제 .NET 및 web 패키지만 설치합니다). `gdb-debug.serial`은 새 단계
  `c5d-gdb-serial`에서 실행되며, `file-transfer.prompt-pull-missing`은 에이전트 세션에서 실행했습니다.
  `build-project.compiler-flags`는 의도적으로 draft로 유지합니다. 플러그인에 컴파일러 플래그 전달 기능이
  없고 Commander 12가 뒤따르는 토큰을 조용히 버리기 때문입니다.

### 수정

- **`gdb-debug`가 모든 에뮬레이터 이미지에서 `gdbserver not found at /usr/bin/gdbserver`로 실패하던 문제를
  수정했습니다** (`common/scripts/tizen-gdb-debug/tizen-native-gdb-debug.ps1` / `.sh`). Tizen 8 이후의
  에뮬레이터 이미지에는 gdbserver가 없지만, SDK에는 `<sdk>/tools/on-demand/gdbserver_<ver>_<arch>.tar`로
  들어 있습니다. 이제 2단계에서 `which gdbserver`, `/usr/bin/gdbserver` 또는 이전 on-demand 복사본을 찾고,
  없으면 해당 tar를 `/home/owner/share/tmp/sdk_tools/`에 push하고 압축을 풉니다 — `tizen-dotnet-debug`가
  netcoredbg에 이미 사용하는 방식입니다. tar는 디바이스 아키텍처(`armv7l` → `armel`)와 최신 버전 기준으로
  고르며, sdb shell이 원격 종료 코드를 버리므로 `test -x … && echo ok` 검사로 확인합니다. 소스 가드는
  `common/lib/tests/gdb-ondemand-guards.test.js`에 있고, `SKILL.md`, 에이전트 파일, native 디버그
  워크스루에 on-demand 설치를 언급했습니다.
- **`sdk-install --tizen-version 99.99`가 설치되지 않은 플랫폼에 대해 `success` /
  `installation_status: completed`를 보고하던 문제를 수정했습니다** (`common/lib/core/sdk.js`,
  `tizen-sdk-install.ps1` / `.sh`). 이미 설치됨 사전 검사는 이전에 수정했지만, 패키지된 CLI가 설치 프로그램을
  직접 실행하는 분기는 이후 `sdk.info`가 존재하는지만 확인했고, 설치 프로그램 자체의 "이미 설치됨" 단축
  처리는 `-Platform`을 보기 전에 exit 0으로 종료했습니다. 이제 `installSdk()`와 `installSdkFromRepo()` 모두
  설치 프로그램 실행 후 `platforms/tizen-<X.Y>`를 확인하고, 요청한 플랫폼이 없으면
  `platform_version_not_found`(`platform-install` 제안 수정 포함)를 반환합니다. 두 설치 스크립트 모두 설치된
  SDK에 없는 `--platform`이 주어지면 같은 힌트와 함께 exit 1로 종료합니다. 보고서 후속 조치(§4.2).
- **실패한 `sdk-install`이 진단할 정보를 아무것도 남기지 않던 문제를 수정했습니다** — envelope은 763초 후
  `SDK installation failed: \n\n\n\n\n\n\n`이라고만 했고, 로그는 어디에도 없었으며, 같은 명령이 15초 뒤에는
  통과했습니다(§8.3). 메시지가 `stdout || stderr || message`였는데, 공백만 있는 stdout도 참으로 평가되어
  stderr와 종료 코드가 버려졌습니다. 새 `describeInstallerFailure()`(설치 러너 8개 모두에서 사용)는 종료
  코드 / 시그널을 보고합니다. 타임아웃은 타임아웃이라고 명시하고(Node는 이를 `killed`가 아니라 항상
  `code ETIMEDOUT`으로 보고함), 남아 있는 `.install-running` 마커도 설명합니다. 양쪽 스트림의 마지막 출력 줄을
  모두 보고하고(메시지에서는 각각 200자로 제한, `details`에는 전체), 아무것도 캡처되지 않았으면 그렇다고
  알리며, 캡처한 전체 출력을 `$TIZEN_LOGS_DIR`(기본값
  `<tmp>/tizen-sdk-skills-logs/<runner>-<timestamp>.log`)에 기록하고 그 경로를 명시하며, 설치 프로그램의
  `.install.log` / `.install-result`를 안내합니다. `errors[0].details`에도 같은 줄이 담깁니다. 설치
  스크립트는 이제 자체 로그를 남깁니다 — `tizen-sdk-install.ps1`은 `<install>\.install.log`에 transcript를
  기록하고 실패 판정을 stderr에 다시 출력하며, `tizen-sdk-install.sh`는 stderr를
  `<install>/.install.log`에 미러링합니다 — 그리고 성공과 실패 시 모두 경로를 출력합니다.
- **여러 디바이스가 연결된 상태의 `install-app`이 `io_error`(`TIZEN_SDK_IO_E001`)로 분류되고 셸 명령줄을
  노출하던 문제를 수정했습니다** (`common/lib/core/project.js`, §4.2). 형제 명령들은
  `multiple_devices`(`TIZEN_SDK_DEVICE_E002`)를 반환합니다. 이제 `installApp()`은 스크립트 실행 전에 JS에서
  대상 디바이스를 확인하고(명시적 serial, 없으면 정확히 하나의 온라인 디바이스), serial 목록과 함께
  `device_not_found` / `multiple_devices`를 직접 반환합니다. "Multiple devices found"로 인한 스크립트 종료도
  `multiple_devices`로 매핑되며, 일반 설치 실패는 Node의 `Command failed: <full command line>` 대신
  스크립트 종료 코드와 주요 출력 줄을 보고합니다. 새 `classifyInstallFailure()`가 출력→envelope 매핑을
  담당합니다. 문서(`common/agents/tizen-install-app.md`, `tizen-cli/skills/tizen-install-app/SKILL.md`)를
  업데이트했습니다.
- **"Is Node.js installed?"가 prompt 실행 3번 중 1번 일반 `doctor` 점검으로 라우팅되던 문제를
  수정했습니다** (`tizen-sdk.check-node.prompt-*`, §4.2). 두 `check-node` 설명 모두 doctor를 언급하지 않아서
  더 넓은 범위의 명령이 동률에서 이겼습니다. 이제 `tizen-check-node` 스킬 설명(common + tizen-cli),
  `check-node` 명령 설명(`check.ts`), `tizen-sdk` 라우팅 표에 정확한 프롬프트 문구를 담고, Node.js만 묻는
  질문은 `check-node`가 답한다고 명시하며, `--doctor` / core `doctor`는 전체 설정 점검이지 그 답이 아니라고
  분명히 밝힙니다.
- **`playwright-test`가 서로 다른 두 실패에 대해 "Node.js executable was not found on PATH"라고 하던 문제를
  수정했습니다** (`common/lib/core/playwright-test.js`, §4.2). `resolveNodeRuntime()`은 `node`가 없는
  경우(spawn ENOENT)와 `node`는 있지만 `--version`이 비정상 종료한 경우에 같은 문자열을 반환했습니다.
  괄호 안의 `exit N`만이 둘을 구분했기 때문에 잘못된 진단으로 이어졌습니다. 이제 종료 코드, 시그널,
  stderr 끝부분과 함께 `reason`(`not_found` / `spawn_failed` / `timeout` / `exited`)을 반환하고, 새
  `describeNodeRuntimeFailure()`가 구별되는 envelope을 생성합니다. 실행 파일이 없으면
  `node_not_found`("Node.js 설치 / PATH 수정"), 손상된 경우 종료 코드와 stderr를 인용하는
  `execution_error`("Node.js가 PATH에 있지만 실행되지 않음 — 복구/재설치하고, 두 번째 사본을 설치하지
  말 것"), 그리고 타임아웃 변형입니다. 스킬/에이전트 문서에 두 범주를 나열했습니다.
  다섯 가지 모두에 대한 회귀 테스트는 `common/lib/tests/tc-report-followups.test.js`에 있습니다.
- **`device-manager --action stop`이 영원히 멈출 수 있던 문제를 수정했습니다** (`tizen-device-manager.ps1` /
  `.sh`). 최후 수단인 `sdb shell poweroff`는 게스트의 sdbd가 연결은 받지만 응답하지 않으면 반환되지
  않습니다 — 게스트가 멈춘 TV 에뮬레이터, 그리고 에뮬레이터 프로세스가 사라진 뒤에도 sdb가 유지한 행에서
  관찰되었습니다 — 그래서 이 작업이 모든 호출자의 타임아웃(device 티어 TC, 실행 드라이버의 teardown)을
  넘어서까지 블록되었습니다. 이제 이 호출은 디바이스당 15초로 제한되며, 새 Method 5가 sdb 서버를 재시작해
  유령 행을 제거하고, 다시 나타나는 행은 기다리지 않고 그 이름을 보고합니다. Windows에서 최악의 경우는
  이제 약 50초이며, 여유를 두기 위해 `device-manager.stop` TC의 `timeout_sec`을 60 → 120으로 늘렸습니다.
- **`--vm-name` 없는 `launch-emulator`가 Windows에서 이름이 `t`인 VM을 실행하려던 문제를 수정했습니다**
  (`tizen-emulator-manager.ps1`). VM이 정확히 하나일 때 PowerShell이 목록 헬퍼가 반환한 요소 1개짜리 배열을
  단순 문자열로 펼쳤고, `$vms[0]`이 그 첫 글자를 반환했습니다(`No emulator VM named 't' exists`).
  `ConvertTo-VmNames` / `Get-VmList`는 이제 실제 배열을 반환하고 호출부는 이를 `@()`로 감쌉니다. `.ps1`과
  `.sh` 모두에 보강도 함께 추가했습니다. 부팅 직후 온라인 에뮬레이터 행의 이름이 아직 `<unknown>`으로
  표시되는 동안 이미 실행 중 검사가 대기하며(≤15초), em-cli가 실행을 거부했지만 sdb에서 VM이 온라인으로
  보이면 해당 serial을 성공으로 보고합니다. 두 수정의 소스 가드는
  `common/lib/tests/emulator-stop-launch-guards.test.js`에 있습니다.
- **최신 pnpm에서 `pnpm link --global`이 실패하던 문제를 수정했습니다**
  (`ERR_PNPM_LINK_BAD_PARAMS: You must provide a parameter`). pnpm 10은 `--global` 플래그를 제거했고 pnpm 11은 인자 없는 `pnpm link`도
  제거했습니다. 독립 실행형 `tizen-sdk` launcher를 PATH에 넣는 문서화된 방법은 이제 `tizen-cli/`에서
  `pnpm add -g .`입니다(되돌리려면 `pnpm remove -g tizen-cli-plugin-tizen-sdk`).
  `tizen-cli/README*.md`, `docs/tizen-cli/build-and-install*.md`(`ERR_PNPM_LINK_BAD_PARAMS`,
  `ERR_PNPM_NO_GLOBAL_BIN_DIR`, `command not found`에 대한 문제 해결 행), `tests/README.md`, launcher 헤더
  주석, CI 워크플로 주석을 업데이트했습니다.
- **RDS 벤치마크 스크립트 및 문서** (`common/lib/tests/manual/benchmark-rds.js`,
  `docs/rds/RDS_BENCHMARK*.md`, 타이밍 계측 후속 조치). Phase C는 이제 수정한 모든 소스 파일을 복원하고
  (Ctrl+C 시에도), 프로젝트에 마커 파일을 만들지 않으며, `.cs` / `.css` / `.html` / `.xaml`을 다루고, UTF-8
  BOM과 shebang / XML 선언 / doctype 줄을 맨 앞에 유지합니다. 기준 설치가 `--build false`에서 더 이상
  사라지지 않으며, 결과 표는 반복 번호로 행을 찾습니다. 실패한 `install --reset-rds`는 완료로 보고되는
  대신 실행을 중단합니다. 패키지 경로는 추측한 `Debug/<dir>-1.0.0.tpk` 대신 `--package` 또는 빌드
  envelope에서 가져옵니다. 단독 `--build`가 더 이상 다음 옵션을 삼키지 않으며(`--no-build` 추가),
  plugin-cache 대체 경로는 `plugin-cache.js`를 사용합니다. CI 테스트는 Windows에서도 실행되며 빈 단계에서
  계측 오버헤드를 측정합니다. 문서는 Phase C, 실제 환경 변수, 선택적 `--device-serial`, 따옴표를 붙인
  cmd.exe `set "TIZEN_BENCHMARK=1"` 형식, 그리고 전체 설치 시 `rds_timings`가 다루는 범위를 설명합니다.

## [1.3.0] — 2026-09-18

### 추가

- **`tizen-install-app` / `tizen-build-project`의 RDS 빠른 배포** (`common/lib/core/rds/`,
  VS Code Tizen 확장에서 이식했으며 플러그인 경로에는 npm 의존성이 없습니다 — XXH3-128 해셔와
  `picomatch`는 vendoring했고 `fs-walk.js`가 `glob`을 대체합니다). 디바이스에 프로젝트의 Debug
  출력물을 한 번 전체 설치한 뒤에는, `install`이 호스트 기준선(`.tizen-rds/*.json`, 해시는 확장의
  상태 파일과 바이트 단위로 동일)과 현재 빌드 출력물을 비교해 변경된 파일만 설치된 앱에
  push하고(스테이징한 묶음을 `sdb push`, 삭제는 `rm -f`를 묶어서 실행) 앱을 다시 실행합니다.
  변경 사항이 없으면 다시 실행만 합니다. envelope의 `deploy_type`은 `"full"`(일반 `tz install`),
  `"rds"` 또는 `"fast-deploy"`를 보고하며, `build`는 이전에 배포된 적이 있는 프로젝트라면 빌드
  성공 후 빌드 매니페스트를 기록합니다. 적용 조건: native / web / .NET 프로젝트만 해당하며
  (platform/GBS, `.rpm`, `.rpk` 제외), 패키지가 추적 대상 Debug 출력 트리(`Debug/`,
  `bin/Debug/<tfm>/`) 안에 있어야 하고, `tizen-manifest.xml` / `config.xml`이 하나라도 바뀌면 전체
  설치 경로를 탑니다. `TIZEN_RDS_ENABLED=0`으로 기능을 끌 수 있고, `install --reset-rds`는 호스트
  측 `.tizen-rds/` 디렉터리를 삭제하며(`result.rds_state: "reset"`, 삭제할 수 없으면 `io_error`)
  `--run`과 함께 쓸 수 없습니다. `tizen-install-app` SKILL.md 두 변형과 에이전트에 문서화했으며,
  계획과 Tizen 11 실기기 검증 기록은 `docs/rds/RDS_FAST_DEPLOY_PLAN{.en,}.md`에 있습니다.
- **모든 SDK 설치 스크립트에서 패키지 병렬 다운로드.** `tizen-sdk-install`,
  `tizen-sdk-install-custom-repo`, `tizen-platform-install`, `tizen-tv-sdk-install`,
  `tizen-download-emulator-package`, `tizen-download-mobile-platform`, `tizen-update-package`(CLI
  runner, `.sh`와 `.ps1`, `.sh --detach` 경로)에 `--download-jobs <1-8>`(기본값 4)을 추가했습니다.
  패키지를 하나씩 받는 대신 worker pool(`lib/common.sh`의 `download_queue_parallel`,
  `lib/common.ps1`의 `Invoke-ParallelDownloads` Start-Job worker)이 받아 오며, 압축 해제는 디스크
  병목이므로 동시 작업 3개를 유지합니다. 각 다운로드는 `.tmp` 파일로 받은 뒤 ZIP 검증을 통과해야
  이름을 바꾸고, 일시적인 실패는 최대 3회 재시도합니다(robocopy 병합도 종료 코드 8/11/16에서
  `/FFT`와 함께 재시도하며 실패 사유에 로그 끝부분을 포함). 멈춘 PowerShell 다운로드는
  타임아웃(`TimeoutSec`)되고, bash worker는 자체 프로세스 그룹에서 실행되어 INT/TERM/HUP 시 curl
  하위 트리 전체가 종료되며, mkdir 기반 잠금으로 진행 카운터의 경쟁 상태를 막습니다. 스크립트는
  패키지별 진행 상황을 타임스탬프와 함께 출력하고 전체 소요 시간(`format_duration` /
  `Format-Duration`)도 출력합니다.
- 모든 로그 요청의 담당을 하나로 두기 위해 `dlog-analyzer`에 일회성 디바이스 로그 액션을
  추가했습니다. `log-dump [serial] [--filter "<spec> …"] [--lines <n>] [--output <file>]`는 현재
  dlog 버퍼를 한 번 덤프하여(`sdb dlog -d -v threadtime`) envelope에 끝부분을 반환하고 전체 덤프는
  항상 파일로 기록합니다. `log-clear [serial] --confirm`은 버퍼를 지우며(`sdb dlog -c`),
  `--confirm`이 없으면 `user_input_required` + `suggested_fix`로 거부합니다. filterspec은 셸에
  전달되기 전에 검사합니다(`<tag>[:<V|D|I|W|E|F|S>]`). 플러그인 runner(`dlog-analyzer-cli.js`),
  tizen-cli 명령(`--action log-dump|log-clear`, `--filter`, `--lines`, `--output`, `--confirm`),
  SKILL.md 두 변형과 에이전트에 노출했으며, 단위 테스트와 확인 게이트용 `safe` 등급 TC를
  추가했습니다.
- 독립 실행 런처 `tizen-cli/bin/tizen-sdk.js`(`tizen-sdk <command>`)를 추가했습니다. tizen-cli
  호스트 없이 빌드된 플러그인 번들의 `run(args)`를 호출하고 결과를 종료 코드(성공 0, 실패 1)로
  매핑합니다. 패키지 `bin`으로 등록되고 빌드 시 `dist/bin/`에 복사되므로 릴리스 ZIP을
  `node dist/bin/tizen-sdk.js`로 실행할 수 있으며, `dist/`가 없으면 `PLUGIN_NOT_BUILT`를
  보고합니다. `tests/runner.mjs`는 이미 PATH의 `tizen-sdk` 바이너리로 대체 실행합니다. envelope의
  `user_command`(와 인자 없이 실행했을 때의 `usage` 줄)는 이제 사용자가 입력한 접두사를 사용합니다
  — 독립 실행 시 `tizen-sdk`, 호스트에서는 `tizen-cli tizen-sdk` — 이며
  `TIZEN_SDK_USER_COMMAND_PREFIX`로 재정의할 수 있습니다.
- **VS Code 확장: 설치 대상으로 Codex CLI 지원.** `tizenAiExtension.targets`에 `codex`와 `all`을
  추가했고(`both`는 여전히 Claude Code + Cline을 뜻함), `auto`는 `~/.codex`(또는 `CODEX_HOME`)와
  OpenAI의 Codex 확장을 감지합니다. 확장은 Codex에 대해 `common/setup/setup.sh`와 같은 레이아웃을
  기록합니다. 버전별 runner 캐시는
  `~/.codex/plugins/cache/tizen-platform/tizen-sdk-skills/`에, 스킬은 공유 디렉터리
  `~/.agents/skills/`에 설치합니다(사용자 자신의 스킬도 들어 있는 도구 공용 디렉터리이므로 설치
  매니페스트에 기록한 항목만 제거 시 삭제합니다). 에이전트는 번들된 `lib/tools/agent-convert.js`로
  `~/.codex/agents/*.toml`로 변환하고, 두 가드 스크립트와 `~/.codex/hooks.json`(없거나 우리
  `_source` 태그가 있을 때만 기록)을 설치하며, 공유 가드 문서 — 뒤이어 Codex 전용 캐시 루트, 30초
  `--background`, 샌드박스 권한 상승 안내 — 를 `~/.codex/AGENTS.md`의
  `<!-- tizen-sdk-skills:begin/end -->` 마커 사이에 삽입합니다. 마커 처리는 셸 쪽 구현보다
  엄격합니다. 섹션은 begin 줄과 짝이 맞는 end 줄 사이의 텍스트만 해당하므로, end가 없는 begin(손으로
  잘라 낸 파일), begin이 없는 end, 들여쓰기되었거나 문장 안에 인용된 마커는 사용자의 텍스트로
  남겨 둡니다. 깨진 마커 뒤의 내용은 삭제될 수 없고, 완전한 섹션은 그대로 설치되며, 짝이 없는 줄은
  로그에 표시됩니다. 파일 고유의 줄 끝(CRLF 또는 LF)을 유지하고, 중복된 섹션은 하나로 합칩니다.
  Show Install Status는 캐시, 스킬, 에이전트별 TOML 하나씩, hooks.json, AGENTS.md의 네 줄을
  검증하며, Remove와 `vscode:uninstall`은 기록한 내용만 정확히 제거합니다. vscode에 의존하지 않는
  새 모듈 `codexLayout.ts`와 `guardSection.ts`가 경로와 마커 로직을 담당하며, 대상 결정,
  hooks.json 태깅, 섹션 삽입/교체/제거(짝 없는 마커, CRLF, 중복), 임시 HOME에서의
  설치/업그레이드/제거 경로에 대한 단위 테스트를 추가했습니다.

### 변경

- **모든 디바이스/에뮬레이터 로그 요청이 이제 `tizen-dlog-analyzer`로 라우팅됩니다.**
  `sdb-helper`의 `log-stream` / `log-save` / `log-clear` 인텐트는 더 이상 `sdb dlog …`를 만들거나
  실행하지 않고, handoff envelope(`suggested_skill: tizen-dlog-analyzer`)을 반환하며 새로 추가된
  `result.note`에 실행할 dlog-analyzer 액션(`log-dump`, `log-clear --confirm`,
  `start start-monitoring`)을 명시합니다. 트리거 문구("tail the logs", "show logs", "로그 보기",
  "clear logs", "dlog clear", …)는 sdb-helper 스킬/에이전트 설명에서 dlog-analyzer 쪽으로
  옮겼으며, PreToolUse 가드 문구, tizen-cli `tizen-sdk` 라우터 표, 문서도 같은 내용으로
  맞췄습니다. dlog-analyzer 스킬은 두 계층 — 일회성 `log-dump` / `log-clear`와 지속적인
  collect/analyze — 을 문서화하며, "raw sdb 금지" 규칙이 이제 덤프와 지우기에도 적용됩니다.
- `sdb-helper` 로그 인텐트는 셸 블록 다음에 매칭하므로, `tail`이나 `.log` 경로를 언급하기만 하는
  명시적 셸 요청("run shell command tail -n 20 /var/log/messages")은 로그 요청으로 분류되지 않고
  `shell-command`로 유지됩니다.
- `list-templates` envelope은 TV SDK가 설치되어 있으면 — `--type webapp` 같은 타입 지정 호출에서도 —
  `result.tv = { profile, web: [...], dotnet: [...] }`를 포함합니다(스크립트의 새 `TV_PROFILE=` /
  `TV_WEB=` / `TV_DOTNET=` 기계용 출력 줄). `tizen-create-project` 스킬과 에이전트는 이제 웹 앱
  요청("웹앱 만들어줘")에 tizen webapp 템플릿과 함께 Samsung TV **web** 템플릿을 보여 주고, 일반적인
  "타이젠 앱 만들어줘"에는 타입별 목록 옆에 TV 템플릿 전체 목록을 보여 줍니다. `result.tv`가 TV
  SDK 설치 여부의 유일한 근거이며, TV 템플릿을 고르면 `--type tv`로 생성합니다. 일반 목록은
  `result.templates.platform`(`dali-demo` 같은 GBS 샘플)을 별도의 "Platform 앱" 그룹으로
  보여 줍니다. 에이전트의 타입 목록도 다시 여섯 가지 타입을 모두 명시합니다(프롬프트에서 `rpk`가
  빠져 있었습니다).
- PowerShell 패키지 설치 worker(없으면 다운로드 + 항목별 압축 해제 + mutex로 직렬화한 robocopy
  병합 + 매니페스트)와 그 Start-Job 구동 루프를 설치 스크립트마다 있던 거의 동일한 일곱 개의 사본
  대신 `lib/common.ps1`(`Get-PackageInstallWorker`, `Invoke-ParallelPackageInstall`,
  `ConvertTo-DownloadItems`) 한 곳에 두었습니다. tizen-sdk-install의 404 대체 처리와 선택적 RS
  처리는 공유 worker의 매개변수가 되었습니다. 모든 `.ps1`에서 `-ExtractJobs`를 제거했으며(CLI에서
  도달할 수 없었음), 압축 해제 동시성은 이전 기본값인 3을 유지합니다. `sdk.js`는
  `-DownloadJobs`/`--download-jobs` 쌍을 `downloadJobsFlags()` 헬퍼 하나로 만듭니다.
- 셸 명령줄에 삽입되는 값은 호출 지점마다 임시로 따옴표 처리하는 대신 공유 검사 모듈
  `common/lib/core/shell-safety.js` 하나를 거칩니다(`"`, `` ` ``, `$`, `;`, `|`, `&`, `<`, `>`,
  줄바꿈, 끝의 백슬래시는 거부하고 공백, 괄호, 아포스트로피, 비 ASCII 문자는 허용). 이 모듈과 그동안
  테스트가 없던 `envelope/mask-secrets.js`, `cli/password-file.js`에 단위 테스트를 추가했습니다.
- **Samsung 인증서는 TV 대상 전용임을 문서화했습니다.** `tizen-certificate-manager` 스킬(플러그인과
  tizen-cli 변형), 해당 에이전트, build-project 스킬/에이전트, install-app 스킬, 인증서
  가이드/워크스루(en/ko)에 Samsung online-CA 인증서와 `create-samsung-profile` 프로필은 TV
  에뮬레이터(`tizen-tv-sdk-install` 후 `tizen-create-emulator --profile tv`)와 배포자 인증서에
  DUID가 포함된 실제 Samsung TV에서만 유효하다고 명시했습니다. 에이전트는 `generate-samsung-*`
  액션 전에 반드시 대상을 확인해야 합니다. TV 에뮬레이터 / Samsung TV라면 Samsung 흐름, 표준 Tizen
  에뮬레이터라면 (그렇게 안내한 뒤) `generate-author` → `create-profile`, 대상 없이 Samsung 인증서를
  요청하면 대상을 묻습니다. DUID는 TV 대상에서 얻으며, Samsung 서명 패키지를 표준 에뮬레이터에 설치할
  때 발생하는 인증서 오류는 우회할 대상이 아니라 예상된 동작입니다.
- `tizen-dlog-analyzer` 바이너리(Linux, Windows)를 v0.1.2.dev0으로 업데이트했습니다.

### 보안

- **모델이 선택한 값을 통한 셸 인젝션.** 명시적 `--serial`(모든 sdb 명령줄), `create`, `build`,
  `install`의 프로젝트 / 상위 / 패키지 경로, `install-rootstrap`과 `tv-sdk-install-from-zip`의
  `--zip-path`(`suggested_fix.command`로도 반환됨), GDB `--binary` 경로가 큰따옴표 한 쌍만 씌운 채
  `execSync`에 전달되었습니다. 이제 `shell-safety.js`로 검사해 `invalid_parameters`로 거부하며,
  `resolveSerial()`이 모든 호출자를 위해 serial을 한 번 검사합니다.
- Windows에서 `sdb-helper` `shell-command`는 `"`나 `%`가 포함된 디바이스 명령을 거부합니다.
  cmd.exe는 따옴표마다 인용 상태를 전환하고 따옴표 안에서도 `%VAR%`를 확장하므로, 기존의 이스케이프
  없는 보간에서는 요청에 들어 있는 따옴표 하나로 나머지 줄이 호스트에서 실행될 수 있었습니다.
- **오류 메시지에 포함된 인증서 비밀번호.** `tz cert` / `tz security-profiles add` 실패 시 tz의
  stdout/stderr와 — `-p <password>`를 포함한 전체 argv인 — execFileSync의 `error.message`가
  envelope에 복사되었습니다. 이제 해당 메시지에서 비밀번호 값을 마스킹합니다(필드 이름 기반
  마스킹으로는 문자열 내부를 볼 수 없음).
- `mask-secrets.js`가 camelCase 비밀 접미사(`clientSecret`, `sessionToken`, `userPass`)도
  인식합니다. 이전에는 camelCase 필드를 정확한 이름 목록에 수동으로 추가한 경우에만 마스킹했습니다.
- 분리 실행(`--background`) 작업의 stdout/stderr 파일은 0600으로 생성되며, 출력이 평문 비밀번호인
  `samsung-reveal-password`는 `--background`를 거부합니다.
- **PreToolUse 가드 훅: git 접두사 우회.** `is_git_command`는 (`cd`/`VAR=` 접두사 이후) 첫 토큰이
  `git`/`gh`이면 명령줄 전체를 예외 처리했기 때문에, `git --version && <anything>`으로 모든 규칙을
  건너뛸 수 있었습니다. 이제 두 훅 모두 인용되지 않은 `&&`/`||`/`;`/`|`/줄바꿈으로 분리하며(따옴표는
  존중, 리다이렉션은 제외) 모든 단순 명령이 git/gh, `cd` 또는 단순 대입일 때만 예외 처리합니다.
  `hooks.test.sh`에 부정 사례를 추가했습니다.

### 수정

- **RDS 빠른 배포 보강.**
  - 디바이스 셸 인자: `sdb shell`은 argv를 디바이스의 `/bin/sh`로 다시 파싱하므로, RDS가 구성하는
    모든 디바이스 경로를 엄격한 허용 목록(`rds/device-shell.js`)으로 검증하고 `rm -f`나 `cat`에
    전달하기 전에 작은따옴표로 감쌉니다. 이전에는 `;`, `$`, 백틱만 거부했기 때문에, 삭제된
    `my icon.png`가 두 단어로 나뉘고(상태에는 삭제가 기록되었지만 `rm -f`는 조용히 실패),
    `pages/[id].js`가 glob으로 확장되었으며, `|` / `>`가 root로 실행되었습니다. 매니페스트 패키지
    ID는 설치 스크립트가 이제 앱 ID에 사용하는 것과 같은 `[A-Za-z0-9._-]` 문자 집합으로 검사합니다.
  - Wi-Fi 디바이스: 스테이징 디렉터리 이름을 serial로 지었는데 TCP serial(`192.168.0.10:26101`)에는
    Windows에서 허용되지 않는 `:`가 들어 있어 `mkdirSync`가 실패했고 RDS가 조용히 동작하지
    않았습니다. 이제 `mkdtempSync` 디렉터리를 사용합니다.
  - `[RDS] …` 진행 메시지가 JSON envelope 앞에 stdout으로 출력되어 모든 소비자의 `JSON.parse`를
    깨뜨렸습니다. 이제 stderr로 출력합니다.
  - 다중 디바이스 상태: 디바이스 B에 전체 설치하면 변경 내역을 기록하지 않고 공유 기준선을 다시
    생성했기 때문에, 디바이스 A의 다음 설치는 새 기준선을 자기 자신과 비교해 차이가 없다고 판단하고
    오래된 파일로 실행하면서 아무 작업 없는 `fast-deploy`를 보고했습니다. `updateRdsState()`는
    먼저 조정(reconcile)을 수행하고 그 차이를 다른 디바이스가 여전히 받을 수 있는 번호 붙은
    changelist 그룹으로 승격합니다. reconcile은 중단된 시도의 오래된 항목을 덧붙이는 대신 대기 중인
    `next` 그룹을 교체합니다. 그룹을 승격하기 전에 `deploy-state.json`을 커밋하므로 크래시가 나도
    `deployId`가 재사용되지 않으며, 상태 쓰기는 원자적(tmp + rename)이어서 잘린
    `deploy-state.json`이 더 이상 `null`로 읽혀 프로젝트를 다시 초기화하고 다른 모든 디바이스의
    그룹을 지우는 일이 없습니다.
  - 호스트 상태보다 _뒤처진_ 디바이스 마커(에뮬레이터 스냅샷 복원, 재플래시, 공유 serial)도 앞선
    마커처럼 거부합니다(`marker-behind`). 이전에는 디바이스가 받지 못한 그룹을 모두 건너뛰었습니다.
    `getAppInstallPath`의 3/4단계는 `sdb shell test -d`의 실패에 의존했지만, sdb는 원격 상태와
    관계없이 0으로 종료하므로 3단계가 항상 "성공"했습니다. 이제 프로브는
    `test -d X && echo <marker>`이고 stdout에서 마커를 확인합니다.
  - RDS는 패키지가 스캐너가 추적하는 Debug 출력 트리 안에 있을 때만 동작합니다. 이전에는
    Release/Test 패키지를 설치하면 실제로 설치하지 않은 채 `fast-deploy`로 단락되었습니다.
    `tizen-manifest.xml` / `config.xml`을 건드리는 변경분은 항상 `full`입니다(파일을 push해서는
    권한, app-control, 앱 ID를 다시 등록할 수 없음).
  - RDS 성공 envelope의 `app_id`는 매니페스트 _패키지_ ID였던 반면 전체 설치 경로는 실행 가능한
    앱 ID를 보고했습니다. 이제 둘 다 `<tizen:application id>` / `<ui-application appid>`를
    읽습니다(`parseWebAppId()` / `parseManifestAppId()`). 명시적 `--device-serial`을 쓰면 RDS
    기본 동작이 세션의 첫 sdb 호출이 되어, 파이프를 상속한 콜드 데몬에서 멈출 수 있었습니다.
    `installApp()`이 먼저 `sdb start-server`(`sdb.js ensureSdbServer`)를 실행합니다. Windows
    호스트에서 push한 파일은 디바이스에 `0777 root:root`로 도착하므로, `pushDeltaFiles()`가 root
    상태에서 `chmod go-w`를 실행해 설치 프로그램의 `-rw-r--r--`와 맞춥니다. 두 개의 깊이 우선
    탐색기를 BFS `findFiles` 하나(가장 얕은 일치 우선, `node_modules` / `bin` / `obj` 제외)로
    대체했으므로, `MyApp.Tests/*.csproj`가 더 이상 `MyApp/MyApp.csproj`보다 우선하지 않고 빌드된
    .NET 프로젝트의 `tpkroot/tizen-manifest.xml` 사본을 소스 매니페스트로 착각하지 않습니다.
  - `--reset-rds`는 `.tizen-rds/`를 삭제하지 못했을 때(잠긴 파일) 성공이라고 주장하는 대신
    `io_error`를 보고합니다. 새 `rds-device-shell.test.js`, deploy-service / sdb /
    app-install-path 사례, 5 MiB 스트리밍 해시 일치 테스트를 추가했습니다. POSIX fake-sdb fixture를
    실행하는 테스트는 win32에서 건너뜁니다(Windows 체크아웃을 WSL에서 실행할 수 있도록 LF로 고정).
- **병렬 다운로드/압축 해제 보강.**
  - `download_queue_parallel`(lib/common.sh)이 처음 실행할 때는 존재하지 않는 잠금 디렉터리에
    대해 단순 `rmdir`를 실행했습니다. 호출자의 `set -euo pipefail` 아래에서 이로 인해
    `tizen-platform-install.sh`, `tizen-tv-sdk-install.sh`, `tizen-download-emulator-package.sh`,
    `tizen-download-mobile-platform.sh`, `tizen-update-package.sh`가 worker 하나 시작하기 전에
    중단되었습니다(`if !` 안에서 함수를 호출하는 `tizen-sdk-install.sh`만 살아남았습니다). 또한 빈
    큐를 처리하고, 호출자의 INT/TERM/HUP trap을 지우는 대신 복원하며, `set -u` 아래에서 비어 있을 수
    있는 배열을 더 이상 확장하지 않습니다(bash < 4.4 / macOS).
  - `tizen-update-package.{sh,ps1}`에서 마커가 기록하는 결과 줄이 사라졌습니다. bash는 업데이트
    성공 후 `RESULT_LINE: unbound variable`로 종료했고(마커 미기록), PowerShell은 `sdk.js`가 파싱할
    수 없는 빈 `Result:`를 기록해 업데이트가 끝없이 다시 실행되었습니다.
  - 재개 실행 시 모든 패키지를 다시 다운로드한 뒤에야 건너뛰었습니다. 이제 모든 설치 스크립트(.ps1과
    .sh)에서 재개 / 동일 버전 / 메타 패키지 필터를 통과한 패키지로 다운로드 큐를 만듭니다.
  - `Invoke-ParallelDownloads`가 빈 항목 목록을 거부했고(모든 패키지가 최신인 `update-package`),
    `Format-Duration`은 버림 대신 반올림했으며(2m40s가 `3m 40s`로 출력),
    `tizen-download-mobile-platform.ps1`은 32비트 IOT pkg_list 대체 처리 주변에서 한 번도 할당되지
    않은 `$iotZip`을 검사했고, `tizen-sdk-install.sh --detach`는 `--download-jobs`를 전달하지
    않았습니다.
  - sdk CLI runner에 잘못된 `--download-jobs`를 넘기면 Node 스택 트레이스가 그대로 출력되었습니다.
    이제 stderr에 `invalid_parameters` 사용법 envelope을 출력하며(종료 코드 1), custom-repo runner도
    다른 runner와 같은 검증기를 사용합니다. 셸 스크립트는 패키지 목록을 다운로드하고 해석한 뒤가
    아니라 인자를 파싱할 때 값을 검증합니다.
  - Start-Job 다운로드/압축 해제 worker는 이제 TLS 1.2를 직접 활성화하며(자식 powershell.exe는
    부모의 `ServicePointManager` 설정을 상속하지 않음), 타임아웃된 worker가 남긴 abandoned 병합
    mutex 때문에 다음 패키지를 실패시키지 않고 이를 허용합니다.
- `create-project` / `list-templates`: TV 확장이 최신 플랫폼이 아닌 다른 `tizen-X.Y` 플랫폼 아래에
  있으면 — 예: tizen-11.0이 활성이고 TV 확장은 tizen-10.0에 있는 경우 — Samsung TV SDK가 "설치되지
  않음"으로 보고되었습니다(`--type tv`에 `template_not_found`, 타입 미지정 목록에 `tv:` 블록 없음).
  이제 두 스크립트 쌍 모두 활성 프로필의 폴더만 보는 대신 각 `tv-samsung-*` 프로필을
  `platforms/tizen-<ver>/tv-samsung` 또는 `platforms/tv-samsung-<ver>`(최신 우선)에 대해
  확인합니다. TV 템플릿 이름은 통째로 가져옵니다(공백이 있는 이름의 뒷부분이 더 이상 잘리지
  않습니다).
- `tizen-certificate-manager`(SKILL.md와 에이전트): "직접 명령 실행" 옵션이 Windows 사용자에게 Bash
  locate 블록이 반환하는 MSYS 경로(`/c/Users/...`)를 전달했습니다. 이를 cmd.exe나 PowerShell에
  붙여 넣으면 Node가 `C:\c\Users\...`로 해석해 `MODULE_NOT_FOUND`로 실패했습니다. 이제 문서는
  해석된 경로를 `cygpath -w`로 변환해 cmd.exe, PowerShell, Git Bash 모두에서 동작하는 큰따옴표로
  감싼 `C:\Users\...` 형식으로 전달하도록 요구하며, 기존 Linux 예시 옆에 Windows 예시를
  추가했습니다.
- `emulator-manager-cli.js` / `manageEmulator()`는 복수형 `list-vms`, `list-platforms`,
  `list-templates`를 단수형 em-cli 액션의 별칭으로 받아들입니다. 프로젝트 runner의 액션이 복수형
  `list-templates`이다 보니 호출자가 여기서도 `list-vms`를 추측해 `Unknown action: list-vms`를
  받았습니다. 이제 `normalizeAction()`이 복수형을 em-cli 표기로 매핑하며(envelope의 `command`는
  정식 액션을 보고), 지어낸 액션은 여전히 거부합니다. 단위 테스트로 별칭과 알 수 없는 값의
  통과 처리를 검증합니다.
- `https-proxy-agent`를 루트 패키지의 런타임 의존성으로 선언했습니다. `samsung-api.js`는 Samsung
  online-CA 호출을 `HTTPS_PROXY`로 터널링하기 위해 이를 선택적으로 로드하는데, 없으면 클라이언트가
  조용히 직접 연결로 대체되어 사내 프록시 환경에서 `samsung-login`과 `generate-samsung-*`가
  실패했습니다.
- `check-project-writes.sh`는 같은 줄에 `config.xml`이 함께 등장하기만 해도 `touch`/`New-Item`/
  `tee`/`Set-Content`를 거부했습니다(예: 매니페스트를 읽으면서 마커 파일을 touch하는 경우). 이제
  쓰기 명령이 프로젝트 파일 자체를 지정해야 거부합니다.
- Samsung TV 이미지(TV 에뮬레이터, 실제 TV)에서 `tizen-install-app --run`: 설치 스크립트는 non-root
  TV 셸에서 빈 결과를 내는 `app_launcher -l`에 의존하는 대신 패키지 매니페스트(`.wgt` `config.xml`
  `<tizen:application id>`, `.tpk` `tizen-manifest.xml` `appid`)에서 실행 가능한 앱 ID를 읽습니다
  — 이전에는 envelope의 `app_id`가 `null`이었고 실행을 시도조차 하지 않았습니다. 어떤 출처에서 온
  ID든 디바이스 셸 명령에 전달되기 전에 Tizen ID 문자 집합(`[A-Za-z0-9._-]`)으로 검사합니다.
  `app_launcher -s`가 `successfully launched`를 출력하지 않으면 TV 런처
  `0 was_execute <app-id>`로 다시 실행을 시도하며, 해당 앱 자신의
  `app_id[<id>] launched` / `resumed` 줄이 있을 때만 성공으로 인정합니다.
  이 경우 `app_running`은 `null`로 남습니다(`-S`도 아무것도 출력하지 않음). `tizen-sdb-helper`의
  `launch` 인텐트에도 같은 대체 처리(`runWithFallbacks`의 `fallbacks` + `accept` 조건자)를
  추가했습니다. SKILL.md에는 문서화되어 있었지만 runner에는 구현된 적이 없던 기능입니다. 두
  SKILL.md 변형(`common/skills`, `tizen-cli/skills`) 모두 대체 처리를 설명합니다.
- `tizen-screenshot`의 컨트롤 패널 제거가 Samsung TV 에뮬레이터에서 실제 화면을 잘라 냈습니다.
  호스트 측 캡처의 컨트롤 패널 휴리스틱(`tizen-screenshot.ps1`/`.sh`)은 회색조로 보이는 열이
  연속되는 구간을 찾아 버릴 영역을 감지하는데, 그런 구간은 모두 좁은 사이드바라고 가정합니다. TV
  스킨에서는 앱 자체의 밝은 배경이 창 너비 대부분에 걸쳐 이 조건을 만족해, 휴리스틱이 실제 16:9
  화면을 버리고 그 옆의 좁은 리모컨 그래픽만 남겼습니다. 이제 감지된 영역이 창 너비의 절반 미만일
  때만(`max_panel_fraction = 0.5`) 컨트롤 패널로 취급하며, 그보다 넓게 일치하면 잘라 내기를
  건너뛰고 실제 화면을 버리는 대신 전체 캡처를 유지합니다. 이 기준은 배포되는 스킨에서
  나왔습니다. 가장 작은 1/4x 배율에서 TV 리모컨은 480 px 화면 옆의 134 px이고, 일반 스킨의 키 창은
  320 px HD720 화면 옆에 있으므로, 실제 패널은 창 너비의 절반에 한참 못 미치는 반면 "패널"로
  일치한 밝은 앱 화면은 창의 대부분을 차지합니다. Python 후처리 블록은 이제
  `tizen-screenshot.sh`와 `.ps1`에서 바이트 단위로 동일하며,
  `common/lib/tests/screenshot-postprocess.test.js`가 이 동일성과 임계값을 고정하고 (Python +
  Pillow가 있으면) 합성한 TV, 분할 패널, 1/4x 오른쪽 가장자리 패널, 어두운 베젤 캡처에 대해 블록을
  실행합니다. 스킬의 CLI runner 헤더는 이제 다른 모든 스킬처럼 Windows Claude Code(Git Bash)를
  Bash 블록으로 안내합니다 — bash에서 PowerShell 블록을 `powershell -Command "..."`로 감싸면
  bash가 `$CLI`/`$env:USERPROFILE`을 먼저 확장해 PowerShell이 결과를 파싱하지 못했습니다.

## [1.2.0] — 2026-09-10

설치 시 훅 자동 병합, `launch` 기반 .NET 디버깅, PowerShell 설치 스크립트의 RPM 지원 동등화,
Windows em-cli 수정을 포함합니다.
[Samsung/tizen-agent-skills](https://github.com/Samsung/tizen-agent-skills)에서 배포한 첫 릴리스입니다.

### 추가

- 설정 스크립트가 이제 PreToolUse 가드 훅을 호스트의 `settings.json`에 자동으로 병합합니다
  (`common/lib/tools/merge-hooks-json.js`). 이전에는 손으로 붙여 넣을 스니펫만 출력했습니다.
  다른 항목은 보존하고 이 플러그인의 오래된 항목은 교체하며, 파일의 들여쓰기와 줄바꿈 형식을
  유지하고, 수정 전 원본 `settings.json.tizen-backup`을 한 번만 기록합니다. Gemini CLI는 같은
  생성기로 수동 스니펫을 출력합니다.
- `remote_path_not_found` (`TIZEN_SDK_IO_E003`) — 디바이스에 없는 파일을 `sdb pull`하면 재시도하지
  말라는 수정 안내와 sdb 자체의 "No such file" 줄을 함께 보고합니다.
- 가드 규칙 16은 `which` / `where` / `find`로 `sdb` 바이너리를 찾는 것을 거부합니다. 러너가 직접
  찾습니다.
- 에뮬레이터 실행 결과 필드 `timeout_sec`, `waited_ms`, `emulator_keeps_running`을 추가했습니다.

### 변경

- **.NET 원격 디버깅의 기본값이 `attach`에서 `launch`로 바뀌었습니다.** Tizen에는 CoreCLR 디버그
  전송 계층이 없어 실행 중인 프로세스에 attach할 수 없습니다. 공용 `resolve_app_id` /
  `Resolve-AppId` 헬퍼는 app id를 알 수 없으면 설치된 앱 목록과 함께 실패하고, `launch_app` 출력을
  캡처하며, envelope은 "suspended before Main(), no window until F5"를 맨 앞에 표시합니다.
- `tizen-sdb-helper`를 러너 우선("ROUTE HERE FIRST")으로 재작성했습니다. `tizen-remote-device`는
  "connect to <ip>"만으로도 트리거되며, `tizen-playwright-test`와 `tizen-webapp-debug`에는
  "Inputs — how to obtain (no sdb)" 섹션을 추가했습니다.
- 에뮬레이터 `--timeout`은 수명이 아니라 대기 상한임을 문서화했습니다. 러너가 반환한 뒤에도
  에뮬레이터는 계속 실행됩니다.
- 인증서 비밀번호를 명령줄로 전달하면 이제 노출 경고를 표시합니다.
- Codex 샌드박스: 프로젝트 `list-templates` / `create`를 권한 상승 목록으로 옮겼습니다(샌드박스
  안에서 실행하면 웹 템플릿이 있는 SDK에서도 0개로 나열됨). 또한 `sandbox.js`가 러너 자체의 증상
  문구를 인식하므로, 샌드박스에 막힌 호출은 `escalate: true`와 함께 `sandbox_blocked`를 받습니다.

### 수정

- Windows: `Invoke-EmCli`가 `$null` 종료 코드를 반환하고 출력을 파이프라인 대신 콘솔에 써서
  **정상적인 em-cli 호출이 모두 실패로 보고**되었습니다("produced no output at all"). 1.1.2 em-cli
  강화 작업에서 생긴 회귀이며, 같은 수정을 `tizen-device-manager.ps1`에도 적용했습니다.
- PowerShell 설치 스크립트가 Bash 버전처럼 GBS(Platform) 빌드로 만든 `.rpm` 패키지를 지원합니다.
  push, `sdb root on`, `rpm -ivh --force`(실패 시 `-Uvh`로 재시도), Wayland / XDG / DBus 환경으로
  `owner` 권한에서 `/usr/bin/<name>` 실행, `rpm -q`로 검증하는 순서입니다. RPM 플랫폼 앱은 이제
  `APP_RUNNING=yes|no`를 보고하므로 envelope에 더 이상 `app_running: null`이 표시되지 않으며,
  문서에 `.rpm`이 실행 가능한 패키지임을 명시했습니다.
- 분리 실행(detached) 작업이 스크립트 `child_pid`를 래퍼 소유의 `<id>.child` 사이드카 파일에
  기록하고 `readJobMeta()`가 이를 병합합니다. 이로써 빠른 호스트에서 child pid와 로그 파일이
  유실되던 read-modify-write 경쟁 상태를 해소했습니다.
- 존재하지 않는 원격 파일을 `sdb pull`해도 더 이상 반복하지 않습니다. 원격 경로의 Windows
  백슬래시는 거부하지 않고 정규화하며(`screenshot`에도 적용), `push`는 로컬 경로를 먼저 확인합니다.
- 훅 자동 병합 후속 수정: 이름 변경 이전의 `hooks/tizen-sdk-agents` 디렉터리는 `settings.json`
  병합이 성공한 뒤에만 삭제합니다(스니펫 폴백 시 삭제하면 업그레이드 전에 동작하던 훅이 깨졌음).
  `claude validate`는 세 가드 스크립트를 모두 검사합니다. `common/hooks/check-` 마커는 정확한 가드
  이름에만 일치하므로 관련 없는 사용자 훅을 자기 것으로 간주해 제거하는 일이 없습니다. CRLF / LF
  줄바꿈도 보존합니다.

### 문서

- 쌍을 이루는 SKILL.md 파일 29개를 각 러너와 대조해 점검했습니다: `--arch` 기본값 `x86_64`, GDB
  `--port` 5039, `--platform-version` 필수, screenshot 기본 출력과 결과 필드, rootstrap 메타데이터
  출처, `sdb forward --remove` 게이트, device-manager `--vm-name`, 빌드 실패 진단 위치. tizen-cli
  스킬 네 개에 RPK 지원을 맞췄고, GBS가 `.tpk`를 만든다고 적은 tizen-cli 문서를 바로잡았습니다.
- 스킬 / 에이전트 / 명령 개수를 트리와 일치시켰습니다(스킬 29개, 에이전트 24개, 명령 34개,
  tizen-cli 스킬 31개). 두 README에 행마다 재측정 명령을 담은 "Project at a Glance" 표를
  추가했습니다.

## [1.1.2] — 2026-09-10

Codex CLI 호스트와 Windows 11 24H2 관련 수정입니다.

### 추가

- Codex 샌드박스 인식(`common/lib/core/sandbox.js`). Codex의 기본 `workspace-write` 샌드박스는
  TCP 소켓과 워크스페이스 밖 쓰기를 차단하고, Linux에서는 exec 호출이 끝나면 분리 실행 작업을
  종료합니다. 샌드박스 안에서 `--background`와 `job-cli.js run --script`는 `sandbox_blocked`
  (`TIZEN_SDK_SANDBOX_E001`)로 거부되며, 권한 상승으로 다시 실행하라는 `suggested_fix.command`가
  함께 제공됩니다. 샌드박스 안의 작업이 사라지면 `sandbox_job_lost`(`TIZEN_SDK_SANDBOX_E002`)이고,
  샌드박스 안의 그 밖의 모든 실패에는 경고가 붙습니다. 가드 규칙 12와 모든 디바이스 / 에뮬레이터 /
  인증서 / 디버그 스킬의 Codex 단락에 권한 상승으로 실행해야 하는 항목을 명시했습니다.
  `TIZEN_SANDBOX=on|off`로 감지를 재정의할 수 있습니다.
- OS나 샌드박스가 인증서 프로필 쓰기를 거부하면 `permission_denied`(`TIZEN_SDK_IO_E002`)를 보고하며,
  해당 파일과 권한 상승 재실행 방법을 알려 줍니다.
- `tizen-sdb-helper` 에이전트 정의(단일 sdb 동작: launch / kill, 로그 tail, shell, 포트 포워딩,
  reboot)를 추가해 에이전트가 24개가 되었습니다.

### 수정

- `wmic`이 없어진 Windows 11 24H2에서 `check-disk-space`와 SDK 설치 사전 검사가 더 이상 "0 GB
  free"를 보고하지 않습니다. 탐지 순서는 statfs → PowerShell `Get-PSDrive` →
  `fsutil volume diskfree` → `wmic`(POSIX에서는 `df`)이며, 어떤 방법으로도 드라이브를 측정할 수
  없으면 설치를 막지 않고 경고 후 진행합니다. `check-node`는 샌드박스된 셸 PATH로
  `node --version`을 실행하는 대신 러너를 실행 중인 인터프리터를 신뢰합니다.
- SDK 설치 스크립트가 확정된 설치 경로를 명시적으로 전달받습니다(`--path` / `-Path`). 경로 결정
  순서는 `~/.tizen.sdk.path.config` → `TIZEN_SDK_PATH` → `~/tizen-sdk` → OS 기본값이며, Tizen
  Studio 트리를 가리키는 `TIZEN_SDK_PATH`는 무시하므로 tizen-sdk가 더 이상 `~/tizen-studio`에
  풀리지 않습니다.
- `list-templates`가 tizen-10.0을 하드코딩하지 않고 설치된 `tizen-X.Y` 프로필을 감지합니다. 요청한
  유형의 목록이 비어 있으면 status success와 함께 `{"webapp": []}`를 반환하는 대신, 프로필과 수정
  방법을 알려 주는 `template_not_found` 실패로 처리합니다.
- `tz cert`가 `.pwd` 비밀번호 사이드카를 만들지 않으면 `generate-author`가 직접 기록합니다(mode
  0600, 덮어쓰지 않음). 빌드 사전 검사는 author 인증서에 사이드카도 저장된 비밀번호도 없는 프로필을
  거부합니다. Codex에서는 Samsung Account 브라우저 로그인을 권한 상승된 분리 실행 작업으로
  문서화했으며, 로그인 URL은 진행 상황으로 전달합니다.
- 에뮬레이터 매니저: em-cli 실패를 더 이상 모두 Java / JNA 크래시로 보고하지 않습니다. em-cli 원본
  출력을 구분해 그 텍스트만 분류하고, 출력 없는 종료는 종료 코드와 함께 차단되었거나 멈춘 JVM으로
  설명합니다. 읽기 전용 em-cli 호출은 120초로 제한하며(`TIZEN_EMCLI_TIMEOUT` /
  `TIZEN_EMCLI_TIMEOUT_MS`, exit 124), Windows에서는 모든 em-cli 호출을 상속된 콘솔 대신 파일로
  리디렉션한 stdio로 실행합니다. 상속된 콘솔 때문에 `list-vm`이 러너의 30분 상한까지 멈춰
  있었습니다. 실행 경로에서 `list-vm`이 실패하면 "VM 없음"이 아니라 실패로 처리합니다.
- 설치 스크립트가 더 이상 `sdk.info`에 `# Tizen SDK Configuration` 주석 헤더를 쓰지 않습니다. 이
  헤더가 Tizen CLI의 속성 파서를 망가뜨려 `tizen package -t rpk`가 실패했습니다. 헤더나 UTF-8 BOM이
  있는 기존 설치는 빌드 전과 `sdk-install` 재실행 시 `repairSdkInfo()`가 복구합니다.
- 가드 규칙 9는 디버거 포트 포워딩만 거부합니다. 일반 `sdb forward`, `--list`, `--remove`는 다시
  허용됩니다.
- `device-manager-cli.js stop`(`--action stop`)이 "Invalid timeout: stop"으로 실패하지 않고 정상
  동작합니다.
- `install-rootstrap`이 타임스탬프 형식뿐 아니라 SDK 저장소의 rootstrap 정의 이름(`*.core.xml`)도
  받아들입니다.
- `update-package`가 `.package-update-result` 마커를 기록하므로, Phase 1 재실행 시 항상 런처
  envelope을 반환하는 대신 실제 결과를 보고합니다.
- `resolveSdkDataPath()`가 설정된 디렉터리를 사용하기 전에 SDK인지 확인합니다. 이전에는 SDK가 없는
  머신에서 존재하지 않는 `~/tizen-sdk-data`로 결정되고 성공을 보고했습니다. 이제 오래된 설정은
  PATH의 `sdb`를 통해 복구합니다.

### 변경

- 인증서 모듈이 `sdb` 바이너리 위치 대신 `~/.tizen.sdk.path.config`에서 SDK 루트를 결정하므로,
  기본이 아닌 드라이브나 디렉터리에 설치된 SDK에서도 동작합니다.
- `tizen-screenshot`이 공통 "항상 envelope 표시" 규칙을 따르며, base64 이미지는 자리표시자로
  대체합니다.

## [1.1.1] — 2026-09-09

### 변경

- `Samsung/tizen-agent-skills`에서의 첫 공개 릴리스입니다. 내부 미러 URL, 호스트 이름, 개인 경로를
  코드, 문서, 픽스처에서 제거했으며, 비공개 SDK 미러는 이제 `--repo-url`로 명시적으로 전달합니다.
- CI / 릴리스 워크플로, 이슈 템플릿, Claude Code 마켓플레이스 매니페스트를 저장소 루트로
  옮겼습니다(여기서는 `_repo-root/` 아래에 준비). 릴리스 태그에는 `tizen-sdk-skills-` 접두사를
  붙입니다.

### 추가

- 번들된 `tizen-dlog-analyzer` 바이너리를 포함한 서드파티 저작자 표시를 담은 `NOTICE`를
  추가했습니다(`common/tools/tizen-dlog-analyzer/NOTICE.md` 참고).
- 소스 파일에 SPDX 라이선스 헤더를 추가했습니다.

## [1.1.0]

### 추가

- 동일한 `common/` 설정 구현을 공유하는 Codex CLI 및 Gemini CLI 하네스를 추가했습니다.
- `tizen-sdk-install-custom-repo` — 사용자가 지정한 패키지 저장소 URL에서 SDK를 설치합니다(다운로드
  전에 `pkg_list_{OS}-{64,32}`로 검증).
- 미리 빌드된 분석기 바이너리(Linux / Windows) 기반의 `tizen-dlog-analyzer` 스킬과 에이전트를
  추가했습니다.
- `tizen-playwright-test`, `tizen-remote-device`, `tizen-screenshot`, `tizen-sdb-helper` 스킬을
  추가했습니다.
- 모든 에이전트의 최종 메시지에 Standard JSON Envelope을 필수로 포함합니다.

### 변경

- `tizen-ai-plugins` 모노레포 안의 `tizen-sdk-agents`에서 `tizen-sdk-skills`로 이름을 바꿨습니다.
  플러그인 id, 캐시 경로, tizen-cli 명령, 환경 변수 이름이 모두 바뀌었습니다 — `README.md`의
  마이그레이션 표를 참고하세요.

## [1.0.0]

- VS Code 확장(`vscode/CHANGELOG.md`)과 Claude Code / Cline / tizen-cli 하네스의 첫 릴리스입니다.

[Unreleased]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.14.0...HEAD
[1.17.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.13.0...tizen-agent-skills-v1.14.0
[1.16.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.12.0...tizen-agent-skills-v1.13.0
[1.15.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.11.0...tizen-agent-skills-v1.12.0
[1.14.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.10.0...tizen-agent-skills-v1.11.0
[1.13.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.9.0...tizen-agent-skills-v1.10.0
[1.12.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.8.0...tizen-agent-skills-v1.9.0
[1.11.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.7.0...tizen-agent-skills-v1.8.0
[1.10.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.6.0...tizen-agent-skills-v1.7.0
[1.9.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.5.0...tizen-agent-skills-v1.6.0
[1.8.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.4.0...tizen-agent-skills-v1.5.0
[1.7.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.3.1...tizen-agent-skills-v1.4.0
[1.6.1]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.3.0...tizen-agent-skills-v1.3.1
[1.6.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.2.0...tizen-agent-skills-v1.3.0
[1.5.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.1.2...tizen-agent-skills-v1.2.0
[1.4.5]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.1.1...tizen-agent-skills-v1.1.2
[1.4.4]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.1.0...tizen-agent-skills-v1.1.1
[1.4.3]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-agent-skills-v1.0.0...tizen-agent-skills-v1.1.0
[1.4.2]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-sdk-skills-v1.4.1...tizen-sdk-skills-v1.4.2
[1.4.1]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-sdk-skills-v1.4.0...tizen-sdk-skills-v1.4.1
[1.4.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-sdk-skills-v1.3.1...tizen-sdk-skills-v1.4.0
[1.3.1]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-sdk-skills-v1.3.0...tizen-sdk-skills-v1.3.1
[1.3.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-sdk-skills-v1.2.0...tizen-sdk-skills-v1.3.0
[1.2.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-sdk-skills-v1.1.2...tizen-sdk-skills-v1.2.0
[1.1.2]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-sdk-skills-v1.1.1...tizen-sdk-skills-v1.1.2
[1.1.1]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-sdk-skills-v1.1.0...tizen-sdk-skills-v1.1.1
[1.1.0]: https://github.com/Samsung/tizen-agent-skills/compare/tizen-sdk-skills-v1.0.0...tizen-sdk-skills-v1.1.0
[1.0.0]: https://github.com/Samsung/tizen-agent-skills/releases/tag/tizen-sdk-skills-v1.0.0
