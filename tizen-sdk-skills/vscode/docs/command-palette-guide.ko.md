# Tizen AI 커맨드 팔레트 가이드

[English](command-palette-guide.md) | 한국어

VS Code 커맨드 팔레트의 **Tizen AI** 명령을 하나씩 설명합니다. 명령마다 하는 일, 묻는 항목, 결과를 다룹니다. 대상은 Tizen AI Extension을 쓰는 개발자입니다. 짧은 명령 목록과 설치 위치는 [확장 README](../README.md)에 있습니다.

커맨드 팔레트는 `Ctrl+Shift+P`(macOS는 `Cmd+Shift+P`)로 엽니다. `Tizen AI`를 입력하면 모든 명령이 나옵니다.

## 목차

- [명령 한눈에 보기](#명령-한눈에-보기)
- [SDK 명령의 공통 동작](#sdk-명령의-공통-동작)
- [스킬 관리 명령](#스킬-관리-명령)
- [SDK 설치 명령](#sdk-설치-명령)
- [프로젝트 명령](#프로젝트-명령)
- [디바이스·에뮬레이터 명령](#디바이스에뮬레이터-명령)
- [DALi 데스크톱 명령](#dali-데스크톱-명령)
- [Run SDK Command...](#run-sdk-command)
- [문제 해결](#문제-해결)

## 명령 한눈에 보기

| 명령 | 용도 | Tizen SDK 필요 |
|---|---|---|
| [Install / Re-sync Skills](#install--re-sync-skills) | AI 호스트용 스킬·에이전트·훅 설치 또는 복구 | 아니요 |
| [Show Skill Install Status](#show-skill-install-status) | 설치된 파일이 이 확장 버전과 맞는지 확인 | 아니요 |
| [Remove Installed Skills](#remove-installed-skills) | 이 확장이 설치한 것 제거 | 아니요 |
| [Show Skill Install Log](#show-skill-install-log) | 설치·검증 로그 보기 | 아니요 |
| [Install SDK](#install-sdk) | Tizen SDK 설치 | 아니요 |
| [Install TV SDK](#install-tv-sdk) | Samsung TV SDK 확장 추가 | 예 |
| [Create Project](#create-project) | SDK 템플릿으로 새 앱 생성 | 예 |
| [List Templates](#list-templates) | 설치된 프로젝트 템플릿 보기 | 예 |
| [Build Project](#build-project) | 프로젝트 빌드와 패키징 | 예 |
| [Install App](#install-app) | 디바이스·에뮬레이터에 패키지 설치 | 예 |
| [List Devices](#list-devices) | `sdb`가 보는 디바이스·에뮬레이터 목록 | 예 |
| [Launch Emulator](#launch-emulator) | 기존 에뮬레이터 VM 실행 | 예 |
| [DALi Desktop: Check Environment](#dali-desktop-check-environment) | 이 PC에 DALi가 빌드돼 있는지 확인 | 아니요 |
| [DALi Desktop: Set Up](#dali-desktop-set-up) | 이 PC에 DALi3 라이브러리 빌드 | 아니요 |
| [DALi Desktop: Create App](#dali-desktop-create-app) | 데스크톱용 DALi C++ 앱 생성 | 아니요 |
| [DALi Desktop: Run App](#dali-desktop-run-app) | DALi 앱을 빌드하고 창 띄우기 | 아니요 |
| [DALi Desktop: Run Tests](#dali-desktop-run-tests) | DALi 앱을 빌드하고 단위 테스트 실행 | 아니요 |
| [DALi Desktop: Run UI Tests](#dali-desktop-run-ui-tests) | DALi 앱 창에서 UI 테스트 스크립트 실행 | 아니요 |
| [DALi Desktop: Package as RPM](#dali-desktop-package-as-rpm) | DALi 앱을 GBS로 Tizen RPM으로 빌드 | 아니요 |
| [DALi Desktop: Debug App](#dali-desktop-debug-app) | 열린 DALi 앱을 CodeLLDB로 디버깅 | 아니요 |
| [Run SDK Command...](#run-sdk-command) | `tizen-sdk` 명령 아무거나 실행 | 명령에 따라 다름 |

스킬 관리 명령 네 개는 액티비티 바의 **Tizen AI** 뷰에도 있습니다.

처음 쓸 때는 보통 이 순서로 실행합니다.

1. **Install SDK**
2. **Create Project**
3. **Launch Emulator** (또는 디바이스 연결)
4. **Build Project**
5. **Install App**

## SDK 명령의 공통 동작

**Install SDK**부터 아래 명령은 모두 확장에 들어 있는 `tizen-sdk` CLI를 VS Code의 Node.js로 실행합니다. Node.js나 CLI를 따로 설치할 필요가 없습니다.

### 작업 영역 신뢰

이 명령들은 작업 영역의 코드를 빌드하고 실행하므로, 신뢰한 작업 영역에서만 실행됩니다. 신뢰하지 않은 작업 영역에서는 아무것도 묻기 전에 경고를 띄우고 멈춥니다. 작업 영역을 신뢰하려면 **Workspaces: Manage Workspace Trust**를 실행합니다.

### 질문에 답하기

질문 항목은 CLI의 옵션 목록(`tizen-sdk --schema`)에서 가져옵니다. 그래서 항상 확장에 든 CLI 버전과 맞습니다.

1. **필수 옵션**을 먼저 하나씩 묻습니다.
2. 이어서 **More options**에 선택 옵션이 나옵니다. 기본값이 있으면 함께 보여 줍니다.
   - 아무것도 고르지 않고 `Enter`를 누르면 기본값으로 실행합니다.
   - 옵션을 하나 이상 체크하면, 체크한 옵션의 값을 차례로 묻습니다.
3. 옵션 종류에 따라 묻는 방식이 다릅니다.

   | 옵션 종류 | 묻는 방식 |
   |---|---|
   | 정해진 값 중 선택(예: `--build-type`) | 선택 목록. 기본값이 맨 위에 `default` 표시와 함께 나옴 |
   | 예/아니요(예: `--force`) | **Yes** 또는 **No** 선택 |
   | 파일(예: `--package`, `--zip-path`) | 파일 선택 창. `--zip-path`는 `.zip` 파일만 보여 줌 |
   | 폴더(예: `--project`, `--path`) | 폴더 선택 창 |
   | 비밀번호 | 가려진 입력 창 |
   | 그 밖의 값 | 입력 창. 기본값이 미리 채워져 있음 |

어느 질문에서든 `Esc`를 누르면 명령 전체가 취소됩니다. 마지막 질문에 답하기 전까지는 아무것도 실행되지 않습니다.

옵션 기본값과 같은 값은 CLI에 넘기지 않으므로, CLI 자체의 기본값이 적용됩니다.

### 실행 중

- `tizen-sdk <명령>` 제목의 알림에 진행 상황이 표시됩니다.
- **Cancel** 버튼을 누르면 CLI와 CLI가 시작한 스크립트, `tz` 빌드, 다운로드가 모두 멈춥니다.
- 설치 명령은 최대 1시간까지 실행될 수 있습니다. 이 제한을 바꾸려면 VS Code를 시작하기 전에 `TIZEN_TOOL_TIMEOUT` 환경 변수를 설정합니다.

### 결과

- **Tizen AI: SDK** 출력 채널에 실행한 명령줄과 전체 JSON 결과가 남습니다. 비밀번호 값은 `***`로 표시됩니다.
- 성공하면 결과 메시지와 첫 번째 경고가 알림으로 나옵니다. **Show Output**을 누르면 출력 채널이 열립니다.
- 실패하면 오류 알림에 오류 내용과, CLI가 제시한 해결 방법이 있으면 그것도 함께 나옵니다.

### 관리자 권한 단계

설치 단계 중 일부는 관리자 권한이 필요해서 설치 프로그램이 직접 실행하지 않습니다. 예:

- SDK에 필요한 Ubuntu 호스트 패키지
- 에뮬레이터 네트워크, KVM, HAXM용 패키지 설정 스크립트

이런 단계가 남으면 다음과 같이 진행합니다.

1. 결과 알림이 경고로 바뀌고 남은 단계 수를 알려 줍니다.
2. **Open in Terminal**(Linux, macOS) 또는 **Copy Admin Command**(Windows) 버튼이 나옵니다.
3. 단계가 여러 개면 목록에서 하나를 고릅니다.
4. 고른 명령을 넘겨받습니다.
   - **Linux, macOS:** **Tizen SDK setup**이라는 새 터미널에 명령이 입력되지만 실행되지는 않습니다. 명령을 확인한 뒤 `Enter`를 누르고 비밀번호를 입력합니다.
   - **Windows:** 명령이 클립보드에 복사됩니다. **관리자 권한으로 실행**한 PowerShell에 붙여 넣습니다.
5. 남은 단계가 없어지거나 알림을 닫을 때까지 남은 단계를 다시 보여 줍니다.

## 스킬 관리 명령

AI 호스트(Claude Code, Cline, Codex CLI)용으로 확장이 설치하는 파일을 관리합니다. Tizen SDK가 없어도 됩니다.

### Install / Re-sync Skills

**Tizen AI: Install / Re-sync Skills**는 확장에 든 스킬, 에이전트, 훅을 대상 AI 호스트마다 복사합니다.

- **언제 쓰나요:**
  - 새 AI 호스트를 설치한 뒤
  - `tizenAiExtension.targets` 또는 `tizenAiExtension.installHooks` 설정을 바꾼 뒤
  - **Show Skill Install Status**가 빠지거나 바뀐 파일을 보고할 때
- **참고:** 확장은 처음 설치할 때, 업데이트할 때마다, 파일이 없어졌을 때 이미 자동으로 동기화합니다. 직접 실행할 일은 많지 않습니다.
- **하는 일:**
  - 이 버전의 플러그인 캐시를 그대로 복사하고, 다른 버전의 캐시 폴더는 지웁니다.
  - 스킬과 에이전트를 각 호스트의 폴더에 복사합니다.
  - 훅 항목을 호스트 설정에 병합합니다. 직접 추가한 훅은 그대로 둡니다.
- **결과:** 끝나면 알림이 뜨고, 자세한 내용은 설치 로그에 남습니다.
- **여러 번 실행해도 됩니다:** 다시 실행해도 결과가 같습니다.
- **직접 고친 내용은 사라집니다:** 동기화할 때마다 확장의 파일로 덮어쓰므로, `tizen-*` 스킬을 직접 고친 내용은 지워집니다. 직접 바꾼 내용은 이름이 다른 별도 스킬로 두세요.

### Show Skill Install Status

**Tizen AI: Show Skill Install Status**는 설치된 파일을 이 확장 버전에 든 파일과 비교합니다. 아무것도 바꾸지 않습니다.

설치 로그가 열리고 다음 내용이 나옵니다.

- 확장 버전과 호스트별로 기록된 설치 버전
- 호스트별 캐시·스킬·에이전트·훅 검사(각 훅이 호스트 설정에 등록됐는지 포함)
- 요약 줄: `Total`, `Passed`, `Failed`

실패 항목이 있으면 **Install / Re-sync Skills**를 실행합니다.

### Remove Installed Skills

**Tizen AI: Remove Installed Skills**는 이 확장이 설치한 것을 지웁니다. 먼저 확인 창이 뜨고, **Remove**를 눌러야 진행합니다.

- **지우는 것:**
  - 플러그인 캐시와 훅 폴더
  - 호스트 설정 파일에 넣은 이 확장의 항목
  - 설치 매니페스트에 기록된 스킬과 에이전트
- **남기는 것:**
  - 직접 만든 스킬과 에이전트
  - `setup.sh`나 `setup.ps1`로 설치한 스킬과 에이전트. 매니페스트에 없으므로 같은 스크립트로 지우거나 직접 지웁니다.

설치나 제거는 한 번에 VS Code 창 하나만 할 수 있습니다. 다른 창이 작업 중이면 그렇게 알려 주니, 그 창이 끝난 뒤 다시 실행합니다.

### Show Skill Install Log

**Tizen AI: Show Skill Install Log**는 설치·상태 확인·제거 로그가 담긴 출력 채널을 엽니다. 동기화가 실패한 이유를 보거나, 확장이 자동으로 병합하지 못한 훅 설정을 복사할 때 씁니다.

## SDK 설치 명령

### Install SDK

**Tizen AI: Install SDK**는 `sdk-install`을 실행해 Tizen SDK를 설치합니다. 10~15분 걸립니다.

- **묻는 것:** 필수 항목은 없습니다. **More options**에서 고를 수 있는 옵션:

  | 옵션 | 기본값 | 의미 |
  |---|---|---|
  | `--tizen-version` | 저장소의 최신 버전 | 설치할 플랫폼 버전, `X.Y`(예: `10.0`) |
  | `--path` | `~/.tizen.sdk.path.config`의 경로, 없으면 `~/tizen-sdk` | SDK 설치 폴더 |
  | `--force` | No | 이미 설치돼 있어도 다시 설치 |
  | `--repo-url` | 시간대에 맞는 CDN 미러 | 사용자 지정 패키지 저장소 URL |
  | `--download-jobs` | `4` | 동시 다운로드 수, 1~8 |
  | `--label` | `tizen` | 설치 레이블 |

- **Ubuntu:** 관리자 권한이 필요한 호스트 패키지가 보고될 수 있습니다. [관리자 권한 단계](#관리자-권한-단계)를 보세요.
- **이미 설치된 경우:** 설치된 내용을 알려 주고 아무것도 바꾸지 않습니다. 다시 설치하려면 `--force`를 씁니다.

### Install TV SDK

**Tizen AI: Install TV SDK**는 설치된 Tizen SDK 위에 Samsung TV SDK 확장(`TV-SAMSUNG-Public`)을 추가합니다. Tizen SDK를 먼저 설치해야 합니다.

먼저 어디서 설치할지 고릅니다.

| 선택 | 실행 명령 | 이럴 때 |
|---|---|---|
| **From the Tizen package repository**(기본) | `tv-sdk-install` | 온라인일 때. 패키지를 내려받습니다. |
| **From a local ZIP file...** | `tv-sdk-install-from-zip` | 오프라인이고, 모든 패키지가 든 TV SDK ZIP이 있을 때 |

**From the Tizen package repository**는 필수 항목이 없습니다. **More options**:

- `--force`: TV SDK가 이미 설치돼 있어도 다시 설치
- `--download-jobs`: 동시 다운로드 수, 1~8, 기본값 `4`

**From a local ZIP file...**는 `.zip` 파일만 보여 주는 파일 선택 창으로 ZIP을 묻습니다. **More options**:

- `--tv-version`: ZIP의 TV 플랫폼 버전(예: `9.0`). 설치 프로그램은 안쪽 ZIP 이름에서 버전을 읽습니다. 이름의 버전이 이 값과 다르면 멈추고, 이름에 버전이 없으면 이 값이 꼭 필요합니다.
- `--force`: 다시 설치

설치한 뒤 TV 에뮬레이터는 **Run SDK Command...** → `create-emulator`에서 `--profile tv`로 만들고, TV 앱은 **Create Project**에서 type `tv`로 만듭니다.

## 프로젝트 명령

### Create Project

**Tizen AI: Create Project**는 `create-project`를 실행해 설치된 SDK의 템플릿으로 앱을 만듭니다.

다음 순서로 묻습니다.

1. **`--type`**: `native`, `dotnet`, `webapp`, `rpk`, `tv`, `platform` 중 하나
2. **`--platform-version`**: 템플릿이 플랫폼마다 다르므로 템플릿보다 먼저 묻습니다.
   - 설치된 플랫폼을 최신순으로 보여 주고, 가장 최신 버전에 권장 표시를 합니다.
   - **Other version...**을 고르면 목록에 없는 설치된 `X.Y` 버전을 직접 입력할 수 있습니다(예: Tizen Studio가 설치한 플랫폼).
   - SDK에 기록된 플랫폼 설치가 없으면 **Newest installed platform**이 나오고, CLI가 SDK에서 찾은 최신 플랫폼을 씁니다.
3. **`--template`**: 고른 타입과 버전에 대해 `list-templates`가 돌려준 템플릿 목록
4. **`--parent-path`**: 앱 폴더를 만들 상위 폴더
5. **`--name`**: 앱 폴더 이름
   - ASCII 영문자나 숫자가 10개 이상이어야 합니다. Tizen이 여기서 10자 패키지 ID를 만들기 때문입니다. 예: `MyTizenWebApp`.
   - 이름이 너무 짧거나 경로이면 입력 중에 바로 알려 줍니다.

**More options**:

- `--force`: 대상 폴더가 이미 있고 비어 있거나 Tizen 프로젝트이면 교체
- `--open`: 만든 뒤 VS Code에서 프로젝트 열기

**결과:** 알림에 **Open Project** 버튼이 나옵니다. 생성된 `.code-workspace` 파일을 새 창으로 열고, 그 파일이 없으면 프로젝트 폴더를 엽니다.

### List Templates

**Tizen AI: List Templates**는 `list-templates`를 실행하고 결과가 담긴 출력 채널을 엽니다.

**More options**:

- `--type`: 한 가지 프로젝트 타입만 보기. 없으면 모든 타입을 보여 줍니다.
- `--platform-version`: 템플릿을 읽을 설치된 플랫폼, `X.Y`. 기본값은 설치된 최신 플랫폼입니다.

프로젝트를 만들기 전에 어떤 템플릿이 있는지 보거나, AI 에이전트에게 줄 템플릿 이름을 찾을 때 씁니다.

### Build Project

**Tizen AI: Build Project**는 `build-project`를 실행해 Native, .NET, Web, RPK, Platform 프로젝트를 빌드하고 패키징합니다.

1. **프로젝트 폴더:**
   - 작업 영역 폴더가 하나면 그 폴더를 씁니다.
   - 여러 개면 하나를 고릅니다.
   - 없으면 폴더 선택 창이 열립니다.
2. **More options**:

   | 옵션 | 기본값 | 의미 |
   |---|---|---|
   | `--build-type` | `Debug` | `Debug`, `Release`, `Test` |
   | `--sign-profile` | 활성 프로필 | 서명 프로필 이름. 활성 프로필이 없으면 대부분의 프로젝트 타입은 SDK에 든 개발자 인증서를 쓰며, 에뮬레이터는 이를 허용합니다 |
   | `--arch` | 프로젝트 설정 | `armv7l`, `aarch64`, `i586`, `x86_64`(Native, Platform 프로젝트) |
   | `--clean` | No | 이전 빌드 결과를 지우고 전부 다시 빌드 |

- **결과:** 패키지 경로(`.tpk`, `.wgt`, `.rpk`, `.rpm`)가 출력 채널의 `result.artifacts`에 나옵니다. 이 파일을 **Install App**에 씁니다.
- **서명:** 실제 디바이스나 단독 RPK 프로젝트에는 직접 만든 서명 프로필이 필요합니다. **Run SDK Command...** → `certificate-manager`로 만들거나 고릅니다.

### Install App

**Tizen AI: Install App**는 `install-app`을 실행해 연결된 디바이스나 에뮬레이터에 `.tpk`, `.wgt`, `.rpk`, `.rpm` 패키지를 설치합니다.

- **묻는 것:** 파일 선택 창으로 **`--package`**를 묻습니다. **Build Project**가 만든 패키지를 고릅니다.
- **More options:**

  | 옵션 | 기본값 | 의미 |
  |---|---|---|
  | `--serial` | 연결된 디바이스가 하나면 그것 | 디바이스 시리얼(**List Devices**에서 확인). 디바이스가 여러 개 연결되면 필요 |
  | `--run` | No | 설치 후 앱 실행. `.rpk`에는 쓸 수 없음(리소스 패키지는 실행되지 않음) |
  | `--reset-rds` | No | 이 패키지 프로젝트의 호스트 쪽 RDS 상태를 지우고 설치 없이 끝냄. `--run`과 함께 쓸 수 없음 |

- **실행 전:** **Launch Emulator**로 에뮬레이터를 켜거나 디바이스를 연결해 둡니다.

## 디바이스·에뮬레이터 명령

### List Devices

**Tizen AI: List Devices**는 `device-manager --action list`를 실행하고 출력 채널을 엽니다. `sdb`가 보는 모든 디바이스와 에뮬레이터를 시리얼, 상태, 종류와 함께 보여 줍니다.

아무것도 묻지 않습니다. **Install App** 같은 명령에 `--serial`이 필요할 때 여기서 시리얼을 복사합니다.

### Launch Emulator

**Tizen AI: Launch Emulator**는 `launch-emulator`를 실행해 에뮬레이터 VM을 켜고 `sdb`에 연결될 때까지 기다립니다.

**More options**:

| 옵션 | 기본값 | 의미 |
|---|---|---|
| `--vm-name` | 목록의 첫 번째 VM | 켤 에뮬레이터 VM |
| `--timeout` | `300` | 연결을 기다릴 초, 1~540. 시간이 지나도 에뮬레이터는 계속 실행됨 |

- **콜드 부팅:** 콜드 부팅은 몇 분 걸릴 수 있습니다.
- **VM이 아직 없으면:** `--vm-name` 없이 실행하면 설치된 플랫폼 중 가장 높은 버전으로 `tizen-vm`이라는 VM을 1080으로 만들고 켭니다. 다른 크기나 플랫폼이 필요하면 **Run SDK Command...** → `create-emulator`로 먼저 만듭니다(`create`에는 `--size`가 꼭 필요합니다. 예: `1080`).
- **VM 이름 찾기:** **Run SDK Command...** → `create-emulator`에서 `--action list-vm`으로 VM 목록을 봅니다.

## DALi 데스크톱 명령

SDK, 에뮬레이터, 서명 없이 이 PC에서 DALi3 C++ 앱을 데스크톱 창으로 만들고 테스트하고 실행하며,
**Package as RPM**은 앱을 GBS로 Tizen RPM으로 빌드합니다. `tizen-sdk dali-desktop`을 실행합니다.
macOS(Apple Silicon), Ubuntu, Windows에서 검증했습니다. 단, **Run UI Tests**는 macOS(Apple Silicon)에서만
검증했고, **Package as RPM**은 Linux나 macOS의 GBS가 필요하며 Windows에서는 거부합니다. 설치 내용, 걸리는 시간, 디버깅은 [DALi 데스크톱 개발 가이드](../../docs/dali-desktop/dali-desktop-guide.md)에
자세히 있습니다.

### DALi Desktop: Check Environment

`dali-desktop --action check`를 실행하고 출력 창을 엽니다. 호스트, 작업 폴더(`~/dali-workspace`),
DALi 빌드 여부(`dali_env_ready`)를 보여 주고, `next_step`이 다음에 실행할 것을 알려 줍니다.

### DALi Desktop: Set Up

`dali-desktop --action setup`을 실행합니다. 호스트 의존성(macOS는 Homebrew와 vcpkg)을 설치하고
`dali-core`, `dali-adaptor`, `dali-ui`를 클론해 `~/dali-workspace/dali-env`에 Debug로 빌드합니다.
빠른 Mac에서 처음 실행은 35–45분(다른 PC는 30–90분)이 걸리고, 다시 실행하면 증분 빌드합니다.
취소하면 멈추고, 다시 실행하면 이어서 진행합니다.

### DALi Desktop: Create App

앱 이름(영문자로 시작, 영문자·숫자·`-`·`_`), 템플릿, 만들 폴더를 물은 뒤
`dali-desktop --action create`를 실행합니다. 앱에는 `CMakeLists.txt`, `src/main.cpp`, 디버깅용
`.vscode/launch.json`·`tasks.json`이 들어 있습니다. **Open Project**로 바로 엽니다.

| 템플릿 | 추가되는 것 |
| --- | --- |
| `basic` | 파일 하나짜리 샘플 (기본값) |
| `counter` | 로직을 `src/counter_model.h`(DALi 없음)에 둔 카운터와, **Run Tests**가 실행하는 단위 테스트 `tests/counter_model_test.cpp` |

### DALi Desktop: Run App

앱 폴더를 물은 뒤 `dali-desktop --action run`을 실행합니다. 앱을 빌드하고 1280×720 창을 띄웁니다. 팔레트는 창 크기를 묻지 않으므로, TV 에뮬레이터 해상도로 보려면 CLI에서 `tizen-sdk dali-desktop --action run --project <app> --width 1920 --height 1080`을 실행하세요.
결과에 `pid`와 앱을 종료하는 명령이 나옵니다.

### DALi Desktop: Run Tests

앱 폴더를 물은 뒤 `dali-desktop --action test`를 실행합니다. 앱과 테스트를 빌드해 CTest로 실행하며,
창은 뜨지 않습니다. 성공하면 출력 채널이 열리고 `total`과 `passed`가 나옵니다. 검사가 실패하면
오류에 실패한 테스트 이름이 나오고, **Show Output**에서 실패한 검사마다 `file:line: CHECK failed: …` 줄을 볼 수 있습니다.
`enable_testing()`과 `add_test()`가 없는 앱은 거부합니다. 예시가 필요하면 `counter` 템플릿으로 만드세요.

### DALi Desktop: Run UI Tests

앱 폴더를 물은 뒤 `dali-desktop --action uitest`를 실행합니다. UI 테스트 hook을 넣어 앱을 빌드하고,
`uitests/*.txt` 스크립트마다 앱 창에서 View를 누르고 글자를 확인합니다. 성공하면 출력 채널이 열리고
스크립트마다 단계 수가 나옵니다. 틀린 단계가 있으면 `test_failed`로 실패하며, 기대한 글자와 실제 글자,
스크린샷 경로가 나옵니다. 스크립트 작성법은 [UI 테스트 가이드](../../docs/dali-desktop/dali-desktop-uitest-guide.md)에 있습니다.

### DALi Desktop: Package as RPM

앱 폴더와 RPM 아키텍처(에뮬레이터용 `x86_64`가 기본, 기기용 `aarch64`나 `armv7l`, `i586`)를 물은 뒤
`dali-desktop --action package`를 실행합니다. 없는 `packaging/<app>.spec`을 만들고, UI 테스트 hook 없이
GBS로 RPM을 빌드합니다. GBS가 필요합니다: Ubuntu는 `gbs`, Mac은 `tizen-gbs-env` 컨테이너이며 Windows는
거부합니다. 성공하면 출력 채널이 열리고 패키지 경로 `rpm`이 나옵니다. **Install App**으로 설치하세요.

### DALi Desktop: Debug App

VS Code에 열려 있는 DALi 앱(`CMakeLists.txt`가 있는 작업 영역 폴더)을 디버깅합니다.

1. 없는 `.vscode/launch.json`("DALi: Debug")과 `tasks.json`("DALi: Build")을 만듭니다. 이미 있는
   파일은 그대로 둡니다.
2. CodeLLDB 확장을 확인합니다. 없거나 Apple Silicon에서 x64판이면(arm64 앱은 arm64판만 디버깅할
   수 있음) **Install CodeLLDB**가 맞는 판을 설치합니다. 창을 다시 불러온 뒤 Debug App을 다시
   실행합니다.
3. "DALi: Debug"를 시작합니다. 빌드 작업이 돌고 앱 창이 뜨며, `main.cpp`의 중단점에서 멈춥니다.
   그다음부터는 **F5**로 같은 구성을 시작할 수 있습니다.

DALi 앱이 열려 있지 않으면 **Open Folder**를 제안합니다.

## Run SDK Command...

**Tizen AI: Run SDK Command...**는 모든 `tizen-sdk` 명령을 설명과 함께 보여 줍니다. 하나를 고른 뒤 [SDK 명령의 공통 동작](#sdk-명령의-공통-동작)에 나온 방식으로 질문에 답합니다. 이름이나 설명 일부를 입력하면 목록이 좁혀집니다.

CLI 명령을 분야별로 나누면 다음과 같습니다.

| 분야 | 명령 |
|---|---|
| SDK 설치 | `sdk-init`, `sdk-install`, `sdk-install-custom-repo`, `validate-repo-url`, `sdk-repo-info`, `update-package`, `check-disk-space`, `check-node`, `dotnet-setup` |
| 플랫폼과 패키지 | `platform-install`, `platform-list`, `download-mobile-platform`, `download-emulator-package`, `install-rootstrap`, `tv-sdk-install`, `tv-sdk-install-from-zip` |
| 프로젝트 | `create-project`, `list-templates`, `import-wgt`, `project-delete`, `build-project` |
| 에뮬레이터 | `create-emulator`, `launch-emulator`, `emulator-manager`, `ecp` |
| 디바이스 | `device-manager`, `remote-device`, `install-app`, `sdb-helper`, `file-transfer`, `screenshot` |
| 디버깅과 테스트 | `gdb-debug`, `dotnet-debug`, `webapp-debug`, `playwright-test`, `dlog-analyzer` |
| 서명 | `certificate-manager` |
| DALi 데스크톱 | `dali-desktop` |

다음 명령은 전용 메뉴가 없어서 주로 **Run SDK Command...**로 실행합니다.

| 명령 | 하는 일 |
|---|---|
| `update-package` | 설치된 SDK 패키지를, SDK를 설치한 저장소의 최신 버전으로 업데이트. `--dry-run`은 목록만 보여 줌 |
| `platform-install` | `9.0` 같은 다른 플랫폼 버전을 기존 버전 옆에 추가 |
| `create-emulator` | 에뮬레이터 VM 생성, 목록(`--action list-vm`), 삭제. `create`에는 `--size`가 필수이고, `--profile tv`로 TV 에뮬레이터를 만듦 |
| `certificate-manager` | **Build Project**에 쓸 서명 프로필 생성·선택 |
| `screenshot` | 디바이스·에뮬레이터 화면을 PNG로 저장 |
| `dlog-analyzer` | 디바이스 로그 보기·저장·검색, 크래시 분석 |

두 명령에 대한 참고:

- **`certificate-manager`:** `--prompt-*` 옵션은 터미널에서 비밀번호를 읽으므로 여기서는 나오지 않습니다. 대신 비밀번호 옵션을 쓰면 가려진 입력 창으로 묻습니다.
- **`update-package`:** 기본 Tizen 저장소의 패키지만 업데이트합니다. TV SDK 패키지는 별도 저장소에서 오므로, TV SDK를 업데이트하려면 **Install TV SDK**를 `--force`로 실행합니다.

## 문제 해결

- **명령이 실행되지 않고 신뢰 경고가 뜹니다.** 작업 영역을 신뢰하지 않은 상태입니다. **Workspaces: Manage Workspace Trust**를 실행해 신뢰합니다.
- **"Could not read the tizen-sdk command list"가 뜹니다.** 확장에 든 CLI가 시작되지 않았습니다. **Show Skill Install Log**로 확인하고, 확장 파일이 빠졌다면 확장을 다시 설치합니다.
- **SDK 명령이 SDK를 찾지 못합니다.** **Install SDK**를 실행합니다. SDK가 다른 곳에 이미 설치돼 있으면 **Run SDK Command...** → `sdk-init`으로 그 폴더를 지정합니다.
- **Install App이 디바이스가 여러 개라고 합니다.** **List Devices**로 시리얼을 확인해 `--serial`에 넣습니다.
- **Create Project가 이름을 거부합니다.** `MyTizenWebApp`처럼 ASCII 영문자·숫자를 10개 이상 씁니다.
- **오래 걸리는 설치가 멈춘 것 같습니다.** **Tizen AI: SDK** 출력 채널을 확인합니다. **Cancel**을 누르면 설치와 설치가 시작한 다운로드가 모두 멈춥니다.
- **관리자 권한 단계가 남아 있습니다.** 알림의 **Open in Terminal** 또는 **Copy Admin Command** 버튼을 씁니다. [관리자 권한 단계](#관리자-권한-단계)를 보세요.
