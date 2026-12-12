# 시나리오 가이드: ASan / LSan으로 메모리 오류와 누수 찾기

[English](scenario-sanitizer-walkthrough.en.md) | 한국어

이 문서는 `tizen-sanitizer` 스킬로 타이젠 네이티브 앱(.tpk, C/C++)의 메모리 버그를 찾는
방법을 안내합니다. AddressSanitizer(ASan)는 버퍼 오버플로, 해제 후 사용(use-after-free) 같은
메모리 오류를 찾고, LeakSanitizer(LSan)는 해제되지 않은 메모리(누수)를 찾습니다.

빌드 플래그를 고치거나 `sdb` 명령을 직접 입력할 필요가 없습니다. 어시스턴트에게 말로 요청하고,
디바이스에서 앱을 사용한 뒤 끝났다고 알려 주면 됩니다. 어시스턴트가 내 코드의 어느 줄을 고쳐야
하는지 보고서로 알려 줍니다.

> ⚠️ **실제 디바이스의 네이티브(C/C++) 앱**만 지원합니다. 웹 앱(.wgt), .NET 앱, 에뮬레이터는
> 지원하지 않습니다.
>
> 크래시, 멈춤, 높은 CPU 사용률의 원인을 로그로 알고 싶다면
> [scenario-dlog-analyzer-walkthrough.md](scenario-dlog-analyzer-walkthrough.md)를,
> 중단점을 걸고 코드를 한 줄씩 따라가고 싶다면
> [scenario-native-debug-walkthrough.md](scenario-native-debug-walkthrough.md)를 보세요.

---

## 0. 시작하기 전에

아래 항목을 먼저 확인하세요. 하나라도 빠지면 스킬이 빌드하기 전에 멈추고 무엇을 고쳐야 하는지
알려 줍니다.

| 조건                                                 | 확인 방법                                                            |
| ---------------------------------------------------- | -------------------------------------------------------------------- |
| `tizen-sdk-skills` 플러그인 1.12.0 이상              | "설치된 tizen-sdk-skills 버전 알려줘"                                |
| `tizen_native_project.yaml`이 있는 네이티브 프로젝트 | `tizen-create-project`로 Native 프로젝트 생성                        |
| `tizen_native_project.yaml`의 `build_type: Debug`    | Release 빌드는 거부됩니다                                            |
| 플랫폼 버전에 맞는 컴파일러                          | Tizen 10.0 이상은 `compiler: gcc`, Tizen 9.0 이하는 `compiler: llvm` |
| `sdb`로 연결된 실제 디바이스 1대                     | "연결된 디바이스 보여줘"                                             |

Tizen 10.0 프로젝트의 `tizen_native_project.yaml` 일부는 다음과 같습니다:

```yaml
build_type: Debug
compiler: gcc
```

> 💡 **읽기 쉬운 스택 정보.** 보고서에 `file:line` 위치가 나오려면 디바이스에
> `llvm-symbolizer`가 있어야 하며, 이 바이너리는 SDK의
> `<sdk>/tools/user-demand/symbolizer_<version>_<arch>.tar.gz`(예:
> `symbolizer_0.0.2_armel.tar.gz`)에 들어 있습니다. 디바이스에 맞는 파일을 고르세요:
>
> | 디바이스 아키텍처 | 파일                         |
> | ----------------- | ---------------------------- |
> | `armv7l`          | `symbolizer_*_armel.tar.gz`  |
> | `i586` / `i686`   | `symbolizer_*_i386.tar.gz`   |
> | `x86_64`          | `symbolizer_*_x86_64.tar.gz` |
> | `aarch64`         | 없음 — 제공되는 빌드가 없음  |
>
> 플러그인은 이를 설치하지 않습니다. 압축 파일에서 `llvm-symbolizer`를 내 컴퓨터에 풀고,
> 디바이스의 `/usr/bin`에 push하세요("llvm-symbolizer를 디바이스 /usr/bin에 push해줘").
> 루트 권한(`sdb root on`)과 쓰기 가능한 루트 파일시스템이 필요하며, 이 절차는 실제
> 디바이스에서 아직 검증되지 않았습니다. 없어도 검사는 동작하지만 보고서에 소스 줄 대신
> 주소가 표시되고, 결과에 그 사실을 알리는 경고가 붙습니다.

---

## 전체 흐름 한눈에 보기

| 단계 | 하는 일                                                | 담당       |
| ---- | ------------------------------------------------------ | ---------- |
| 1    | 프로젝트, 빌드 유형, 컴파일러, 디바이스 확인           | 어시스턴트 |
| 2    | sanitizer 플래그 추가 → 빌드 → 설치 → 플래그 다시 제거 | 어시스턴트 |
| 3    | 계측된 앱을 디바이스에서 실행                          | 어시스턴트 |
| 4    | 문제가 있는 코드가 실행되도록 앱 사용                  | **사용자** |
| 5    | 보고서 수집, 테스트 패키지 제거, 오류 표시             | 어시스턴트 |

---

## 1단계: 프로파일링 시작

이렇게 말하세요:

```
ASan으로 내 네이티브 앱의 메모리 오류를 검사해줘.
```

누수를 찾으려면:

```
LSan으로 MyNativeApp 메모리 누수 검사해줘.
```

프로젝트나 디바이스가 여러 개면 어시스턴트가 어느 것을 쓸지 물어봅니다.

내부적으로 스킬은 다음을 수행합니다:

1. 0장의 조건을 확인합니다.
2. `tizen_native_project.yaml`의 `cflags`와 `ldflags`에 sanitizer 플래그를 추가합니다.
   예를 들어 GCC로 ASan을 쓰면 `-fsanitize=address -fno-omit-frame-pointer -static-libasan`입니다.
3. 앱을 빌드하고 설치합니다.
4. **플래그를 다시 제거**해 프로젝트 파일을 원래대로 돌려놓습니다.
5. sanitizer 옵션을 붙여 앱을 실행합니다.

준비가 끝나면 어시스턴트가 다음과 같이 알려 줍니다:

```
Profiling running: "org.example.mynativeapp" (ASAN, gcc) is instrumented and running on
<device>. Exercise the app, then run the stop action to collect the report.
```

> 💡 이전 실행이 중간에 끊겼다면(예: 빌드를 취소한 경우) 스킬이 먼저
> `tizen_native_project.yaml`을 원래대로 복구하고 경고로 알려 줍니다. 직접 정리할 필요가 없습니다.

---

## 2단계: 앱 사용

이제 디바이스에서 앱을 사용하세요. 테스트하고 싶은 화면을 열고 기능을 실행합니다. sanitizer는
실제로 실행된 코드만 검사할 수 있습니다.

보고서를 요청할 때까지 앱은 sanitizer가 켜진 상태로 계속 실행되며, 사용하는 동안 오류가
디바이스의 로그 파일에 기록됩니다.

---

## 3단계: 보고서 받기

다 사용했으면 이렇게 말하세요:

```
다 했어. sanitizer 결과 보여줘.
```

스킬은 다음을 수행합니다:

1. 디바이스 로그를 하나의 `reportASAN.txt`로 모읍니다.
2. 이 파일을 프로젝트 폴더로 복사합니다.
3. 디바이스를 정리하고 계측된 패키지를 제거합니다.
4. 결과를 보여 줍니다.

### 오류가 발견된 경우

어시스턴트는 짧은 요약부터 보여 준 뒤 오류를 하나씩 나열합니다. 예:

```
[ASAN] heap-buffer-overflow — WRITE of size 4 at 0x... thread T0
  src/main.c:42:13    ← 여기를 수정
  src/main.c:88:5
```

```
[LSAN] detected memory leaks — Direct leak of 64 byte(s) in 1 object(s)
  src/data.c:17:20    ← 여기를 수정
```

- **내 소스 파일**의 `file:line:column` 위치가 고쳐야 할 곳입니다.
- `/lib/libc.so.6+0x1df54` 같은 시스템 라이브러리 프레임은 참고용입니다. 보통 그곳을 고칠
  필요는 없습니다.
- 전체 보고서는 프로젝트 폴더에 `reportASAN.txt`로 남습니다.

### 아무것도 발견되지 않은 경우

결과가 **"No memory errors/leaks were found."**이면 실행은 성공했고, 실행된 코드에서
sanitizer가 문제를 찾지 못한 것입니다. 더 넓게 검사하려면 다시 시작해서 2단계에서 다른 기능을
사용해 보세요.

---

## 저장된 보고서 다시 보기

기존 `reportASAN.txt`는 디바이스 없이 다시 분석할 수 있습니다:

```
MyNativeApp/reportASAN.txt sanitizer 보고서 분석해줘.
```

---

## 어떤 sanitizer를 써야 하나요?

| 찾고 싶은 문제                              | 사용할 것 | 요청 예                        |
| ------------------------------------------- | --------- | ------------------------------ |
| 범위를 벗어난 접근, 해제 후 사용, 이중 해제 | ASan      | "이 앱에 ASan 돌려줘"          |
| 할당만 하고 해제하지 않은 메모리            | LSan      | "LSan으로 이 앱 누수 검사해줘" |

한 번에 하나씩 실행하세요. 잘 모르겠다면 ASan부터 시작하세요.

---

## 문제 해결

| 오류 코드                          | 의미                                                                                                          | 해결 방법                                                                                          |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `SANITIZER_VALIDATION_FAILED`      | 네이티브 프로젝트가 아니거나, Debug 빌드가 아니거나, 컴파일러가 플랫폼 버전과 맞지 않음                       | 메시지를 따르세요. 예: `build_type: Debug`로 설정, Tizen 10.0 이상은 `gcc`, 9.0 이하는 `llvm` 사용 |
| `SANITIZER_PROJECT_NOT_FOUND`      | 프로젝트 폴더가 없음                                                                                          | 경로를 확인하거나 사용할 프로젝트를 알려 주세요                                                    |
| `SANITIZER_UNKNOWN_TYPE`           | 종류가 ASan이나 LSan이 아님                                                                                   | ASan 또는 LSan으로 요청                                                                            |
| `SANITIZER_NO_SESSION`             | 프로파일링을 시작하기 전에 보고서를 요청함                                                                    | 먼저 1단계로 시작                                                                                  |
| `SANITIZER_SDB_UNAVAILABLE`        | `sdb`를 찾을 수 없음                                                                                          | 먼저 Tizen SDK를 설치하세요. "타이젠 SDK 설치해줘"                                                 |
| `SANITIZER_DEVICE_NOT_FOUND`       | 연결된 디바이스가 없음                                                                                        | 실제 디바이스를 연결하고 "연결된 디바이스 보여줘"로 확인                                           |
| `SANITIZER_MULTIPLE_DEVICES`       | 디바이스가 여러 대 연결됨                                                                                     | 사용할 디바이스를 알려 주세요                                                                      |
| `SANITIZER_DEVICE_NOT_READY`       | 디바이스가 SDK 도구 경로를 알려 주지 않음. 대상이 에뮬레이터(미지원)이거나 디바이스가 준비되지 않았을 때 발생 | 실제 디바이스를 사용하세요. 이미 실제 디바이스라면 잠금을 풀거나 다시 연결한 뒤 재시도             |
| `SANITIZER_APP_LAUNCH_FAILED`      | 앱이 디바이스에서 시작되지 않음                                                                               | 디바이스 화면을 확인하세요. 시작하자마자 죽으면 로그 분석을 요청하세요                             |
| `SANITIZER_REPORT_PULL_FAILED`     | 디바이스에서 보고서를 가져오지 못함                                                                           | 연결을 확인하고 보고서를 다시 요청                                                                 |
| `SANITIZER_REPORT_NOT_FOUND`       | 분석하려는 저장된 보고서가 없음                                                                               | `reportASAN.txt` 경로를 확인                                                                       |
| 빌드 실패                          | sanitizer 플래그로 코드가 컴파일되지 않음                                                                     | 결과에 나온 컴파일 오류를 고친 뒤 다시 시작                                                        |
| `SANITIZER_BUILD_ARTIFACT_MISSING` | 빌드는 끝났지만 `.tpk`가 만들어지지 않음                                                                      | sanitizer 없이 한 번 빌드해 프로젝트를 확인한 뒤 다시 시작                                         |
| `SANITIZER_EXECUTION_ERROR`        | 예상하지 못한 오류로 실행이 중단됨                                                                            | 결과의 메시지를 확인하세요. 원인이 불분명하면 결과를 첨부해 이슈로 알려 주세요                     |

**보고서에 파일 이름 대신 주소가 나와요.** 디바이스에 `llvm-symbolizer`가 없습니다.
플러그인은 이를 설치하지 않습니다. 디바이스에 맞는 SDK의
`tools/user-demand/symbolizer_<version>_<arch>.tar.gz`([0장](#0-시작하기-전에) 표 참고)에서
내 컴퓨터로 풀고, 디바이스의 `/usr/bin`에 push한 뒤(루트 권한과 쓰기 가능한 루트
파일시스템 필요, 실제 디바이스에서 아직 검증되지 않음) 다시 검사하세요.

**실행 사이에 프로젝트 폴더를 옮기거나 이름을 바꿨어요.** 이전 위치용 복구 파일은 더 이상 쓰이지
않습니다. `~/.tizen-sdk-skills/sanitizer/` 아래에 남아 있으며 지워도 됩니다.

---

## 알려진 제한

- 실제 디바이스만 지원합니다. 에뮬레이터는 지원하지 않습니다.
- 네이티브 C/C++ 프로젝트만 지원합니다. 웹, .NET, Flutter 프로젝트는 지원하지 않습니다.
- Debug 빌드만 지원합니다.
- GCC는 Tizen 10.0 이상, LLVM은 Tizen 9.0 이하에서 지원합니다.
- 보고서는 sanitizer의 텍스트 출력을 읽어 만듭니다. 형식이 특이한 스택 프레임은 덜 정확하게
  표시될 수 있습니다.

---

## 관련 문서

- 스킬 레퍼런스: [SKILLS_REFERENCE.md](../SKILLS_REFERENCE.md)
- 로그 분석 시나리오: [scenario-dlog-analyzer-walkthrough.md](scenario-dlog-analyzer-walkthrough.md)
- 네이티브 앱 디버깅(GDB) 시나리오: [scenario-native-debug-walkthrough.md](scenario-native-debug-walkthrough.md)
