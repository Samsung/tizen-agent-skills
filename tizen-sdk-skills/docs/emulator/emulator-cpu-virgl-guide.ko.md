# 에뮬레이터 CPU 수와 GL 백엔드 가이드

[English](emulator-cpu-virgl-guide.en.md) | 한국어

`tizen-create-emulator` 스킬로 에뮬레이터 VM의 설정 두 가지를 바꿀 수 있습니다.
예전에는 `em-cli`를 직접 실행하거나 파일을 손으로 고쳐야 했던 설정입니다.

- **CPU 수** — VM이 부팅할 때 쓰는 CPU 개수 (`modify --cpu-count N`)
- **GL 백엔드** — virgl(VirGL 렌더러) 또는 이전 방식인 YaGL
  (`create` / `modify --virgl yes|no`)

## 시작하기 전에

[빠른 시작](../../README_FULL.ko.md#빠른-시작)에 따라 플러그인을 설치하고 Tizen
SDK를 설정하세요. 에뮬레이터 VM이 있어야 합니다. VM을 만들거나 목록을 보려면
[에뮬레이터 매니저 워크스루](emulator-manager-walkthrough.ko.md)를 참고하세요.

## CPU 수 바꾸기

어시스턴트에게 이렇게 요청합니다.

- “my-vm을 CPU 2개로 바꿔줘.”
- “tv 에뮬레이터에 CPU 6개를 줘.”

스킬은 플러그인의 `emulator-manager-cli.js` 러너를 실행합니다. 예:

```bash
node emulator-manager-cli.js modify --vm-name my-vm --cpu-count 2
```

규칙:

- 1부터 호스트의 논리 CPU 수까지의 정수를 씁니다. SDK 템플릿으로 만든 VM은
  처음에 4개입니다.
- VM이 꺼져 있어야 합니다. 먼저 `tizen-device-manager`로 중지하고, 바꾼 뒤
  `tizen-launch-emulator`로 다시 실행하세요.
- `--cpu-count`는 `modify`에서만 받습니다. 새 VM이라면 먼저 `create`로 만든 뒤
  `modify --cpu-count`를 실행하세요.
- `--ram-size` 같은 다른 `modify` 속성과 함께 쓸 수 있습니다.

em-cli에는 CPU 수를 바꾸는 옵션이 없어서, 러너가 VM의 파일 두 개를 직접
수정합니다. 이 파일들을 손으로 고치지 마세요.

| 파일 | 항목 | 읽는 곳 |
|------|------|---------|
| `vm_config.xml` | `<CPU><value unit="cpu">N</value></CPU>` | em-cli와 Emulator Manager |
| `vm_launch.conf` | `process_num=N` | QEMU (`-smp N`으로 사용) |

모든 검사는 무언가를 바꾸기 전에 실행됩니다. 그래서 요청이 거부되면 다른
`modify` 속성까지 포함해 VM은 그대로 남습니다.

```mermaid
flowchart TD
    A["modify --vm-name my-vm --cpu-count N"] --> B{"N이 1부터<br/>호스트 논리 CPU 수 사이?"}
    B -- 아니요 --> X1["invalid_parameters<br/>변경 없음"]
    B -- 예 --> W{"VM이 있음?"}
    W -- 아니요 --> XW["emulator_not_found<br/>변경 없음"]
    W -- 예 --> V{"VM 폴더를 찾음?"}
    V -- 아니요 --> X0["오류: VM 폴더 없음<br/>변경 없음"]
    V -- 예 --> C{"VM이 꺼져 있음?"}
    C -- 아니요 --> X2["오류: VM 실행 중<br/>먼저 중지"]
    C -- 예 --> D{"vm_config.xml에<br/>CPU 항목이 하나?"}
    D -- 아니요 --> X3["오류: CPU 항목 없음<br/>변경 없음"]
    D -- 예 --> E["em-cli modify<br/>(다른 속성이 있을 때)"]
    E --> F["vm_config.xml과<br/>vm_launch.conf 수정"]
    F --> G["성공 envelope<br/>vm_detail.cpu_count는 em-cli에서 다시 읽은 값"]
```

envelope의 `vm_detail.cpu_count`를 보고하세요. 요청한 값을 복사한 것이 아니라
변경 후 em-cli에서 다시 읽은 값입니다. Apple Silicon에서 emulator-v2로
부팅하는 tv-samsung VM도 같은 `vm_launch.conf`에서 CPU 수를 읽으므로 이
설정이 적용됩니다.

## GL 백엔드 고르기 (virgl)

어시스턴트에게 이렇게 요청합니다.

- “my-vm의 virgl을 꺼줘.”
- “virgl을 켠 720 에뮬레이터를 만들어줘.”

스킬은 플러그인의 `emulator-manager-cli.js` 러너를 실행합니다. 예:

```bash
node emulator-manager-cli.js modify --vm-name my-vm --virgl no
node emulator-manager-cli.js create --vm-name my-vm --size 720 --virgl yes
```

- `--virgl yes`는 virgl을, `--virgl no`는 YaGL을 고릅니다.
- em-cli의 실행 검사는 GL 가속이 꺼진 virgl을 거부합니다. virgl VM에서 GL을
  끄려면 `--hw-gl-acceleration no --virgl no`를 함께 지정하세요.
- em-cli의 `detail`은 두 설정을 출력하지 않아서 envelope으로 확인할 수
  없습니다. 성공 envelope은 em-cli가 변경을 받아들였다는 뜻입니다.
- Apple Silicon에서 emulator-v2로 부팅하는 tv-samsung VM은 항상 VirGL과 GL을
  켠 상태로 렌더링합니다. `--virgl`과 `--hw-gl-acceleration`은 이 VM의 동작을
  바꾸지 않습니다.

### `--virgl`이 없는 em-cli

`--virgl`은 em-cli에 `-z`로 전달되는데, 오래된 em-cli에는 이 옵션이 없습니다.
그런 em-cli는 `'-z' is not a valid option`으로 실패하고, 러너는 일반 안내 대신
해결 방법을 알려 주는 오류를 돌려줍니다.

```mermaid
flowchart LR
    A["create / modify --virgl no"] --> B["em-cli: '-z' is not a valid option"]
    B --> C["execution_error<br/>SDK 패키지 업데이트<br/>(tizen-update-package)"]
    C --> D["같은 명령을 한 번 다시 실행"]
```

`tizen-update-package` 스킬로 SDK 패키지를 업데이트한 뒤 다시 실행하세요.
envelope의 제안 명령에는 `--virgl`을 포함한 재시도 명령이 그대로 들어 있습니다.
create가 실패하면 VM이 남지 않습니다. TV create는 템플릿 없이 다시 시도하지
않습니다. 그 재시도도 같은 이유로 실패하기 때문입니다.

## create와 modify에서만 쓰는 옵션

`--virgl`, `--hw-gl-acceleration`, `--hw-virtualization`은 `create`와
`modify`를 통해서만 em-cli에 전달되고, `--cpu-count`는 `modify`를 통해서만
전달됩니다. 다른 동작은 이 옵션들을 조용히 무시하지 않고 `invalid_parameters`로
거부합니다.

| 옵션 | create | modify | 그 밖의 모든 동작 |
|------|:------:|:------:|:-----------------------------------:|
| `--cpu-count` | 거부 | ✅ | 거부 |
| `--virgl` | ✅ | ✅ | 거부 |
| `--hw-gl-acceleration` | ✅ | ✅ | 거부 |
| `--hw-virtualization` | ✅ | ✅ | 거부 |

## 오류

| 메시지 | 원인 | 해결 |
|--------|------|------|
| `Invalid cpuCount: … Use a whole number from 1 to N` | 정수가 아니거나 호스트 논리 CPU 수보다 큼 | 범위 안의 수를 지정 |
| `No emulator VM named '…' exists.` | 그 이름의 VM이 없음 | `list-vm`으로 이름 확인 |
| `Could not find the folder of VM '…'` | em-cli 목록에는 VM이 있지만 SDK 데이터 폴더에 `vm_config.xml`이 없음 | VM을 다시 만들거나 Emulator Manager에서 변경 |
| `VM '…' is running. Stop it (tizen-device-manager), then change the CPU count.` | VM이 실행 중 | 중지한 뒤 다시 실행 |
| `cpuCount applies to modify only, not create.` | `create`에 `--cpu-count` 사용 | VM을 만든 뒤 `modify --cpu-count` 실행 |
| `virgl applies to create and modify only, not launch.` | create/modify 전용 옵션을 다른 동작에 사용 | `create`나 `modify`에서 사용 |
| `This SDK's em-cli does not know the option '-z'` | em-cli가 `--virgl`보다 오래됨 | `tizen-update-package` 실행 후 다시 시도 |

## 독립 실행형 CLI

[독립 실행형 CLI](../../tizen-cli/README.ko.md)를 설치했다면 터미널에서 같은
옵션을 쓸 수 있습니다.

```bash
tizen-sdk emulator-manager --action modify --vm-name my-vm --cpu-count 2
tizen-sdk emulator-manager --action modify --vm-name my-vm --virgl no
```

## 관련 문서

- [에뮬레이터 매니저 워크스루](emulator-manager-walkthrough.ko.md) — VM 생성,
  실행, 수정, 목록, 삭제
- [tizen-create-emulator 스킬](../../common/skills/tizen-create-emulator/SKILL.md)
  — 모든 동작과 옵션
- [Emulator Control Panel 가이드](ecp-guide.ko.md) — 실행 중인 에뮬레이터 제어
