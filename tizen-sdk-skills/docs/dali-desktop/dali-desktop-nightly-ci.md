# DALi 데스크톱 nightly CI와 고정 커밋

[English](dali-desktop-nightly-ci.en.md) | 한국어

`tizen-dali-desktop`은 dali-core, dali-adaptor, dali-ui를 함께 빌드되는 것으로 확인한 **고정 커밋**으로
받습니다(`common/lib/core/dali-desktop.js`의 `DALI_PINS`). 이 문서는 그 고정 커밋을 최신으로 유지하는
방법을 설명합니다. nightly CI가 매일 최신 DALi를 확인하고, 메인테이너가 릴리스 때 마지막으로 통과한
커밋으로 고정 커밋을 올리며, 예전 workspace를 쓰는 사용자에게는 그 사실을 알려 줍니다.

## 1. 한눈에 보기

- **매일 새벽 3시(KST)** GitHub Actions가 dalihub의 최신 DALi를 빌드하고, 샘플 앱을 빌드·단위 테스트·UI
  테스트한 뒤 API 조회까지 확인합니다. 예약 실행이 실패하면 이슈가 열립니다.
- **릴리스 때** `node scripts/bump-dali-pins.js`를 실행하면 마지막으로 통과한 nightly의 커밋으로
  `DALI_PINS`가 바뀝니다.
- **사용자 쪽**에서는 다른 커밋에 머문 workspace를 `check`와 `setup`이 `pin_drift`와 경고로 알려 줍니다.
  자동으로 옮기지는 않습니다.

```mermaid
flowchart LR
  subgraph ci["nightly CI (매일, Ubuntu)"]
    A1[setup --latest<br/>최신 DALi] --> A2[counter 샘플<br/>빌드] --> A3[단위 테스트<br/>UI 테스트<br/>API 조회] --> A4[dali-revisions<br/>artifact]
    A3 -. 예약 실행 실패 .-> A5[실패 이슈 열기<br/>또는 댓글]
  end
  subgraph release["릴리스 (메인테이너)"]
    B1[bump-dali-pins.js] --> B2[DALI_PINS 갱신<br/>+ changelog 문구]
  end
  subgraph user["사용자 workspace"]
    C1[check / setup] --> C2{고정 커밋인가?}
    C2 -- 아니오 --> C3[pin_drift 경고<br/>폴더는 사용자가 옮김]
  end
  A4 --> B1
  B2 --> C1
```

모든 단계를 통과한 실행만 artifact를 남기므로, 고정 커밋은 항상 함께 빌드되고 테스트된 커밋에서 나옵니다.

## 2. 왜 필요한가

nightly CI 전에는 세 가지 빈틈이 있었습니다.

- **최신 DALi가 깨져도 알 수 없었습니다.** 최신 커밋끼리 함께 빌드되는지는 누군가 `setup --latest`를
  직접 돌려 봐야 알았습니다.
- **고정 커밋 갱신이 수작업이었습니다.** 릴리스 전에 메인테이너가 macOS에서 `setup --latest`를 직접
  돌리고, 결과의 커밋을 손으로 옮겼습니다.
- **기존 사용자는 새 고정 커밋을 받지 못했습니다.** `setup`은 이미 있는 클론 폴더를 건드리지 않습니다.
  그래서 릴리스로 고정 커밋이 바뀌어도, 예전에 만든 workspace는 아무 안내 없이 예전 커밋에 머물렀습니다.

## 3. nightly 워크플로

`.github/workflows/dali-desktop-nightly.yml`은 Ubuntu 24.04에서 다음 때에 실행됩니다.

- 매일 UTC 18:00(KST 03:00), 수동 실행(`workflow_dispatch`), 그리고 이 워크플로를 바꾸는 PR에서 한 번.

| 단계                     | 하는 일                                                                                                        |
| ------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Build latest DALi        | `dali-desktop-cli.js setup --latest`: dali-core·dali-adaptor는 `master`, dali-ui는 `devel`                     |
| Record DALi revisions    | 빌드한 커밋을 job 요약에 표로 남깁니다                                                                         |
| Create sample app, Build | `counter` 샘플을 만들고 빌드합니다                                                                             |
| Unit test                | `test` (CTest)                                                                                                 |
| UI test                  | Xvfb 가상 디스플레이와 Mesa 소프트웨어 OpenGL에서 `uitest`                                                     |
| API lookup               | `api --query View`. 결과가 없으면 실패합니다                                                                   |
| Upload DALi revisions    | `setup.json`을 `dali-revisions` artifact로 올립니다. 마지막 단계라서 앞의 모든 단계가 통과했을 때만 실행됩니다 |
| Upload UI test results   | 실패했을 때만, UI 테스트 스크린샷과 로그를 `dali-uitest-results` artifact로 올립니다                           |

**예약 실행**이 실패하면 `report-failure` job이 "DALi desktop nightly fails with the newest DALi" 이슈를
열거나, 이미 열려 있으면 댓글을 답니다. 한 번 실행에 6~8분이 걸리며, 그중 약 7분이 DALi 빌드이고
테스트와 API 조회는 몇 초입니다.

## 4. 릴리스 때 고정 커밋 갱신

메인테이너는 CONTRIBUTING.ko.md 9절("DALi 고정 커밋")을 따릅니다.

1. 버전 bump 커밋 전에 `tizen-sdk-skills/`에서 실행합니다. `gh`에 로그인돼 있어야 합니다.

   ```bash
   node scripts/bump-dali-pins.js            # main에서 마지막으로 통과한 nightly
   node scripts/bump-dali-pins.js --run <id> # 특정 실행
   ```

   스크립트는 `dali-revisions` artifact를 받아, 저장소마다 브랜치가 `DALI_PINS`와 같은지와 커밋이
   40자리인지 확인한 뒤 `commit:` 세 줄만 바꿉니다. 확인에 실패하면 아무것도 쓰지 않고 1로 끝납니다.

2. 출력된 영문·한글 문구를 `CHANGELOG.md`와 `CHANGELOG.ko.md`의 `[Unreleased]` → Changed에 붙여 넣습니다.
3. 가능하면 macOS에서 새 고정 커밋으로 `dali-desktop setup`과 `run`을 한 번 실행해 봅니다. nightly는
   Ubuntu만 검증합니다.
4. 최근에 통과한 nightly가 없으면 고정 커밋을 그대로 둡니다.

## 5. 오래된 workspace (`pin_drift`)

`check`와 `setup`은 클론한 저장소를 `DALI_PINS`와 비교합니다. 고정 커밋에 있지 않은 저장소는
`result.pin_drift`에 `{ repo, commit, pinned }`로 들어가고, 옮길 폴더를 알려 주는 경고가 함께 나옵니다.

- 새 고정 커밋으로 빌드하려면 경고가 알려 주는 폴더를 workspace 밖으로 옮기고 `setup --skip-deps`를
  실행합니다. vcpkg 의존성은 그대로 있어 처음부터 다시 빌드하지는 않습니다.
- `setup --latest`나 `git pull`로 올린 뒤에는 이 경고가 나오는 것이 정상입니다. `setup --latest` 자체는
  경고를 내지 않습니다.
- 실행기는 클론을 옮기거나 되돌리지 않으므로, 클론 안의 로컬 변경은 안전합니다.

## 6. nightly가 실패했을 때

- 이슈에서 실행을 열고 job 요약에서 어떤 DALi 커밋을 빌드했는지 확인합니다.
- UI 테스트가 실패했다면 `dali-uitest-results` artifact의 스크린샷과 로그를 봅니다.
- 원인이 DALi 쪽이면 dalihub에 알리고, 실행기 쪽이면 `dali-desktop.js`를 고칩니다. 다시 통과하면 이슈를
  닫습니다.

## 7. 한계

- **Ubuntu만 검증합니다.** macOS와 Windows는 릴리스 전 수동 확인에 맡깁니다. macOS 러너는 vcpkg 빌드
  때문에 훨씬 오래 걸려서 넣지 않았습니다.
- **UI 테스트 타이밍.** UI 테스트는 가상 디스플레이에서 돕니다. UI 테스트 실패를 DALi 문제로 판단하기
  전에 Xvfb 타이밍 문제가 아닌지 확인합니다.
- **artifact는 기본 90일간 보관됩니다.** 워크플로에 `retention-days`가 없어 저장소의 보관 설정을 따릅니다. 그보다 오래 nightly가 실패하면 `bump-dali-pins.js`가 받을 artifact가
  없어 실패합니다. 이 경우 고정 커밋을 그대로 둡니다.

## 관련 문서

- [DALi 데스크톱 개발 가이드](dali-desktop-guide.md): `setup`, `--latest`, 어떤 커밋을 받는지
- [DALi 데스크톱 앱 UI 테스트 가이드](dali-desktop-uitest-guide.md)
- [DALi3 API 찾기 가이드](dali-desktop-api-guide.md)
