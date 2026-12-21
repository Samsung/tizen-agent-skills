# Tizen SDK Skills — 스킬 레퍼런스

[English](SKILLS_REFERENCE.en.md) | 한국어

**버전:** 1.0.0  
**작성자:** Samsung Electronics  
**게시일:** 2026-08-26  
**라이선스:** Apache License 2.0 ([LICENSE](../LICENSE))

---

## 개요

`tizen-sdk-skills`는 **Claude Code, Cline, Codex CLI, Gemini CLI, tizen-cli**에서 동작하는 통합 스킬 컬렉션으로, Tizen 개발 환경 설정, 프로젝트 생성, 빌드, 배포, 디버깅, 스크린샷 캡처, 로그 분석을 자동화합니다. 자연어로 트리거할 수 있는 **32개 자동화 스킬**을 제공합니다.

모든 스킬은 **Standard JSON Envelope** 형식으로 응답하여 일관된 에러 처리와 기계 판독 가능한 출력을 보장합니다.

---

## 주요 기능

- ✅ **원커맨드 SDK 설정** — Node.js 체크 → 디스크 공간 체크 → SDK 설치, 완전 자동화
- ✅ **36개 스킬**로 Tizen 개발 전체 라이프사이클 커버 (빌드, 배포, 디버깅, 스크린샷 캡처, 로그 분석, 플랫폼/루트스트랩 설치)

- ✅ **크로스 플랫폼** — Windows (PowerShell/cmd), Linux, macOS
- ✅ **멀티 하네스 지원** — Claude Code, Cline, Codex CLI, Gemini CLI, tizen-cli (하나의 `common/`을 공유, 하네스별 setup은 `common/setup/setup.{sh,ps1} --harness <이름>`)
- ✅ **Standard JSON Envelope** — 모든 응답이 status, result, warnings, errors를 포함한 구조화된 JSON
- ✅ **CLI 러너** — 각 스킬마다 독립적인 Node.js CLI 러너 제공 (임시 스크립트 불필요)
- ✅ **가드 규칙** — 프로젝트 파일 수작성, `tizen` CLI 직접 호출, 네이티브 바이너리의 `node` 실행을 모두 차단

---

## 시작하기

### 설치

사용하는 하네스의 setup 스크립트를 실행합니다 (`<harness>` = `claude` | `cline` | `codex` | `gemini`):

**Windows (PowerShell):**

```powershell
.\<harness>\setup\setup.ps1
```

**Linux/macOS:**

```bash
bash <harness>/setup/setup.sh
```

네 스크립트 모두 `common/setup/setup.{sh,ps1} --harness <harness>`의 얇은 wrapper이며, 하네스별로
스킬·에이전트·훅·지침 파일을 실제 로딩 위치에 설치합니다. 설치 후 **해당 하네스 세션을 재시작**하여
새 스킬 정의를 로드하세요 (Claude Code / Gemini CLI는 출력된 `settings.json` 훅 스니펫 병합,
Codex CLI는 `/hooks`로 훅 신뢰가 추가로 필요). 하네스별 상세는
[deployment/HARNESS_SETUP.md](deployment/HARNESS_SETUP.md) 참조.

**tizen-cli:** 별도 setup 없이 `tizen-cli tizen-sdk <command>`로 같은 `common/` 로직을 호출합니다
([tizen-cli README](../tizen-cli/README.ko.md)).

### 빠른 시작

사용 중인 AI 하네스(Claude Code / Cline / Codex CLI / Gemini CLI)에게 자연어로 말만 하면 됩니다:

```
1단계: "Tizen SDK 설치해줘"
2단계: "디바이스나 에뮬레이터 찾아줘"
3단계: "새 Tizen 프로젝트 만들어줘"
4단계: "프로젝트 빌드해줘"
5단계: "앱 설치해줘"
6단계: "앱 디버깅 시작해줘"
```

---

## 스킬

### 1. tizen-sdk-init

**설명:** Tizen SDK 설치 경로를 `~/.tizen.sdk.path.config`에 설정.

**사용 시점:** 수동 설치한 SDK 또는 비기본 경로의 SDK 등록.

**파라미터:**

| 파라미터  | 타입   | 기본값        | 설명                |
| --------- | ------ | ------------- | ------------------- |
| `sdkPath` | string | `~/tizen-sdk` | Tizen SDK 설치 경로 |

**CLI 러너:**

```
node <plugin>/lib/cli/sdk-init-cli.js [sdkPath]
```

**자동화 단계:**

1. 경로 검증 — 빈 값 또는 문자열이 아닌 경로 거부
2. 존재 확인 — SDK 경로가 디스크에 존재하는지 검증
3. 권한 확인 — SDK 경로에 읽기/쓰기 권한 검증
4. 설정 파일 쓰기 — SDK 경로를 `~/.tizen.sdk.path.config`에 저장
5. POSIX 권한 — 설정 파일에 `0o600` 권한 설정 (Linux/macOS만; Windows는 chmod 생략)
6. TIZEN_SDK_PATH 동기화 — 영구 `TIZEN_SDK_PATH`를 새 경로로 맞춤: Windows는 사용자 환경변수와 사용자 `Path`의 이전 SDK `bin` / `tools` / `tools\tizen-core` 항목, Linux/macOS는 셸 프로필에 이미 있는 `export TIZEN_SDK_PATH=…` 줄. 바뀐 항목은 `result.env_updated`에 나오며, 이미 열려 있는 셸은 새 터미널을 열 때까지 이전 값을 유지합니다.

**응답 (성공):**

```json
{
  "status": "success",
  "result": {
    "sdk_path": "/home/user/tizen-sdk",
    "config_file": "/home/user/.tizen.sdk.path.config",
    "env_updated": ["TIZEN_SDK_PATH in /home/user/.zshrc"],
    "env_note": "TIZEN_SDK_PATH now matches the config. Shells already open keep the old value; open a new terminal (or restart the agent) to pick it up."
  },
  "command": "tizen-sdk sdk-init"
}
```

**의존성:** 없음 (수동 SDK 설치 후 또는 비기본 경로 SDK 등록 시 사용)

---

### 2. tizen-sdk-install

**설명:** Node.js + 디스크 공간 사전 체크가 내장된 Tizen SDK 자동 설치.

**사용 시점:** 초기 개발 환경 설정.

**파라미터:**

| 파라미터  | 타입    | 기본값    | 설명                             |
| --------- | ------- | --------- | -------------------------------- |
| `version` | string  | `'10.0'`  | Tizen SDK 버전                   |
| `label`   | string  | `'tizen'` | SDK 레이블                       |
| `force`   | boolean | `false`   | 이미 설치되어 있어도 강제 재설치 |

**CLI 러너:**

```
node <plugin>/lib/cli/sdk-install-cli.js [version] [label] [--force] [--path <dir>]
```

`--path <dir>`(별칭 `-Path`)을 주면 `~/.tizen.sdk.path.config`의 경로(기본값 `~/tizen-sdk`) 대신 `<dir>`에 설치합니다. 앞의 `~`는 홈 디렉터리로 확장됩니다.

**사전 체크 흐름:**

```
1. Node.js 체크 → 미설치(`node_not_found`) 또는 v18 미만(`node_version_unsupported`)이면 OS별 설치 가이드와 함께 중단, v18–v21은 결과의 `warnings`에 22+ 업그레이드 경고를 담고 계속, v22+는 계속
2. SDK 이미 설치됨? → 설치된 경우 success 반환
3. 디스크 공간 체크 (15 GB, 설치 드라이브) → 부족 시 상세 정보와 함께 중단
4. Phase 2(백그라운드 설치)용 설치 명령 반환
```

**사용자 지정 저장소 URL:** 기본적으로 패키지는 타임존 기반으로 선택된 CDN 미러에서 내려받습니다. 사용자 지정 저장소(사내 미러 등)에서 설치하려면 [23. tizen-sdk-install-custom-repo](#23-tizen-sdk-install-custom-repo)를 사용하세요(`--repo-url <url>`을 넘겨도 동일한 흐름으로 위임됩니다). 해당 URL은 `pkg_list_{OS}-{64,32}`를 제공해야 합니다.

**응답 (성공):**

```json
{
  "status": "success",
  "result": {
    "packages": [
      { "name": "Tizen SDK 10.0", "status": "installed", "version": "10.0", "profiles": ["tizen", "tv-samsung"] },
      { "name": "Tizen SDK 11.0", "status": "installed", "version": "11.0", "profiles": ["tizen"] }
    ],
    "installation_status": "completed"
  },
  "command": "tizen-sdk sdk-install"
}
```

**`result.packages`:** 아래 `sdk-install-custom-repo`와 같은 목록입니다 — 사용자가 설치한 플랫폼 버전(`.platform-installed`에 기록된 버전)마다 `platform-install --list`와 같은 `status`와 `profiles`를 가진 `Tizen SDK X.Y` 항목이 하나씩 있습니다. SDK가 이미 설치되어 있을 때도 같은 Envelope가 돌아옵니다.

**응답 (Node.js 미설치):**

```json
{
  "status": "failure",
  "errors": [
    {
      "error_code": "TIZEN_SDK_ENV_E001",
      "error_category": "node_not_found",
      "message": "Node.js is not installed or not on PATH. Tizen SDK CLI runners require Node.js 22+.",
      "suggested_fix": {
        "command": "winget install OpenJS.NodeJS.LTS",
        "auto_fixable": false,
        "guide_url": "https://nodejs.org/en/download"
      }
    }
  ],
  "command": "tizen-sdk check-node"
}
```

**의존성:** 없음 (가장 먼저 실행되는 스킬)

---

### 3. tizen-check-node

**설명:** SDK 설치 전 Node.js 설치 여부 및 PATH 등록 확인.

**사용 시점:** 설치 전 Node.js 사전 확인 (22+ 필요).

**파라미터:** 없음

**CLI 러너:**

```
node <plugin>/lib/cli/check-node-cli.js
```

**응답 (성공):**

```json
{
  "status": "success",
  "result": {
    "installed": true,
    "version": "v20.11.0",
    "path": "C:\\Program Files\\nodejs\\node.exe",
    "major_version": 20
  },
  "command": "tizen-sdk check-node"
}
```

**설치 가이드 (Node.js 미설치 시):**

| 실행 중인 Node.js 출처 | 설치 명령 (사용자가 직접 실행) |
| --- | --- |
| Windows 설치 프로그램(`C:\Program Files\nodejs`), nvm-windows 없음 | `winget install OpenJS.NodeJS.LTS` |
| macOS, Homebrew `node` 포뮬러 | `brew upgrade node` |
| nvm / nvm-windows / fnm / volta | 해당 도구의 명령 (`tizen-check-node` 참고) |
| 그 외 (Linux 시스템 Node, asdf, mise, scoop, nodejs.org `.pkg` 등) | 없음 — https://nodejs.org/en/download |

> Linux: 배포판 자체 `nodejs`는 현재 LTS 릴리스에서 22 미만입니다(Ubuntu 24.04·Debian 12는 Node 18). 다운로드 페이지의 방법 중 하나로 Node.js 22+를 설치하세요(nvm 같은 버전 관리자는 root 권한도, 시스템 패키지 변경도 필요 없습니다). 배포판 설치를 교체할 때 주의할 점은 `tizen-check-node` 스킬을 참고하세요.

**의존성:** 없음

---

### 4. tizen-check-disk-space

**설명:** SDK 설치 전 사용자 홈 드라이브의 사용 가능한 디스크 공간 확인.

**사용 시점:** 설치 전 디스크 공간 사전 확인 (15 GB 임계값, 홈 드라이브만).

**파라미터:**

| 파라미터     | 타입   | 기본값         | 설명                        |
| ------------ | ------ | -------------- | --------------------------- |
| `path`       | string | `os.homedir()` | 확인할 경로 (홈 드라이브만) |
| `requiredGb` | number | `15`           | 최소 필요 공간 (GB)         |

**CLI 러너:**

```
node <plugin>/lib/cli/check-disk-space-cli.js [path] [requiredGb]
```

**응답 (성공):**

```json
{
  "status": "success",
  "result": {
    "path": "C:/Users/<username>",
    "total_gb": 500,
    "free_gb": 200,
    "required_gb": 15,
    "sufficient": true
  },
  "command": "tizen-sdk check-disk-space"
}
```

**응답 (공간 부족):**

```json
{
  "status": "failure",
  "errors": [
    {
      "error_code": "TIZEN_SDK_ENV_E002",
      "error_category": "insufficient_disk_space",
      "message": "Insufficient disk space: 3.2 GB free, but 15 GB required. Need 11.8 GB more."
    }
  ],
  "command": "tizen-sdk check-disk-space"
}
```

**의존성:** 없음

---

### 5. tizen-dotnet-setup

**설명:** Tizen DotNET 프로젝트 개발을 위한 .NET 개발 환경 설정.

**사용 시점:** .NET SDK 확인 및 Tizen 워크로드 설치.

**파라미터:**

| 파라미터  | 타입    | 기본값  | 설명                       |
| --------- | ------- | ------- | -------------------------- |
| `force`   | boolean | `false` | Tizen 워크로드 강제 재설치 |
| `version` | string  | `null`  | Tizen 워크로드 버전        |

**CLI 러너:**

```
node <plugin>/lib/cli/dotnet-setup-cli.js [--force] [version]
```

**자동화 단계:**

1. .NET SDK (`dotnet`) 설치 여부 확인
2. 미설치 → OS별 설치 가이드 + 다운로드 링크 제공 후 종료
3. 설치됨 → Tizen 워크로드 설치 (Samsung 스크립트 → `dotnet workload install tizen` 폴백)
4. 설치 결과 검증 (`dotnet workload list`)

**의존성:** `tizen-sdk-install` (SDK가 먼저 설치되어야 함)

---

### 6. tizen-create-project

**설명:** 템플릿에서 Tizen 프로젝트 생성 (Native, DotNET, WebApp, TV, Platform), 기존 `.wgt` 아카이브를 Web 프로젝트로 가져오기, 프로젝트 디렉터리 삭제.

**사용 시점:** 대화형 UI로 새 Tizen 프로젝트 생성. 기존 `.wgt`를 프로젝트로 가져오는
요청("WGT 프로젝트 가져오기", "import this WGT")은 `import-wgt` 액션이, 프로젝트 삭제
요청("프로젝트 삭제해줘", "앱 지워줘")은 `delete` 액션이 담당합니다.

**파라미터:**

| 파라미터     | 타입   | 기본값   | 설명                                                |
| ------------ | ------ | -------- | --------------------------------------------------- |
| `type`       | string | _(필수)_ | `native`, `dotnet`, `webapp`, `tv`, 또는 `platform` |
| `template`   | string | _(필수)_ | `listTemplates()`에서 선택한 템플릿 이름            |
| `parentPath` | string | _(필수)_ | 부모(워크스페이스) 디렉토리                         |
| `appName`    | string | _(필수)_ | 앱 이름 = 폴더 이름                                 |
| `force`      | boolean | `false` | 대상 폴더가 이미 있으면 대체 (빈 폴더 또는 Tizen 프로젝트만 — 임의 디렉터리는 거부) |

**CLI 러너:**

```
node <plugin>/lib/cli/project-manager-cli.js create --type <type> --template <template> --parent-path <parentPath> --name <appName> [--force]
node <plugin>/lib/cli/project-manager-cli.js list-templates [--type <type>]
node <plugin>/lib/cli/project-manager-cli.js import-wgt --wgt-path <file.wgt> --profile <tizen|tv-samsung> --platform-version <X.Y> --working-dir <dir>
node <plugin>/lib/cli/project-manager-cli.js delete --project <projectPath>
```

**WGT 가져오기 (`import-wgt` 액션 / `import-wgt` 커맨드):** 기존 `.wgt` 아카이브를
SDK의 `tz import-wgt`로 풀어 `<working-dir>/<WGT 파일명(.wgt 제외)>`에 Web 프로젝트를
생성합니다. 아카이브를 직접 풀거나 `config.xml`을 손으로 쓰지 마세요. 러너가 다음을
검증하고 실패 시 Envelope로 알립니다:

- 파일명(.wgt 제외)이 프로젝트 이름이 되므로 `[A-Za-z0-9]`만 허용 — `my-app.wgt`,
  `Weather.Widget.wgt`는 `invalid_parameters`(정제된 이름 제안 포함).
- `<profile>-<version>`(예: `tizen-10.0`, `tv-samsung-10.0`)은 **설치된** tz 프로필이어야
  함 — 없으면 tz가 아는 프로필 목록과 함께 `project_creation_failed`. `tz` 자체는 미설치
  버전도 exit 0으로 받아들이고 무시하므로 러너가 대신 막습니다.
- `<working-dir>/<프로젝트 이름>`이 이미 있으면 `project_creation_failed` — `delete`
  액션으로 지운 뒤 재시도.

성공 `result`: `{wgt_path, project_path, profile, platform_version, status: "imported"}`.

**프로젝트 삭제 (`delete` 액션 / `project-delete` 커맨드):** SDK 호스트에서
프로젝트 디렉터리를 삭제합니다. Tizen 프로젝트 마커(`tizen_*_project.yaml`,
`config.xml`, `tizen-manifest.xml`, `.tproject`, `*.csproj` 등)가 없는 경로는
거부합니다. 원격 MCP 클라이언트의 `rm -rf`는 클라이언트 로컬 경로를 지우는
무동작이 되므로 직접 삭제하지 말고 반드시 이 커맨드를 사용하세요.

**지원 프로젝트 타입:**

1. **Native (C/C++)** — 네이티브 성능이 필요한 경우
2. **DotNET (C#)** — C# 및 NUI 프레임워크 사용
3. **WebApp** — HTML/CSS/JavaScript 기반 앱
4. **TV** — Samsung TV 앱 (TV SDK 확장 템플릿)
5. **Platform** — GBS로 빌드하는 플랫폼(RPM) 프로젝트 (예: DALi)

**의존성:** `tizen-sdk-install` (SDK가 설치되어야 함)

---

### 7. tizen-build-project

**설명:** 자동 감지 기능이 있는 Tizen 프로젝트 자동 빌드.

**사용 시점:** Native/DotNET/WebApp 프로젝트 빌드.

**파라미터:**

| 파라미터      | 타입   | 기본값    | 설명                            |
| ------------- | ------ | --------- | ------------------------------- |
| `projectPath` | string | _(필수)_  | 프로젝트 루트 디렉토리          |
| `buildType`   | string | `'Debug'` | `Debug`, `Release`, 또는 `Test` |
| `signProfile` | string | `null`    | 서명 프로파일 (선택)            |
| `arch`        | string | `'x86_64'` | GBS/Platform 빌드 대상 아키텍처 (`armv7l`, `aarch64`, `i586`, `x86_64`) |
| `clean`       | boolean | `false`  | 빌드 전 SDK 호스트의 이전 빌드 출력 삭제 — 전체 재빌드 강제 (증분 빌드에서는 미변경 파일의 컴파일러 경고가 재출현하지 않음) |

**CLI 러너:**

```
node <plugin>/lib/cli/project-manager-cli.js build --project <projectPath> [--build-type <buildType>] [--sign-profile <signProfile>] [--arch <arch>] [--clean]
```

**자동화 단계:**

1. 프로젝트 타입 자동 감지 (Native/DotNET/WebApp/Platform)
2. 빌드 설정 선택 (Debug/Release)
3. 프로젝트 경로 스캔
4. 빌드 명령 실행 (`tz build -b Debug -w <project>` 또는 Platform 프로젝트의 경우 `gbs build -A <arch> --include-all`)
5. 빌드 결과 검증 (.tpk/.wgt/.rpm 산출물)

**응답 (성공):**

```json
{
  "status": "success",
  "result": {
    "artifacts": [
      {
        "path": "/path/MyApp.tpk",
        "format": ".tpk",
        "size_bytes": 1048576
      }
    ],
    "build_type": "Debug"
  },
  "command": "tizen-sdk build-project"
}
```

**의존성:** `tizen-create-project` (프로젝트가 존재해야 함)

---

### 8. tizen-certificate-manager

**설명:** Tizen 인증서(로컬 자체 서명 + Samsung online-CA)와 서명 프로파일 관리 — author 인증서 생성, 배포자 인증서 선택, 프로파일 생성/활성화/삭제, 인증서 임포트/검사, Samsung Account 로그인 및 Samsung 인증서 발급.

**사용 시점:** 앱 서명용 인증서/서명 프로파일 준비 (빌드 서명 전), Samsung 인증서 발급/가져오기.

**파라미터 (주요):**

| 파라미터      | 타입   | 기본값                   | 설명                                                                 |
| ------------- | ------ | ------------------------ | -------------------------------------------------------------------- |
| `action`      | string | `'generate-author'`      | `generate-author`, `list-distributors`, `create-profile`, `list-profiles`, `set-active-profile`, `remove-profile`, `set-distributor2`, `import-certificate`, `inspect-certificate`, `get-sdk-data-path` + Samsung 액션 (`generate-samsung-author`, `generate-samsung-distributor`, `import-samsung-certificate`, `create-samsung-profile`, `cancel-samsung-cert`, `samsung-login`, `samsung-reveal-password`, `parse-duids`, `import-duids`, `acquire-duid`, `acquire-duids-all`) |
| `name`        | string | _(generate-author 필수)_ | author 이름                                                          |
| `password`    | string | _(필수)_                 | 인증서 비밀번호 (8자 이상, 대문자+소문자+숫자)                        |
| `profileName` | string | _(Samsung 액션 필수)_    | 프로파일 식별자                                                       |
| `type`        | string | `null` (전체)            | list-distributors: `public`, `partner`, `platform`                    |
| `duidList`    | string | _(generate-samsung-distributor 필수)_ | 쉼표/개행으로 구분한 DUID 목록                           |
| `privilege`   | string | `'Public'`               | generate-samsung-distributor: `Public` 또는 `Partner`                 |

**CLI 러너:**

```
node <plugin>/lib/cli/cert-manager-cli.js <action> [options]
node <plugin>/lib/cli/cert-manager-cli.js generate-author --name "Jane Dev" --password "<password>"
node <plugin>/lib/cli/cert-manager-cli.js list-distributors [--type public|partner|platform] [--version legacy|new]
node <plugin>/lib/cli/cert-manager-cli.js generate-samsung-author --profile-name MyProfile --identity "Jane Dev" --password "<password>"
node <plugin>/lib/cli/cert-manager-cli.js create-samsung-profile --profile-name MyProfile --active
```

**의존성:** `tizen-sdk-install` (SDK 인증서 도구 필요)

---

### 9. tizen-device-manager

**설명:** SDB로 연결된 Tizen 디바이스 탐지(`start`) 또는 실행 중인 에뮬레이터 VM 전체 종료(`stop`, em-cli kill 사용). **에뮬레이터를 직접 생성/부팅하지 않습니다** — 생성은 `tizen-create-emulator`, 부팅은 `tizen-launch-emulator`가 담당합니다. **진단 스킬도 아닙니다:** 문제 보고(크래시, 에러, 멈춤, CPU 급증, 동영상 재생 안 됨, "조사해줘")는 에뮬레이터가 언급되어도 `tizen-dlog-analyzer`의 일이며, 라우팅 훅이 그런 프롬프트를 되돌려 보냅니다.

**사용 시점:** 연결된 디바이스/에뮬레이터 확인, 실행 중인 에뮬레이터 종료.

**파라미터:**

| 파라미터     | 타입   | 기본값               | 설명                                            |
| ------------ | ------ | -------------------- | ----------------------------------------------- |
| `action`     | string | `'start'`            | `start` (연결된 디바이스 탐지) 또는 `stop` (실행 중인 에뮬레이터 VM 종료) |
| `timeoutSec` | number | `300`                | 에뮬레이터 연결 대기 시간 (1–540초)             |
| `vmName`     | string | `'tizen-vm-default'` | 찾을 에뮬레이터 VM 이름                         |
| `profile`    | string | `'tizen'`            | 에뮬레이터 프로필: `tizen` 또는 `tv` (Samsung TV) |

**CLI 러너:**

```
node <plugin>/lib/cli/device-manager-cli.js [start] [timeoutSec] [vmName] [profile]
node <plugin>/lib/cli/device-manager-cli.js stop                                # 실행 중인 에뮬레이터 VM 모두 종료 (--action stop 도 가능)
node <plugin>/lib/cli/device-manager-cli.js list                                # 연결된 모든 디바이스 목록 (--action list 도 가능)
tizen-cli tizen-sdk device-manager [--action start|stop|list] [--timeout 300] [--vm-name <name>] [--profile tizen|tv]
```

**자동화 단계 (start):**

1. SDB로 연결된 디바이스 검색 (`sdb devices`)
2. 디바이스 정보 조회 (모델, SDK 버전)
3. 디바이스가 없으면 `device_not_found` envelope 반환 — `suggested_fix`로 `tizen-create-emulator`(VM 생성) / `tizen-launch-emulator`(VM 부팅) 안내 (에뮬레이터를 직접 생성/부팅하지 않음)

**자동화 단계 (stop):**

1. em-cli로 실행 중인 에뮬레이터 VM 조회
2. 실행 중인 VM 전체를 em-cli kill로 종료 (`EMULATOR_STOPPED=` 마커 파싱)

**의존성:** `tizen-sdk-install` (SDK가 설치되어야 함)

---

### 10. tizen-create-emulator

**설명:** em-cli로 사용자가 선택한 화면 크기의 Tizen 에뮬레이터 VM 생성. 플랫폼/템플릿/VM 목록 조회와 VM 삭제도 지원하며, `emulator-manager-cli.js`는 em-cli 전체 액션(detail, modify, reset, create-image)을 커버.

**사용 시점:** 특정 해상도(1080/720/3840 등)의 에뮬레이터 VM 생성, 에뮬레이터 템플릿/플랫폼/VM 목록 확인, VM 삭제. 기존 VM 부팅은 `tizen-launch-emulator` 사용.

**파라미터:**

| 파라미터         | 타입    | 기본값                 | 설명                                                                       |
| ---------------- | ------- | ---------------------- | --------------------------------------------------------------------------- |
| `action`         | string  | `'create'`             | `create`, `delete`, `launch`, `list-vm`, `list-platform`, `list-template`, `detail`, `modify`, `reset`, `create-image` |
| `vmName`         | string  | _(create/delete 필수)_ | 에뮬레이터 VM 이름                                                          |
| `size`           | string  | _(create 필수)_        | `1080`, `720`, `3840` 또는 `1920x1080` — 생략 시 `user_input_required` 실패 (크기는 사용자 선택) |
| `assumeDefaults` | boolean | `false`                | 질문 없이 기본 크기(1080) 사용 — 비대화형 실행 전용                          |
| `template`       | string  | `null`                 | 정확한 템플릿 이름 (`--size`보다 우선)                                       |
| `platform`       | string  | _(자동 감지)_          | 플랫폼 이미지 이름                                                           |
| `profile`        | string  | `'tizen'`              | `tizen` 또는 `tv` (TV SDK 확장 필요)                                         |
| `launch`         | boolean | `false`                | 생성 후 즉시 VM 실행 (create 전용)                                           |

**CLI 러너:**

```
node <plugin>/lib/cli/emulator-manager-cli.js create --vm-name <name> --size <1080|720|3840|1920x1080> [--profile tizen|tv] [--launch]
node <plugin>/lib/cli/emulator-manager-cli.js <list-vm|list-platform|list-template> [--detail]
node <plugin>/lib/cli/emulator-manager-cli.js delete --vm-name <name>
```

**의존성:** `tizen-sdk-install` (SDK), `tizen-download-emulator-package` (em-cli가 포함된 에뮬레이터 패키지)

---

### 11. tizen-launch-emulator

**설명:** em-cli로 기존 Tizen 에뮬레이터 VM 실행. VM 이름을 생략하면 목록의 첫 VM을 실행하고, sdb 연결까지 대기.

**사용 시점:** 이미 생성된 에뮬레이터 VM 부팅 (콜드 부팅은 수 분 소요 가능).

**파라미터:**

| 파라미터       | 타입   | 기본값           | 설명                                |
| -------------- | ------ | ---------------- | ------------------------------------ |
| `vmName`       | string | _(목록의 첫 VM)_ | 실행할 에뮬레이터 VM 이름            |
| `timeout`      | number | `300`            | sdb 연결 대기 시간 (초, 1–540)       |
| `emulatorPath` | string | `null`           | 에뮬레이터 프로그램 디렉터리 (선택)  |

**CLI 러너:**

```
node <plugin>/lib/cli/emulator-manager-cli.js launch [--vm-name <name>] [--timeout <seconds>] [--emulator-path <path>]
```

**의존성:** `tizen-create-emulator` (VM이 존재해야 함)

---

### 12. tizen-download-emulator-package

**설명:** Tizen 패키지 저장소에서 에뮬레이터 패키지(`TIZEN-{platform_version}-Emulator`)를 다운로드/설치. 저장소 URL은 `repository.info`에서 읽음.

**사용 시점:** 에뮬레이터 VM 생성/실행에 필요한 에뮬레이터 패키지 설치.

**파라미터:**

| 파라미터          | 타입    | 기본값             | 설명                                    |
| ----------------- | ------- | ------------------ | ---------------------------------------- |
| `platformVersion` | string  | _(최신 자동 감지)_ | Tizen 플랫폼 버전 (예: `10.0`, `11.0`)   |
| `force`           | boolean | `false`            | 이미 설치되어 있어도 강제 재설치         |

**CLI 러너:**

```
node <plugin>/lib/cli/download-emulator-package-cli.js [--platform-version 10.0] [--force]
```

**사전 체크 흐름:**

```
1. Tizen SDK 설치 여부 확인 (sdk.info) → 미설치 시 중단
2. 에뮬레이터 패키지 이미 설치? (.emulator-package-installed 마커) → 설치 시 success 반환
3. 에뮬레이터 패키지 다운로드 스크립트 명령 반환 (suggested_fix) — Phase 2 background 실행
```

**설치 스크립트 동작:** `.package/repository.info`의 미러 URL(없으면 공식 저장소)에서 `pkg_list_{OS}`를 받아, 최신 `TIZEN-X.Y` 플랫폼(또는 지정한 `--platform-version`)의 `TIZEN-{version}-Emulator`와 `Install-dependency` 패키지를 모두 내려받아 SDK 루트에 `data/`를 병합하고, 성공 시 `.emulator-package-installed` 마커를 생성.

**의존성:** `tizen-sdk-install` (Tizen SDK가 먼저 설치되어야 함)

---

### 13. tizen-install-app

**설명:** Tizen 앱 패키지(.tpk/.wgt/.rpk/.rpm)를 디바이스 또는 에뮬레이터에 설치. RPK는 리소스 전용 패키지라 설치만 가능하고 실행할 수 없으며, RPM은 GBS(Platform) 빌드 산출물입니다.

**사용 시점:** 디바이스에 앱 패키지 배포.

**파라미터:**

| 파라미터          | 타입    | 기본값   | 설명                                     |
| ----------------- | ------- | -------- | ---------------------------------------- |
| `packagePath`     | string  | _(필수)_ | .tpk/.wgt/.rpk/.rpm 파일 절대 경로       |
| `deviceSerial`    | string  | `null`   | 대상 디바이스 시리얼 (생략 시 자동 선택) |
| `runAfterInstall` | boolean | `false`  | 설치 후 앱 실행 여부                     |

**CLI 러너:**

```
node <plugin>/lib/cli/project-manager-cli.js install --package <packagePath> [--device-serial <deviceSerial>] [--run]
```

**자동화 단계:**

1. 디바이스/에뮬레이터 자동 감지
2. 앱 패키지 파일 검증
3. 패키지 설치 실행 (`tz install -e <serial> -p <package>`)
4. 설치 결과 검증
5. 옵션으로 앱 실행

**의존성:** `tizen-build-project` (빌드 산출물 필요), `tizen-device-manager` (디바이스 필요)

---

### 14. tizen-gdb-debug

**설명:** Tizen Native 앱 원격 GDB 디버깅 자동화 (setup-only 모드).

**사용 시점:** Native (C/C++) 앱 디버깅.

**파라미터:**

| 파라미터      | 타입    | 기본값   | 설명                                      |
| ------------- | ------- | -------- | ----------------------------------------- |
| `appId`       | string  | _(필수)_ | Tizen 패키지 ID                           |
| `binaryPath`  | string  | _(필수)_ | 디버그 심볼이 있는 호스트 바이너리 경로   |
| `launch`      | boolean | `false`  | launch 모드 (main 전 정지) vs attach 모드 |
| `breakpoints` | string  | `''`     | 쉼표로 구분한 중단점 함수명               |
| `port`        | number  | `5039`   | 디버그 포트                               |
| `timeout`     | number  | `30`     | PID 탐색 대기 (초, attach 모드)           |

**CLI 러너:**

```
node <plugin>/lib/cli/gdb-debug-cli.js <appId> <binaryPath> [options]
```

**자동화 단계:**

1. 디바이스 SDB 연결 상태 확인
2. 디바이스의 gdbserver 자동 감지
3. 앱 시작 및 PID 확보 (attach 모드)
4. 디바이스에 gdbserver 바인딩
5. SDB로 TCP 포트 포워딩
6. gdb init 파일 + 대화형 gdb 명령 생성

**의존성:** `tizen-install-app` (앱이 설치되어 실행 중이어야 함)

---

### 15. tizen-dotnet-debug

**설명:** netcoredbg를 사용한 Tizen .NET 앱 원격 디버깅 자동화 (setup-only 모드).

**사용 시점:** C# (.NET) 앱 디버깅.

**파라미터:**

| 파라미터       | 타입    | 기본값   | 설명                                  |
| -------------- | ------- | -------- | ------------------------------------- |
| `appId`        | string  | _(필수)_ | Tizen 패키지 ID                       |
| `launch`       | boolean | `false`  | launch 모드 (DAP 서버) vs attach 모드 |
| `breakpoints`  | string  | `''`     | 쉼표로 구분한 중단점 (File.cs:line)   |
| `port`         | number  | `4711`   | DAP 서버 포트 (launch 모드)           |
| `serial`       | string  | `''`     | 디바이스 시리얼 (생략 시 자동 선택)   |
| `timeout`      | number  | `30`     | PID 탐색 대기 (초, attach 모드)       |
| `forceInstall` | boolean | `false`  | netcoredbg 강제 재설치                |

**CLI 러너:**

```
node <plugin>/lib/cli/dotnet-debug-cli.js <appId> [options]
```

**자동화 단계:**

1. 디바이스 연결 확인
2. 온디맨드 netcoredbg 설치
3. 앱 시작 및 PID 확보 (attach 모드)
4. 대화형 netcoredbg 명령 (attach) 또는 VS Code DAP 설정 (launch) 생성

**의존성:** `tizen-install-app` (앱이 설치되어야 함), `tizen-dotnet-setup` (.NET 워크로드 필요)

---

### 16. tizen-webapp-debug

**설명:** RWI(Remote Web Inspector)/CDP를 사용한 Tizen 웹앱(.wgt) 원격 디버깅 자동화 (setup-only 모드).

**사용 시점:** Web (HTML/JS/CSS) 앱 디버깅. Native/.NET 앱에는 사용 금지 (`tizen-gdb-debug`/`tizen-dotnet-debug` 사용).

**파라미터:**

| 파라미터  | 타입   | 기본값   | 설명                                          |
| --------- | ------ | -------- | --------------------------------------------- |
| `appId`   | string | _(필수)_ | Tizen 웹앱 ID (예: `abcDEF1234.MyWebApp`)     |
| `port`    | number | `9222`   | 디바이스 RWI 포트로 포워딩할 호스트 포트      |
| `serial`  | string | `''`     | 디바이스 시리얼 (생략 시 자동 선택)           |
| `timeout` | number | `30`     | CDP 엔드포인트 준비 대기 (초)                 |

**CLI 러너:**

```
node <plugin>/lib/cli/webapp-debug-cli.js --app-id <appId> [--port 9222] [--serial <serial>] [--timeout 30]
```

**자동화 단계:**

1. 디바이스 연결 확인 + 웹앱(wgt) 여부 검증 (아니면 gdb/dotnet 디버깅으로 라우팅)
2. 앱을 웹 디버그 모드로 재실행 (`app_launcher -w -s`) 후 RWI 포트 파싱
3. SDB로 호스트 포트 → 디바이스 RWI 포트 포워딩
4. CDP 엔드포인트 검증 (`/json/version`, `/json/list`)
5. CDP 엔드포인트 + Chrome DevTools 직접 링크(`connect.devtools`, `http://127.0.0.1:<port>/devtools/inspector.html?ws=...`) + Playwright(`connectOverCDP`) 스니펫 반환

**의존성:** `tizen-install-app` (앱이 설치되어야 함)

---

### 17. tizen-screenshot

**설명:** Tizen 디바이스 또는 에뮬레이터의 화면을 PNG 파일로 캡처.

**사용 시점:** 디바이스/에뮬레이터 화면 스크린샷 (에뮬레이터 자동 감지 포함).

**파라미터:**

| 파라미터 | 타입   | 기본값             | 설명                                     |
| -------- | ------ | ------------------ | ---------------------------------------- |
| `serial` | string | `null`             | 대상 디바이스 시리얼 (생략 시 자동 선택) |
| `output` | string | `./screenshot.png` | 출력 PNG 파일 경로                       |

**CLI 러너:**

```
node <plugin>/lib/cli/screenshot-cli.js [serial] [output]
```

**캡처 방식 (자동 감지):**

**에뮬레이터** (serial이 `emulator-`로 시작):

1. Host-side `xwd` — **가장 안정적** (에뮬레이터의 X11 윈도우 캡처)
2. Device-side `screencapture`
3. Device-side `capture_screen`
4. Device-side `/dev/fb0` (framebuffer)

**물리 기기:**

1. Device-side `/dev/fb0` (framebuffer)
2. Device-side `screencapture`
3. Device-side `capture_screen`
4. Host-side `xwd` (rarely applicable)

**응답 (성공):**

```json
{
  "status": "success",
  "result": {
    "device_serial": "emulator-26101",
    "device_type": "emulator",
    "screenshot_path": "/path/to/screenshot.png",
    "capture_method": "host-side xwd",
    "file_size_bytes": 1234567,
    "dimensions": "1920x1080"
  },
  "command": "tizen-sdk screenshot"
}
```

**의존성:** `tizen-device-manager` (디바이스 필요)

---

### 18. tizen-tv-sdk-install

**설명:** Tizen TV SDK 확장 패키지(TV-SAMSUNG-Public) 설치. Tizen SDK가 먼저 설치되어 있어야 함.

**사용 시점:** TV 앱 개발을 위한 TV SDK 확장 설치.

**파라미터:**

| 파라미터 | 타입    | 기본값  | 설명                             |
| -------- | ------- | ------- | -------------------------------- |
| `force`  | boolean | `false` | 이미 설치되어 있어도 강제 재설치 |

**CLI 러너:**

```
node <plugin>/lib/cli/tv-sdk-install-cli.js [--force]
```

**설치 조건 흐름:**

```
1. Tizen SDK 설치 여부 확인 (sdk.info)
   ├─ 설치됨 → TV SDK 설치 진행
   └─ 미설치 → 대화형 메시지: "Tizen SDK가 먼저 설치되어야 합니다. 설치하시겠습니까?"
       ├─ 승인 → tizen-sdk-install 스킬 호출 → 완료 후 TV SDK 설치 재시도
       └─ 거부 → 중단 종료
2. TV SDK 이미 설치? (`.platform-installed`의 `tv-sdk-install` 기록, 또는 이전 설치가 남긴 `.tv-sdk-installed`) → 설치 시 success 반환
3. TV SDK 설치 스크립트 명령 반환 (suggested_fix) — Phase 2 background 실행
```

**패키지 저장소:**

- URL: `https://download.tizen.org/sdk/extensions/tv_extensions/`
- 타겟 패키지: `TV-SAMSUNG-Public`
- 설치 위치: 기존 Tizen SDK 경로 (동일한 `~/tizen-sdk` 폴더)

**의존성:** `tizen-sdk-install` (Tizen SDK가 먼저 설치되어야 함)

---

### 18a. tizen-tv-sdk-install-from-zip

**설명:** 로컬 ZIP 파일에서 Tizen TV SDK 확장(TV-SAMSUNG-Public) 오프라인 설치. 모든 패키지가 ZIP에 포함되어 있어 다운로드 불필요. Tizen SDK가 먼저 설치되어 있어야 함.

**사용 시점:** 오프라인 환경이나 내부 미러에서 TV SDK 확장 설치.

**파라미터:**

| 파라미터   | 타입    | 기본값  | 설명                                    |
| ---------- | ------- | ------- | --------------------------------------- |
| `zipPath`  | string  | (필수)  | TV SDK 패키지가 포함된 ZIP 파일 경로    |
| `tvVersion` | string | ZIP에서 읽음 | ZIP이 담은 TV 플랫폼 버전(`--tv-version X.Y`). 내부 ZIP 이름에 버전이 없으면 필수 |
| `force`    | boolean | `false` | 그 TV 버전이 이미 설치되어 있어도 강제 재설치 |

**CLI 러너:**

```
node <plugin>/lib/cli/tv-sdk-install-from-zip-cli.js --zip-path <path> [--tv-version <X.Y>] [--force]
```

**설치 조건 흐름:**

```
1. Tizen SDK 설치 여부 확인 (sdk.info)
   ├─ 설치됨 → TV SDK 설치 진행
   └─ 미설치 → 대화형 메시지: "Tizen SDK가 먼저 설치되어야 합니다. 설치하시겠습니까?"
       ├─ 승인 → tizen-sdk-install 스킬 호출 → 완료 후 TV SDK 설치 재시도
       └─ 거부 → 중단 종료
2. 이 ZIP의 TV 버전이 이미 설치? (`.platform-installed`에 이 ZIP 또는 `--tv-version`이 기록됨) → 설치 시 success 반환. 다른 TV 버전은 나란히 설치된다
3. TV SDK 설치 스크립트 명령 반환 (suggested_fix) — Phase 2 background 실행
```

**설치 방식:**

- ZIP 파일에서 패키지 추출 (다운로드 불필요, 오프라인 설치)
- 내부 ZIP 파일들을 SDK tools 경로에 압축 해제
- 내부 ZIP 이름(또는 `--tv-version`)에서 TV 버전을 정한다. 둘이 다르거나 둘 다 없으면 압축을 풀기 전에 멈춘다
- TV 버전을 `.platform-installed`에 기록(`Profile: tv-samsung`, `Source: <zip>`)하고 `.tv-sdk-installed` 마커를 쓴다

**의존성:** `tizen-sdk-install` (Tizen SDK가 먼저 설치되어야 함)

---

### 19. tizen-update-package

**설명:** 설치된 Tizen SDK 패키지의 새 버전을 확인하고 업데이트. pkg_list 파일을 다운로드하여 `.package/*.manifest` 파일과 버전을 비교 후 업데이트.

**사용 시점:** 설치된 SDK 패키지 업데이트.

**파라미터:**

| 파라미터 | 타입    | 기본값  | 설명                               |
| -------- | ------- | ------- | ---------------------------------- |
| `force`  | boolean | `false` | 이미 최신 버전이어도 강제 업데이트 |
| `dryRun` | boolean | `false` | 업데이트 없이 변경 사항만 확인     |

**CLI 러너:**

```
node <plugin>/lib/cli/update-package-cli.js [--force] [--dry-run]
```

**자동화 단계:**

1. Tizen SDK 설치 여부 확인
2. OS에 맞는 pkg_list 파일 다운로드 (windows-64 / ubuntu-64 / macos-64)
3. `.package/*.manifest` 파일 스캔하여 설치된 패키지 및 버전 파악
4. pkg_list와 설치된 버전을 비교하여 업데이트 가능한 패키지 식별
5. (dry-run이 아닌 경우) 새 버전 다운로드 및 설치, manifest 업데이트

**의존성:** `tizen-sdk-install` (Tizen SDK가 먼저 설치되어야 함)

---

### 20. tizen-sdb-helper

**설명:** Tizen 디바이스에 대한 자연어 요청을 올바른 sdb 명령으로 매칭 — 셸, 포트 포워드, root 토글, 리부트, 화면 상태 등 — 파괴적 작업은 확인 게이트(confirmed gate) 적용. 로그 요청(보기/저장/지우기)은 `tizen-dlog-analyzer`(`log-dump`, `log-clear`)로 핸드오프.

**사용 시점:** 연결된 디바이스에 임시 sdb 명령 실행 (로그, 셸, 포트 포워딩, 디바이스 전원 제어). 일부 intent(screenshot, install/uninstall, list devices, connect/disconnect)는 sdb-helper가 매칭하되 더 풍부한 파이프라인을 제공하는 전용 스킬로 핸드오프합니다. 파일 전송은 `tizen-file-transfer` 스킬을 직접 사용하세요.

**파라미터:**

| 파라미터  | 타입   | 기본값   | 설명                                              |
| --------- | ------ | -------- | ------------------------------------------------- |
| `request` | string | _(필수)_ | 자연어 sdb 요청 (예: "list devices", "tail logs") |
| `serial`  | string | `null`   | 타겟 디바이스 시리얼 (생략 시 자동 선택)          |

**CLI 러너:**

```
node <plugin>/lib/cli/sdb-helper-cli.js --request <text> [--serial <serial>]
```

**CLI 예제:**

```bash
node .../sdb-helper-cli.js --request "run shell command ls -la"
node .../sdb-helper-cli.js --request "open a shell" --serial emulator-26101
node .../sdb-helper-cli.js --request="reboot the device" --serial=emulator-26101
```

**자동화 단계:**

1. 설정된 SDK 경로에서 sdb 바이너리 해석
2. 자연어 요청을 sdb intent로 매칭 (25+ intent 패턴)
3. 연결된 디바이스 자동 감지 (또는 제공된 시리얼 사용)
4. 읽기 전용 intent: sdb 명령 실행 후 출력 반환
5. 게이트된 intent (reboot, factoryreset, root on 등): 확인용으로 명령 반환, 실행하지 않음
6. 핸드오프 intent: 실행 대신 `suggested_skill`이 포함된 success envelope 반환:
   - `list-devices` → `tizen-device-manager` (에뮬레이터 폴백)
   - `connect`/`disconnect` → `tizen-remote-device` (북마크 관리)
   - `install`/`uninstall` → `tizen-install-app` (패키지 설치 파이프라인)
   - `screenshot` → `tizen-screenshot` (컨트롤 패널 제거 + 스티칭)
7. 명령, 출력, 디바이스 정보가 포함된 Standard JSON Envelope 반환

**응답 (성공, 읽기 전용 intent):**

```json
{
  "status": "success",
  "result": {
    "intent": "log-stream",
    "command": "sdb -s \"emulator-26101\" dlog -v threadtime",
    "device_serial": "emulator-26101",
    "output": "...",
    "gated": false
  },
  "command": "tizen-sdk sdb-helper"
}
```

**응답 (성공, 게이트된 intent — 미실행):**

```json
{
  "status": "success",
  "result": {
    "intent": "reboot",
    "gated": true,
    "command": "sdb -s \"emulator-26101\" shell reboot",
    "device_serial": "emulator-26101",
    "message": "This is a gated action. Confirm before running."
  },
  "command": "tizen-sdk sdb-helper"
}
```

**의존성:** `tizen-sdk-init` (SDK 경로가 설정되어 있어야 함)

---

### 21. tizen-file-transfer

**설명:** sdb push/pull로 호스트 컴퓨터와 연결된 Tizen 디바이스/에뮬레이터 간 파일/디렉토리 전송.

**사용 시점:** 디바이스로 파일 복사(push, 호스트→디바이스) 또는 디바이스에서 파일 가져오기(pull, 디바이스→호스트).

**파라미터:**

| 파라미터     | 타입    | 기본값                    | 설명                                                   |
| ------------ | ------- | ------------------------- | ------------------------------------------------------ |
| `direction`  | string  | _(필수)_                  | `push` (호스트→디바이스) 또는 `pull` (디바이스→호스트) |
| `localPath`  | string  | _(push 필수; pull은 `-`)_ | 로컬(호스트) 경로 (pull에서 `-`면 기본값 `.` 사용)     |
| `remotePath` | string  | _(필수)_                  | 원격(디바이스) 경로                                    |
| `serial`     | string  | `null`                    | 디바이스 시리얼 (생략 시 자동 선택)                    |
| `withUtf8`   | boolean | `false`                   | UTF-8 인코딩 경로 처리                                 |

**CLI 러너:**

```
node <plugin>/lib/cli/file-transfer-cli.js <push|pull> <localPath|-> <remotePath> [serial] [--with-utf8]
node <plugin>/lib/cli/file-transfer-cli.js push "/path/to/local" "/path/on/device"
node <plugin>/lib/cli/file-transfer-cli.js pull - "/path/on/device"
```

**의존성:** `tizen-sdk-init` (sdb 필요), `tizen-device-manager` (연결된 디바이스 필요)

---

### 22. tizen-remote-device

**설명:** 로컬 네트워크에서 Tizen 디바이스 검색(SDB 포트 26101 TCP 스윕), sdb 네트워크 연결/해제, Tizen Studio Device Manager의 원격 디바이스 북마크 목록(add/edit/remove/list-saved) 관리.

**사용 시점:** USB 대신 네트워크로 TV/디바이스 연결, 네트워크에서 Tizen 디바이스 탐색, 원격 디바이스 북마크 저장/이름 변경.

**파라미터:**

| 파라미터  | 타입   | 기본값                                      | 설명                                                                            |
| --------- | ------ | ------------------------------------------- | -------------------------------------------------------------------------------- |
| `action`  | string | `'scan'`                                    | `scan`, `connect`, `disconnect`, `list`, `add`, `remove`, `edit`, `list-saved`   |
| `subnet`  | string | _(전체 로컬 서브넷)_                        | 스캔할 /24 프리픽스 (scan 전용, 예: `192.168.1`)                                 |
| `ip`      | string | _(connect/disconnect/add/remove/edit 필수)_ | 디바이스 IPv4 주소 (edit에서는 기존 북마크 식별용)                               |
| `port`    | number | `26101`                                     | SDB 포트                                                                         |
| `timeout` | number | `3000`                                      | 호스트당 TCP 타임아웃 (ms, scan 전용, 100–30000)                                 |
| `name`    | string | _(add 필수)_                                | 북마크 표시 이름 (edit에서는 새 이름)                                            |
| `newIp`   | string | `null`                                      | edit 전용: 북마크를 옮길 IPv4 주소                                               |
| `newPort` | number | `null`                                      | edit 전용: 북마크를 옮길 SDB 포트                                                |

**CLI 러너:**

```
node <plugin>/lib/cli/remote-device-cli.js <scan|connect|disconnect|list|add|remove|edit|list-saved> [subnet|ip] [--port N] [--timeout MS] [--connected-only] [--saved-only] [--name NAME] [--new-ip IP] [--new-port N]
```

**참고:** `scan`은 SDK 없이 동작하는 순수 TCP 스윕이며, `connect`/`disconnect`/`list`는 sdb(설치된 SDK + `tizen-sdk-init`)가 필요합니다. `add`/`remove`/`edit`/`list-saved`는 Device Manager의 `remote_device_scan.list`를 직접 읽고 쓰므로 sdb가 필요 없습니다.

**의존성:** `tizen-sdk-init` (connect/disconnect/list에만 필요; scan과 북마크 관리는 의존성 없음)

---

### 23. tizen-sdk-install-custom-repo

**설명:** 타임존으로 자동 선택되는 CDN 미러 대신 **사용자가 지정한 패키지 저장소 URL**(사내 미러, 빌드 서버 산출물, 로컬 HTTP 서버)에서 Tizen SDK를 설치합니다. URL은 먼저 검증되며, `pkg_list_{OS}-64` 또는 `pkg_list_{OS}-32`를 제공하지 않으면 **아무것도 다운로드하기 전에** 설치가 거부됩니다. 저장소 URL 검증만 단독으로도 수행할 수 있습니다.

**사용 시점:** 사내/팀 미러 또는 특정 SDK 빌드에서 설치할 때, 또는 어떤 URL이 사용 가능한 Tizen 패키지 저장소인지 확인할 때.

**파라미터:**

| 파라미터          | 타입    | 기본값                  | 설명                                                                    |
| ----------------- | ------- | ----------------------- | ----------------------------------------------------------------------- |
| `repoUrl`         | string  | _(필수)_                | `pkg_list_{OS}-{64,32}`를 제공하는 패키지 저장소 base URL                |
| `platformVersion` | string  | _(pkg_list 최신 버전)_  | Tizen 플랫폼 버전 (예: `10.0`, `11.0`)                                  |
| `force`           | boolean | `false`                 | 강제 재설치 — 이미 설치된 SDK의 저장소를 바꾸려면 **반드시 필요**        |

**CLI 러너:**

```
node <plugin>/lib/cli/sdk-install-custom-repo-cli.js <repo-url> [platform-version] [--force]
node <plugin>/lib/cli/validate-repo-url-cli.js <repo-url>          # 검증만
```

tizen-cli 명령:

```
tizen-cli tizen-sdk sdk-install-custom-repo --repo-url <url> [--platform-version 11.0] [--force]
tizen-cli tizen-sdk validate-repo-url --repo-url <url>
tizen-cli tizen-sdk sdk-install --repo-url <url>            # 동일한 흐름의 단축 형태
```

**저장소 URL 규칙:**

Tizen 패키지 저장소는 루트에 패키지 목록 파일을 제공합니다:

```
{REPO_URL}/pkg_list_{OS}-{ARCH}      OS = windows | ubuntu | macos      ARCH = 64 | 32
```

`-64`를 먼저, 그다음 `-32`를 확인합니다(32비트만 제공하는 미러도 동작). 확인은 HEAD 요청으로 하고, HEAD를 거부하는 서버에는 1바이트 range GET으로 대체합니다. 현재 OS용 pkg_list를 제공하지 않는 URL은 **선제적으로 거부**됩니다 — 그대로 진행하면 약 100개 패키지 다운로드가 실패하고 SDK가 반쯤 설치된 상태로 남기 때문입니다. `http://`와 `https://`만 지원하며, URL은 pkg_list 파일이 아니라 그 파일이 **들어 있는 디렉터리**여야 합니다.

**사전 체크 흐름:**

```
1. Node.js 체크 → 미설치(`node_not_found`) 또는 v18 미만(`node_version_unsupported`)이면 OS별 설치 가이드와 함께 중단, v18–v21은 결과의 `warnings`에 22+ 업그레이드 경고를 담고 계속, v22+는 계속
2. 저장소 URL 검증 (pkg_list_{OS}-{64,32}) → 유효하지 않으면 중단 (다운로드 없음)
3. SDK 이미 설치됨? → success + "저장소를 바꾸려면 --force 필요" 경고
4. 디스크 공간 체크 (15 GB, 설치 드라이브) → 부족 시 상세 정보와 함께 중단
5. Phase 2(백그라운드 설치)용 설치 명령 반환
```

**스크립트:**

| 파일                                                                        | 플랫폼                |
| --------------------------------------------------------------------------- | --------------------- |
| `scripts/tizen-sdk-install-custom-repo/tizen-sdk-install-custom-repo.sh`    | Linux / macOS / WSL2  |
| `scripts/tizen-sdk-install-custom-repo/tizen-sdk-install-custom-repo.ps1`   | Windows PowerShell    |

두 스크립트는 검증 전용 프런트엔드입니다. URL 검증을 통과하면 `--repo-url` / `-RepoUrl`을 붙여 `tizen-sdk-install`에 위임하고, 실제 설치는 기존 설치 스크립트가 수행합니다. 기존 설치 스크립트도 이 플래그를 직접 받으며, 검증만 수행하는 `--validate-repo-url` / `-ValidateRepoUrl` 모드가 있습니다.

**응답 (검증 성공 - 예시 사설 미러):**

```json
{
  "status": "success",
  "result": {
    "repository_url": "http://mirror.example.com/packages/tizen_sdk_11.0",
    "valid": true,
    "pkg_list_file": "pkg_list_ubuntu-64",
    "pkg_list_url": "http://mirror.example.com/packages/tizen_sdk_11.0/pkg_list_ubuntu-64",
    "probed_urls": ["http://mirror.example.com/packages/tizen_sdk_11.0/pkg_list_ubuntu-64"]
  },
  "command": "tizen-sdk validate-repo-url"
}
```

**응답 (설치 성공):**

```json
{
  "status": "success",
  "result": {
    "packages": [
      { "name": "Tizen SDK 10.0", "status": "installed", "version": "10.0", "profiles": ["tizen"] },
      { "name": "Tizen SDK 11.0", "status": "installed", "version": "11.0", "profiles": ["tizen"] }
    ],
    "repository_url": "http://mirror.example.com/packages/tizen_sdk_11.0",
    "installation_status": "completed"
  },
  "command": "tizen-sdk sdk-install-custom-repo"
}
```

**`result.packages`:** 사용자가 설치한 플랫폼 버전마다 `Tizen SDK X.Y` 항목이 하나씩(오래된 버전부터) 있습니다. `.platform-installed`에 기록된 버전(sdk-install, platform-install, 두 TV 설치기가 설치할 때마다 버전·`Profile`·`Installed by`·`Source`를 담은 블록을 덧붙입니다)과, `platform-install`이 아직 끝나지 않은 버전입니다. 항목마다 `platform-install --list`와 같은 `status`(`installed`, `incomplete`, 기록된 폴더가 지워졌으면 `not_installed`)와 `profiles`(디스크에 있는 기록된 프로필: `tizen`, 그 버전에 TV 확장을 설치했으면 `tv-samsung`)를 가집니다. TV 확장이 예전 버전용으로 함께 깔아 두는 `tv` / `tv-samsung` 폴더(2.4 … 9.0)는 항목이 아닙니다. 기록이 생기기 전에 설치한 SDK도 기본 설치 플랫폼(TV가 아닌 내용이 있는 가장 높은 버전)과 `.tv-sdk-installed`에 적힌 TV 버전은 그대로 보고하며, `sdk-install`과 TV 설치기는 자기 블록을 쓰기 전에 이 둘을 먼저 기록합니다. 요약에서는 모든 항목을 프로필과 함께 한 줄에 적습니다(예: `installed: 9.0 (tv-samsung), 10.0 (tizen, tv-samsung), 11.0 (tizen)`).

**참고:** repository_url은 루트에서 `pkg_list_{OS}-{64,32}`를 제공하는 어떤 서버든 될 수 있습니다. 예:
- `http://mirror.example.com/packages/tizen_sdk_11.0/` (SDK 11.0 미러)
- `http://mirror.example.com/packages/tizen_studio_6.5/` (SDK 10.0 MR / Tizen Studio 6.5 미러)
- `http://localhost:8000/` (저장소 덤프를 서빙하는 로컬 HTTP 서버)

**응답 (유효하지 않은 저장소 URL):**

```json
{
  "status": "failure",
  "errors": [
    {
      "error_code": "TIZEN_SDK_REPO_E002",
      "error_category": "repo_url_unreachable",
      "message": "Not a valid Tizen package repository: https://example.com/repo. Neither pkg_list_{OS}-64 nor pkg_list_{OS}-32 could be fetched from it.",
      "details": [
        "[INFO]  Probing https://example.com/repo/pkg_list_ubuntu-64",
        "[INFO]  Probing https://example.com/repo/pkg_list_ubuntu-32"
      ]
    }
  ],
  "command": "tizen-sdk sdk-install-custom-repo"
}
```

**에러 분류:**

| `error_category`       | 의미                                                                                |
| ---------------------- | ----------------------------------------------------------------------------------- |
| `repo_url_invalid`     | URL 누락/형식 오류, http(s) 아닌 스킴, 또는 pkg_list 파일 자체를 가리킴             |
| `repo_url_unreachable` | 형식은 맞지만 `pkg_list_{OS}-{64,32}`를 제공하지 않음 (잘못된 URL 또는 VPN/프록시 필요) |

**후속 영향:** 설치 시 사용자 지정 URL이 `{SDK_PATH}/.package/repository.info`에 기록되고, `tizen-update-package`와 `tizen-download-emulator-package`가 이 파일을 읽습니다. 따라서 이후 패키지 업데이트와 에뮬레이터 패키지도 **같은 사용자 지정 저장소**에서 내려받습니다.

**의존성:** 없음 (`tizen-sdk-install`의 대체 진입점)

**상세 문서:** [sdk-install/CUSTOM_REPOSITORY_INSTALL.md](sdk-install/CUSTOM_REPOSITORY_INSTALL.md)

---

### 24. tizen-playwright-test

**설명:** Tizen 웹앱(.wgt)에 대한 Playwright 자동화 테스트 실행/스캐폴딩 (RWI/CDP 기반).

**사용 시점:** Web (HTML/JS/CSS) 앱의 자동화 테스트(assertion, E2E, UI 자동화). Native/.NET 앱에는 사용 금지 (웹 런타임이 없어 Playwright가 attach할 수 없음). 인터랙티브 디버깅은 `tizen-webapp-debug` 사용.

**파라미터:**

| 파라미터       | 타입    | 기본값                                  | 설명                                                     |
| -------------- | ------- | --------------------------------------- | -------------------------------------------------------- |
| `appId`        | string  | _(실행 시 필수)_                        | Tizen 웹앱 ID (예: `abcDEF1234.MyWebApp`)                |
| `testFile`     | string  | `<projectDir>/tizen-playwright.test.js` | node로 실행할 테스트 스크립트 (.js/.mjs/.cjs)            |
| `projectDir`   | string  | cwd / testFile의 디렉터리               | 테스트 프로젝트 (실행 cwd; node_modules에 playwright 필요) |
| `port`         | number  | `9222`                                  | 디바이스 RWI 포트로 포워딩할 호스트 포트                 |
| `serial`       | string  | `''`                                    | 디바이스 시리얼 (생략 시 자동 선택)                      |
| `setupTimeout` | number  | `30`                                    | CDP 셋업 준비 대기 (초, 1-300)                           |
| `timeout`      | number  | `120`                                   | 테스트 실행 타임아웃 (초, 1-600)                         |
| `skipSetup`    | boolean | `false`                                 | 이미 살아있는 CDP 엔드포인트 재사용 (디버그 재실행 생략) |
| `scaffold`     | boolean | `false`                                 | 테스트 파일(+package.json) 생성만 하고 종료              |
| `force`        | boolean | `false`                                 | 기존 스캐폴딩 테스트 파일 덮어쓰기 (scaffold와 함께)     |

**CLI 러너:**

```
node <plugin>/lib/cli/playwright-test-cli.js --app-id <appId> --project-dir <dir> [--test-file <path>] [--port 9222] [--serial <serial>] [--timeout 120] [--no-setup]
node <plugin>/lib/cli/playwright-test-cli.js --scaffold --project-dir <dir> [--app-id <appId>] [--force]
```

**자동화 단계:**

1. 테스트 파일 해석 (없으면 `--scaffold` 안내) + 테스트 프로젝트에서 playwright 의존성 확인 (없으면 `dependency_missing`)
2. CDP 셋업 — `tizen-webapp-debug` 흐름 재사용 (디바이스 확인, wgt 검증, 디버그 모드 재실행, 포트 포워딩, 엔드포인트 검증); `--no-setup`이면 엔드포인트 프로브만
3. `node <testFile>`을 테스트 프로젝트 cwd에서 스폰 (`TIZEN_CDP_ENDPOINT`/`TIZEN_CDP_PORT`/`TIZEN_APP_ID` 환경변수 전달)
4. exit code + `TEST_RESULT:` 마커 → 성공 / `test_failed` / `test_timeout` / `inspector_not_available`(ECONNREFUSED = 앱 재시작) 매핑

**중요:** Playwright는 **테스트 프로젝트의 node_modules**에서 해석됩니다 — 플러그인에는 절대 설치하지 마세요. 스캐폴딩된 템플릿은 실행 중인 앱 페이지에 attach만 하며(`connectOverCDP` → `contexts()[0].pages()[0]`), 절대 `page.goto()`/`newPage()`를 호출하지 않습니다.

**의존성:** `tizen-install-app` (앱이 설치되어야 함), 테스트 프로젝트에 `npm install playwright`

---

### 25. tizen-platform-install

**설명:** Tizen 패키지 저장소에서 Tizen 플랫폼 패키지(`TIZEN-{Version}`)를 다운로드/설치. 저장소 URL은 `repository.info`에서 읽음. Tizen SDK가 먼저 설치되어 있어야 함.

**사용 시점:** Tizen 플랫폼 패키지 설치 (Native 프로젝트 빌드에 필요).

**파라미터:**

| 파라미터          | 타입    | 기본값             | 설명                                    |
| ----------------- | ------- | ------------------ | ---------------------------------------- |
| `platformVersion` | string  | _(최신 자동 감지)_ | Tizen 플랫폼 버전 (예: `10.0`, `11.0`)   |
| `force`           | boolean | `false`            | 이미 설치되어 있어도 강제 재설치         |

**CLI 러너:**

```
node <plugin>/lib/cli/platform-install-cli.js [--platform-version <version>] [--force]
```

**사전 체크 흐름:**

```
1. Tizen SDK 설치 여부 확인 (sdk.info) → 미설치 시 중단
2. 플랫폼 패키지 이미 설치? (`platforms/tizen-X.Y`에 `common` / `tv` / `tv-samsung*` 외의 프로필이 있고 `.platform-installing-X.Y`가 없음) → 설치 시 success 반환
3. 플랫폼 패키지 설치 스크립트 명령 반환 (suggested_fix) — Phase 2 background 실행
```

**설치 스크립트 동작:** `.package/repository.info`의 미러 URL(없으면 공식 저장소)에서 `pkg_list_{OS}`를 받아, 지정한 `--platform-version`(또는 최신)의 `TIZEN-{version}` 플랫폼 패키지와 모든 `Install-dependency` 패키지를 다운로드하여 SDK 루트에 `data/`를 병합하고, 성공 시 `.platform-installed` 마커를 생성.

**의존성:** `tizen-sdk-install` (Tizen SDK가 먼저 설치되어야 함)

---

### 26. tizen-download-mobile-platform

**설명:** Tizen 패키지 저장소에서 Tizen 모바일 플랫폼 패키지(`MOBILE-{version}`)를 다운로드/설치. IOT-Headed 확장 패키지도 옵션으로 지원.

**사용 시점:** Tizen 모바일 플랫폼 패키지 설치 (모바일 디바이스 대상 개발), IOT-Headed 확장 설치.

**파라미터:**

| 파라미터            | 타입    | 기본값             | 설명                                              |
| ------------------- | ------- | ------------------ | ------------------------------------------------- |
| `platformVersion`   | string  | _(최신 자동 감지)_ | Tizen 모바일 플랫폼 버전 (예: `10.0`, `11.0`)     |
| `includeIotHeaded`  | boolean | `false`            | IOT-Headed 확장 패키지도 함께 설치                |
| `iotHeadedVersion`  | string  | _(최신 자동 감지)_ | IOT-Headed 확장 버전                              |
| `force`             | boolean | `false`            | 이미 설치되어 있어도 강제 재설치                  |

**CLI 러너:**

```
node <plugin>/lib/cli/download-mobile-platform-cli.js [--platform-version <version>] [--include-iot-headed] [--iot-headed-version <version>] [--force]
```

**사전 체크 흐름:**

```
1. Tizen SDK 설치 여부 확인 (sdk.info) → 미설치 시 중단
2. 모바일 플랫폼 패키지 이미 설치? (.mobile-platform-installed 마커) → 설치 시 success 반환
3. 모바일 플랫폼 패키지 다운로드 스크립트 명령 반환 (suggested_fix) — Phase 2 background 실행
```

**IOT-Headed 확장 (선택):** `--include-iot-headed`를 지정하면 `extension_info.xml`에서 IoT Headed 저장소 URL을 파싱하여 IOT-Headed 패키지와 의존성을 함께 다운로드/설치합니다.

**의존성:** `tizen-sdk-install` (Tizen SDK가 먼저 설치되어야 함)

---

### 27. tizen-install-rootstrap

**설명:** ZIP 파일에서 커스텀 루트스트랩 패키지를 Tizen SDK에 설치. 보안 검증(경로 순회, 심볼릭 링크 거부)을 포함.

**사용 시점:** 크로스 컴파일용 커스텀 루트스트랩 설치 (Native 프로젝트 빌드에 필요).

**파라미터:**

| 파라미터  | 타입    | 기본값    | 설명                           |
| --------- | ------- | --------- | ------------------------------ |
| `zipPath` | string  | _(필수)_  | 루트스트랩 ZIP 파일 경로       |
| `force`   | boolean | `false`   | 이미 설치되어 있어도 강제 재설치 |

**CLI 러너:**

```
node <plugin>/lib/cli/install-rootstrap-cli.js --zip-path <zipPath> [--force]
```

**자동화 단계:**

1. ZIP 파일 경로 검증 (경로 순회, 심볼릭 링크 거부)
2. Tizen SDK 설치 여부 확인 → 미설치 시 중단
3. 임시 디렉터리에 ZIP 압축 해제
4. ZIP 구조 감지 (`data/` 또는 `tizen-studio/`)
5. 루트스트랩 XML 메타데이터 파싱 (profile, version, device, type)
6. `tools/` 폴더를 SDK에 복사
7. `platforms/` 폴더를 SDK에 복사
8. `tizen-studio` 구조인 경우: 네이티브 패키지 확인 후 `tizen-7.0`으로 복사
9. 성공 시 `.rootstrap-installed` 마커 생성

**지원 ZIP 구조:**

- `data/` 레이아웃 — 표준 루트스트랩 패키지
- `tizen-studio/` 레이아웃 — 네이티브 개발 패키지 필요

**의존성:** `tizen-sdk-install` (Tizen SDK가 먼저 설치되어야 함)

---

### 28. tizen-dlog-analyzer

**설명:** Tizen 디바이스의 dlog를 지속적으로 수집·분석하여 크래시/예외를 자동 감지. AI 기반 루트 코즈 분석 및 해결책 제안. 앱별 로그 수집 및 런타임 에러(E/F 우선순위) 분석도 지원.

**사용 시점:** 실행 중인 앱의 크래시/예외 모니터링, dlog 기반 근본 원인 분석, 앱 PID로 필터링된 로그 수집, 런타임 에러 분석. 에뮬레이터 또는 디바이스가 필요.

**파라미터:**

| 파라미터      | 타입   | 기본값   | 설명                                                                     |
| ------------- | ------ | -------- | ------------------------------------------------------------------------ |
| `action`      | string | _(필수)_ | `start`, `stop`, `check`, `status`, `app-launch`, `app-terminate`, `dlog-collect`, `stop-collect`, `error-analyze`, `app-log`, `search`, `device-profile`, `investigate`, `probe`, `snapshot`, `timeline`, `kernel`, `log-dump`, `log-clear`, `crash-report` 중 하나 |
| `subcommand`  | string | _(start 전용)_ | `dlog-collect`, `exception-detect`, `start-monitoring` (권장). probe: `list`/`run`. snapshot: `create`/`list`/`compare`/`delete`. kernel: `collect`(백그라운드)/`stop`/`analyze`. timeline: `show`/`report`/`analyze`/`export`     |
| `app-id`      | string | _(앱 액션)_ | Tizen 앱 ID (예: org.example.myapp). app-launch, app-terminate, dlog-collect, error-analyze, app-log에 필수; investigate는 선택(앱 범위 조사) |
| `symptoms`    | string | `null`   | investigate 전용: 사용자의 증상 표현 그대로 (예: "300% cpu, video not playing") — 실행할 프로브 번들을 선택 |
| `pattern`     | string | _(search 필수)_ | search 전용: 찾을 텍스트(여러 개 가능, 기본은 하나라도 일치; `--regex`면 Python 정규식). `--category`, `--priority`, `--since`, `--context <n>`, `--count`, `--format json`으로 범위·출력 조정 |
| `process`     | string | `null`   | crash-report 전용: 이 앱 ID 또는 프로세스 이름의 덤프만 (예: `deviced` — 시스템 데몬은 앱 ID가 필요 없음). `app-id`는 별칭. 기본값: 모든 프로세스 |
| `dump-dir`    | string | `null`   | crash-report 전용: `/opt/usr/share/crash/dump`, `/run/crash/dump` 외에 추가로 검색할 디바이스 디렉터리 (반복 가능) |
| `limit`       | number | `3`      | crash-report 전용: 열어 볼 최신 덤프 개수 (`0` = 전부) |
| `format`      | string | `null`   | error-analyze 전용: `summary` (요약 라인만), `details` (상세 항목만), 생략 시 둘 다  |
| `serial`      | string | `null`   | sdb 디바이스 시리얼 (생략 시 자동 선택)                                  |

**CLI 러너:**

```
node <plugin>/lib/cli/dlog-analyzer-cli.js <action> [subcommand] [serial]
node <plugin>/lib/cli/dlog-analyzer-cli.js start start-monitoring
node <plugin>/lib/cli/dlog-analyzer-cli.js check
node <plugin>/lib/cli/dlog-analyzer-cli.js stop
node <plugin>/lib/cli/dlog-analyzer-cli.js app-launch <app-id>
node <plugin>/lib/cli/dlog-analyzer-cli.js app-terminate <app-id>
node <plugin>/lib/cli/dlog-analyzer-cli.js dlog-collect <app-id>
node <plugin>/lib/cli/dlog-analyzer-cli.js stop-collect
node <plugin>/lib/cli/dlog-analyzer-cli.js error-analyze <app-id> [format]
node <plugin>/lib/cli/dlog-analyzer-cli.js app-log <app-id> [--since <s>] [--until <s>] [--priority <p>] [--tag <t>] [--keyword <k>]
node <plugin>/lib/cli/dlog-analyzer-cli.js search <pattern> [pattern ...] [--regex] [--category <app-id>] [--context <n>] [--priority <p>] [--since <s>] [--count] [--format json]
node <plugin>/lib/cli/dlog-analyzer-cli.js device-profile [--refresh]
node <plugin>/lib/cli/dlog-analyzer-cli.js investigate [app-id]
node <plugin>/lib/cli/dlog-analyzer-cli.js probe list|run [probe-id]
node <plugin>/lib/cli/dlog-analyzer-cli.js snapshot create|list|compare|delete [id1] [id2]
node <plugin>/lib/cli/dlog-analyzer-cli.js timeline show|report|analyze|export
node <plugin>/lib/cli/dlog-analyzer-cli.js kernel collect|stop|analyze
node <plugin>/lib/cli/dlog-analyzer-cli.js crash-report [--process <name> | --app-id <id>] [--dump-dir <dir>]... [--limit <n>] [--lines <n>] [--output <dir>]
```

**워크플로우 (백그라운드 모니터링):**

1. **모니터링 시작** (`start start-monitoring`) — 앱 실행 전에 백그라운드에서 dlog 수집/분석 시작
2. **앱 실행** — 모니터링이 켜진 상태에서 앱을 실행하여 시작 로그부터 캡처
3. **사용자 피드백 대기** — 앱 정상 동작 시 `stop`, 문제 발생 시 `check`로 분석 결과 확인
4. **분석 결과 확인** (`check`) — 크래시/예외 분석 결과를 읽고 해결책 제안
5. **수정 적용** → **재빌드** → **재설치/재실행** → **재확인** (`check`) — 문제 해결까지 반복
6. **모니터링 종료** (`stop`) — 백그라운드 프로세스 정리

**워크플로우 (앱별 로그 분석 — 사용자가 앱 ID를 지정한 경우):**

1. **앱 실행** (`app-launch <app-id>`) — 특정 앱을 실행하고 PID 획득 (약간의 지연 있음)
2. **백그라운드 수집 시작** (`dlog-collect <app-id>`) — 앱 PID로 필터링된 로그를 백그라운드로 수집 시작, `<sdk-data>/dloganalyzer/app/<app-id>/<app-id>.hot.log`에 저장 (SDK 데이터 경로는 `~/.tizen.sdk.path.config` → `sdk.info`의 `TIZEN_SDK_DATA_PATH` 또는 `<sdk>-data`에서 결정)
3. **사용자에게 앱 사용 요청 — 그리고 턴 종료** — 앱을 사용하며 이슈를 재현하도록 안내하고 "재현 완료 — 에러/크래시 발생" 또는 "아무 일 없음" 두 가지 선택지 제시. `sleep`·폴링·같은 턴의 `stop-collect` 금지 (가드 훅이 러너 주변의 타이머 대기를 차단)
4. **수집 중지 및 분석 — 에러부터** — 사용자가 보고하면 `stop-collect`로 수집을 중지한 뒤 `error-analyze <app-id> summary`로 E/F 우선순위 항목 분석 (tag+message 기준 중복 제거 및 발생 횟수 계산). 증상이 설명되지 않을 때만 확대: `error-analyze <app-id> details` → 필터를 건 `app-log <app-id> --priority W --since 10m --max-lines 300`. 항상 분석 명령을 사용하고 로그 파일을 직접 읽지 않으며, `app-log`로 시작하지 않음.
5. **앱 종료** (`app-terminate <app-id>`) — 정리

**워크플로우 (증상 조사 — 크래시, 멈춤, CPU 급증, 메모리, 동영상 재생 안 됨):**

문제 보고는 에뮬레이터·디바이스가 언급되어도 이 스킬의 일입니다 (`tizen-device-manager`는 디바이스 목록·에뮬레이터 종료 전용 — 라우팅 훅이 그런 프롬프트를 되돌려 보냄).

1. **예비 조사** (`investigate --symptoms "<사용자 표현>" [app-id]`) — 증상에 맞는 프로브와 기존 로그로 가설을 세웁니다. `confidence: confirmed`여도 수집·앱 실행·사용자 재현을 생략하지 않습니다.
2. **새 로그 수집 후 앱 실행** — `start start-monitoring`, `kernel collect`(CPU / 멈춤 / 메모리 / 그래픽 / 드라이버 증상), 이어서 `app-launch <app-id>`; 같은 시리얼에서 성공 여부를 확인합니다. 실행 상태 유지는 사용자가 요청한 경우에만 허용합니다. dlog 수집기는 한 번에 하나만 실행: `dlog-collect <app-id>`는 시스템 모니터 없는 앱 전용 세션의 대안입니다.
3. **재현 요청 — 턴 종료 후 응답 대기** — "(1) 재현 완료, 발생했어요 / (2) 아무 일 없었어요"; 실패한 동작과 대략적인 시각도 요청합니다. 응답 전에는 중지·분석·추가 프로브를 실행하지 않습니다.
4. **응답 후 중지 및 분석** — 시스템 모니터는 `stop`, 앱 전용은 `stop-collect`, 커널 수집 시 `kernel stop`; 앱 전용 로그는 `error-analyze <app-id> summary`, 모니터는 `check`, 커널은 `kernel analyze`로 분석합니다. 이번 재현 시간대와 상관 분석 후 필요하면 `investigate`나 프로브를 다시 실행합니다. 증상이 없었다면 **재현되지 않음**으로 보고합니다. 설명되지 않을 때만 확대합니다: 특정 문자열 `search` → 프로브; 앱 전용 수집이면 `error-analyze … details`와 필터를 건 `app-log`도 사용합니다 (모니터만 켠 경우 `no_logs`).
5. **보고서**(사용자 언어 템플릿) → 다음 단계 안내 → 완료 시 `stop`

사용자가 저장 로그만 분석하도록 명시하거나 실시간 재현을 거절한 경우에만
이 과정을 생략할 수 있습니다. 그 한계를 밝히고 원인 판단은 잠정적으로 유지합니다.

커널 로그는 항상 `kernel collect` → `kernel stop` → `kernel analyze` (`sdb shell dmesg` 금지); 프로브는 `investigate` / `probe run` (`sdb shell top / ps / free` 직접 입력 금지).

**액션 설명:**

| 액션            | 설명                                                          |
| --------------- | ------------------------------------------------------------- |
| `start`         | 백그라운드에서 바이너리를 실행하고 출력을 임시 파일에 캡처   |
| `stop`          | 실행 중인 백그라운드 프로세스 종료                            |
| `check`         | 임시 파일에서 최신 분석 결과 읽기                             |
| `status`        | 백그라운드 프로세스 실행 여부 확인                            |
| `app-launch`    | `sdb shell app_launcher -s`로 디바이스에서 Tizen 앱 실행      |
| `app-terminate` | `sdb shell app_launcher -k`로 실행 중인 Tizen 앱 종료        |
| `dlog-collect`  | 앱 PID로 필터링된 dlog를 백그라운드로 수집 시작 (앱이 실행 중이어야 함) |
| `stop-collect`  | 백그라운드 앱 dlog 수집 프로세스 종료                         |
| `error-analyze` | 수집된 앱 로그에서 E/F 우선순위 에러 분석 (중복 제거 포함) — 첫 번째 분석 호출 |
| `app-log`       | 한 앱의 전체 수집 로그 출력 (모든 우선순위, hot + cold 파일) — `error-analyze` 이후 확대용, 필터 필수 |
| `search`        | 수집된 모든 dlog 카테고리(각 앱, `_general`, `_unparsed`; 커널 제외)에서 텍스트/정규식 검색 — 어느 앱이 남겼는지 몰라도 찾고, 스택 트레이스를 포함한 엔트리 전체를 반환 (바이너리 v0.2.6+; `.hot.log`를 `grep`하지 않음) |
| `device-profile`| 연결된 디바이스의 프로필 감지 및 출력 (타입, 버전, 아키텍처, 루트, 도구) |
| `investigate`   | 일회성 1차 조사: 증상 표현 → 프로브 번들 → 상관 분석 보고서 (증상 조사의 첫 호출) |
| `probe`         | 증거 프로브 카탈로그 `list` / `run <probe-id>` 한 개 실행 (`sdb shell top/ps/free` 직접 입력 대체) |
| `snapshot`      | 시스템 스냅샷 생성, 목록 조회, 비교                          |
| `timeline`      | 스냅샷 간 프로브 히스토리 분석 및 시각화                    |
| `kernel`        | 커널 로그 `collect`(백그라운드) / `stop` / `analyze` (kmsg/dmesg — `sdb shell dmesg` 대체) |

**참고:** 백그라운드 인스턴스는 한 번에 하나만 실행 가능. 이미 실행 중이면 `start`는 `already_running` 에러 반환. 백그라운드 프로세스는 세션이 종료되어도 유지되므로 반드시 `stop`으로 종료해야 함. 앱별 로그는 `<sdk-data>/dloganalyzer/app/<app-id>/<app-id>.hot.log`에 저장됨 (네이티브 바이너리에 `--base-dir` 옵션 없음; SDK 경로 미설정 시 `sdk_path_not_set` 반환). `dlog-collect`는 앱이 실행 중이어야 함 (`pgrep`으로 PID 조회). `error-analyze`는 `dlog-collect` → `stop-collect` 이후 실행해야 함. 로그 분석은 항상 `error-analyze`로 — 로그 파일을 직접 읽지 않음. 분석 완료 시 보고서는 사용자가 작성한 언어로 한 번만 렌더링됨 (한국어로 작성 시 한국어, 그 외에는 영어) — `REPORT_TEMPLATE.md` 구조를 따름.


**의존성:** `tizen-launch-emulator` 또는 `tizen-device-manager` (실행 중인 디바이스/에뮬레이터 필요)

**상세 문서:** [debug/scenario-dlog-analyzer-walkthrough.md](debug/scenario-dlog-analyzer-walkthrough.md)

---

### 29. tizen-handoff

**설명:** 작업을 시작하기 전에 Tizen 프로젝트의 핸드오프 노트를 확인하고, 작업을 멈출 때 인계합니다 — Claude Code·Codex CLI 등 서로 다른 에이전트가 상대의 작업을 이어받을 수 있습니다.

**사용 시점:** 사용자가 에이전트를 바꿀 때("Codex가 하던 작업 이어서", "이어서 작업해줘"), 또는 다른 에이전트가 건드렸을 수 있는 프로젝트에서 Tizen 작업을 시작할 때. 다른 모든 스킬의 러너가 자신의 결과를 노트에 자동 기록하며, 이 스킬은 그 노트를 읽고 에이전트가 자신의 의도(`STATE.md`, `DECISIONS.md`)를 적는 곳입니다.

**파라미터:**

| 파라미터  | 타입   | 기본값                                            | 설명                                      |
| --------- | ------ | ------------------------------------------------- | ----------------------------------------- |
| `action`  | string | _(필수)_                                          | `show`(확인) 또는 `init`(노트 폴더 수동 생성) |
| `project` | string | 현재 디렉터리의 프로젝트(`show`); _(`init`은 필수)_ | 프로젝트 루트 또는 그 하위 폴더           |

**CLI 러너:**

```
node <plugin>/lib/cli/handoff-cli.js show [--project "<project-dir>"]
node <plugin>/lib/cli/handoff-cli.js init --project "<project-dir>"
```

**참고:** 노트는 프로젝트 **밖**인 `~/.tizen-sdk-skills/handoff/<project>-<id>/`에 저장되므로 앱에 패키징되거나 git에 커밋되지 않습니다. 러너가 처음 무언가를 기록할 때 폴더가 자동 생성되므로 별도 설정 단계가 없습니다. `STATE.md`와 `DECISIONS.md`는 에이전트가 작성하고, `LOG.md`·`BUILDS.md`·`DEVICES.md`·`DEBUG.md`·`ENVIRONMENT.md`는 러너가 추가하므로 편집하지 않습니다. 읽기 전용 호출(list, check, status)은 기록하지 않으며, 인증서 명령은 액션과 상태만 기록하고 결과 데이터는 절대 기록하지 않습니다. `TIZEN_HANDOFF=0`은 기록을 끄고, `TIZEN_HANDOFF=existing`은 폴더가 이미 있는 경우에만 기록하며, `TIZEN_HANDOFF_HOME`은 상위 폴더를 옮깁니다. 128 KB를 넘는 추가 전용 파일은 `archive/`로 이동합니다.

**의존성:** 없음 (SDK·디바이스 불필요)

---

### 30. tizen-ecp

**설명:** 실행 중인 에뮬레이터에 대해 Emulator Control Panel(ecp-cli) 요청 하나를 실행 — 플랫폼 버전이 지원하는 기기 목록 조회(`ecp-cli --version <V> --profile <P> help`), 사용 가능한 명령 조회(`help`), `battery` 등 기기 명령 실행.

**사용 시점:** 자연어로 실행 중인 에뮬레이터를 제어("배터리 상태", "배터리 50으로 설정")하거나 플랫폼 버전이 지원하는 기기를 확인("version 9.0, profile tv에서 사용 가능한 기기"). ECP 명령은 실행 중인 에뮬레이터가 반드시 필요하며, 없으면 `tizen-launch-emulator`를 가리키는 `device_not_found` 실패 봉투를 반환합니다.

**파라미터:**

| 파라미터  | 타입   | 기본값        | 설명                                                              |
| --------- | ------ | ------------- | ------------------------------------------------------------------ |
| `request`  | string | _(필수)_      | 자연어 ECP 요청 (예: "battery status")                              |
| `target`   | string | `null`        | 에뮬레이터 VM 이름 또는 `emulator-<port>` 시리얼 (생략 시 자동 선택) |
| `version`  | string | `null`        | 기기 목록 조회용 플랫폼 버전 (요청에서 추출)                         |
| `profile`  | string | `null`        | 기기 목록 조회용 프로필: tv / tizen / mobile / wearable              |

**CLI 러너:**

```
node <plugin>/lib/cli/ecp-cli.js --request <text> [--target <vm|serial>] [--version <VERSION>] [--profile <PROFILE>]
```

**CLI 예제:**

```bash
node .../ecp-cli.js --request "what devices are available for version 9.0, profile tv"
node .../ecp-cli.js --request "battery status"
node .../ecp-cli.js --request "battery set 50" --target emulator-26101
```

**의존성:** `tizen-sdk-init` (SDK 경로), 에뮬레이터 패키지(`<SDK>/tools/emulator/bin`의 `ecp-cli`), 실행 중인 에뮬레이터 (`tizen-launch-emulator`)

---

### 31. tizen-guide

**설명:** tizen-agent-skills 플러그인 사용법을 묻는 질문에 답하고 알맞은 가이드를 안내합니다. 저장소 루트 `llms.txt`에 등록된 공개 문서만 근거로 쓰고, 참고한 문서 링크를 함께 제시합니다.

**사용 사례:** "타이젠 인증서는 어떻게 만들어?", "TV 에뮬레이터 설정 가이드 어디 있어?", "웹앱 디버깅은 어떤 스킬을 써?"처럼 방법이나 개념을 묻는 질문입니다. 빌드, 설치, 에뮬레이터 생성, 디버깅 같은 실행 요청은 해당 `tizen-*` 스킬이 처리합니다.

**파라미터:** 없음 (질문 자체)

**CLI 러너:** 없음 — 문서 안내 전용입니다. 작업 폴더와 관계없이 `llms.txt`에 있는 GitHub `main`의 raw URL을 에이전트가 직접 읽습니다. 그래서 인용하는 링크가 항상 읽은 내용과 일치합니다. GitHub에 접근할 수 없을 때만 로컬 `tizen-agent-skills` clone을 읽고, 로컬 사본이 `main`과 다를 수 있다고 알립니다.

**참고:** 이후 추가되는 플러그인도 `llms.txt`에 문서를 등록하면 자동으로 안내 대상이 됩니다. 사용자 언어로 답하고 같은 언어의 문서를 우선합니다(`docs/X.md` 또는 `docs/X.ko.md` 한국어, `docs/X.en.md` 영어, 그 밖은 `X.md` 영어, `X.ko.md` 한국어). 문서에 없는 내용은 추측하지 않고 GitHub Issues로 안내합니다.

**의존성:** 없음 (SDK·디바이스 불필요, GitHub 네트워크 접근 필요, 로컬 clone은 오프라인일 때만 사용)

---

### 32. tizen-gtest

**설명:** **네이티브** Tizen 앱(`tizen_native_project.yaml`의 `project_type: test_runner`)의 Google Test(gtest)를 생성·빌드·설치·실행합니다.

**사용 사례:** "네이티브 단위 테스트 돌려줘", "gtest 프로젝트 만들어줘", "gtest 실행해줘".

**파라미터:**

| 파라미터     | 타입   | 기본값       | 설명                                             |
| ------------ | ------ | ------------ | ------------------------------------------------ |
| projectPath  | string | _(필수)_     | 기존 gtest 프로젝트, 또는 생성용 부모 디렉터리+이름 |
| deviceSerial | string | `null`       | 대상 디바이스 시리얼 (생략 시 자동 선택)          |

**CLI 러너:**

```
node <plugin>/lib/cli/project-manager-cli.js create --type native --template gtest --parent-path <dir> --name <name>
node <plugin>/lib/cli/project-manager-cli.js build --project <projectPath> --build-type Test
node <plugin>/lib/cli/project-manager-cli.js install --package <test.tpk> --run
```

**자동화 단계:**

1. 네이티브 `gtest` 템플릿으로 프로젝트 생성 (기존 프로젝트면 생략)
2. `--build-type Test` 빌드 → `<project>/test/<pkgid>-<version>-<arch>.tpk`
3. 패키지 설치 후 실행(`--run`) — test_runner 앱은 **즉시 종료되는 것이 정상**
4. `tizen-sdb-helper`로 설치된 바이너리 실행(`root on` → 실행 → `root off`)해 gtest stdout 수집
5. `[  PASSED  ]` / `[  FAILED  ]` 요약을 그대로 보고

**결과 검토:** 테스트 항목은 `src/*_test.cpp`의 `TEST(Suite, Name)` / `TEST_F(Fixture, Name)`
선언이며 프레임워크가 자동으로 찾아 등록합니다. 출력의 마지막 `[  PASSED  ] N test(s).` /
`[  FAILED  ] M tests, listed below:`가 판정이고, 각 실패 항목 앞에는 실제/기대값이 담긴
`file:line: Failure` 블록이 붙습니다 — 그것이 수정 지점입니다. `[ RUN      ]` 뒤에
`[       OK ]`/`[  FAILED  ]`가 없으면 해당 항목이 프로세스를 크래시시킨 것입니다. 실패 항목만
다시 실행하려면 4단계 실행 명령 뒤에 `--gtest_filter=Suite.Test`를 붙입니다(와일드카드 허용 —
항목 여러 개가 실패했을 때 `--gtest_filter='TestSuite.*'`로 스위트 전체를 다시 실행할 수
있습니다).

**의존성:** `tizen-create-project` (신규 생성), `tizen-build-project` (같은 러너), `tizen-install-app` (같은 러너), `tizen-sdb-helper` (결과 수집)

---

### 33. tizen-sanitizer

**설명:** **네이티브** Tizen 앱(`tizen_native_project.yaml`)을 **실기기**에서 AddressSanitizer(ASan)/LeakSanitizer(LSan)로 메모리 오류 프로파일링합니다: 계측 빌드 → 실행 → 디바이스 측 리포트 수집 → 러너 Envelope로 파싱된 결과 반환.

**사용 사례:** "메모리 오류 검사해줘", "asan 돌려줘", "메모리 누수 찾아줘", "profile memory errors".

**파라미터:**

| 파라미터      | 타입   | 기본값       | 설명                                             |
| ------------- | ------ | ------------ | ------------------------------------------------ |
| projectDir    | string | _(필수)_     | 네이티브 프로젝트 디렉터리                        |
| sanitizerType | string | _(필수)_     | `asan`(address) 또는 `lsan`(leak)                 |
| deviceSerial  | string | `null`       | 대상 디바이스 시리얼 (생략 시 자동 선택)          |

**CLI 러너:**

```
node <plugin>/lib/cli/sanitizer-cli.js start   --project <projectDir> --type <asan|lsan> [--device <serial>]
node <plugin>/lib/cli/sanitizer-cli.js stop    --project <projectDir>
node <plugin>/lib/cli/sanitizer-cli.js analyze --report <projectDir>/reportASAN.txt
```

**자동화 단계:**

1. 전제 조건: 네이티브 프로젝트, `build_type: Debug`, `gcc`/`llvm` 컴파일러, 플랫폼 규칙(gcc ≥ 10.0, llvm ≤ 9.0)
2. `start`: `cflags`+`ldflags`에 `-fsanitize=address`/`-fsanitize=leak` 주입 → 빌드·설치 → YAML 되돌리기 → `sdb launch_app <pkgId> "__AUL_SDK__ ASAN ASAN_OPTIONS=…"`로 실행
3. 사용자가 앱을 조작하는 동안 오류는 디바이스의 `<sdk_toolpath>/sanitizer-logs/`에 기록
4. `stop`: GCC의 PID별 로그를 `reportASAN.txt`로 취합 → 프로젝트로 pull → 디바이스 정리 및 계측 패키지 제거
5. Envelope에 파싱된 리포트가 담깁니다: `error_count`, 오류별 제목/부제목/스택 프레임, 사용자 코드 `file:line:column` 수정 지점. `analyze`는 디바이스 없이 기존 리포트를 다시 파싱

**결과 검토:** `report_generated: false`는 오류가 없다는 뜻(실패 아님). 시스템 프레임
(`/lib/libc.so.6+0x1df54`)은 맥락이고 사용자 코드 위치가 수정 지점입니다. `llvm-symbolizer was
not found on device` 경고는 디바이스에 llvm-symbolizer가 없어 리포트가 심볼 없이 도착한다는
뜻입니다. 이 바이너리는 SDK의 `tools/user-demand/symbolizer_<version>_<arch>.tar.gz`
(armv7l은 `armel`, i586/i686은 `i386`, `x86_64`, aarch64용 없음)에 들어 있으며, 호스트에서 풀어
디바이스의 `/usr/bin`에 push합니다.

**의존성:** `tizen-build-project` (같은 빌드 파이프라인), `tizen-install-app` (같은 설치 파이프라인), `tizen-device-manager` (디바이스 목록), `tizen-dlog-analyzer` (실시간 문제 보고는 이쪽)

**상세 문서:** [debug/scenario-sanitizer-walkthrough.md](debug/scenario-sanitizer-walkthrough.md)

---

### 34. tizen-dali-desktop

**설명:** 개발자 PC에서 DALi3 라이브러리(dalihub `dali-core`, `dali-adaptor`, `dali-ui`, master)를 빌드하고, DALi C++ 앱을 만들고 빌드해 데스크톱 창으로 실행합니다. 에뮬레이터, 패키징, 서명이 필요 없습니다.

**사용 예:** "맥에 DALi 환경 만들어줘", "DALi 앱 만들어줘", "이 DALi 앱 데스크톱에서 실행해줘". "달리 앱 만들어줘"처럼 실행 위치를 말하지 않으면 데스크톱 창인지, 에뮬레이터·기기(`tizen-create-project`의 Platform 샘플 `dali-demo`)인지 먼저 묻습니다. macOS(Apple Silicon), Ubuntu, Windows에서 검증했습니다.

**CLI Runner:**

```
node <plugin>/lib/cli/dali-desktop-cli.js check  [--workspace <dir>]
node <plugin>/lib/cli/dali-desktop-cli.js setup  [--workspace <dir>] [--skip-deps] [--latest] [--jobs <n>]
node <plugin>/lib/cli/dali-desktop-cli.js create --name <AppName> [--parent-path <dir>] [--template basic|counter]
node <plugin>/lib/cli/dali-desktop-cli.js build  --project <dir> [--workspace <dir>]
node <plugin>/lib/cli/dali-desktop-cli.js test   --project <dir> [--workspace <dir>]
node <plugin>/lib/cli/dali-desktop-cli.js uitest --project <dir> [--script <file>] [--width <px>] [--height <px>] [--timeout <s>]
node <plugin>/lib/cli/dali-desktop-cli.js run    --project <dir> [--width <px>] [--height <px>] [--timeout <s>]
node <plugin>/lib/cli/dali-desktop-cli.js vscode --project <dir>
node <plugin>/lib/cli/dali-desktop-cli.js debug  --project <dir> [--break <file:line|function>[,...]] [--print <expr>[;...]] [--timeout <s>]
node <plugin>/lib/cli/dali-desktop-cli.js package --project <dir> [--arch x86_64|aarch64|armv7l|i586]
node <plugin>/lib/cli/dali-desktop-cli.js api    --query <Class|member|Class::member>
```

**자동 단계:**

1. `setup` — macOS: Homebrew 패키지(`efl` 포함) + vcpkg `arm64-osx`/`x64-osx`, Ubuntu: apt 패키지(root 또는 비밀번호 없는 sudo면 자동 설치, 아니면 `sudo apt-get` 명령을 담은 `needs_action`), Windows: `windows-dependencies/install.ps1`
2. 세 저장소를 `~/dali-workspace`에 클론하고 CMake/Ninja(Debug)로 `dali-env`에 빌드 (macOS의 adaptor는 `ENABLE_PROFILE=MACOS`). 단계별 로그는 `<workspace>/logs/<step>.log`
3. `create` — `CMakeLists.txt`(pkg-config `dali3-ui-foundation`, `dali3-adaptor`) + dali-ui 예제 기반 `src/main.cpp` + CodeLLDB용 `.vscode/launch.json`/`tasks.json`. `--template counter`는 대신 로직을 DALi 없는 `src/counter_model.h`에 두고 CTest 단위 테스트 `tests/counter_model_test.cpp`, UI 테스트 훅 `src/dali-uitest.h`와 `uitests/counter.txt`를 갖춘 카운터 앱을 생성
4. `run` — 빌드 후 dali-env 실행 환경으로 앱을 분리 실행하고, DALi 시작 로그와 2초 유예를 확인한 뒤 `pid`, `log`, `stop_command` 반환
5. `vscode` — 앱에 없는 `.vscode` 디버깅 파일("DALi: Debug" 실행 구성, "DALi: Build" 작업)을 생성. Apple Silicon에서는 CodeLLDB arm64판만 앱을 디버깅할 수 있음(`result.codelldb.vsix_url`)
6. `debug` — Debug 빌드 후 lldb `--batch`로 실행해 중단점(`--break`), 크래시, `--timeout`(기본 60초) 중 먼저 오는 시점까지 진행. `status`(`stopped`/`crashed`/`exited`/`timeout`), `stop_reason`, `frames`, `variables`, `--print` 값을 반환하고 앱을 종료(시간 초과 시 lldb 프로세스 트리 전체 종료)
7. `test` — 빌드 후 앱의 CTest 테스트 실행(`ctest --output-on-failure`). `total`과 `passed`를, 실패하면 실패한 테스트 이름과 실패한 모든 검사(`/절대/경로/file.cpp:line: CHECK failed: …`)를 담은 `test_failed`를 반환. `enable_testing()`과 `add_test()`가 없는 프로젝트는 거부
8. `uitest` — `build-uitest/`에서 `-DDALI_UITEST=ON`으로 빌드(다른 빌드에는 훅이 들어가지 않음)한 뒤, `uitests/*.txt`마다 `DALI_UITEST_SCRIPT`를 주고 앱을 한 번씩 실행. `src/dali-uitest.h`의 훅이 automation ID로 View를 누르고 `Label` 글자를 확인(`click`, `expect`, `wait`)하고 `capture <filename>`으로 창을 `build-uitest/<filename>`에 저장한 뒤 앱을 종료. `total`, `passed`, 스크립트별 `steps`와 `captures`를, 실패하면 실패한 모든 단계(기대값과 실제값)를 담은 `test_failed`를 반환. 훅이 없는 앱은 추가할 줄을 알려 주며 거부하고, `src/dali-uitest.h`가 없으면 써 줌. `--template counter`에는 훅과 `uitests/counter.txt`가 들어 있음
9. `package` — 없는 것만 만듭니다(`packaging/<앱>.spec`, `build/`와 `build-uitest/`를 빼는 `.gitignore`, `.gbs.conf`가 어디에도 없으면 Tizen snapshot 프로파일의 프로젝트 `.gbs.conf`). 그다음 `tizen-build-project`처럼 GBS로 Release RPM을 빌드합니다(`-DDALI_UITEST=OFF`). spec의 `%install`은 바이너리에 `DALI_UITEST_SCRIPT`가 있으면 빌드를 실패시킵니다(`uitest_hook_in_package`, `TIZEN_SDK_BUILD_E004`). `rpm`, `artifacts`, `created`를 돌려줍니다. Linux, 또는 `tizen-gbs-env`를 쓰는 macOS에서 동작하며 Windows는 거부합니다
10. `api` — `<workspace>/dali-env/include/dali3`에서 DALi3 클래스, 멤버, 네임스페이스, 열거값을 찾습니다. 찾은 항목마다 `include` 줄, `declaration`, `deleted`(`= delete`), `brief`, `doc`를 돌려주고, 멤버는 부모 클래스에서도 찾으며, 클래스는 `bases`와 `members`를 더합니다. `dali-ui/samples`의 사용 예를 최대 3개 붙입니다. 못 찾으면 `found: false`, `suggestions`, 그리고 그 이름을 쓰지 말라는 경고를 돌려줍니다. 호출마다 헤더를 읽으므로 따로 갱신할 색인이 없습니다

**참고:** Apple Silicon에서는 Node가 Rosetta로 돌아도 모든 빌드 도구를 `arch -arm64`로 실행합니다. 첫 `setup`은 30~90분 걸리고 이후에는 증분 빌드입니다. 데스크톱 바이너리는 Tizen에서 실행되지 않습니다. `package`가 앱을 DALi3가 있는 기기나 에뮬레이터용 RPM으로 빌드합니다(Tizen snapshot. Tizen 10.0 에뮬레이터에는 DALi2만 있습니다).

**의존성:** 없음 (SDK나 디바이스 불필요)

---

### 35. tizen-gbs-env

**설명:** Mac에 GBS 환경을 구성합니다. Homebrew로 Colima와 Docker CLI를 설치하고, `tizen-gbs` VM(Apple 가상화, Apple Silicon에서는 Rosetta)과 `gbs`가 들어 있는 x86_64 Ubuntu 24.04 이미지를 만듭니다. 그러면 Platform(GBS) 프로젝트를 macOS에서도 `tizen-build-project`로 RPM까지 빌드할 수 있습니다.

**사용 사례:** "맥에서 GBS 환경 구성해줘", "이 Platform 프로젝트 맥에서 빌드해줘", "맥에서 RPM 만들어줘". macOS 전용이며, Linux에서는 `gbs`를 직접 설치합니다.

**CLI Runner:**

```
node <plugin>/lib/cli/gbs-env-cli.js check
node <plugin>/lib/cli/gbs-env-cli.js setup  [--cpu <n>] [--memory <GiB>] [--disk <GiB>]
node <plugin>/lib/cli/gbs-env-cli.js start
node <plugin>/lib/cli/gbs-env-cli.js stop
node <plugin>/lib/cli/gbs-env-cli.js remove --confirm
```

**자동화 단계:**

1. `setup` — Colima와 Docker CLI가 없으면 Homebrew로 설치하고(Homebrew나 Rosetta가 없으면 설치 명령을 담은 `needs_action`), `tizen-gbs` VM을 만들거나 시작한 뒤 `tizen-gbs-env:1` 이미지를 빌드합니다. 단계마다 `~/.tizen-gbs-env/logs/<단계>.log`에 기록합니다
2. `gbs`가 `PATH`에 없는 Mac에서 `tizen-build-project`는 `gbs` shim(`scripts/tizen-gbs-env/bin/gbs`)을 `PATH` 맨 앞에 둡니다. shim은 프로젝트 git 트리를 같은 경로로, `~/.gbs.conf`를 읽기 전용으로, GBS 빌드 루트를 호스트 빌드 루트 경로의 Docker 볼륨으로 붙여 컨테이너에서 `gbs`를 실행합니다. 끝나면 `local/repos`(RPM)를 Mac으로 복사하므로 `result.artifacts`에는 호스트 경로가 들어갑니다
3. `stop`/`start` — VM을 멈추거나 시작합니다(빌드는 멈춘 VM을 켰다가 끝나면 다시 끔). `remove --confirm`은 VM과 이미지, 빌드 루트를 지웁니다

**참고:** Colima는 홈 폴더만 VM과 공유하므로 프로젝트는 `~` 아래에 있어야 합니다. macOS(Apple Silicon)에서 `-A x86_64`로 검증했습니다. Tizen snapshot 대상 DALi3 앱이 빌드 루트가 있으면 약 1분(처음에는 4분)에 빌드됩니다.

**의존성:** Homebrew, Apple Silicon에서는 Rosetta

**가이드:** [macOS GBS 가이드](platform-gbs-macos-guide.md)

---

## 스킬 의존성 흐름


```
┌─────────────────────────────────────────────────────────────────────┐
│                        SDK 설치 단계                                 │
│                                                                     │
│  tizen-check-node ──→ tizen-check-disk-space ──→ tizen-sdk-install  │
│  (Node.js 22+?)        (15 GB 여유?)            (10-15분 설치)       │
└──────────────────────────────────┬──────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    플랫폼/확장 패키지 단계                            │
│                                                                     │
│  tizen-platform-install ──→ tizen-download-mobile-platform          │
│  (TIZEN-{version})          (MOBILE-{version}, IOT-Headed)          │
│  tizen-download-emulator-package ──→ tizen-install-rootstrap         │
│  (에뮬레이터 패키지)                 (커스텀 루트스트랩)              │
│  tizen-tv-sdk-install (TV SDK 확장)                                 │
└──────────────────────────────────┬──────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      프로젝트 설정 단계                              │
│                                                                     │
│  tizen-dotnet-setup ──→ tizen-create-project ──→ tizen-build-project │
│  (.NET 워크로드)        (Native/DotNET/WebApp/Platform)    (Debug/Release)   │
│  tizen-certificate-manager ──→ (서명 인증서/프로파일 → 빌드 서명)     │
└──────────────────────────────────┬──────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────────┐
│                     배포, 디버그, 스크린샷 단계                       │
│                                                                     │
│  tizen-create-emulator ─→ tizen-launch-emulator                    │
│  (VM 생성, em-cli)        (VM 부팅)                                 │
│  tizen-remote-device (네트워크 검색/sdb 연결) ──┐                    │
│                                                 ▼                    │
│  tizen-device-manager ──→ tizen-install-app ──→ tizen-gdb-debug     │
│  (디바이스/에뮬레이터)    (.tpk/.wgt)          (Native)             │
│                            │                  ├→ tizen-dotnet-debug │
│                            │                  │  (.NET)              │
│                            │                  └→ tizen-webapp-debug │
│                            │                     (WebApp, RWI/CDP)   │
│                            │                      └→ tizen-playwright-test │
│                            │                          (WebApp 자동화 테스트)  │
│                            ├→ tizen-dlog-analyzer                   │
│                            │    (dlog 크래시/예외 분석)              │
│                            ▼                                        │
│                      tizen-screenshot                               │
│                      (에뮬/TV 스크린샷)                              │
│  tizen-file-transfer (sdb push/pull) · tizen-sdb-helper (임시 sdb)   │
└─────────────────────────────────────────────────────────────────────┘
```

---

## API 레퍼런스

| #   | 스킬                     | 함수                  | CLI 러너                  | 설명                                                  |
| --- | ------------------------ | --------------------- | ------------------------- | ----------------------------------------------------- |
| 1   | `tizen-sdk-init`         | `initSdk()`           | `sdk-init-cli.js`         | SDK 경로 설정 (`~/.tizen.sdk.path.config`)            |
| 2   | `tizen-sdk-install`      | `installSdk()`        | `sdk-install-cli.js`      | Tizen SDK 설치 (Node.js + 디스크 공간 사전 체크 포함) |
| 2a  | `tizen-sdk-install` (repo-info) | `getRepoInfo()` | `sdk-repo-info-cli.js`    | SDK 패키지 저장소 정보 조회 (공식 CDN·지역 미러, 현재 설정 URL; 사설 미러는 `--repo-url`로 지정) |
| 3   | `tizen-check-node`       | `checkNode()`         | `check-node-cli.js`       | Node.js 설치 확인 (22+ 필요)                          |
| 4   | `tizen-check-disk-space` | `checkDiskSpace()`    | `check-disk-space-cli.js` | 디스크 공간 확인 (15 GB, 홈 드라이브)                 |
| 5   | `tizen-dotnet-setup`     | `setupDotnet()`       | `dotnet-setup-cli.js`     | .NET Tizen 워크로드 설치                              |
| 6   | `tizen-create-project`   | `createProject()`     | `project-manager-cli.js`  | 템플릿에서 프로젝트 생성                              |
| 6a  |                          | `listTemplates()`     | `project-manager-cli.js`  | 사용 가능한 템플릿 목록                               |
| 6b  |                          | `deleteProject()`     | `project-manager-cli.js`  | 프로젝트 삭제 (`delete` 액션 — Tizen 프로젝트 마커 없는 경로 거부) |
| 7   | `tizen-build-project`    | `buildProject()`      | `project-manager-cli.js`  | 프로젝트 빌드 (Debug/Release, `--clean`, Native/GBS `--arch`) |
| 8   | `tizen-certificate-manager` | `generateAuthorCertificate()` 외 | `cert-manager-cli.js` | 인증서/서명 프로파일 관리 (로컬 + Samsung online-CA) |
| 9   | `tizen-device-manager`   | `manageDevice()`      | `device-manager-cli.js`   | 연결된 디바이스 탐지 (start) / 전체 목록 (list) / 에뮬레이터 VM 종료 (stop) |
| 10  | `tizen-create-emulator`  | `createEmulator()`    | `emulator-manager-cli.js` | 커스텀 에뮬레이터 VM 생성 (크기/플랫폼/프로파일)      |
| 10a |                          | `manageEmulator()`    | `emulator-manager-cli.js` | em-cli 전체 액션 (list/detail/modify/reset/create-image) |
| 11  | `tizen-launch-emulator`  | `launchEmulator()`    | `emulator-manager-cli.js` | 기존 에뮬레이터 VM 실행 (sdb 연결 대기)               |
| 12  | `tizen-download-emulator-package` | `downloadEmulatorPackage()` | `download-emulator-package-cli.js` | 에뮬레이터 패키지 다운로드/설치 |
| 13  | `tizen-install-app`      | `installApp()`        | `project-manager-cli.js`  | 디바이스에 .tpk/.wgt/.rpk/.rpm 설치                   |
| 14  | `tizen-gdb-debug`        | `setupGdbDebug()`     | `gdb-debug-cli.js`        | GDB 원격 디버깅 설정 (Native)                         |
| 15  | `tizen-dotnet-debug`     | `setupDotnetDebug()`  | `dotnet-debug-cli.js`     | netcoredbg 디버깅 설정 (.NET)                         |
| 16  | `tizen-webapp-debug`     | `setupWebappDebug()`  | `webapp-debug-cli.js`     | RWI/CDP 디버깅 설정 (WebApp)                          |
| 17  | `tizen-screenshot`       | `captureScreenshot()` | `screenshot-cli.js`       | 디바이스/에뮬레이터 스크린샷 (자동 fallback)          |
| 18  | `tizen-tv-sdk-install`   | `installTvSdk()`      | `tv-sdk-install-cli.js`   | TV SDK 확장 패키지 설치 (TV-SAMSUNG-Public)           |
| 18a | `tizen-tv-sdk-install-from-zip` | `installTvSdkFromZip()` | `tv-sdk-install-from-zip-cli.js` | TV SDK 확장 설치 (로컬 ZIP, 오프라인)          |
| 19  | `tizen-update-package`   | `updatePackage()`     | `update-package-cli.js`   | 설치된 SDK 패키지 업데이트                            |
| 20  | `tizen-sdb-helper`       | `runSdbCommand()`     | `sdb-helper-cli.js`       | 디바이스 작업을 위한 올바른 sdb 명령 선택 및 실행     |
| 21  | `tizen-file-transfer`    | `fileTransfer()`      | `file-transfer-cli.js`    | sdb push/pull 파일 전송 (호스트↔디바이스)             |
| 22  | `tizen-remote-device`    | `scanRemoteDevices()` 외 | `remote-device-cli.js` | 네트워크 검색/연결/해제 + 원격 디바이스 북마크 관리   |
| 23  | `tizen-sdk-install-custom-repo` | `installSdkFromRepo()` | `sdk-install-custom-repo-cli.js` | 사용자 지정 패키지 저장소 URL에서 SDK 설치   |
| 23a |                          | `validateRepoUrl()`   | `validate-repo-url-cli.js` | 저장소 URL 검증 (`pkg_list_{OS}-{64,32}` 제공 여부)  |
| 24  | `tizen-playwright-test`  | `runPlaywrightTest()` | `playwright-test-cli.js`  | Playwright 자동화 테스트 실행 (WebApp, CDP attach)    |
| 24a |                          | `scaffoldPlaywrightTest()` | `playwright-test-cli.js` | 테스트 파일 + package.json 스캐폴딩              |
| 25  | `tizen-platform-install` | `installPlatform()`  | `platform-install-cli.js` | Tizen 플랫폼 패키지(`TIZEN-{version}`) 설치       |
| 26  | `tizen-download-mobile-platform` | `downloadMobilePlatform()` | `download-mobile-platform-cli.js` | Tizen 모바일 플랫폼 패키지(`MOBILE-{version}`) + IOT-Headed 설치 |
| 27  | `tizen-install-rootstrap` | `installRootstrap()` | `install-rootstrap-cli.js` | 커스텀 루트스트랩 ZIP 패키지 설치 (보안 검증 포함) |
| 28  | `tizen-dlog-analyzer`   | `startDlogAnalyzer()` 외 | `dlog-analyzer-cli.js`  | dlog 크래시/예외 지속 수집·분석 (백그라운드)       |
| 29  | `tizen-handoff`          | `showHandoff()` / `initHandoff()` | `handoff-cli.js`      | 프로젝트의 에이전트 간 핸드오프 노트 확인·생성 |
| 30  | `tizen-ecp`              | `runEcpCommand()`     | `ecp-cli.js`              | 실행 중인 에뮬레이터에 Emulator Control Panel 요청 하나 실행 |
| 31  | `tizen-guide`            | —                     | — (문서 안내 전용)        | 공개 문서(`llms.txt`) 기반 사용법 질문 응답        |
| 32  | `tizen-gtest`            | `buildProject()` / `installApp()` | `project-manager-cli.js`  | 네이티브 gtest 빌드(`--build-type Test`)·설치·실행 |
| 33  | `tizen-sanitizer`        | `buildProject()` / `installApp()` / `runSdb()` | `sanitizer-cli.js` | ASan/LSan 계측 빌드·실행, 리포트 수집·파싱 |
| 34  | `tizen-dali-desktop`     | `check()` / `setup()` / `create()` / `build()` / `run()` | `dali-desktop-cli.js` | 호스트에서 DALi3 빌드, DALi 앱 생성·빌드·데스크톱 창 실행 |

---

## Standard JSON Envelope

모든 스킬은 Standard JSON Envelope 형식으로 응답합니다:

```json
{
  "command": "tizen-sdk <command>",
  "status": "success | failure",
  "duration_ms": 1234,
  "result": { ... },
  "warnings": ["선택적 경고"],
  "errors": [{
    "error_code": "TIZEN_SDK_XXX_E001",
    "error_category": "error_category",
    "message": "사용자 친화적 메시지",
    "suggested_fix": {
      "command": "제안 명령 또는 null",
      "auto_fixable": false
    }
  }]
}
```

자세한 내용은 다음 문서를 참조하세요:

- [Envelope 사용 가이드](envelope/ENVELOPE_USAGE_GUIDE.md)
- [Envelope 호출 흐름](envelope/ENVELOPE_CALL_FLOW.md)
- [구현 요약](envelope/ENVELOPE_IMPLEMENTATION_SUMMARY.md)

---

## 추가 정보

### 버전 히스토리

| 버전  | 날짜       | 변경 사항                                  |
| ----- | ---------- | ------------------------------------------ |
| 0.1.0 | 2026-07-15 | 11개 스킬로 초기 릴리스                    |
| 0.1.0 | 2026-07-15 | tizen-tv-sdk-install 스킬 추가             |
| 0.1.0 | 2026-07-22 | tizen-sdk-init 스킬 추가                   |
| 0.1.0 | 2026-07-23 | tizen-update-package 스킬 추가             |
| 0.1.0 | 2026-07-23 | tizen-sdb-helper 스킬 추가                 |
| 0.1.0 | 2026-07-24 | tizen-file-transfer 스킬 추가              |
| 0.1.0 | 2026-07-28 | tizen-remote-device 스킬 추가              |
| 1.0.0 | 2026-07-30 | tizen-screenshot 스킬 분리 (sdb-helper에서) |
| 1.0.0 | 2026-07-31 | tizen-certificate-manager 스킬 추가        |
| 1.0.0 | 2026-07-31 | tizen-create-emulator, tizen-launch-emulator 스킬 추가 |
| 1.0.0 | 2026-08-03 | tizen-download-emulator-package 스킬 추가  |
| 1.0.0 | 2026-08-04 | tizen-sdk-install-custom-repo 스킬 추가 — 사용자 지정 저장소 URL 설치 |
| 1.0.0 | 2026-08-10 | tizen-webapp-debug 스킬 추가               |
| 1.0.0 | 2026-08-11 | tizen-playwright-test 스킬 추가 — Playwright 웹앱 자동화 테스트 |
| 1.0.0 | 2026-08-13 | tizen-platform-install, tizen-download-mobile-platform 스킬 추가 |
| 1.0.0 | 2026-08-21 | tizen-install-rootstrap 스킬 추가          |
| 1.0.0 | 2026-08-26 | tizen-dlog-analyzer 스킬 추가 — AI 기반 dlog 크래시/예외 분석 (총 28개 스킬) |
| 1.1.0 | 2026-09-08 | tizen-tv-sdk-install-from-zip 스킬 추가 — 로컬 ZIP에서 TV SDK 오프라인 설치 (총 29개 스킬) |

### 관련 리소스

| 리소스             | 링크                                                       |
| ------------------ | ---------------------------------------------------------- |
| Tizen 공식 문서    | https://docs.tizen.org/                                    |
| Tizen SDK 다운로드 | https://developer.tizen.org/development/tizen-sdk/download |
| Node.js 다운로드   | https://nodejs.org/                                        |
| GDB 문서           | https://sourceware.org/gdb/documentation/                  |

### 관련 문서

| 문서                                                                                             | 내용                             |
| ------------------------------------------------------------------------------------------------ | -------------------------------- |
| [README.md](README.md)                                                                           | 전체 개요 및 사용자 매뉴얼       |
| [project/scenario-native-app-walkthrough.md](project/scenario-native-app-walkthrough.md)                         | 처음 사용자를 위한 단계별 가이드 |
| [debug/scenario-webapp-debug-walkthrough.md](debug/scenario-webapp-debug-walkthrough.md)         | 웹앱 디버깅(RWI/CDP) E2E 시나리오 |
| [debug/scenario-native-debug-walkthrough.md](debug/scenario-native-debug-walkthrough.md)         | 네이티브 앱 디버깅(GDB) E2E 시나리오 |
| [debug/scenario-dotnet-debug-walkthrough.md](debug/scenario-dotnet-debug-walkthrough.md)         | .NET 앱 디버깅(netcoredbg) E2E 시나리오 |
| [sdk-install/INSTALLATION_FLOW.md](sdk-install/INSTALLATION_FLOW.md)                             | SDK 설치 흐름                    |
| [sdk-install/AGENT_TO_INSTALLSDK_INTEGRATION.md](sdk-install/AGENT_TO_INSTALLSDK_INTEGRATION.md) | Agent-installSdk 통합            |
| [envelope/](envelope/)                                                                           | Standard JSON Envelope 문서      |
