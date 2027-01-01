# DALi3 API 찾기 가이드

[English](dali-desktop-api-guide.en.md) | 한국어

이 가이드는 `tizen-dali-desktop` 스킬의 `api` 액션 사용법을 설명합니다. `api`는 DALi3 클래스, 함수,
상수, 열거값을 **코드에 쓰기 전에** 확인해 줍니다. DALi 환경(`dali-env`)이 준비되어 있다고
가정합니다. 아직이라면 [DALi 데스크톱 개발 가이드](dali-desktop-guide.md)의 4.1절부터 시작하세요.

## 1. 왜 API를 먼저 찾나요

웹에 있는 DALi 예제와 AI 모델이 기억하는 내용은 대부분 DALi2입니다. DALi3에서는 그런 API가 많이
없어지거나 바뀌어서, 기억에 의존해 쓴 코드는 자주 빌드에 실패합니다.

| DALi2 습관                   | DALi3에서는                                        |
| ---------------------------- | -------------------------------------------------- |
| `view.SetPosition(...)`      | `View`에서 삭제됨. 위치와 크기는 레이아웃이 정함   |
| `animation.SetLooping(true)` | 없음. `SetLoopCount`와 `SetLoopingMode` 사용       |
| `Color`를 타입으로 사용      | `Vector4` 상수를 모은 네임스페이스(`Color::WHITE`) |

`api`는 "내 DALi에 이게 있고, 어떻게 선언돼 있나?"에 한 번에 답합니다.

```mermaid
flowchart LR
  subgraph before["api 없이"]
    W1[기억으로 작성] --> B1[빌드 실패] --> G1[헤더 검색] --> F1[수정] --> B1
  end
  subgraph after["api 사용"]
    Q2[api --query] --> W2[실제 선언으로 작성] --> B2[빌드 통과]
  end
```

- **빌드와 같은 버전.** 앱이 실제로 컴파일되는 DALi, 즉 `<workspace>/dali-env/include/dali3`의
  헤더를 읽습니다. 웹 검색이나 AI의 기억은 다른 버전 이야기일 수 있습니다.
- **준비할 것도, 저장하는 것도 없음.** 네트워크, API 키, 색인이나 캐시 파일이 필요 없습니다.
  호출할 때마다 헤더(833개)를 새로 읽고, 한 번에 약 0.1초 걸립니다.
- **안전한 답.** 없는 이름은 `found: false`와 비슷한 이름 목록으로, 삭제된 함수는
  `deleted: true`와 경고로 돌려줍니다.

## 2. 빠른 시작

에이전트에게 그냥 물어보세요.

```
DALi3에 View::SetPosition 있어?
DALi3에서 Animation 반복은 어떻게 해?
```

직접 실행할 수도 있습니다.

```bash
# 플러그인 실행기
node <plugin>/lib/cli/dali-desktop-cli.js api --query View::SetPosition

# 단독 tizen-cli
tizen-sdk dali-desktop --action api --query View::SetPosition
```

DALi가 기본 위치 `~/dali-workspace`에 없으면 `--workspace <dir>`를 붙이세요.

## 3. 물어볼 수 있는 것

`--query`에는 C++ 이름을 넣습니다. 영문자, 숫자, `_`를 `::`로 이어 씁니다.

| 질의                        | 찾는 것                                                        |
| --------------------------- | -------------------------------------------------------------- |
| `View::SetRequestedWidth`   | 멤버 함수. 부모 클래스까지 찾음(`View` → `Actor`)              |
| `SetRequestedWidth`         | 모든 클래스에서 그 이름                                        |
| `View`, `Dali::Ui::View`    | 클래스: 선언, 부모 클래스, 멤버 이름                           |
| `Color`, `Color::WHITE`     | 네임스페이스와 그 상수                                         |
| `LayoutMode::STANDALONE`    | `enum class`의 값                                              |
| `KeyEvent::DOWN`            | 일반 `enum`의 값을 바깥 클래스 이름으로(C++에서 허용되는 방식) |
| `Actor::Property::POSITION` | property 인덱스(`struct Property` 안의 이름 없는 enum)         |
| `Window::WindowSize`        | 타입 별칭(`using`, `typedef`)                                  |
| `Animation::EndAction`      | 클래스 안에 정의된 타입                                        |

긴 이름은 마지막 두 부분으로 찾습니다. `Dali::Ui::View::SetRequestedWidth`라면 `View`와
`SetRequestedWidth`입니다. `Actor::Property::POSITION`에서는 `Actor`의 `Property` struct가 먼저
나옵니다.

## 4. 결과 읽기

### 4.1 삭제된 함수

`api --query View::SetPosition` (일부 생략: `...`은 줄인 부분이고, 여기서 필요 없는 필드는
뺐습니다):

```json
{
  "status": "success",
  "result": {
    "query": "View::SetPosition",
    "found": true,
    "total_matches": 2,
    "matches": [
      {
        "symbol": "View::SetPosition",
        "kind": "member",
        "file": "dali-ui-foundation/public-api/views/view.h",
        "line": 1186,
        "include": "#include <dali-ui-foundation/public-api/views/view.h>",
        "declaration": "void SetPosition(const Vector3& position) = delete;",
        "deleted": true,
        "brief": "The Dali::Actor geometry setters below are deleted on View because ... Public callers use the layout-aware API (SetRequestedWidth/Height, SetRequestedX/Y) ...",
        "doc": ["..."]
      },
      {
        "symbol": "Actor::SetPosition",
        "kind": "member",
        "file": "dali/public-api/actors/actor.h",
        "line": 1430,
        "include": "#include <dali/public-api/actors/actor.h>",
        "declaration": "void SetPosition(const Vector3& position);",
        "deleted": false,
        "brief": "Sets the position of the actor."
      }
    ],
    "samples": [],
    "headers": "~/dali-workspace/dali-env/include/dali3"
  },
  "warnings": [
    "View::SetPosition is deleted (= delete) in DALi3: read the doc of the match for the replacement."
  ]
}
```

첫 결과는 가장 가까운 클래스입니다. `View`가 `SetPosition`을 삭제했고, 그 주석에 대체 API가 적혀
있습니다. `Actor`의 `SetPosition`은 있지만 `View`에서는 부를 수 없습니다. 삭제된 함수에는
`samples`를 붙이지 않습니다.

### 4.2 없는 이름

`api --query Animation::SetLooping` (일부 생략: `suggestions` 6개 중 4개, `result`와
`warnings`만):

```json
{
  "result": {
    "query": "Animation::SetLooping",
    "found": false,
    "total_matches": 0,
    "matches": [],
    "samples": [],
    "suggestions": [
      "VideoPlayer::SetLooping",
      "Animation::SetLoopingMode",
      "VideoPlayerPlugin::SetLooping",
      "LottieAnimationView::SetLoopingMode"
    ]
  },
  "warnings": [
    "Animation::SetLooping is not declared in the DALi3 headers of this workspace: do not use it as a DALi API. Similar names are in result.suggestions."
  ]
}
```

`suggestions`에서 맞는 이름(여기서는 `Animation::SetLoopingMode`)을 골라 다시 찾으세요.

### 4.3 필드

| 필드                    | 의미                                                                          |
| ----------------------- | ----------------------------------------------------------------------------- |
| `found`                 | 선언을 하나라도 찾으면 `true`. `false`면 그 이름을 쓰지 마세요                |
| `matches[]`             | 선언 최대 8개. 가까운 클래스 먼저, 그다음 `public-api`가 `devel-api`보다 먼저 |
| `matches[].symbol`      | 찾은 `클래스::이름`(상속받은 멤버는 부모 클래스 이름)                         |
| `matches[].kind`        | `member`, `class`, `enum`, `namespace`                                        |
| `matches[].include`     | 추가할 `#include` 줄                                                          |
| `matches[].declaration` | 선언(최대 4줄을 이어 붙임)                                                    |
| `matches[].deleted`     | `= delete`면 `true`. 부르지 마세요                                            |
| `matches[].brief`       | `@brief` 내용, 또는 선언 위 주석                                              |
| `matches[].doc`         | 주석 최대 15줄                                                                |
| `matches[].bases`       | 클래스의 부모 클래스                                                          |
| `members`               | 클래스·네임스페이스·enum의 멤버 이름(최대 250개). 전체 수는 `members_total`   |
| `samples[]`             | `dali-ui/samples`에서 그 이름을 쓰는 줄 최대 3개와 앞뒤 2줄                   |
| `suggestions`           | 못 찾았을 때 비슷한 이름 최대 10개                                            |
| `headers`               | 읽은 헤더 폴더                                                                |

`samples`는 이름만 보고 찾습니다. 샘플의 `SetPosition`이 다른 클래스의 함수일 수 있으니, 코드
조각에서 변수의 타입을 확인하세요.

## 5. 자주 쓰는 경우

| 하고 싶은 것                | 질의                      | 볼 곳                              |
| --------------------------- | ------------------------- | ---------------------------------- |
| 쓰기 전에 함수 확인         | `View::SetRequestedWidth` | `found`, `deleted`, `declaration`  |
| 포함할 헤더 찾기            | `Label`                   | `matches[0].include`               |
| 클래스에 무엇이 있는지 보기 | `Label`                   | `members`                          |
| 옛 API의 대체 찾기          | `Animation::SetLooping`   | `suggestions`, 그 이름을 다시 찾기 |
| API가 없어진 이유 읽기      | `View::SetSize`           | 삭제된 결과의 `brief`, `doc`       |
| property 인덱스 찾기        | `Actor::Property::SIZE`   | `declaration`, `brief`             |
| 실제 사용 예 보기           | `View::SetRequestedWidth` | `samples[].snippet`                |

## 6. 에이전트와 함께 쓰기

`tizen-dali-desktop` 스킬과 에이전트는 확인하지 않은 DALi 코드를 쓰기 전에 API를 먼저 찾습니다.

1. 확실하지 않은 클래스나 함수마다 `api --query`를 실행합니다.
2. `found: false`나 `deleted: true`면 그 이름을 쓰지 않습니다. 대신 `suggestions`나 삭제된 결과의
   주석에 나온 이름을 다시 찾습니다.
3. 돌려받은 `include` 줄과 `declaration`으로 코드를 씁니다.
4. `build`나 `run`으로 빌드합니다.

"DALi3에 Animation::SetLooping 있어?", "Label에 어떤 함수가 있어?"처럼 직접 물어봐도 됩니다.

## 7. API가 바뀌는 시점

`api`는 호출 사이에 아무것도 남기지 않으므로, 항상 지금 설치된 헤더를 기준으로 답합니다.

| 실행한 것        | `dali-env`의 DALi                                                       | 다음 `api` 호출 |
| ---------------- | ----------------------------------------------------------------------- | --------------- |
| `setup`          | 실행기에 고정된 커밋. 함께 빌드되는 것을 검증한 조합                    | 그 헤더를 읽음  |
| `setup --latest` | 브랜치 최신(`dali-core`·`dali-adaptor`는 `master`, `dali-ui`는 `devel`) | 새 헤더를 읽음  |
| 아무것도 안 함   | 그대로                                                                  | 이전과 같은 답  |

폴더나 파일을 만들지 않습니다. `api`는 `<workspace>/dali-env/include/dali3`와
`<workspace>/dali-ui/samples`를 읽기만 합니다.

## 8. 동작 방식과 한계

`api`는 헤더를 한 줄씩 읽으며 주석을 건너뛰고, `{` `}`를 세어 각 줄이 어느 클래스·네임스페이스·enum에
속하는지 압니다. 기록하는 것:

- 클래스와 struct, 그리고 부모 클래스
- 네임스페이스, enum과 그 값
- 멤버 함수, 상수(배열 포함), 타입 별칭

inline 함수 본문 안의 줄은 멤버로 치지 않고, 템플릿 인자의 C++ 키워드나 타입 이름
(`Signal<void(View)>`)도 멤버로 치지 않습니다.

```mermaid
flowchart LR
  H[헤더 읽기] --> I[메모리 색인] --> S[이름 찾기] --> R[결과]
  S -. 없음 .-> G[비슷한 이름]
```

읽은 결과는 메모리에만 둡니다.

- `scopes`: 이름별 클래스·enum·네임스페이스 정의
- `members`: 멤버마다 이름, 소속 클래스, 파일, 줄
- `files`: 파일별 줄 목록. 결과에 선언과 주석을 붙일 때 씁니다.

`View::SetRequestedWidth`를 찾는 순서는 다음과 같습니다.

1. `::`로 나눠 클래스(`View`)와 이름(`SetRequestedWidth`)을 얻습니다.
2. `View`에서 부모 클래스를 따라가 상속 체인(`View` → `Actor` → …, 최대 12개)을 만듭니다.
3. 체인 안 클래스의 멤버 중 이름이 **정확히 같은** 것만 고릅니다.
4. 가까운 클래스를 먼저, 그다음 `public-api` → `devel-api` → 그 밖의 순서로 정렬합니다.

못 찾으면 대소문자를 무시하고 질의한 이름을 포함하는 클래스·멤버 이름을 모아 짧은 것부터 돌려줍니다.
오타 교정이나 의미 검색(임베딩)은 하지 않습니다.

고정된 헤더로 측정한 결과:

- `dali-ui/samples`가 쓰는 `X::Y` 이름 중 DALi 클래스·네임스페이스에 속한 것은 모두 찾습니다.
- 약 2만 개 멤버 중 잘못 기록된 것은 8개입니다. 생성자 초기화 목록에서 호출한 이름입니다.

C++ 컴파일러가 아니라 텍스트를 읽는 도구라서 다음 한계가 있습니다.

- 한 줄에 쓴 클래스나 enum(`struct A { int x; };`)은 범위로 인식하지 않습니다.
- 매크로로 만들어지는 이름은 보지 못합니다.
- 템플릿 인자와 오버로드는 판별하지 않습니다. 오버로드는 모두 나열하고, 고르는 것은 컴파일러입니다.
- `samples`는 이름만 보고 찾습니다(4.3절).

`api`와 컴파일러의 판단이 다르면 컴파일러가 맞습니다. 결과의 `file:line` 헤더를 직접 읽어 보세요.

## 9. 문제 해결

| 메시지                                            | 할 일                                                                     |
| ------------------------------------------------- | ------------------------------------------------------------------------- |
| `install_required` — `DALi is not built in ...`   | `setup` 실행(또는 올바른 `--workspace` 지정)                              |
| `invalid_parameters` — `--query needs a C++ name` | 영문자, 숫자, `_`, `::`만 사용. 예: `View::SetRequestedWidth`             |
| 있는 줄 아는 이름이 `found: false`                | 철자 확인 → 마지막 부분만(`SetRequestedWidth`) 다시 질의 → 헤더 직접 확인 |
| `matches`가 너무 많음                             | 이름을 한정하세요: `POSITION` 대신 `Actor::Property::POSITION`            |

## 10. 관련 문서

- [DALi 데스크톱 개발 가이드](dali-desktop-guide.md): 설치, 실행, 단위 테스트, 디버깅. 4.4절에 자주
  걸리는 DALi3 차이가 있습니다.
- [DALi 데스크톱 앱 UI 테스트 가이드](dali-desktop-uitest-guide.md)
- [DALi 데스크톱 nightly CI와 고정 커밋](dali-desktop-nightly-ci.md): 최신 DALi로 API 조회
  (`api --query View`)까지 매일 확인하는 실행
- 스킬 정의: [common/skills/tizen-dali-desktop/SKILL.md](../../common/skills/tizen-dali-desktop/SKILL.md)
- 스킬 레퍼런스: [SKILLS_REFERENCE.md](../SKILLS_REFERENCE.md) — 34. tizen-dali-desktop
