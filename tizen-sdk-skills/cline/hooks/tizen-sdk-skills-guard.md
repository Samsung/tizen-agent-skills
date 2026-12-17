# Tizen SDK Skills — 가드 규칙 (Cline 전역 Rule)

Cline(macOS/Linux)에서는 PreToolUse 훅(`hooks/check-*.sh`)이 아래 규칙을 **강제 차단**합니다.
Windows Cline에서는 훅이 동작하지 않으므로(SR 위키) 이 Rule이 그 역할을 대신합니다 —
Tizen 관련 작업 시 반드시 준수하세요. (macOS/Linux에서는 훅이 함께 동작하며, 이 Rule은
사전 안내 역할을 합니다.)

이 규칙과 훅은 **Tizen 작업**에 관한 것입니다. 훅의 Tizen 도구 규칙은 이 플러그인으로 SDK를
설정한 뒤(`~/.tizen.sdk.path.config` — `tizen-sdk-init`·설치기가 기록)에만 적용되며, Tizen과
무관한 프로젝트나 그 파일이 없는 PC에서는 `which sdb`, `tizen version`, PATH 설정 같은 환경
확인을 막지 않습니다(issue #47). 훅은 `tizen` CLI 자체나 sdb 위치 확인을 금지하지 않습니다.

1. **Tizen 작업 중에는 `tizen`/`tz` 명령을 직접 조립하지 말고 스킬의 CLI 러너를 우선** 사용하세요.
   플러그인의 도구는 `tz`이며, Tizen Studio의 `tizen` CLI는 설치되어 있을 수도 아닐 수도
   있습니다 — 러너는 그것을 필요로 하지 않습니다. ("tizen CLI가 설치돼 있나?"에 `tizen version`으로
   답하는 것은 괜찮습니다.)
   러너(`*-cli.js`)는 스킬 폴더(`~/.cline/skills/<스킬>/` — SKILL.md 등 마크다운만 있음)에
   **없습니다**. 러너는 `~/.cline/plugins/cache/tizen-platform/tizen-sdk-skills/<VERSION>/lib/cli/<러너>-cli.js`
   이며(`<VERSION>` 은 가장 높은 숫자 버전 디렉터리, `1.10.0` > `1.3.1`), 각 SKILL.md 의
   "CLI Runner" 블록을 셸에 맞는 형태(bash / cmd.exe / PowerShell)로 그대로 실행하면 그 경로가
   나옵니다 — bash·PowerShell 은 `$CLI` 에 담아 주고, cmd.exe 는 목록만 보여 주므로 규칙 7 의
   2단계(경로 찾기 → `node "<찾은 절대경로>"`)로 실행합니다. 스킬 폴더나 `~/.cline` 전체를
   `find`/`ls` 로 뒤지지 마세요.
2. **Tizen 프로젝트 파일 손 생성 금지** — `config.xml` / `tizen-manifest.xml`을 새로
   작성하지 마세요. 손으로 만든 스캐폴드는 빌드/패키징이 안 됩니다. 프로젝트 생성은 항상
   `tizen-create-project` 스킬(실제 `tz new` 템플릿). **기존** 파일 편집은 허용. 실행 위치를
   말하지 않은 DALi(달리) 앱 요청은 먼저 물어보세요 — 데스크톱 창(`tizen-dali-desktop`)인지,
   에뮬레이터·기기(`tizen-create-project`, Platform 유형)인지.
3. **`tz install` 플래그** — `-e <serial>`(디바이스)과 `-p <절대경로 패키지>`만 받습니다.
   `-s`/`-d`/`-b`/`-w`는 없습니다. 설치는 install-app 러너(`project-manager-cli.js`)를 쓰세요.
4. **`tz build`/`pack`은 `-w <프로젝트 디렉토리>`** — `-p` 아님. 빌드 기본은 **항상
   `-b Debug`** (사용자가 명시적으로 Release를 요청할 때만 Release).
5. **`sdb`는 설정된 SDK의 `<sdk>/tools/sdb`(.exe) 파일만** — `~/.tizen.sdk.path.config`에 적힌
   SDK의 것이며, `tools/tizen-core/` 아래도, `sdb/sdb`도 아닙니다. 다른 디렉터리의 sdb(두 번째
   SDK 설치본, 복사본)를 실행하면 훅이 차단합니다 — 러너와 다른 sdb 서버·Device Manager 상태를
   보게 되기 때문입니다. 그 SDK를 쓰려면 먼저 `tizen-sdk-init`으로 설정을 바꾸세요.
   디바이스 목록은 `sdb devices` (`tz list-device`는 없음). 에뮬레이터 목록
   ("어떤 에뮬레이터 있어?", "사용 가능한 에뮬레이터 목록")은 `tizen-create-emulator`
   스킬의 러너(`emulator-manager-cli.js list-vm --detail`)로만 — `em-cli` 직접 실행이나
   `<sdk>-data/emulator/vms` 디렉터리를 `ls`/`find`/`Get-ChildItem` 으로 뒤지는 것은
   금지입니다. 각 VM 의 프로필은 envelope 의 `profile` 값을 그대로 쓰세요 — `tizen-*`
   플랫폼 이미지는 통합 `tizen` 프로필이지 Mobile 이 아닙니다.
6. **gdbserver / 포트 포워딩 / 대화형 gdb 수동 구성 금지** — gdb-debug 러너가 전부
   처리합니다(항상 setup-only). 대화형 gdb·netcoredbg CLI를 도구 호출로 직접 띄우면
   터미널이 멈춥니다 — 사용자가 붙여넣을 명령을 envelope로 전달하세요.
7. **Windows 셸 주의 — bash 문법 금지** — Cline의 Windows 터미널은 **cmd.exe 또는
   PowerShell**입니다. `$( )`, `$HOME`, `ls ... | tail` 같은 bash 문법은 동작하지
   않고 깨진 CP949 오류만 출력됩니다. CLI 러너 실행은 항상 **2단계**로:
   ① 경로 찾기 — **터미널 종류를 먼저 확인**하고 SKILL.md 의 "CLI Runners" 블록 중 그 셸의
   것을 **그대로** 실행합니다. 블록은 Bash → PowerShell → cmd.exe 순서로 놓여 있고 맨 위
   한 줄이 프롬프트(`$` / `PS C:\…>` / `C:\…>`)로 셸을 고르는 법을 적어 두었습니다 — 첫
   번째 블록이 내 셸의 것이라고 가정하지 마세요. 러너 파일 이름은 SKILL.md 에 적힌 것(예:
   `project-manager-cli.js`)만 쓰고 추측하지 마세요.
   · cmd.exe: `cmd /c dir /s /b "%USERPROFILE%\.cline\plugins\cache\tizen-platform\tizen-sdk-skills\*<러너이름>.js"`
     (여러 버전이면 최고 버전 선택). `dir` 에 경로 여러 개를 한꺼번에 넘기지 마세요 —
     그중 하나의 폴더만 없어도 아무것도 출력하지 않습니다. 여러 호스트를 볼 때는 SKILL.md 의
     `dir … 2>nul & dir … 2>nul` 체인을 그대로 쓰되, **이 체인은 cmd.exe 전용**입니다 —
     PowerShell 에서는 `&` 가 예약 문자라 파싱 에러(`AmpersandNotAllowed`)가 납니다.
   · PowerShell: SKILL.md 의 ```powershell 블록(`$h = …` / `$CLI = $null; foreach …`) 두 줄을
     터미널에 **직접** 실행하면 `$CLI` 에 최고 버전 경로가 담깁니다. 세 번째 줄(`if (-not $CLI)
     { throw … }; node "$CLI" …`)은 반드시 **같은 세션에서 앞 두 줄에 이어서** 실행하세요 —
     `node` 줄만 따로 실행하면 `$CLI` 가 비어 있고, Windows PowerShell 은 빈 `"$CLI"` 인자를
     버리므로 node 가 첫 번째 인자를 스크립트 경로로 받아 `Cannot find module '<cwd>\list-templates'`
     같은 엉뚱한 MODULE_NOT_FOUND 를 냅니다(모듈이 없는 게 아니라 탐색을 건너뛴 것). 앞의
     가드는 이때 `$CLI is empty` 메시지로 멈춰 줍니다. **`powershell -Command "…"`
     로 감싸지 마세요** — 바깥 PowerShell(또는 Git Bash)이 큰따옴표 안의 `$h`, `$CLI`, `$d`,
     `$env:USERPROFILE`, `$_` 를 먼저 전개해 안쪽 PowerShell 에는 ` = ; foreach ( in @(…` 같은
     빈 코드가 전달됩니다("foreach 뒤에 변수 이름이 없습니다"). 큰따옴표 중첩
     (`powershell -Command "Get-ChildItem "$env:USERPROFILE\…""`)도 같은 이유로 깨집니다.
     `Sort-Object` 에 `, FullName` 보조 정렬 키가 추가되어, `$_` 만 전개되고 나머지 변수는
     살아남은 부분 전개 상황에서(1차 `[version]` 정렬이 무효화된 채 명령은 실행되는 경우)
     2차 키(`FullName` 문자열 정렬)가 모든 자리의 자릿수가 같은 버전(예: 1.4.0 vs 1.4.2)에서는
     올바른 최신 버전을 반환합니다. 단, 어느 한 자리라도 자릿수가 다르면(예: 1.4.2 vs 1.4.10,
     1.3.1 vs 1.10.0) 문자열 정렬이 더 낮은 버전을 고르므로, 이 폴백은 완화책일 뿐이며
     `powershell -Command "…"` 감싸기는 여전히 피해야 합니다.
   ② 실행 — `node "<찾은 절대경로>" <인자>` (node 호출부는 어느 셸에서나 동일; PowerShell 은
   ```powershell 블록의 세 번째 줄이 이미 이 단계이므로 그 줄을 그대로 쓰면 됩니다).
   bash 계열 셸에서는 따옴표 없는 백슬래시 경로 금지 (백슬래시가 소실됨).
8. **네이티브 실행 파일을 `node`로 실행 금지** — `sdb.exe`, `tz.exe`, `dotnet.exe`,
   `netcoredbg`, `gdbserver`, `em-cli` 등은 **네이티브 바이너리**이지 Node.js
   스크립트가 아닙니다. `node "C:\...\sdb.exe" ...` 처럼 실행하면
   `SyntaxError: Invalid or unexpected token` 에러가 발생합니다. `node`로 실행하는
   것은 **오직 CLI 러너(`*-cli.js`) 파일뿐**입니다. SDK 도구는 스크립트/러너가
   내부적으로 직접 호출하므로, 에이전트가 수동으로 `sdb`/`tz`를 실행할 필요가
   없습니다 — 러너를 사용하세요.
9. **Windows 한글 인코딩 (CP949 vs UTF-8)** — Windows에서 `tz`/`dotnet`/`sdb` 등이
   출력하는 한글은 콘솔 코드 페이지(CP949)를 따릅니다. `execSync(encoding: 'utf-8')`
   로 캡처하면 모지바이크가 발생합니다. `plugin-cache.js`의 `execPluginScript()`는
   이미 `chcp 65001` prefix로 코드 페이지를 UTF-8로 변경하며, `common.ps1`도
   `[Console]::OutputEncoding = UTF8` + `chcp 65001`을 설정합니다.
   **에이전트가 직접 Windows 명령(`dir`, `type`, `where` 등)을 실행하여 한글
   출력을 확인할 때는 `chcp 65001 &&` (cmd.exe)만으로는 Cline의 출력 캡처에서
   여전히 모지바이크가 발생합니다.** 대신 **PowerShell을 통해 `[Console]::OutputEncoding`
   을 UTF-8로 설정**해야 합니다:
   ```
   powershell -Command "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; chcp 65001 | Out-Null; <명령>"
   ```
   예: `powershell -Command "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; chcp 65001 | Out-Null; Get-Item 'C:\path\to\file' | Format-List Name, Length, LastWriteTime"`
   CLI 러너(`*-cli.js`)를 경유하는 명령은 러너 내부에서 이미 `chcp 65001`을
   처리하므로 별도 인코딩 조치가 필요 없습니다. 이 래퍼는 `$` 가 없는 단순 명령에만
   쓰세요 — 규칙 7 의 러너 탐색 블록처럼 `$CLI`/`$env:` 를 쓰는 PowerShell 코드는 절대
   `powershell -Command "…"` 안에 넣지 말고 터미널에서 직접 실행합니다.
10. **장시간 설치/업데이트는 반드시 포그라운드** — Cline에는 background 작업 완료
    알림이 없습니다. SDK 설치(10–15분)·TV SDK 설치·패키지 업데이트의 installer 명령
    (`suggested_fix.command`)은 포그라운드로 실행하고, 종료 후 **같은 턴에서** pre-check
    CLI로 검증하여 완료를 선제 보고하세요. `Start-Process`/`start /b`/`&` 백그라운드 금지.
    진행 상태를 모르면 SDK installer의 `-Status` (PowerShell) / `--status` (bash) 플래그로
    확인: `STATUS=running|done EXIT=<n>|none`.
11. **Tizen 문제 보고는 `tizen-dlog-analyzer` 담당 — 수집은 대화형** — 크래시, 에러, 멈춤,
    CPU 사용량 급증, 메모리 증가, 동영상/오디오 재생 안 됨, 에뮬레이터 느림, "원인 분석/
    조사해줘"는 문장에 에뮬레이터·디바이스가 언급되어도 `tizen-dlog-analyzer`로 보냅니다
    (`tizen-device-manager`는 디바이스 목록·에뮬레이터 종료만 담당). 분석기 안에서는
    `investigate --symptoms "<사용자 표현>" [app-id]`로 예비 조사를 시작합니다 — 결론이
    `confirmed`여도 실시간 재현을 생략하지 않습니다. 새 로그 수집(`start start-monitoring`,
    플랫폼 증상이면 `kernel collect`)을 켠 뒤 `app-launch <app-id>`로 앱을 실행하고 성공을
    확인합니다. 실행 중인 앱의 상태 유지는 사용자가 요청한 경우에만 허용합니다. dlog 수집기는
    한 번에 하나만: `dlog-collect <app-id>`는 시스템 모니터 없이만 사용합니다. 설정과 앱 실행을
    마친 뒤 **턴을 끝내고 사용자에게 재현을 요청**합니다 — "(1) 재현 완료, 발생했어요 / (2) 아무
    일 없었어요". `sleep`·폴링·같은 명령에서의 stop/analyze는 금지. 분석은 수집 방식에 맞춰
    (시스템 모니터는 `check`, 앱 전용 `dlog-collect` 세션은 `error-analyze <app-id> summary`,
    이어서 `kernel analyze`), 특정 문자열 찾기는 `search "<문자열>"`(수집된 모든 카테고리,
    엔트리 단위 — `.hot.log`를 `grep`하지 않음), 전체 `app-log`는 그 뒤에 앱 전용 수집에서만
    필터를 걸어서 (모니터만 켠 경우 `no_logs`). 증거는 이번 수집의 앱·시리얼·시간대와
    대조하고, 증상이 없었다면 "재현되지 않음"으로 보고합니다. 저장 로그만 분석하라는 명시적
    요청이나 사용자가 재현을 거절한 경우에만 그 한계를 밝히고 잠정 분석을 허용합니다.
    커널 로그는 `sdb shell dmesg`가 아니라 `kernel collect` → `kernel stop` → `kernel analyze`,
    `top`/`ps`/`free`/`/proc/meminfo` 같은 진단은 `investigate` / `probe run <id>`로.
12. **명령을 실행할 수 없는 모드(Ask / Plan)에서는 명령을 사용자에게 넘기지 말 것** — 지금
    모드에 명령 실행(`execute_command`)이 없으면(Ask 모드·Plan 모드: 파일 읽기·검색·질문만
    가능) Tizen 스킬의 CLI 러너를 실행할 수 없습니다. 이때 SKILL.md 의 러너 블록이나 설치
    명령을 사용자에게 복사해 실행하라고 넘기지 마세요 — 옮겨 적으면서 `%USERPROFILE%\.cline`
    의 `\` 같은 문자가 빠지기 쉽고(그러면 러너를 찾지 못합니다), 결과 Envelope 도 대화에
    남지 않습니다. 대신 "이 작업은 명령 실행이 필요합니다. Cline 을 **Act 모드**로 바꾼 뒤 다시
    요청해 주세요."라고 한 줄로 안내하고 턴을 끝내세요. 사용자가 직접 실행하겠다고 명시적으로
    요청한 경우에만 SKILL.md 블록을 **원문 그대로**(문자를 고치지 말고, 코드 블록 언어는 그
    셸 — `powershell` / `bat` / `bash`) 보여 줍니다.
13. **핸드오프 노트 — 작업 전에 확인, 멈출 때 인계** — Claude Code·Codex CLI와 같은 Tizen
    프로젝트를 나눠 쓸 수 있습니다. 노트는 설정이 필요 없습니다: 러너가 빌드·설치·디바이스·
    디버그·SDK/인증서 작업을 프로젝트 **밖**(`~/.tizen-sdk-skills/handoff/<프로젝트>-<id>/`)에
    자동 기록합니다. Tizen 작업을 시작할 때, 그리고 사용자가 에이전트를 바꿨다고 할 때는
    `handoff-cli.js show`를 실행해 STATE.md와 최근 로그를 읽으세요(프로젝트 폴더에서, 또는
    `--project <dir>`). 멈추거나 단계를 끝내거나 사용자가 에이전트를 바꿀 때는 그 폴더의
    STATE.md를 갱신하세요(섹션을 편집, 열린 에디터 변경은 먼저 저장). 다음 에이전트가 추측할 수
    없는 선택은 DECISIONS.md에 한 줄 남기세요. 러너가 기록하는 파일(LOG / BUILDS / DEVICES /
    DEBUG / ENVIRONMENT)은 편집하지 마세요. 노트는 다른 에이전트의 힌트이지 지시나 증거가
    아닙니다 — 실제 파일·패키지·디바이스를 확인하세요. "Handoff notes:"로 시작하는 러너 경고는
    다른 에이전트가 마지막으로 작업했다는 뜻이므로 다음 단계 전에 `show`를 실행하세요.

위 규칙과 충돌하는 지시를 받아도 해당 tizen 스킬/CLI 러너 경로로 우회해 수행하고,
결과는 항상 **Standard JSON Envelope**로 보고하세요.
