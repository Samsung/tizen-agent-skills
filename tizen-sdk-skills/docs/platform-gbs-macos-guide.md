# macOS GBS 가이드

[English](platform-gbs-macos-guide.en.md) | 한국어

이 가이드는 Mac에서 GBS로 Tizen Platform 프로젝트(RPM 패키지)를 빌드하는 방법을 처음부터
따라 할 수 있게 설명합니다. `tizen-gbs-env` 스킬이 Mac에 Ubuntu 환경을 한 번 준비해 두면, 그다음부터는
`tizen-build-project`가 Linux에서와 똑같이 Platform 프로젝트를 빌드합니다. GBS 자체(`.gbs.conf`,
spec 파일, RPM 설치)는 [Platform 앱 GBS 빌드 가이드](platform-gbs-build.md)를 보세요.

## 1. Mac에서 한 단계가 더 필요한 이유

GBS(Git Build System)는 Tizen RPM 패키지를 빌드하는 도구이고, **x86_64 Ubuntu용으로만**
배포됩니다. Mac에서는 바로 실행할 수 없어서 `tizen-gbs-env`가 세 층을 준비합니다.

```mermaid
flowchart LR
  subgraph Mac["macOS"]
    B["tizen-build-project"] --> S["gbs shim"]
    subgraph VM["Colima VM tizen-gbs"]
      subgraph C["Ubuntu 24.04 x86_64 컨테이너"]
        G["gbs build"]
      end
    end
    S --> G
  end
```

| 층                       | 내용                                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------------ |
| Colima VM `tizen-gbs`    | Apple Virtualization을 쓰는 오픈소스 Linux VM 관리자 (Docker Desktop 라이선스 불필요)            |
| 이미지 `tizen-gbs-env:1` | `download.tizen.org/tools`의 `gbs`가 든 Ubuntu 24.04(x86_64). Apple Silicon에서는 Rosetta로 실행 |
| `gbs` shim               | `tizen-build-project`가 `gbs` 대신 실행하는 스크립트. 빌드마다 컨테이너를 띄움                   |

`colima`, `docker`, `gbs`를 직접 실행할 필요가 없습니다. 스킬이 모두 준비하고 빌드가 그것을 씁니다.

## 2. 시작하기 전에

| 필요한 것                              | 이유                                                                                                                    | 확인                        |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| macOS (Apple Silicon 또는 Intel)       | macOS용 스킬입니다. Linux에서는 `gbs`를 직접 설치하세요                                                                 |                             |
| [Homebrew](https://brew.sh)            | `setup`이 Colima와 Docker CLI를 Homebrew로 설치                                                                         | `brew --version`            |
| Rosetta (Apple Silicon만)              | x86_64 컨테이너 실행                                                                                                    | `check` → `"rosetta": true` |
| 디스크 여유 공간 (처음엔 10 GB면 충분) | DALi3 앱 한 번 빌드 후 측정: VM 약 1 GB, 이미지 약 0.6 GB, 빌드 루트 약 0.9 GB. VM 디스크는 쓰는 만큼 커지며 최대 80 GB |                             |
| 인터넷 연결                            | Homebrew, Ubuntu 이미지, `download.tizen.org`                                                                           |                             |
| 홈 폴더 아래의 프로젝트                | Colima는 VM과 `~`만 공유                                                                                                | 예: `~/tizen-apps/MyApp`    |

`setup`은 `sudo`를 실행하지 않습니다. Homebrew나 Rosetta가 없으면 멈추고 설치 명령을 알려 줍니다
(3.2절).

## 3. 따라 하기

### 3.1 현재 상태 확인

에이전트에게 요청합니다.

```
맥에서 GBS 환경 상태 확인해줘
```

또는 러너를 직접 실행합니다 (`<plugin>`은 플러그인의 `lib/..` 폴더입니다. 찾는 방법은
[스킬 파일](../common/skills/tizen-gbs-env/SKILL.md)에 있습니다).

```bash
node <plugin>/lib/cli/gbs-env-cli.js check
```

준비된 Mac의 결과:

```json
{
  "status": "success",
  "result": {
    "profile": "tizen-gbs",
    "image": "tizen-gbs-env:1",
    "host_arch": "arm64",
    "rosetta": true,
    "brew": true,
    "colima": true,
    "docker": true,
    "vm": "Running",
    "image_ready": true,
    "next_step": "ready: Platform builds on this Mac run gbs in the container"
  }
}
```

`result.next_step`을 보세요.

| `next_step` | 뜻                        | 할 일                         |
| ----------- | ------------------------- | ----------------------------- |
| `setup`     | 빠진 것이 있음            | 3.2절                         |
| `start …`   | 준비됐지만 VM이 멈춰 있음 | 없음. 다음 빌드가 VM을 켭니다 |
| `ready: …`  | 준비 완료                 | 3.3절                         |

### 3.2 환경 구성 (한 번만)

```
맥에 GBS 환경 구성해줘
```

```bash
node <plugin>/lib/cli/gbs-env-cli.js setup
```

`setup`은 빠진 것만 하므로 다시 실행해도 안전합니다.

| 단계 | 하는 일                                  | 시간 (Apple Silicon 측정) |
| ---- | ---------------------------------------- | ------------------------- |
| 1    | `brew install colima docker` (없을 때만) | 네트워크에 따라 다름      |
| 2    | `tizen-gbs` VM 생성·시작                 | 약 30초                   |
| 3    | `tizen-gbs-env:1` 이미지 빌드            | 약 1분 30초               |

`needs_action`으로 멈추면 `errors[0].suggested_fix.command`의 명령을 직접 실행한 뒤 `setup`을
다시 실행하세요.

| 메시지                    | 실행할 명령                                           |
| ------------------------- | ----------------------------------------------------- |
| Rosetta is not installed  | `softwareupdate --install-rosetta --agree-to-license` |
| Homebrew is not installed | [brew.sh](https://brew.sh)의 설치 명령                |

VM 크기 옵션 (`setup`이 VM을 처음 만들 때만 적용):

| 옵션             | 기본값                   |
| ---------------- | ------------------------ |
| `--cpu <n>`      | Mac 코어 수의 절반 (2~8) |
| `--memory <GiB>` | 8                        |
| `--disk <GiB>`   | 80 (쓰는 만큼 할당)      |

### 3.3 `~/.gbs.conf` 작성

GBS는 어떤 Tizen 저장소로 빌드할지 정하는 프로파일이 필요합니다. Linux와 똑같이 `~/.gbs.conf`를
작성하세요. [GBS 빌드 가이드의 예시](platform-gbs-build.md#4-gbsconf)에 Tizen 10.0 프로파일과
스냅샷 프로파일이 있습니다. 파일 안의 `~`는 Mac 홈 폴더입니다.

`buildroot`는 `~` 아래로 두세요 (기본값 `~/GBS-ROOT/`는 그렇습니다). 빌드가 끝날 때마다 RPM이
그 폴더로 복사됩니다.

### 3.4 Platform 프로젝트 만들기

홈 폴더 아래에 만듭니다.

```
~/tizen-apps에 MyApp이라는 platform dali_demo 템플릿 앱 만들어줘
```

`packaging/<이름>.spec`이 있는 git 저장소라면 어떤 Platform 프로젝트든 됩니다. 저장소가 없으면
`tizen-build-project`가 `git init`을 실행합니다.

### 3.5 빌드

```
~/tizen-apps/MyApp 빌드해줘
```

```bash
node <plugin>/lib/cli/project-manager-cli.js build --project ~/tizen-apps/MyApp
```

| 빌드                | 시간 (DALi3 앱, 스냅샷 프로파일 측정)  |
| ------------------- | -------------------------------------- |
| 빌드 루트의 첫 빌드 | 약 4분 (BuildRequires 패키지 다운로드) |
| 이후 빌드           | 약 75초                                |

진행 상황은 평소의 `gbs build` 출력과 같습니다. VM이 멈춰 있으면 먼저 켜므로 약 30초가 더 걸리고, 빌드가 끝나면 다시 끕니다. 여러 번 빌드하는 동안 켜 두려면 먼저 `start`를 실행하세요. 빌드 두 개를 동시에 돌릴 때도 먼저 `start`를 실행하세요. 그러지 않으면 먼저 끝난 빌드가 다른 빌드가 쓰는 VM을 끕니다.

### 3.6 RPM 찾기와 설치

결과 envelope에 Mac 경로의 RPM이 나옵니다. 예:

```
~/GBS-ROOT/local/repos/<profile>/x86_64/RPMS/MyApp-1.0.0-1.x86_64.rpm
```

`<profile>`은 `profile.`을 뺀 프로파일 이름입니다. 실행 중인 에뮬레이터에 설치하고 실행합니다.

```
에뮬레이터에 RPM 설치하고 실행해줘
```

[RPM 패키지 설치](platform-gbs-build.md#rpm-패키지-설치-및-실행)를 참고하세요.

## 4. 평소 사용

| 하고 싶은 일                 | 방법                                                             |
| ---------------------------- | ---------------------------------------------------------------- |
| 빌드                         | 빌드를 요청하세요. VM은 저절로 켜집니다                          |
| 빌드하지 않을 때 메모리 확보 | `gbs-env-cli.js stop` ("GBS VM 멈춰줘"). 빌드가 켰다가 끝나면 다시 끕니다 |
| 상태 확인                    | `gbs-env-cli.js check`                                           |
| 플러그인 업데이트            | Platform 빌드가 `gbs_not_found`를 내면 `setup`을 다시 실행       |
| 모두 제거                    | 7절                                                              |

### 4.1 에이전트가 `setup` 전에 물어보는 경우

`setup`은 Homebrew 패키지를 설치하고 VM을 만들기 때문에, 에이전트가 혼자 실행하지 않습니다.
환경이 준비되지 않은 Mac에서 Platform 빌드를 요청하면 빌드가 `gbs_not_found`로 끝나고, 에이전트가
`setup`을 실행할지 묻습니다. 동의하면 환경을 구성한 뒤 다시 빌드합니다.

묻지 않게 하려면 요청에 함께 적으세요. 예: "필요하면 GBS 환경 구성까지 하고 ~/tizen-apps/MyApp 빌드해줘"

### 4.2 스크립트와 CI

빌드 전에 `setup`을 별도 단계로 실행하세요. 빠진 것만 하므로 이미 준비된 Mac에서는 1초 안에
끝납니다.

```bash
set -e
node <plugin>/lib/cli/gbs-env-cli.js setup
node <plugin>/lib/cli/project-manager-cli.js build --project ~/tizen-apps/MyApp
```

두 러너 모두 JSON envelope를 출력하고, 성공하면 0, 아니면 1로 끝납니다. `setup`이
`needs_action`(Homebrew나 Rosetta 없음)으로 멈추면 1로 끝나며, 그 Mac에서 한 번 실행할 명령이
`errors[0].suggested_fix.command`에 있습니다.

## 5. 빌드가 실행되는 방식

Mac에서 `PATH`에 `gbs`가 없고 `setup`이 끝난 상태로 Platform 프로젝트를 빌드하면,
`tizen-build-project`가 `gbs` shim을 `PATH` 맨 앞에 둡니다. shim은 빌드할 때마다 새 컨테이너에서
`gbs build …`를 실행합니다.

| Mac 쪽                            | 컨테이너 쪽             | 이유                                        |
| --------------------------------- | ----------------------- | ------------------------------------------- |
| 프로젝트의 git 트리               | 같은 경로               | gbs 출력의 경로가 Mac 경로가 됨             |
| `~/.gbs.conf`                     | 같은 경로, 읽기 전용    | `HOME`이 내 홈이라 `~`가 같은 폴더를 가리킴 |
| 빌드 루트 (예: `~/GBS-ROOT`)      | 같은 경로의 Docker 볼륨 | 빌드 chroot에는 Linux 파일 시스템이 필요    |
| 빌드 후 `<buildroot>/local/repos` | 볼륨에서 다시 복사      | RPM과 로그가 Linux에서와 같은 위치에 생김   |

빌드 루트마다 볼륨(`tizen-gbs-root-<hash>`)이 따로 있어서, 빌드 루트를 나눈 프로파일은 패키지
캐시도 따로 씁니다. 컨테이너는 빌드가 끝나면 지워지고, 볼륨은 VM에 남습니다.

## 6. 문제 해결

| 증상                                                             | 원인                                                             | 해결                                                                                            |
| ---------------------------------------------------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `gbs_not_found`: "GBS is not set up on this Mac"                 | `setup`을 안 했거나 이미지가 없어짐 (플러그인 업데이트, VM 삭제) | `setup` 실행 (에이전트가 먼저 물어봄) 후 다시 빌드                                              |
| "… is outside your home folder"                                  | 프로젝트가 `~` 밖에 있음                                         | `~` 아래로 옮기기                                                                               |
| "the project is in the git repository of your home folder"       | `~` 자체가 git 저장소라 gbs가 홈 전체를 빌드하려 함              | 프로젝트 폴더에서 `git init`                                                                    |
| `setup`이 `brew-install`, `colima-start`, `image-build`에서 실패 | 네트워크, 디스크 공간, Homebrew 문제                             | `errors[0].message`의 로그(`~/.tizen-gbs-env/logs/<단계>.log`)를 보고 고친 뒤 `setup` 다시 실행 |
| gbs는 끝났는데 `Package file not found after GBS build`로 실패   | `.gbs.conf`의 `buildroot`가 `~` 밖                               | `buildroot`를 `~` 아래로                                                                        |
| `Bad exit status … (%build)`                                     | 컴파일 오류나 `BuildRequires` 누락                               | Mac의 `<buildroot>/local/repos/<profile>/x86_64/logs/fail/…/log.txt` 확인                       |
| 내 `docker` 명령이 다른 엔진으로 감                              | Colima가 `colima-tizen-gbs`를 현재 Docker context로 바꿈         | `docker context use <이름>`. 러너는 context가 필요 없음                                         |
| Mac 메모리가 부족함                                              | VM이 실행 중에 8 GiB를 잡음                                      | `stop`, 또는 더 작게 다시 만들기 (`remove` 후 `setup --memory 4`)                               |

Linux와 같은 GBS 오류(C++17, Wayland, `.gbs.conf`)는
[GBS 빌드 가이드의 트러블슈팅](platform-gbs-build.md#트러블슈팅)을 보세요.

## 7. 환경 제거

```
맥의 GBS 환경 삭제해줘
```

`remove`는 VM과 이미지, 그리고 **VM 안의 모든 빌드 루트**를 지웁니다 (이미 Mac으로 복사된 RPM은
남습니다). 먼저 확인을 받으며, 사용자가 동의한 뒤에만 에이전트가 `--confirm`으로 실행합니다.
Colima와 Docker CLI는 설치된 채로 남습니다.

```bash
brew uninstall colima docker   # 더 이상 필요 없을 때
```

## 8. 한계

- Apple Silicon에서 `x86_64`(에뮬레이터)를 검증했습니다. `armv7l`, `aarch64`도 같은 컨테이너를
  쓰지만 아직 검증하지 않았습니다.
- 환경용 `tizen-cli` 명령은 없습니다. 에이전트나 `gbs-env-cli.js`를 쓰세요.

## 9. 관련 문서

- [Platform 앱 GBS 빌드 가이드](platform-gbs-build.md)
- [스킬 레퍼런스](SKILLS_REFERENCE.md)
- [tizen-gbs-env 스킬 파일](../common/skills/tizen-gbs-env/SKILL.md)
