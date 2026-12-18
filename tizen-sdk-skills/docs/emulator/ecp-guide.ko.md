# Emulator Control Panel 가이드

[English](ecp-guide.en.md) | 한국어

`tizen-ecp` 스킬은 실행 중인 Tizen 에뮬레이터에 Emulator Control Panel(ECP)
요청을 한 번에 하나씩 보냅니다. 사용 가능한 제어 기능을 확인하고 배터리 상태를
조회하거나 변경하며 에뮬레이터의 ECP가 지원하는 다른 명령을 실행할 수 있습니다.

## 시작하기 전에

[빠른 시작](../../README_FULL.ko.md#빠른-시작)에 따라 플러그인을 설치하고
Tizen SDK를 설정합니다. SDK에 에뮬레이터 패키지가 있어야 하며, 플랫폼 버전에서
지원하는 기기를 조회할 때도 에뮬레이터가 하나 이상 실행 중이어야 합니다. 생성과
실행 방법은 [에뮬레이터 관리 안내](emulator-manager-walkthrough.ko.md)를
참고하세요.

## 스킬 사용

어시스턴트에게 한 번에 하나의 작업을 요청합니다. 예를 들면 다음과 같습니다.

- “사용 가능한 ECP 명령을 알려줘.”
- “에뮬레이터 배터리 상태를 보여줘.”
- “에뮬레이터 배터리 수준을 50으로 설정해줘.”
- “버전 9.0, 프로필 tv에서 사용 가능한 기기를 알려줘.”

마지막 요청은 플랫폼 버전에서 지원하는 ECP 기기를 조회하며, 호스트에 설치된
에뮬레이터 VM 목록과는 다릅니다. 버전과 프로필을 모두 지정하세요. VM 목록은
`tizen-create-emulator` 스킬에 요청합니다.

특정 실행 중인 에뮬레이터를 선택하려면 요청에 VM 이름 또는
`emulator-<port>` 시리얼을 포함합니다. 생략하면 러너가 실행 중인 에뮬레이터를
선택합니다. ECP 도움말에서 다른 지원 명령을 확인할 수 있으며, 사용 가능 여부는
에뮬레이터에 따라 다릅니다.

## 독립 실행형 CLI

[독립 실행형 CLI](../../tizen-cli/README.ko.md)를 설치한 경우 터미널에서도 같은
요청을 실행할 수 있습니다.

```bash
tizen-sdk ecp --request "help"
tizen-sdk ecp --request "battery status"
tizen-sdk ecp --request "battery level 50" --target emulator-26101
tizen-sdk ecp --request "what devices are available for version 9.0, profile tv"
```

`--request`는 필수입니다. `--target`은 실행 중인 VM 이름 또는 시리얼을 선택하며,
지원 기기 목록 조회에는 `--version`과 `--profile`을 명시적으로 지정할 수도
있습니다. 러너는 Standard JSON Envelope를 반환합니다. `status`와 성공 시
`result.output`, 실패 시 `errors`를 확인하세요. 제어 요청이 성공하면 선택한
에뮬레이터의 상태가 변경됩니다.

## 문제 해결

| 결과                      | 조치                                                                |
| ------------------------- | ------------------------------------------------------------------- |
| 실행 중인 에뮬레이터 없음 | `tizen-launch-emulator`로 실행한 후 다시 시도합니다.                |
| SDK 경로가 설정되지 않음  | `tizen-sdk-init`으로 설정합니다.                                    |
| ECP 실행 파일 없음        | `tizen-download-emulator-package`로 에뮬레이터 패키지를 설치합니다. |
| 알 수 없는 대상           | 오류에 표시된 대상 중 실행 중인 에뮬레이터를 선택합니다.            |
| 버전 또는 프로필 누락     | 기기 목록 요청에 둘 다 포함하거나 두 옵션을 지정합니다.             |
| ECP 명령 실패             | 오류 상세 내용과 ECP 도움말에서 지원 명령을 확인합니다.             |

VM 생성·목록 조회·삭제에는 `tizen-create-emulator`, 실행에는
`tizen-launch-emulator`, 중지에는 `tizen-device-manager`를 사용합니다. 러너 옵션,
오류 코드 및 호스트별 실행 방법은 [스킬 정의](../../common/skills/tizen-ecp/SKILL.md)를
참고하세요.
