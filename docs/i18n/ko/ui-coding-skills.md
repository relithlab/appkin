# UI 설계와 코딩 스킬

[English](../../ui-coding-skills.md) · [简体中文](../zh-CN/ui-coding-skills.md) · [한국어](ui-coding-skills.md) · [日本語](../ja/ui-coding-skills.md) · [Español](../es/ui-coding-skills.md)

Base App UI Design 스킬은 `pipeline/skills/base-ui-design/SKILL.md`에 있습니다. 원래 참고 앱 이미지가 있을 때 상위·상세 UI 설계 호출이 지침을 읽습니다. 관찰한 계층, 탐색, 화면 기준점을 유지하고 의도한 적용 사항과 이미지 출처를 기록합니다.

Android 구현 호출은 검토한 edge-to-edge, adaptive, jetpack-compose-performance 프로필 세 개를 읽습니다. 계획, 소스 생성, 조정, 구현 리뷰에 적용합니다. UI 설계는 Base App UI Design을 사용하고 코딩은 승인 설계와 참고 이미지를 사용합니다.

상위 소스는 `backend/skills/upstream`에 보관하며 android/skills 커밋 `95ea931a1ad8f9b2be132ae0cfb2aad964d71118`과 Apache 2.0 라이선스로 고정합니다. 검토한 호환 프로필은 SDK 35와 Compose BOM 2025.05.01을 대상으로 합니다.

레지스트리는 각 파일 해시와 심볼릭 링크 경계를 확인합니다. 빌드마다 `coding-skills.json`에 매니페스트를 고정합니다. 복구 중 스킬이 바뀌면 별도로 기록하고 해당 복구를 중단합니다. 빌드 보고서에는 지문, 소스 버전, 도구 체인이 포함됩니다. 규칙을 읽는 데 추가 모델 호출이나 네트워크 다운로드는 없습니다.

초기·조정 계획은 소스 생성 전에 범위가 제한된 의미 검증을 거칩니다. 작업기는 피드백을 기록하고 최대 세 번 리뷰한 후 검증한 매니페스트를 체크포인트에 저장하고 모듈을 생성합니다.

설정한 네이티브 인수 검증은 APK에 연결된 보고서와 검증된 후보 PNG 최대 네 장을 제공해 참고 이미지와 함께 구현 리뷰에 전달합니다. 소스, 리뷰, 기기, 시각 결과는 각각의 단계로 기록합니다.

별도로 고정한 Android 모바일 UI 규칙 스냅샷이 설계와 구현을 보완합니다. 코딩에는 검토하고 커밋을 고정한 오픈소스 프로젝트의 승인 기능별 발췌문도 전달합니다. 두 자료는 코딩 프로필 세 개와 참고 이미지에 함께 첨부됩니다. 출처, 단계, 캐시, 적용, 검증은 [구현 참고 가이드](implementation-learning.md)를 확인하세요.
