# Tizen 앱 개발 환경 소개

[English](DEVELOPMENT_ENVIRONMENTS.en.md) | 한국어

**버전:** 1.0.0  
**작성자:** Samsung Electronics  
**게시일:** 2026-12-17  
**라이선스:** Apache License 2.0 ([LICENSE](../LICENSE))

---

## 요약

tizen-sdk-skills가 지원하는 앱 개발 환경이 5개에서 6개로 늘었습니다. 기존 DotNET, Web, Native,
TV, GBS에 **DALi 데스크톱**이 추가되었습니다.

여섯 환경 모두 AI 코딩 도우미에게 자연어로 요청하면 해당 스킬이 SDK 도구를 대신 실행합니다.
DALi 데스크톱만 에뮬레이터 없이 내 PC의 데스크톱 창에서 앱을 실행합니다.

## 한눈에 비교

| 개발 환경 | 구성 | 결과물 | 실행 위치 | 디버깅 |
| --- | --- | --- | --- | --- |
| DotNET 앱 | .NET SDK 설치, Tizen 워크로드 설치, 닷넷 템플릿 | .tpk | 에뮬레이터, 기기 | netcoredbg |
| Web 앱 | 웹 템플릿 | .wgt | 에뮬레이터, 기기 | RWI/CDP (Chrome DevTools) |
| Native 앱 | 툴체인, rootstrap, 템플릿 앱 | .tpk | 에뮬레이터, 기기 | GDB |
| TV 앱 | TV SDK 설치, TV 웹앱 템플릿 | .wgt | TV 에뮬레이터, TV | RWI/CDP |
| GBS (Platform) | GBS 환경 설정, 앱에 필요한 패키지 설치 | .rpm | 에뮬레이터, 기기 | — |
| **DALi 데스크톱 (신규)** | 최신 DALi 소스 설치·빌드, 필요 라이브러리, DALi 앱 템플릿(단위 테스트 포함 `counter`) | 데스크톱 실행 파일 | 내 PC의 데스크톱 창 | lldb, VS Code, CTest |

## 환경별 소개

### DotNET 앱

C#으로 Tizen 앱을 만듭니다. .NET SDK와 Tizen 워크로드를 설치하고(`tizen-dotnet-setup`), 닷넷
템플릿으로 프로젝트를 만듭니다. 에뮬레이터나 기기에서 netcoredbg로 디버깅합니다(`tizen-dotnet-debug`).

### Web 앱

HTML·JavaScript로 Tizen 웹앱(.wgt)을 만듭니다. 웹 템플릿으로 시작하고, 에뮬레이터에서 Chrome
DevTools(RWI/CDP)로 디버깅합니다(`tizen-webapp-debug`). Playwright 테스트도 실행할 수 있습니다.

### Native 앱

C/C++로 Tizen 네이티브 앱(.tpk)을 만듭니다. SDK의 툴체인과 rootstrap으로 빌드하고, 템플릿 앱에서
시작합니다. 에뮬레이터나 기기에서 GDB로 원격 디버깅합니다(`tizen-gdb-debug`).

### TV 앱

Samsung TV용 웹앱을 만듭니다. TV SDK 확장을 설치하고(`tizen-tv-sdk-install`), TV 웹앱 템플릿과
TV 에뮬레이터를 씁니다. 실제 TV에 설치하려면 서명 프로필과 네트워크 연결이 필요합니다.

### GBS (Platform)

Tizen 플랫폼 패키지를 GBS(Git Build System)로 빌드합니다. GBS 환경을 설정하고 앱에 필요한 패키지를
받아 RPM 패키지(.rpm)를 만듭니다. 만든 RPM은 에뮬레이터나 기기에 설치해 바로 실행합니다
(`tizen-install-app --run`).

### DALi 데스크톱 (신규)

DALi3 C++ 앱을 에뮬레이터 없이 내 PC에서 개발합니다(`tizen-dali-desktop`). dalihub의 최신 DALi
소스(`dali-core`, `dali-adaptor`, `dali-ui`)와 필요 라이브러리를 받아 빌드하고, 앱을 데스크톱
창으로 실행합니다. 자세한 내용은 다음 절에 있습니다.

## DALi 데스크톱 개발 환경

### 구성

`setup` 한 번으로 빌드 도구, DALi 소스, 빌드된 DALi 라이브러리까지 준비됩니다. 모두
`~/dali-workspace` 아래에 들어갑니다.

| 구분 | 내용 |
| --- | --- |
| 빌드 의존성 | macOS: Homebrew 패키지 + vcpkg 패키지 21개. Ubuntu: apt 패키지. Windows: winget으로 Visual Studio 2022 Build Tools(C++), CMake, Ninja, Git |
| DALi 소스 | dalihub의 `dali-core`, `dali-adaptor`, `dali-ui`. 기본은 함께 빌드되는 것을 확인한 커밋, `--latest`를 주면 각 브랜치의 최신 커밋 |
| 빌드 결과 | DALi3를 Debug로 빌드해 `~/dali-workspace/dali-env`에 설치. 앱은 여기의 헤더와 라이브러리를 씀 |

### 개발 흐름

1. `check`: 빌드 도구와 `dali-env` 상태 확인
2. `setup`: 빌드 도구 설치, DALi 소스 받기, DALi3 빌드 (처음 한 번)
3. `create`: DALi C++ 앱 템플릿 생성. `--template counter`를 주면 DALi 없는 로직 헤더와 그 단위
   테스트가 함께 생김
4. `test`: 앱과 테스트를 빌드해 CTest로 실행. 창 없이 로직만 검사
   ([단위 테스트](dali-desktop/dali-desktop-guide.md#45-단위-테스트))
5. `run`: 앱 빌드 후 데스크톱 창으로 실행
6. `debug`: lldb로 중단점 디버깅, VS Code(CodeLLDB) 설정 생성

### 장점

가장 큰 장점은 수정·실행 반복이 약 5초로 짧아진다는 점입니다. 에뮬레이터 환경에서는 매번 패키지
빌드, 서명, 설치, 실행을 거쳐야 합니다.

| 장점 | 내용 |
| --- | --- |
| 빠른 수정·실행 | 코드를 고치고 `run`하면 빌드부터 창 표시까지 5.2초. 패키징, 서명, 설치, 에뮬레이터 부팅이 없음 |
| 최신 DALi3 | dalihub의 최신 DALi3(`dali-ui` 포함)를 그대로 빌드. SDK의 Tizen 10.0 에뮬레이터는 DALi 2.4.46이라 DALi3 앱이 돌지 않음 |
| DALi 내부까지 디버깅 | 앱과 DALi 라이브러리를 모두 Debug로 빌드해, 중단점에서 `dali-core`, `dali-ui` 소스 줄까지 따라감. 중단점까지 8.3초 |
| 창 없는 단위 테스트 | 로직을 DALi 없는 헤더에 두고 `test`로 검사. 실패하면 실패한 검사마다 `파일:줄`을 돌려줌 |
| 에뮬레이터가 안 되는 PC | Tizen x86_64 에뮬레이터가 안 도는 Apple Silicon Mac에서도 DALi 앱 개발 가능 |
| 세 가지 사용 방식 | 같은 기능을 자연어 요청(Claude Code 등), `tizen-sdk` CLI, VS Code 커맨드 팔레트에서 사용 |

시간은 Apple Silicon Mac에서 잰 값입니다. 처음 `setup`은 약 35–45분 걸리지만 한 번만 하면 됩니다.

### 지원 호스트와 현재 한계

세 호스트 모두 검증했고, lldb와 VS Code 디버깅도 모두 됩니다.

| 호스트 | 상태 | 디버깅 |
| --- | --- | --- |
| macOS (Apple Silicon) | 검증됨 | lldb, VS Code |
| Ubuntu | 검증됨 | lldb, VS Code |
| Windows | 검증됨 | lldb (LLVM 설치 필요), VS Code |

- 데스크톱에서 빌드한 앱은 Tizen에서 실행되지 않습니다. 기기나 에뮬레이터용 DALi 앱은 Platform
  프로젝트(`dali-demo` 샘플)로 만들어 GBS로 빌드합니다(`create-project --type platform` →
  `build-project` → `install-app --run`, [GBS 빌드](platform-gbs-build.md)). Native(SDK) 앱으로
  빌드하면 Tizen 11에서는 `dali_application.h`를 찾지 못하거나 `Dali::Application::New` 심볼이 없다는
  오류가 납니다.
- C# NUI 앱은 다루지 않습니다.
- 처음 `setup`에 약 35–45분, 디스크 약 6 GB가 필요합니다(macOS 측정값).
- Ubuntu에서는 root이거나 비밀번호 없이 sudo를 쓸 수 있으면 runner가 apt 패키지를 직접 설치합니다.
  그렇지 않으면 안내하는 `sudo apt-get install` 명령을 사용자가 직접 실행합니다.

## 어떤 환경을 쓸까

| 하고 싶은 일 | 환경 |
| --- | --- |
| C#으로 Tizen 앱 개발 | DotNET 앱 |
| HTML·JavaScript로 앱 개발 | Web 앱 |
| C/C++로 스토어 배포용 앱 개발 | Native 앱 |
| Samsung TV용 앱 개발 | TV 앱 |
| 플랫폼 패키지(RPM) 빌드 | GBS (Platform) |
| DALi3 UI를 빠르게 만들고 확인, 최신 DALi3 API 시험 | DALi 데스크톱 |
| 에뮬레이터가 안 도는 PC(Apple Silicon Mac 등)에서 DALi 개발 | DALi 데스크톱 |

DALi 앱은 데스크톱에서 빠르게 만들고, 기기에 올릴 때는 Platform 프로젝트(`dali-demo`)로 GBS 빌드해
`.rpm`을 만드는 조합이 기본입니다. `counter` 템플릿의 `src/counter_model.h`처럼 DALi 없는 로직은 그대로
가져갈 수 있습니다. UI 코드는 데스크톱의 `dali-ui`가 아니라 `dali-demo`가 쓰는 `dali2-toolkit`에 맞춰야
할 수 있습니다.

## 시작하기

AI 호스트(Claude Code, Cline, Codex CLI, Gemini CLI, VS Code)에 tizen-sdk-skills를 설치한 뒤
자연어로 요청합니다. DALi 데스크톱을 빼면 모두 "타이젠 SDK 설치해줘"가 첫 단계입니다.

| 환경 | 요청 예시 |
| --- | --- |
| DotNET 앱 | "닷넷 개발 환경 설정해줘", "이 NUI 앱 디버깅해줘" |
| Web 앱 | "HelloTizen 웹앱 만들어서 에뮬레이터에 설치해줘" |
| Native 앱 | "네이티브 앱 만들어줘", "이 앱 GDB로 디버깅해줘" |
| TV 앱 | "TV SDK 설치해줘", "TV 에뮬레이터 만들어줘" |
| GBS (Platform) | "Platform 프로젝트 만들어서 빌드해줘" |
| DALi 데스크톱 | "DALi 개발 환경 만들어줘", "DALi 앱 만들어서 실행해줘", "단위 테스트 있는 DALi 앱 만들고 테스트 돌려줘" |

관련 문서:

- [tizen-sdk-skills README](../README.ko.md): 설치, 전체 명령, 문제 해결
- [Platform 앱 GBS 빌드 가이드](platform-gbs-build.md)
- [DALi 데스크톱 개발 가이드](dali-desktop/dali-desktop-guide.md)
