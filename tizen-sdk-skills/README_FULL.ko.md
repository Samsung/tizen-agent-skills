# tizen-sdk-skills

[English](README_FULL.md) | 한국어

AI 코딩 에이전트를 위한 타이젠 앱 개발 자동화 스킬셋입니다.

**Claude Code**, **Cline**, **Codex CLI**, **Gemini CLI**, **VS Code**를 지원하며,
AI 호스트 없이 쓸 수 있는 독립 실행형 **tizen-sdk** CLI도 함께 제공합니다 — SDK 설치, 프로젝트 생성,
빌드, 디바이스 관리, 앱 설치, 원격 디버깅(GDB / netcoredbg / CDP), 인증서 관리, Playwright 테스트를 자동화합니다.

처음이라면 한 장으로 요약한 [README.ko.md](README.ko.md)부터 읽어 보세요.

## 빠른 시작

### 사전 요구사항

- **Node.js 22+** 가 `PATH`에 있어야 합니다 — 모든 스킬 뒤에서 동작하는 CLI 러너가
  사용합니다 (`check-node`로 확인 가능).
- **Git** — 저장소 클론용.
- 지원 호스트 중 하나: Claude Code, Cline, Codex CLI, Gemini CLI, VS Code.
  호스트 없이 독립 실행형 `tizen-sdk` CLI만 사용할 수도 있습니다.
- Windows, Linux, macOS. 에뮬레이터는 WSL도 지원합니다 —
  [WSL 에뮬레이터 가이드](docs/wsl/WSL_EMULATOR_GUIDE.md) 참고.
- **pnpm** (독립 실행형 `tizen-sdk` CLI만 해당).

Tizen SDK 자체는 미리 설치할 필요가 **없습니다** — `tizen-sdk-install` 스킬이 설치해 줍니다.

### 설치 스크립트

로컬 체크아웃에서 플러그인을 설치하는 스크립트는 `common/setup/`에 두 가지가 있습니다.
어느 폴더에서 실행해도 되며, 아래 예시는 `tizen-sdk-skills/` 폴더 기준입니다:

| 스크립트 | 하는 일 | 예 |
|---|---|---|
| `setup-all.sh` / `setup-all.ps1` / `setup-all.bat` | 네 호스트(Claude Code, Cline, Codex CLI, Gemini CLI)를 한 번에 설치합니다. 옵션이 필요 없습니다. | `bash common/setup/setup-all.sh` |
| `setup.sh` / `setup.ps1` | 호스트 하나를 설치합니다. `--harness`가 반드시 필요합니다. | `bash common/setup/setup.sh --harness gemini` |

`setup-all`과 `common/setup/setup.sh` / `.ps1`은 둘 다 `--repo <path>`, `--skip-validation`,
`--no-restart`를 받습니다(PowerShell에서는 `-RepoPath`, `-SkipValidation`, `-NoRestart`). 호스트별
wrapper는 다르니 아래를 참고하세요. `--no-restart`는 끝에 출력되는 안내만 숨깁니다.
스크립트는 호스트를 재시작하지 않으므로, 설치 후 각 호스트를 직접 재시작하세요. `setup-all`은
한 호스트가 실패해도 나머지를 계속 설치하고, 끝에 실패한 호스트를 알려 주는 요약을 출력합니다.

아래의 호스트별 wrapper(`claude/setup/setup.sh`, `.ps1`, `.bat`, 그리고 `cline/`, `codex/`,
`gemini/`의 같은 파일)는 호스트 하나에 같은 셋업을 실행합니다. bash wrapper는 `--repo` 방식
인자를 받고, PowerShell·cmd wrapper는 `-RepoPath`, `-SkipValidation`, `-NoRestart`만 받습니다(`--repo`를
주면 그 단어 자체를 경로로 받아 실패합니다).

```bash
git clone https://github.com/Samsung/tizen-agent-skills.git
cd tizen-agent-skills/tizen-sdk-skills

# 모든 호스트
bash common/setup/setup-all.sh                # Windows: common\setup\setup-all.bat
# 호스트 하나
bash common/setup/setup.sh --harness claude   # Windows: <호스트>\setup\setup.bat (예: claude\setup\setup.bat)
```

Windows의 `.bat` 파일은 PowerShell을 `-ExecutionPolicy Bypass`로 실행합니다. `.ps1`을 직접
실행하려면 로컬 스크립트를 허용하는 실행 정책이 필요합니다.

### 클론 없이 설치 (다운로드 후 설치)

`common/setup/setup-remote.sh` / `setup-remote.ps1`은 로컬 체크아웃 없이 플러그인을
설치합니다. GitHub에서 tizen-agent-skills 소스 zip을 내려받아 압축을 푼 복사본에서 기존
설치 스크립트를 실행하고, 설치가 성공하면 내려받은 소스를 삭제합니다. 설치가 실패하거나
`--keep`을 주면 디버깅을 위해 소스를 남겨 둡니다.

```bash
# 모든 호스트 (macOS/Linux) — 다운로드한 스크립트를 바로 실행, 클론 불필요
bash <(curl -fsSL https://raw.githubusercontent.com/Samsung/tizen-agent-skills/main/tizen-sdk-skills/common/setup/setup-remote.sh)
# 호스트 하나
bash <(curl -fsSL https://raw.githubusercontent.com/Samsung/tizen-agent-skills/main/tizen-sdk-skills/common/setup/setup-remote.sh) --harness claude
```

Windows(cmd 또는 PowerShell — Windows 10+에는 `curl.exe`가 포함되어 있음)에서는
자기 완결적인 `.ps1`을 내려받아 실행 정책 우회와 함께 실행합니다:

```bat
curl -fsSL -o setup-remote.ps1 https://raw.githubusercontent.com/Samsung/tizen-agent-skills/main/tizen-sdk-skills/common/setup/setup-remote.ps1
powershell -ExecutionPolicy Bypass -File setup-remote.ps1
```

이 명령은 네 호스트를 모두 설치합니다. 호스트 하나만 설치하려면 `-Harness claude`(`cline`,
`codex`, `gemini`)를, `main` 대신 릴리스를 고정하려면 `-Ref tizen-agent-skills-v1.6.0`을
추가합니다. 내려받은 `setup-remote.ps1`은 자기 완결적입니다. 저장소의 `setup-remote.bat`은
`.ps1`을 옆에 두고 실행하는 wrapper일 뿐입니다. 옵션:

| 옵션 | 의미 |
|---|---|
| `--harness <name>` | 호스트 하나에만 설치(`claude`, `cline`, `codex`, `gemini`); 생략하면 네 호스트 모두 |
| `--ref <branch\|tag>` | 내려받을 소스 — 브랜치(`main`, 기본값) 또는 릴리스 태그(`tizen-agent-skills-v1.6.0`) |
| `--keep` | 설치가 성공한 뒤에도 내려받은 소스를 유지 |
| `--skip-validation`, `--no-restart` | 설치 스크립트에 그대로 전달 |

(PowerShell은 `-Harness`, `-Ref`, `-Keep`, `-SkipValidation`, `-NoRestart`를 사용합니다.)

### Claude Code

```bash
git clone https://github.com/Samsung/tizen-agent-skills.git
cd tizen-agent-skills/tizen-sdk-skills

# Windows
claude\setup\setup.bat
# Linux/macOS
bash claude/setup/setup.sh
```

setup 스크립트는 로컬 체크아웃에서 플러그인을 **개인(user-level) 컴포넌트**로 설치합니다:

- `~/.claude/plugins/cache/tizen-platform/tizen-sdk-skills/<version>/`에 skills, agents, lib, scripts, docs 동기화
- `~/.claude/skills/`, `~/.claude/agents/`에 개인 복사본 생성 (user-level 컴포넌트의 실제 로딩 경로)
- `settings.json`에 등록할 hooks JSON 스니펫 출력

설치 후 Claude Code 세션을 재시작하세요. 자세한 내용은
[배포·동기화 가이드](docs/deployment/PLUGIN_DEPLOYMENT_SYNC.md)를 참고하세요.

### Cline

```bash
git clone https://github.com/Samsung/tizen-agent-skills.git
cd tizen-agent-skills/tizen-sdk-skills

# Windows
cline\setup\setup.bat
# Linux/macOS
bash cline/setup/setup.sh
```

설치 후 Cline을 재시작(또는 VS Code 창 다시 로드)하세요.

### Codex CLI / Gemini CLI

`codex/setup/`, `gemini/setup/`의 wrapper를 같은 방식으로 실행한 뒤 호스트를 재시작합니다.
호스트별 설치 위치는 [HARNESS_SETUP.md](docs/deployment/HARNESS_SETUP.md)를 참고하세요.

### VS Code 확장

**Tizen AI Extension**은 스크립트를 실행하지 않고 에디터 안에서 Claude Code / Cline /
Codex CLI용 플러그인을 설치·동기화합니다.
[GitHub Releases](https://github.com/Samsung/tizen-agent-skills/releases)에서
`tizen-ai-extension-vX.Y.Z.vsix`를 내려받아 설치하세요:

```bash
code --install-extension tizen-ai-extension-vX.Y.Z.vsix
```

확장은 활성화 시 자동으로 설치를 수행하고 Claude Code 훅을 `settings.json`에 병합해 줍니다.
설정, 명령, 소스 빌드 방법은 [vscode/README.md](vscode/README.md)를 참고하세요.

### tizen-sdk 독립 실행 도구

`tizen-sdk`는 AI 호스트 없이 이 저장소의 모든 명령을 실행하는 독립 실행형 CLI 도구입니다.
Claude Code, Cline 같은 에이전트가 없어도 스킬이 사용하는 것과 같은 러너를 실행하고,
결과를 stdout에 단일 Standard JSON Envelope로 출력하므로 터미널, 셸 스크립트, CI에서
바로 사용할 수 있습니다.

```bash
cd tizen-cli
pnpm install && pnpm run build   # -> dist/tizen-sdk.js + bin/tizen-sdk.js 런처

node bin/tizen-sdk.js --doctor           # SDK 경로, 캐시, 러너 상태
node bin/tizen-sdk.js --capabilities     # 38개 명령 중 지금 사용 가능한 명령
node bin/tizen-sdk.js check-node
node bin/tizen-sdk.js build-project --project ~/tizen-apps/MyApp

pnpm add -g .                            # 선택: PATH에 `tizen-sdk` 등록
tizen-sdk --doctor
```

- `--help`는 전체 명령 목록을, `<명령> --help`는 해당 명령의 옵션을 보여줍니다.
- 빌드 전에는 런처가 빌드 명령이 담긴 `PLUGIN_NOT_BUILT` 엔벨로프를 출력합니다.
- 소스, 매니페스트, 호스트 연동 관련 상세 내용은 `tizen-cli/` 폴더에 있습니다.

**빌드 없이 설치** `common/setup/setup-tizen-sdk.sh` / `.ps1`은 릴리스 zip에서
바로 설치합니다 — 클론도, pnpm 빌드도 필요 없습니다:

```bash
# macOS/Linux
bash <(curl -fsSL https://raw.githubusercontent.com/Samsung/tizen-agent-skills/main/tizen-sdk-skills/common/setup/setup-tizen-sdk.sh)
```

```bat
:: Windows (cmd 또는 PowerShell)
curl -fsSL -o setup-tizen-sdk.ps1 https://raw.githubusercontent.com/Samsung/tizen-agent-skills/main/tizen-sdk-skills/common/setup/setup-tizen-sdk.ps1
powershell -ExecutionPolicy Bypass -File setup-tizen-sdk.ps1
```

스크립트는 최신 릴리스의 `tizen-sdk-v<version>.zip` 에셋을 찾아(`-Release <tag>`/
`--release <tag>`로 고정) 번들을 `~/.tizen-sdk-cli`에 설치하고, `tizen-sdk` 셈을
만들고, `--capabilities`로 검증한 뒤 내려받은 zip을 삭제합니다. `-TizenCli`/
`--tizen-cli`를 주면 `tizen-cli` 호스트에도 플러그인을 등록합니다. Node.js 22+만
있으면 됩니다.

[tizen-cli/README.ko.md](tizen-cli/README.ko.md#독립-실행-tizen-cli-호스트-없이),
[docs/tizen-cli/build-and-install.md](docs/tizen-cli/build-and-install.md)를 참고하세요.

### 첫 단계: Tizen SDK 설치

셋업이 끝나면 **Tizen SDK 설치부터 시작하세요**. 프로젝트 생성, 빌드, 에뮬레이터, 앱 설치,
디버깅은 모두 SDK 도구를 실행하므로 SDK가 먼저 설치되어 있어야 합니다.

```
타이젠 SDK 설치해줘
```

이 요청은 `tizen-sdk-install` 스킬이 처리합니다. 독립 실행 도구에서는
`tizen-sdk sdk-install`을 실행하세요 — 먼저 사전 확인을 하고, SDK가 없으면 실행할 설치 명령을
돌려줍니다. SDK가 이미 기본 경로(`~/tizen-sdk`)가 아닌 곳에 설치되어 있다면 대신 그 경로를
등록하세요: "타이젠 SDK 경로를 …로 설정해줘"라고 요청하거나(`tizen-sdk-init` 스킬)
`tizen-sdk sdk-init --sdk-path <경로>`를 실행합니다.

### 자연어로 사용하기

설치가 끝나면 명령어를 외울 필요 없이, AI 코딩 어시스턴트에 원하는 작업을 한국어나 영어로
그대로 말하면 됩니다. 요청에 맞는 스킬·에이전트가 알아서 Tizen SDK 도구를 실행합니다:

```
HelloTizen이라는 이름으로 타이젠 웹앱 만들어줘
이 프로젝트 빌드해서 에뮬레이터에 설치해줘
에뮬레이터 켜고 연결된 디바이스 보여줘
이 네이티브 앱 GDB로 디버깅해줘
앱이 죽었어 — dlog 분석해줘
Install the Tizen SDK
Create a web app and install it on the emulator
```

각 요청은 스킬(예: `tizen-sdk-install`, `tizen-create-project`, `tizen-build-project`,
`tizen-install-app`, `tizen-gdb-debug`, `tizen-dlog-analyzer`)로 라우팅되며, 스킬이 설치된
SDK를 찾아 `tz` / `sdb` / `em-cli` 명령을 실행하고 결과를 Standard JSON Envelope로
돌려줍니다. 엔드투엔드 예시는 [사용 사례 & 시나리오 가이드](usage/usage.md), 전체 트리거
문구 목록은 [스킬 레퍼런스](docs/SKILLS_REFERENCE.md)를 참고하세요.

### 앱이 실행되지 않거나 죽을 때

앱이 실행되지 않거나, 실행 직후 꺼지거나, 멈추거나, 이상하게 동작하면 증상을 그대로 말하세요.
`tizen-dlog-analyzer` 스킬이 디바이스 로그를 수집하고, 사용자가 문제를 재현하는 동안 앱을 다시
실행한 뒤, 크래시나 오류와 추정 원인을 보고합니다:

```
앱이 실행되자마자 꺼져요, 원인 분석해줘
org.example.myapp 에서 OK 누르면 죽어요, 로그 분석해줘
The app closes right after it starts — find out why
```

`install-app --run`이나 `launch` 요청에서 실행이 실패했거나 앱이 바로 꺼지면, 어시스턴트가
먼저 이 로그 분석을 제안합니다.

### DALi 데스크톱 개발 (에뮬레이터 없이)

`tizen-dali-desktop`은 DALi3 라이브러리(dalihub `dali-core`, `dali-adaptor`, `dali-ui`)를 내
PC에서 빌드하고, DALi C++ 앱을 만들어 데스크톱 창으로 빌드·실행합니다. Tizen SDK, 에뮬레이터,
서명이 필요 없어 수정·빌드·실행이 몇 초 만에 끝납니다. macOS(Apple Silicon), Ubuntu, Windows에서
검증했고, lldb와 VS Code 디버깅은 세 호스트 모두에서 됩니다.

```
맥에 DALi 개발 환경 만들어줘
HelloDali라는 DALi 앱 만들어서 실행해줘
Create a DALi app and run it on the desktop
```

처음 `setup`은 호스트 빌드 도구(Homebrew + vcpkg, apt 패키지, Windows는 `winget`)를 설치하고
DALi를 `~/dali-workspace/dali-env`에 빌드합니다. 설치 내용, 걸리는 시간, 디버깅은
[DALi 데스크톱 개발 가이드](docs/dali-desktop/dali-desktop-guide.md)를 참고하세요.

### 새 버전으로 업데이트

setup이 설치한 훅이 새 세션을 시작할 때 GitHub에서 새 릴리스를 확인(하루 최대 1회)하고, 새
버전이 있으면 한 줄 알림을 보여 줍니다(같은 알림은 하루 1회). 호스트 화면이 이 알림을 표시하지 않는 경우(예: Claude
Code VS Code 확장)에는 어시스턴트가 첫 답변에서 알려 주도록 요청합니다. 릴리스 공지도 받으려면
[저장소](https://github.com/Samsung/tizen-agent-skills)에서 **Watch → Custom → Releases**를
선택하거나 [릴리스 피드](https://github.com/Samsung/tizen-agent-skills/releases.atom)를
구독하세요. 릴리스별 변경 사항은 [CHANGELOG.ko.md](CHANGELOG.ko.md)에 있습니다. 회사
프록시 환경에서 알림이 전혀 오지 않으면 [문제 해결](#문제-해결--제거)의 *업데이트 알림이 오지
않음*을 참고하세요.

스크립트로 설치했다면 설치에 사용한 클론(다른 작업 브랜치가 아닌)을 pull 한 뒤 같은 setup
스크립트를 다시 실행하고 호스트를 재시작합니다:

```bash
cd tizen-agent-skills
git pull
cd tizen-sdk-skills
bash claude/setup/setup.sh        # Windows: claude\setup\setup.bat (다른 호스트는 cline/, codex/, gemini/,
                                  # 네 개 모두는 common/setup/setup-all.sh)
```

VS Code 확장은 세션 시작 확인을 설치하지 않으므로 릴리스 Watch로 알림을 받으세요. 업데이트는
[GitHub Releases](https://github.com/Samsung/tizen-agent-skills/releases)에서
새 `.vsix`를 받아 `code --install-extension`으로 기존 설치 위에 설치하세요.

## 명령어 (38개)

아래 각 명령어는 AI 호스트에서는 `tizen-<명령어>` 이름의 스킬(예: `tizen-build-project`)로,
독립 실행형 CLI에서는 `tizen-sdk <명령어>`로 노출됩니다. 정확한 대응 관계는
[스킬 ↔ 커맨드 맵핑](docs/SKILLS_COMMANDS_MAPPING.md)을 참고하세요.

| 명령어 | 도메인 | 용도 |
|--------|--------|------|
| `sdk-init` | SDK | Tizen SDK 설치 경로 구성 |
| `sdk-install` | SDK | Tizen SDK 설치 (2단계: 사전 체크 + 백그라운드 설치) |
| `sdk-install-custom-repo` | SDK | 사용자 지정 패키지 저장소 URL에서 설치 |
| `validate-repo-url` | SDK | 저장소 URL 검증 (읽기 전용) |
| `tv-sdk-install` | SDK | TV SDK 확장 설치 (TV-SAMSUNG-Public) |
| `tv-sdk-install-from-zip` | SDK | 로컬 ZIP 파일로 TV SDK 확장 설치 (오프라인, 다운로드 없음) |
| `update-package` | SDK | 설치된 Tizen SDK 패키지 업데이트 |
| `sdk-repo-info` | SDK | SDK 패키지 저장소 정보 조회 |
| `download-emulator-package` | SDK | Tizen 에뮬레이터 패키지 다운로드 및 설치 |
| `platform-install` | SDK | Tizen 플랫폼 패키지 다운로드 및 설치 |
| `platform-list` | SDK | 설치된 Tizen 플랫폼 버전 목록 (읽기 전용) |
| `download-mobile-platform` | SDK | Tizen 모바일 플랫폼 패키지 다운로드 및 설치 |
| `install-rootstrap` | SDK | 커스텀 루트스트랩 ZIP을 SDK에 설치 |
| `dotnet-setup` | SDK | .NET SDK 확인 + Tizen .NET workload 설치 |
| `dali-desktop` | SDK | 호스트에서 DALi3를 빌드하고 DALi C++ 앱을 데스크톱 창으로 생성·빌드·실행·디버깅 |
| `check-node` | Check | Node.js 설치 여부 및 PATH 확인 |
| `check-disk-space` | Check | SDK 설치 전 디스크 여유 공간 확인 |
| `create-project` | Project | Native/DotNET/WebApp/TV/Platform 프로젝트 생성 (Platform은 GBS로 .rpm 생성) |
| `project-delete` | Project | Tizen 프로젝트 디렉터리 삭제 |
| `list-templates` | Project | 사용 가능한 프로젝트 템플릿 조회 |
| `import-wgt` | Project | 기존 `.wgt` 아카이브를 SDK가 생성한 Web 프로젝트로 가져오기 |
| `build-project` | Project | 프로젝트 빌드 + 패키징 (.tpk/.wgt/.rpm) |
| `create-emulator` | Device | 커스텀 Tizen 에뮬레이터 VM 생성 |
| `launch-emulator` | Device | 기존 에뮬레이터 VM 실행 |
| `emulator-manager` | Device | em-cli 전체 기능 (생성/삭제/실행/조회/수정/리셋/캡처) |
| `device-manager` | Device | 디바이스 탐지 또는 에뮬레이터 중지 (문제 보고는 `dlog-analyzer`로) |
| `install-app` | Device | .tpk/.wgt/.rpm 설치 (및 선택적 실행) |
| `sdb-helper` | Device | 자연어 요청으로 sdb 명령 실행 |
| `ecp` | Device | 실행 중인 에뮬레이터 대상 Emulator Control Panel(ecp-cli) 요청 실행 — 플랫폼 버전별 기기 목록, 배터리 등 기기 명령 |
| `screenshot` | Device | 에뮬레이터 또는 디바이스 스크린샷 캡처 |
| `file-transfer` | Device | sdb로 파일 푸시/풀 |
| `remote-device` | Device | 원격 디바이스 스캔, 연결, 해제, 관리 |
| `gdb-debug` | Debug | Native 앱 원격 GDB 디버깅 설정 |
| `dotnet-debug` | Debug | .NET 앱 원격 netcoredbg 디버깅 설정 |
| `webapp-debug` | Debug | 웹 앱 원격 디버깅 설정 (RWI/CDP) |
| `dlog-analyzer` | Debug | 디바이스 로그 보기/저장/지우기 (`log-dump`, `log-clear`), 증상 조사 (`investigate`, `probe`, `kernel`), dlog 수집, 크래시/예외 감지, 근본 원인 제안 |
| `playwright-test` | Test | Tizen 웹 앱에 대한 Playwright 테스트 실행/스캐폴드 |
| `certificate-manager` | Certificate | Tizen 인증서 및 서명 프로필 관리 |

## 아키텍처

### 저장소 구조

```
tizen-sdk-skills/
├── _repo-root/             # tizen-agent-skills 저장소 루트용 파일 스테이징 (.claude-plugin/marketplace.json → ./tizen-sdk-skills/common, .github/, LICENSE 등 — _repo-root/UPLOAD.md 참고)
├── common/                 # 모든 하네스가 공유 (단일 소스)
│   ├── .claude-plugin/     #   Claude Code 플러그인 메타데이터 (plugin.json)
│   ├── agents/             #   30개 agent .md (러너 탐색이 .claude/.cline/.codex/.gemini 포괄)
│   ├── skills/             #   36개 SKILL.md 디렉토리 (러너 탐색이 .claude/.cline/.codex/.gemini 포괄)
│   ├── lib/                #   CommonJS 도메인 로직 — CLI 러너, core, envelope, 테스트
│   │   ├── cli/            #     CLI 진입점 (명령어별 1개, `node <파일>`로 실행)
│   │   ├── core/           #     sdk-commands.js, plugin-cache.js, certificate, device, emulator, debug, ...
│   │   ├── envelope/       #     Standard JSON Envelope (envelope.js, envelope-wrapper.js, response-formatter.js)
│   │   └── tests/          #     단위 테스트
│   ├── scripts/            #   플랫폼 .ps1/.sh 기능 스크립트, 템플릿, T-CLI.md
│   ├── hooks/              #   check-tizen-commands.sh, check-project-writes.sh, check-skill-routing.sh,
│   │                       #   hooks.json, tizen-sdk-skills-guard.md (AGENTS.md / GEMINI.md용 호스트 중립 규칙)
│   ├── setup/              #   모든 하네스가 공유하는 단일 setup 구현:
│   │   ├── setup.sh/.ps1   #     --harness <claude|cline|codex|gemini>
│   │   ├── setup-all.*     #     네 호스트를 한 번에 (.sh / .ps1 / .bat)
│   │   ├── setup-lib.*     #     미러 복사, 비교, 버전, 가드 섹션 헬퍼
│   │   └── hosts/          #     <harness>.sh/.ps1 — 경로, 에이전트 형식, 훅/지침 단계
│   ├── tools/              #   미리 빌드된 tizen-dlog-analyzer 바이너리 (linux/macos x86_64+arm64/windows)
│   └── assets/             #   공유 에셋
├── claude/setup/           # Claude Code — 2줄 wrapper: setup.sh, setup.ps1, setup.bat
├── cline/                  # Cline
│   ├── hooks/              #   PreToolUse 어댑터, tizen-sdk-skills-guard.md (한국어, Cline 전용 규칙)
│   └── setup/              #   wrapper
├── codex/setup/            # OpenAI Codex CLI — wrapper (~/.codex, ~/.agents/skills)
├── gemini/                 # Google Gemini CLI
│   ├── hooks/              #   BeforeTool 어댑터 (Gemini 훅 프로토콜 -> 공용 가드)
│   └── setup/              #   wrapper
├── tizen-cli/              # 독립 실행형 tizen-sdk CLI (canonical 소스)
│   ├── src/                #   TypeScript 셸 (flat 36 커맨드, envelope 어댑터, --schema/--doctor)
│   │   └── command-specs/  #   도메인별 선언적 스펙 (sdk, check, project, device, debug, test, certificate)
│   ├── skills/             #   CLI 구동 에이전트용 SKILL.md 33개 (31개 + 우산 라우터 + tizen-list-templates)
│   ├── esbuild.config.js   #   빌드 설정
│   ├── plugin.json         #   CLI 매니페스트 (빌드 시 commands 자동 업데이트)
│   └── package.json        #   npm/pnpm 패키지
├── vscode/                 # VS Code 확장 — 에디터에서 Claude Code / Cline / Codex CLI용 플러그인 설치·동기화
├── docs/                   # 문서 (아키텍처, 워크스루, 배포, envelope, ...)
├── usage/                  # 사용 시나리오 및 실제 사용 사례
├── tests/                  # 독립 테스트 스위트 (TC YAML, 러너, 픽스처)
└── scripts/                # 저장소 유지보수 스크립트 (rewrite-runner-snippets.js, add-spdx-headers.js)
```

### 하네스 분리 원칙

| 디렉토리 | 역할 |
|----------|------|
| **common/** | 모든 공유 로직 — agents, skills, lib (CLI 러너 + core + envelope), scripts, hooks, Claude Code 플러그인 메타데이터. 단일 소스. |
| **claude/** | Claude Code: 캐시 + `~/.claude/{skills,agents}`; PreToolUse 훅은 `settings.json` 스니펫으로. |
| **cline/** | Cline: 캐시(lib/scripts/assets) + `~/.cline/skills`; PreToolUse 어댑터는 `Documents/Cline/Hooks`, 상시 규칙은 `Documents/Cline/Rules`. |
| **codex/** | Codex CLI: `~/.codex` 아래 캐시; 스킬 → `~/.agents/skills`; 에이전트 → `~/.codex/agents/*.toml`; 가드 → `~/.codex/hooks.json`(`/hooks`로 1회 신뢰); 규칙 → `~/.codex/AGENTS.md`. |
| **gemini/** | Gemini CLI: `~/.gemini` 아래 캐시; 스킬 → `~/.agents/skills`(Codex와 공유); 에이전트 → `~/.gemini/agents/*.md`; `BeforeTool` 어댑터 + `settings.json` 스니펫; 규칙 → `~/.gemini/GEMINI.md`. |
| **tizen-cli/** | 독립 실행형 `tizen-sdk` CLI — `common/lib` + `common/scripts`를 esbuild로 단일 실행 번들로 제공. |
| **vscode/** | VS Code 확장 — `common/`을 번들해 에디터에서 `~/.claude` / `~/.cline`에 설치. |

모든 하네스는 같은 `common/`을 `~/<dot-dir>/plugins/cache/tizen-platform/tizen-sdk-skills/<version>/`으로
미러링하며, 모든 agent/skill의 러너 탐색은 네 dot-dir을 모두 알고 실행 중인 호스트의 캐시를
우선 사용합니다. 하네스 간 차이는 스킬·에이전트·훅을 어디서 로드하는지와 에이전트 파일 형식뿐이며,
의도된 동작 차이는 하나입니다 — 장시간 설치가 Claude Code에서는 백그라운드로, 백그라운드 완료
알림이 없는 Cline에서는 포그라운드로 실행됩니다. 호스트 감지, 러너 탐색 스니펫, 새 하네스 추가
절차는 [HARNESS_SETUP.md](docs/deployment/HARNESS_SETUP.md)에 정리되어 있습니다.

### Standard JSON Envelope

모든 명령어는 stdout에 단일 Standard JSON Envelope를 출력하며, 진단 메시지는 stderr로만
출력됩니다. 자세한 내용은 [Envelope 라이브러리 README](common/lib/README.md)와
[Envelope 사용 가이드](docs/envelope/ENVELOPE_USAGE_GUIDE.md)를 참고하세요.

## 문제 해결 & 제거

- **스킬이 인식되지 않음** — setup 후 호스트를 재시작했는지 확인하고 setup 스크립트를 다시
  실행하세요. setup은 멱등(idempotent)합니다: 캐시는 깨끗한 미러로 다시 만들어지고, 개인
  스킬·에이전트 파일은 그 자리에서 교체됩니다.
- **`node`를 찾을 수 없음** — 러너는 `PATH`의 Node.js 22+가 필요합니다. 어시스턴트에
  "node 확인해줘"(`check-node`)라고 요청하거나 `node --version`을 실행해 보세요.
- **업데이트 알림이 오지 않음** — 세션 시작 확인은 실패해도 아무것도 출력하지 않으며, 마지막
  결과는 `~/.tizen.agent.update.json`에 남습니다. `"failed": false`이고 `latest` 목록이 있으면
  확인은 정상입니다. 최신 버전을 쓰고 있거나, 같은 알림을 24시간 안에 이미 보여 준 경우입니다
  (`notifiedAt`, 하루 뒤 다시 표시). `"failed": true`이면 `error` 코드를 보세요:
  - `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, `SELF_SIGNED_CERT_IN_CHAIN` 같은 인증서 코드 — 프록시가
    HTTPS를 OS는 신뢰하지만 Node 내장 목록에는 없는 루트 인증서로 다시 서명합니다.
    `HTTPS_PROXY` 환경의 Node 22.21+ / 24+에서는 확인 훅이 이미 OS 인증서 저장소를 함께
    씁니다. 그 밖의 경우에는 `NODE_USE_SYSTEM_CA=1`을 설정하거나(Node 22.19+ / 24.6+, Windows:
    `setx NODE_USE_SYSTEM_CA 1`), 모든 Node 버전에서 쓸 수 있는 `NODE_EXTRA_CA_CERTS`에 PEM
    형식의 회사 루트 인증서 경로를 지정한 뒤 호스트를 재시작하세요. 두 설정 모두 다른 Node
    도구에도 함께 적용됩니다.
  - `PROXY_NEEDS_NODE_22_21` — `HTTPS_PROXY`가 설정됐지만 Node가 22.21보다 오래됐습니다. Node를
    업그레이드하세요.
  - `RERUN_ETIMEDOUT` — 프록시용 재실행이 13초 안에 끝나지 않았습니다. 수 초 걸리는 `node`
    시작을 감안한 값이라, 대개는 네트워크가 멈춘 경우이며 확인 훅이 알아서 다시 시도합니다.
    계속 반복되면 `node -e 0`의 실행 시간을 재 보세요. 수십 초가 걸린다면 `node.exe`에 대한
    실시간 백신 검사가 원인일 가능성이 높으니 IT 담당자에게 예외 등록을 요청하세요.
  - `RERUN_SIG<이름>`, `RERUN_EXIT_<n>` — 프록시용 재실행이 강제 종료됐거나 비정상 종료했습니다.
    호스트 설정에 등록된 훅 명령을 직접 실행해 오류를 확인하세요.
  - `TIMEOUT`, `ECONNREFUSED`, `ENOTFOUND`, `HTTP_<status>` — 네트워크 문제이거나 GitHub에
    접속할 수 없습니다.

  실패한 확인은 4시간 뒤에 다시 시도합니다. 파일을 지우면 다음 세션에서 바로 다시 확인합니다.
- **독립 실행형 CLI** — `tizen-sdk --doctor`(또는 `tizen-cli/`에서
  `node bin/tizen-sdk.js --doctor`)가 SDK 경로, 캐시, 러너 상태를 보고합니다.
- **제거** — VS Code 확장은 제거 시 자신이 설치한 파일을 모두 정리합니다. 스크립트로 설치한
  경우에는 캐시 루트 `~/<dot-dir>/plugins/cache/tizen-platform/tizen-sdk-skills`, `tizen-*`
  스킬 폴더와 에이전트 파일, 훅/지침 항목을 삭제하면 됩니다. Codex CLI와 Gemini CLI는
  `~/.agents/skills/tizen-*`를 함께 쓰므로, 다른 쪽이 아직 설치되어 있으면 이 폴더는
  남겨 두세요. 호스트별 정확한 경로는
  [HARNESS_SETUP.md](docs/deployment/HARNESS_SETUP.md)의 *Re-running and removing* 절을
  참고하세요.

## 개발

### 로컬 검사

```bash
pnpm install --frozen-lockfile && pnpm run lint && pnpm run format:check   # 저장소 전체 ESLint + Prettier
node common/lib/tests/run-all.js                                          # common/lib 단위 테스트
bash common/hooks/hooks.test.sh                                           # 훅 가드 테스트
node scripts/rewrite-runner-snippets.js --check                           # 러너 탐색 스니펫 동기화 확인
node scripts/add-spdx-headers.js --check                                  # SPDX 라이선스 헤더 확인
cd tizen-cli && pnpm install --frozen-lockfile && pnpm exec tsc --noEmit && pnpm run build   # 독립 실행형 tizen-sdk CLI
cd tests && npm ci && node runner.mjs --dry-run                           # TC 스키마 검사
```

### 프로젝트 현황

2026-12-20, v1.14.0 기준 실측값입니다. 각 행은 마지막 열의 명령으로 다시 측정할 수
있으며, 스킬·에이전트·커맨드·테스트 스위트가 추가될 때마다 이 표를 갱신합니다.

| 항목 | 수치 | 재측정 방법 |
|------|------|-------------|
| 하네스 | 6 — Claude Code, Cline, Codex CLI, Gemini CLI, 독립 실행형 tizen-sdk CLI, VS Code 확장 | `ls common/setup/hosts` (dot-dir 호스트 4 × sh/ps1) + `tizen-cli/` + `vscode/` |
| 스킬 (`common/skills/`) | 36개 (`tizen-cli/skills/`는 33개: `tizen-handoff`, `tizen-guide`, `tizen-gtest`, `tizen-sanitizer`, `tizen-gbs-env`를 뺀 31개 + CLI 전용 2개) | `ls -d common/skills/*/ \| wc -l` |
| 에이전트 (`common/agents/`) | 30개 | `ls common/agents/*.md \| wc -l` |
| tizen-sdk CLI 커맨드 | 38개, command-spec 도메인 8개 | `node -e "console.log(require('./tizen-cli/plugin.json').commands.length)"` |
| 에러 코드 | envelope 레지스트리 69개 | `node -e "console.log(Object.keys(require('./common/lib/envelope/envelope.js').ERROR_CODES).length)"` |
| 훅 | PreToolUse 가드 스크립트 3개(가드 규칙 15개)와 세션 시작 업데이트 확인(`check-update.js`) | `common/hooks/` |
| 단위 테스트 (`common/lib/tests/`) | 113 파일 | `node common/lib/tests/run-all.js` |
| VS Code 확장 테스트 | 3 파일, 145 케이스 | `cd vscode && npm test` |
| 훅 테스트 | 261 케이스 | `bash common/hooks/hooks.test.sh` |
| 통합 TC (`tests/tc/`) | 301 TC / 294 YAML — safe 76 / mutating 79 / device 146; approved 291 | `cd tests && node scripts/verify-doc-stats.mjs` |
| 문서 | Markdown 246개 (`docs/` 107개, en/ko 쌍), SKILL.md 69개 | `git ls-files \| grep -c '\.md$'` |

### 릴리즈

`tizen-agent-skills-vA.B.C`(저장소 릴리즈 버전) 태그를 푸시하면
[release.yml](../.github/workflows/release.yml)이 실행되어
`tizen-sdk-vX.Y.Z.zip`(독립 실행형 tizen-sdk CLI `dist/`)과
`tizen-ai-extension-vX.Y.Z.vsix`(VS Code 확장)를 GitHub Release에 첨부합니다.
버전별 변경 사항은 [CHANGELOG.md](CHANGELOG.md)([한국어](CHANGELOG.ko.md))에 기록됩니다. 플러그인이 이 저장소로
옮겨오기 전의 릴리즈는 여기에 다시 게시되지 않습니다.

## 문서

**시작하기**

- [README (빠른 가이드)](README.ko.md) — 구조, 개발 흐름, 설치, 문제 해결을 한 장으로 요약
- [사용 사례 & 시나리오 가이드](usage/usage.md) — 엔드투엔드 시나리오 가이드와 실제 사용 사례
- [SDK 설치 가이드](docs/sdk-install/INSTALLATION_FLOW.md)
- [사용자 지정 저장소 설치](docs/sdk-install/CUSTOM_REPOSITORY_INSTALL.md)
- [.NET 설정 E2E](docs/sdk-install/DOTNET_SETUP_E2E.md)
- [개발 환경 소개](docs/DEVELOPMENT_ENVIRONMENTS.md) — 앱 개발 환경 6개(DotNET, Web, Native, TV, GBS, DALi 데스크톱) 비교
- [DALi 데스크톱 개발 가이드](docs/dali-desktop/dali-desktop-guide.md) — macOS, Ubuntu, Windows에서 DALi3 C++ 앱을 데스크톱 창으로 개발
- [DALi 데스크톱 앱 UI 테스트 가이드](docs/dali-desktop/dali-desktop-uitest-guide.md) — DALi 데스크톱 앱 UI 테스트 스크립트 따라하기와 실패 메시지별 대처
- [DALi3 API 찾기 가이드](docs/dali-desktop/dali-desktop-api-guide.md) — 코드를 쓰기 전에 설치된 헤더에서 DALi3 API 확인(`api --query`), 삭제되거나 없는 API 읽는 법
- [DALi 계층 구조와 Tizen API](docs/dali-desktop/dali-desktop-architecture.md) — dali-core, dali-adaptor, dali-ui의 계층 관계, Tizen API가 쓰이는 곳, 앱에 Tizen API가 필요한 경우
- [TV SDK 설정](docs/tv-setup/TV_SDK_SETUP.md)
- [WSL 에뮬레이터 가이드](docs/wsl/WSL_EMULATOR_GUIDE.md)

**워크스루**

- [Native App 시나리오](docs/project/scenario-native-app-walkthrough.md)
- [WebApp 디버깅 (RWI/CDP)](docs/debug/scenario-webapp-debug-walkthrough.md)
- [Native App 디버깅 (GDB)](docs/debug/scenario-native-debug-walkthrough.md)
- [.NET App 디버깅 (netcoredbg)](docs/debug/scenario-dotnet-debug-walkthrough.md)
- [DLog 분석기](docs/debug/scenario-dlog-analyzer-walkthrough.md)
- [메모리 오류·누수 검사 (ASan/LSan)](docs/debug/scenario-sanitizer-walkthrough.md)
- [인증서 매니저 가이드](docs/certificate/certificate-manager-guide.md)
- [에뮬레이터 매니저](docs/emulator/emulator-manager-walkthrough.ko.md)
- [Playwright 테스트](docs/test/scenario-playwright-test-walkthrough.md)
- [플랫폼 GBS 빌드](docs/platform-gbs-build.md)
- [macOS GBS](docs/platform-gbs-macos-guide.md) — Ubuntu 컨테이너를 한 번 구성하고 Mac에서 Platform 프로젝트 빌드

**아키텍처 & 레퍼런스**

- [Tizen SDK Skills 상세 문서](docs/README.md)
- [아키텍처 다이어그램](docs/ARCHITECTURE_DIAGRAMS.md) — 저장소 전체를 10개 Mermaid 다이어그램으로 설명
- [스킬 레퍼런스](docs/SKILLS_REFERENCE.md)
- [스킬 ↔ 커맨드 맵핑](docs/SKILLS_COMMANDS_MAPPING.md)
- [SDK Commands 아키텍처](docs/SDK_COMMANDS_ARCHITECTURE.md)
- [SDK Layers 개요](docs/SDK_LAYERS_OVERVIEW.md)
- [Envelope 사용 가이드](docs/envelope/ENVELOPE_USAGE_GUIDE.md)

**하네스 설치 & 배포**

- [하네스 설치 가이드](docs/deployment/HARNESS_SETUP.md)
- [배포·동기화 가이드](docs/deployment/PLUGIN_DEPLOYMENT_SYNC.md)
- [통합 설치·동기화 스크립트](docs/deployment/CLINE_SETUP_AND_SYNC.md)
- [tizen-sdk CLI 빌드 & 설치](docs/tizen-cli/build-and-install.md)
- [VS Code 확장](vscode/README.md)

## 기여

- [CONTRIBUTING.ko.md](CONTRIBUTING.ko.md) — 브랜치 흐름, 커밋 규칙, 테스트 티어, 문서 쌍 규칙
- [GOVERNANCE.ko.md](GOVERNANCE.ko.md) — 역할, 모듈, 의사결정, 코드 리뷰 규칙

## 라이선스

Copyright 2026 Samsung Electronics Co., Ltd.

[Apache License, Version 2.0](LICENSE)에 따라 배포됩니다. 이 프로젝트에 포함된 서드파티
구성 요소는 [NOTICE](NOTICE)에 정리되어 있습니다.
