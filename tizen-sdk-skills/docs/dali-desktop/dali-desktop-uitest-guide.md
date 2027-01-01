# DALi 데스크톱 앱 UI 테스트 가이드

[English](dali-desktop-uitest-guide.en.md) | 한국어

이 문서는 `tizen-dali-desktop` 스킬의 `uitest` 동작으로 DALi 앱의 화면을 자동으로 눌러 보고 확인하는
방법을 처음부터 설명합니다. DALi 개발 환경(`dali-env`)이 이미 준비되어 있다고 가정합니다. 아직이라면
[DALi 데스크톱 개발 가이드](dali-desktop-guide.md)의 4.1절부터 진행하세요.

## 1. UI 테스트란

단위 테스트(`test`)는 창 없이 앱의 로직만 확인합니다. UI 테스트(`uitest`)는 **실제 창을 띄워서** 사람이
하듯 버튼을 누르고, 화면에 보이는 글자가 맞는지 확인합니다.

|           | 단위 테스트 (`test`)            | UI 테스트 (`uitest`)                           |
| --------- | ------------------------------- | ---------------------------------------------- |
| 확인 대상 | 로직 (`src/counter_model.h` 등) | 화면: 버튼, 글자, 화면 흐름                    |
| 창        | 띄우지 않음                     | 띄움 (스크립트마다 한 번)                      |
| 작성 방법 | C++ 테스트 코드 (`tests/*.cpp`) | 텍스트 스크립트 (`uitests/*.txt`)              |
| 찾는 문제 | 계산이 틀림                     | 버튼 연결 누락, 표시 갱신 누락, 가려진 버튼 등 |
| 시간      | 1초 안팎                        | 스크립트당 몇 초 (첫 실행은 빌드 시간 추가)    |

둘은 서로를 대신하지 않습니다. 로직은 단위 테스트로, "눌렀을 때 화면이 바뀌는가"는 UI 테스트로
확인하세요.

## 2. 5분 따라하기

### 2.1 예제 앱 만들기

`counter` 템플릿은 UI 테스트에 필요한 것을 모두 갖춘 상태로 만들어집니다.

```bash
tizen-sdk dali-desktop --action create --name CounterApp --template counter
```

`~/dali-apps/CounterApp`에 다음 파일이 생깁니다.

```
CounterApp/
├── CMakeLists.txt          # DALI_UITEST 옵션 포함 (기본 꺼짐)
├── src/
│   ├── main.cpp            # 버튼마다 automation ID, DALI_UITEST_ENABLE 한 줄
│   ├── counter_model.h     # 로직 (DALi 없음)
│   └── dali-uitest.h       # UI 테스트 훅
├── tests/
│   └── counter_model_test.cpp
└── uitests/
    └── counter.txt         # UI 테스트 스크립트
```

### 2.2 실행하기

```bash
tizen-sdk dali-desktop --action uitest --project ~/dali-apps/CounterApp
```

에이전트에게는 이렇게 말하면 됩니다.

> CounterApp UI 테스트 돌려줘

창이 뜨고, 버튼이 저절로 눌리고, 몇 초 뒤 창이 스스로 닫힙니다. **테스트가 도는 동안 창을 클릭하거나
닫지 마세요.** 결과는 다음과 같습니다.

```json
{
  "status": "success",
  "result": {
    "total": 1,
    "passed": 1,
    "failed": 0,
    "scripts": [
      {
        "script": ".../CounterApp/uitests/counter.txt",
        "steps": 8,
        "log": ".../CounterApp/build-uitest/uitest-counter.log"
      }
    ],
    "status": "passed"
  }
}
```

### 2.3 일부러 실패시켜 보기

`uitests/counter.txt`의 마지막 줄을 `expect counter-value Count: 9`로 바꾸고 다시 실행해 보세요.
결과가 `test_failed`로 바뀌고, 무엇이 틀렸는지와 그 순간의 화면 사진 경로가 나옵니다.

```
counter.txt: step 8: expect counter-value "Count: 9", got "Count: 0" (screenshot: .../build-uitest/uitest-counter-step8.png)
```

사진을 열어 보면 그 단계에서 창이 실제로 어떻게 보였는지 확인할 수 있습니다. 확인했으면 줄을 원래대로
돌려 놓으세요.

## 3. 스크립트 작성법

스크립트는 `uitests/` 폴더의 `.txt` 파일입니다. 한 줄에 한 단계를 쓰고, `#`로 시작하는 줄은 주석입니다.
파일이 여러 개면 이름 순서대로 하나씩, 각각 새로 띄운 앱에서 실행합니다.

```
# uitests/counter.txt — 버튼을 누르면 숫자가 바뀐다
expect counter-value Count: 0
click  counter-increment
click  counter-increment
expect counter-value Count: 2
click  counter-decrement
expect counter-value Count: 1
click  counter-reset
expect counter-value Count: 0
```

| 단계                            | 하는 일                                                                                          |
| ------------------------------- | ------------------------------------------------------------------------------------------------ |
| `click <automation-id>`         | 그 View의 가운데를 터치(누르고 뗌)하고, 클릭이 되었는지 확인                                     |
| `expect <automation-id> <text>` | 그 `Label`의 글자가 `<text>`와 정확히 같은지 확인                                                |
| `wait <ms>`                     | 정해진 시간만큼 기다림 (애니메이션, 이미지 로딩, 화면 전환 등)                                   |
| `capture <filename>`            | 그 순간의 창을 `build-uitest/<filename>`로 저장하고 파일이 써질 때까지 기다림 (`.png` 자동 추가) |

작성 요령:

- `expect`의 `<text>`는 ID 뒤 첫 칸부터 줄 끝까지입니다. `Count: 2`처럼 띄어쓰기가 있어도 따옴표 없이
  그대로 씁니다.
- 단계 사이에는 0.2초 간격이 있어서, 버튼을 눌러 글자가 바로 바뀌는 앱은 `wait`가 필요 없습니다.
  애니메이션 뒤에 값이 바뀌면 그 시간만큼 `wait`를 넣으세요 (예: `wait 500`).
- 스크립트는 기능 단위로 나누세요 (`uitests/login.txt`, `uitests/settings.txt`). 하나만 다시 돌릴 때는
  `--script uitests/login.txt`를 붙입니다.
- 시작 화면을 먼저 확인하는 `expect`를 첫 단계로 두면, 이후 실패가 시작 상태 때문인지 바로 알 수
  있습니다.

## 4. 앱 코드 준비

### 4.1 automation ID 붙이기

스크립트는 View를 **automation ID**로 찾습니다. 테스트에서 누르거나 읽는 View마다 ID를 붙이세요.

```cpp
mIncrement.SetAutomationId("counter-increment");
mValueLabel.SetAutomationId("counter-value");
```

- `화면-역할` 형태의 소문자 kebab-case를 권장합니다 (`login-submit`, `settings-volume-value`).
- 한 화면 안에서 ID가 겹치지 않게 하세요. 같은 ID가 여러 개면 처음 찾은 View를 씁니다.
- `expect`는 `Label`만 읽습니다. 값을 확인하고 싶은 글자는 `Label`로 표시하세요.

### 4.2 기존 앱에 훅 붙이기

`create --template counter`로 만든 앱은 이미 준비되어 있습니다. 다른 앱은 세 가지가 필요합니다.

1. **`CMakeLists.txt`** — `add_executable(<앱> ...)` 뒤에 다음 블록 (`<앱>`은 실행 파일 이름):

   ```cmake
   # UI test hook (src/dali-uitest.h). Off by default: only the dali-desktop
   # uitest action builds with -DDALI_UITEST=ON, so no other binary carries it.
   option(DALI_UITEST "Build the UI test hook" OFF)
   if(DALI_UITEST)
     target_compile_definitions(<앱> PRIVATE DALI_UITEST)
   endif()
   ```

2. **`main()`이 있는 파일** — 맨 위에 include:

   ```cpp
   #include "dali-uitest.h"
   ```

3. **`main()`** — 앱 컨트롤러를 만든 바로 다음 줄:

   ```cpp
   AppController controller(application);
   DALI_UITEST_ENABLE(application);
   return application.MainLoop();
   ```

`src/dali-uitest.h`는 직접 만들 필요가 없습니다. 없으면 `uitest`가 써 주고, 결과의 경고에 그 사실을
적습니다. 1이나 3이 빠져 있으면 `uitest`는 빌드하기 전에 멈추고, 추가할 줄을 그대로 알려 줍니다.
2(include)만 빠지면 빌드가 실패하고, 빌드 오류에 `DALI_UITEST_ENABLE`이 선언되지 않았다는 메시지가
나옵니다. 그때는 include를 추가하세요.

### 4.3 테스트 코드는 배포물에 들어가지 않습니다

`DALI_UITEST_ENABLE`은 `DALI_UITEST`가 정의된 빌드에서만 훅을 켭니다. 그렇지 않으면 아무 일도 하지 않는
빈 코드(`((void)0)`)가 됩니다.

| 빌드                    | 폴더            | `DALI_UITEST` | 테스트 코드 |
| ----------------------- | --------------- | ------------- | ----------- |
| `uitest`                | `build-uitest/` | 켜짐          | 들어감      |
| `build`, `run`, `debug` | `build/`        | 꺼짐          | 없음        |
| `package` (RPM)         | GBS 빌드 루트   | 꺼짐, 검사함  | 없음        |
| 그 밖의 빌드            | 각 빌드 폴더    | 꺼짐          | 없음        |

그래서 소스에 훅을 남겨 두어도 됩니다. 지우거나 주석 처리할 필요가 없습니다.

## 5. 결과 읽기

### 5.1 실패 메시지와 대처

실패하면 `errors[0].details`에 스크립트 이름, 단계 번호, 이유가 한 줄씩 들어갑니다.

| 메시지                                                              | 뜻                                         | 해 볼 것                                                                  |
| ------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------- |
| `expect … "A", got "B"`                                             | 글자가 다름                                | 스크린샷으로 화면 확인. 표시 갱신 누락이나 너무 이른 확인이면 `wait` 추가 |
| `click …: no view with this automation ID`                          | 그 ID의 View가 화면에 없음                 | ID 오타, `SetAutomationId` 누락, 아직 안 뜬 화면 (`wait` 추가)            |
| `expect …: no label with this automation ID`                        | 그 ID가 없거나 `Label`이 아님              | ID 확인, 값을 `Label`로 표시                                              |
| `click …: the view is hidden`                                       | View나 그 부모가 숨겨져 있음               | 그 단계 전에 화면이 바뀌었는지 확인                                       |
| `click …: the view is disabled`                                     | 비활성 버튼 (`SetClickable(false)` 등)     | 앱 상태가 예상과 다른지 확인 (예: 0에서 `-` 버튼)                         |
| `click …: the touch did not click it`                               | 터치는 했지만 클릭으로 이어지지 않음       | 다른 View가 위를 덮고 있는지 스크린샷으로 확인                            |
| `capture …: give a file name …`                                     | 이름에 `/`, 띄어쓰기 등 다른 문자가 있음   | 영문자, 숫자, `.`, `_`, `-`만 사용                                        |
| `capture …: give one file name, without spaces`                     | `capture` 뒤에 단어가 둘 이상              | 단어를 `-`나 `_`로 이어 쓰기                                              |
| `capture …: no PNG within 5s`                                       | DALi가 캡처를 끝내지 못함                  | 로그 확인. 앱이 바쁘거나 창이 아직 안 떴을 수 있음                        |
| `capture …: the PNG is empty` / `DALi could not capture the window` | 캡처는 했지만 그림이 저장되지 않음         | 로그와 `build-uitest/` 쓰기 권한 확인                                     |
| `capture …: DALI_UITEST_SHOTS is not set`                           | `uitest` 밖에서 앱을 실행함                | `uitest` 동작으로 스크립트 실행                                           |
| `unknown step: …`                                                   | 스크립트 오타                              | `click`, `expect`, `wait`, `capture`만 쓸 수 있음                         |
| `no result within 60s; it stopped after step N`                     | 앱이 멈췄거나 죽음                         | 아래 5.3 참고                                                             |
| `the app ended after step N without a result`                       | 앱이 중간에 종료됨                         | 로그 끝부분 확인, `debug` 동작으로 원인 찾기                              |
| `the app exited with … after its result`                            | 모든 단계는 끝났지만 종료 중에 비정상 종료 | 종료 처리(소멸자, 정리 코드) 확인                                         |
| `cannot read …`                                                     | 스크립트 파일을 읽지 못함                  | `--script` 경로 확인                                                      |

실패한 단계가 있어도 스크립트는 끝까지 진행합니다. 그래서 한 번 실행으로 틀린 곳을 모두 볼 수 있습니다.

### 5.2 스크린샷과 로그

- **스크린샷**: 실패한 단계마다 그 순간의 창을 `build-uitest/uitest-<스크립트>-step<N>.png`로 저장하고,
  `details`의 해당 줄 끝에 `(screenshot: …)`로 경로를 붙입니다. 다음 실행 전에 이전 사진은 지워집니다.
- **캡처**: `capture <filename>`은 성공·실패와 관계없이 스크립트의 그 시점 창을
  `build-uitest/<filename>`로 저장합니다(`.png`가 없으면 붙임). 이름에는 영문자, 숫자, `.`, `_`, `-`만
  쓸 수 있습니다. 이 단계는 파일이 써질 때까지 최대 5초 기다리고, DALi가 파일을 쓰지 못하거나 빈
  파일이면 실패합니다. 이전 실행이 남긴 같은 이름의 파일은 먼저 지웁니다. 결과의 스크립트별
  `captures`(`step`, `path`)에 모든 캡처가 나오고, 실패하면 `details`에 캡처마다 `captured …` 줄이
  붙습니다. 두 스크립트가 같은 이름으로 캡처하면 파일을 서로 덮어씁니다. `uitest`는 `src/dali-uitest.h`가
  없을 때만 쓰므로, 이 단계가 생기기 전에 만든 앱의 훅에는 `capture`가 없습니다. 이때 `capture`를 쓰는
  스크립트는 빌드 전에 멈추고, 헤더를 지운 뒤 `uitest`를 다시 실행하라고 알려 줍니다.
- **로그**: 스크립트별 전체 출력은 `build-uitest/uitest-<스크립트>.log`에 있습니다. 앱이 결과 없이
  끝나면 `details`에 로그 끝부분이 붙습니다. 매 프레임 찍히는 DALi `INFO` 줄은 뺍니다.

### 5.3 앱이 멈추거나 죽을 때

앱이 무한 루프에 빠지거나 죽으면 결과 줄이 나오지 않습니다. `uitest`는 스크립트마다 `--timeout`(기본
60초)만 기다리고, 그 뒤 앱을 종료하고 `no result within …; it stopped after step N`을 돌려줍니다.
**N 다음 단계**가 문제를 일으킨 단계입니다. 예를 들어 `stopped after step 6`이면 7번째 단계에서 멈췄거나
죽은 것입니다.

macOS에서 죽은 앱은 시스템 크래시 리포터가 한동안 붙잡고 있어서 종료 신호에도 끝나지 않습니다. 이때도
`uitest`는 `--timeout` 뒤 5초 안에 결과를 돌려주고, 이유에
`the app did not end when killed`를 덧붙입니다. 남은 프로세스는 크래시 리포터가 끝나면 사라집니다.

원인을 찾을 때는 `debug` 동작으로 같은 앱을 띄워 그 버튼을 직접 눌러 보세요. 크래시 지점의 스택과 변수를
알려 줍니다 ([DALi 데스크톱 개발 가이드 5절](dali-desktop-guide.md#5-디버깅)).

스크립트가 길어 60초 안에 끝나지 않으면 `--timeout 120`처럼 늘리세요.

## 6. 에이전트와 함께 쓰기

스킬은 에이전트가 **새 앱을 만들 때부터** UI 테스트를 함께 쓰게 합니다. 버튼과 값을 표시하는 `Label`에
automation ID를 붙이고, 기능을 추가할 때마다 `uitests/`에 단계를 추가하고, `uitest`로 확인합니다.

| 이렇게 말하면                              | 에이전트가 하는 일                                 |
| ------------------------------------------ | -------------------------------------------------- |
| "UI 테스트 돌려줘", "버튼 눌러서 확인해줘" | `uitest`                                           |
| "테스트 돌려줘" (종류 지정 없음)           | `test`, 그리고 `uitests/`가 있으면 `uitest`도      |
| "로그인 화면 UI 테스트만 돌려줘"           | `uitest --script uitests/login.txt`                |
| "설정 화면에 UI 테스트 추가해줘"           | ID 붙이기 + `uitests/settings.txt` 작성 + `uitest` |

실패하면 에이전트는 실패한 단계, 기대값과 실제값, 스크린샷 경로를 보여 줍니다.

## 7. 옵션

```
uitest --project <dir> [--script <file>] [--width <px>] [--height <px>] [--timeout <s>] [--workspace <dir>]
```

| 옵션                   | 기본값               | 설명                                        |
| ---------------------- | -------------------- | ------------------------------------------- |
| `--project`            | 현재 폴더            | 앱 폴더 (`CMakeLists.txt`가 있는 곳)        |
| `--script`             | 모든 `uitests/*.txt` | 스크립트 하나, 앱 폴더 기준 경로            |
| `--width` / `--height` | 1280 / 720           | 창 크기. 레이아웃이 크기에 따라 바뀌면 지정 |
| `--timeout`            | 60                   | 스크립트 하나에 기다리는 최대 초            |
| `--workspace`          | `~/dali-workspace`   | `dali-env`가 있는 작업 폴더                 |

## 8. 동작 원리

```mermaid
sequenceDiagram
  participant R as uitest (runner)
  participant A as 앱 (build-uitest)
  participant H as dali-uitest.h 훅
  R->>A: -DDALI_UITEST=ON 빌드 후 실행<br/>DALI_UITEST_SCRIPT=스크립트
  A->>H: DALI_UITEST_ENABLE(application)
  loop 0.2초마다 한 단계
    H->>A: automation ID로 View 찾기
    H->>A: EventFeeder로 터치 / Label 글자 읽기
    H-->>R: UITEST ok|FAIL step N (stdout → 로그)
  end
  H-->>R: UITEST RESULT PASS|FAIL
  H->>A: 앱 종료
  R->>R: 로그 해석 → 결과 JSON
```

- 훅은 작업 스레드에서 0.2초마다 메인 스레드를 깨워(`EventThreadCallback`) 한 단계씩 실행합니다.
  macOS에서는 `Dali::Timer`가 울리지 않기 때문입니다.
- 터치는 실제 입력과 같은 경로(`EventFeeder`)로 들어가므로, 다른 View가 버튼을 덮고 있으면 실제
  사용자처럼 버튼이 눌리지 않습니다.

## 9. 제한 사항

- 단계는 `click`, `expect`(`Label` 글자), `wait`뿐입니다. 키 입력, 스크롤, 드래그, 긴 누름은 아직 없습니다.
- 한 앱의 첫 창만 다룹니다.
- macOS(Apple Silicon)에서 검증했습니다. Ubuntu와 Windows는 같은 공통 API를 쓰지만 검증하지 않았습니다.
- `uitest`는 `src/dali-uitest.h`가 **없을 때만** 써 줍니다. 플러그인을 업데이트한 뒤 새 훅을 받으려면 그
  파일을 지우고 `uitest`를 다시 실행하세요.
- 테스트가 도는 동안 창을 건드리면 결과가 달라질 수 있습니다.

## 10. 관련 문서

- [DALi 데스크톱 개발 가이드](dali-desktop-guide.md) — 설치, 실행, 단위 테스트, 디버깅
- [DALi3 API 찾기 가이드](dali-desktop-api-guide.md) — 코드를 쓰기 전에 DALi3 API 확인
- [DALi 데스크톱 nightly CI와 고정 커밋](dali-desktop-nightly-ci.md) — 최신 DALi로 샘플 앱을 Xvfb에서
  매일 UI 테스트하는 실행
- 스킬 정의: [common/skills/tizen-dali-desktop/SKILL.md](../../common/skills/tizen-dali-desktop/SKILL.md)
