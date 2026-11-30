# Appkin 디자인 편집

[English](../../design-doc-interaction.md) · [简体中文](../zh-CN/design-doc-interaction.md) · [한국어](design-doc-interaction.md) · [日本語](../ja/design-doc-interaction.md) · [Español](../es/design-doc-interaction.md)

[Appkin 작업 공간](../../../README.ko.md#quick-start)에서 요구사항을 설명하거나 확인한 Google Play 등록 정보를 사용해 시작합니다. 편집 가능한 상위 설계에는 목적, 기능, 화면, 외관을 기록합니다.

- 필드를 직접 편집하고 새 개요 버전을 저장합니다.
- 바꾸고 싶은 부분을 설명하고 변경된 개요를 미리 본 다음, 의도에 맞으면 승인합니다.
- 개요를 승인하면 상세 Android 설계를 생성하고 빌드를 시작합니다.
- APK를 사용한 후 피드백으로 같은 프로젝트를 다시 빌드합니다. 큰 변경은 설계 단계로 돌아가 진행할 수 있습니다.

서버는 APK 컴파일 전에 설계 참조와 승인 버전을 검증합니다. 생성 파일과 이력은 `frontend/.meld-cache/`에 저장하며 이전 빌드와 설계 버전도 유지합니다.

버전 확인, 멱등 요청, 빌드 결과물, 검증은 [프로젝트 흐름과 API](project-workflow.md)를 참고하세요.
