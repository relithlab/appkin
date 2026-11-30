# Android UI 지침과 구현 참고 자료

[English](../../implementation-learning.md) · [简体中文](../zh-CN/implementation-learning.md) · [한국어](implementation-learning.md) · [日本語](../ja/implementation-learning.md) · [Español](../es/implementation-learning.md)

Appkin은 참고 앱을 시각·제품 설계의 기반으로 사용합니다. 검토한 간결한 Android UI 규칙과 커밋이 고정된 오픈소스 구현의 기능별 발췌문을 설계와 코딩에 추가로 제공합니다.

## Android UI 지침

`pipeline/config/android-ui-guidelines.json`은 공식 Android 문서 링크, 검토 날짜, 계층, 배치, 적응형 창, 터치 영역, 글자 크기, 시맨틱, 대비, 시스템 여백, 뒤로 가기, 테마 체크 항목을 기록합니다. 상위·상세 설계/workbench, 소스 계획·생성·조정, 구현 리뷰에 전달해 승인한 기반 매핑과 요구사항을 보완합니다. SDK 35/Compose 도구 체인과 설정한 기기 검증을 사용합니다.

규칙은 로컬에서 읽어 추가 모델 호출이나 네트워크 요청이 없습니다. 빌드는 `android-ui-guidelines.json`에 지문을 고정합니다. 복구 중 규칙을 바꾸려면 새 빌드를 시작합니다.

공식 자료: [Android 모바일 디자인](https://developer.android.com/design/ui/mobile), [레이아웃 기초](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-basics), [접근성](https://developer.android.com/design/ui/mobile/guides/foundations/accessibility), [Compose 터치 영역과 시맨틱](https://developer.android.com/develop/ui/compose/accessibility/api-defaults), [적응형 창 크기](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes), [시스템 바](https://developer.android.com/design/ui/mobile/guides/foundations/system-bars), [뒤로 가기](https://developer.android.com/design/ui/mobile/guides/patterns/predictive-back).

## 코딩에서 소스 참고하기

설계 승인 후 승인 개요의 기능에서 필요한 역량을 선택합니다. 이전 형식의 프로젝트는 현재 상세 설계를 사용합니다. 승인한 설계를 입력으로 쓰며 새 질문지를 추가하지 않습니다.

| 승인한 역량 | 고정한 구현 참고 | 에이전트가 살펴보는 부분 |
| --- | --- | --- |
| 타이머 | AOSP DeskClock `Timer.kt`, `TimerDAO.kt` | 시계 기반 남은 시간, 명시적 상태, 저장 필드. |
| 영속 CRUD | Android Architecture Samples `TaskDao.kt` | Room upsert, 쿼리, 관찰 가능한 로컬 행. |
| 구매 미리보기 | Compose Samples / Jetsnack `CartViewModel.kt` | 불변 컬렉션 갱신을 독립된 미리보기 상태에 적용. |
| 앱 테마 | Compose Samples / Jetnews `Theme.kt` | 단일 루트 Material 테마로 색상, 형태, 글꼴 역할 적용. |

검토한 카탈로그는 저장소 3개에서 파일 최대 5개를 선택합니다. `backend/reference-sources/catalog.json`은 커밋 ID, SHA-256, 발췌 위치, 적용 메모를 고정합니다. 수집기는 허용한 HTTPS 엔드포인트에서 내용을 받아 검증하고 캐시합니다.

빌드마다 입력 소스, 줄 번호가 있는 발췌문, 저장소 링크, 해시, 라이선스, 적용 범위를 `source-references.json`에 저장합니다. 계획, Kotlin 생성, 조정, 리뷰는 같은 자료를 사용합니다. 복구는 원본 묶음을 검증하며 새 빌드에서 소스 가용성을 갱신할 수 있습니다. 소스는 참고 데이터로 취급합니다.

구현 메모는 예시를 앱 동작으로 바꿉니다. 타이머의 주입 가능한 시계와 재시작 정책, 원장의 정수 센트와 원자적 쓰기, 구매 샌드박스의 독립 미리보기와 멱등 확정이 예입니다. APK의 `assets/meld-reference-notices.txt`에 출처와 Apache 2.0 라이선스를 포함합니다.

새 소스를 추가할 때는 고정 커밋, 검증된 파일 다이제스트, 명확한 발췌 위치를 검토 카탈로그에 기록하고 역량 선택 테스트를 추가합니다. 소스 준비는 개요 승인 후에 수행하는 범위가 제한된 파일·네트워크 작업입니다.

## 증거와 검증

자동 검증은 공식 출처 ID, 규칙 고정, 승인 역량 선택, 정확한 소스 줄, 캐시 재사용, 입력 무결성을 다룹니다. 빌드 검증은 생성과 리뷰 문맥을 검사하고 설정된 기기·시각 검증은 결과 APK를 확인합니다.
