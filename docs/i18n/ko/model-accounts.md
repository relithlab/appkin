# 계정 연결과 모델 선택

[English](../../model-accounts.md) · [简体中文](../zh-CN/model-accounts.md) · [한국어](model-accounts.md) · [日本語](../ja/model-accounts.md) · [Español](../es/model-accounts.md)

Docker에는 Codex CLI가 포함됩니다. [localhost:4174](http://localhost:4174)에서 **Sign in with OpenAI**, **Open OpenAI sign-in**을 선택하세요. OpenAI에서 로그인한 뒤 Appkin으로 돌아오세요.

연결이 확인되면 모델과 추론 수준을 선택할 수 있습니다. 권장 기본값은 **GPT-6.1 Sol · Medium**입니다. **Continue to Appkin**으로 작업 공간에 들어가세요. 이후 화면 상단의 계정 설정에서 선택을 변경할 수 있습니다.

이 설정은 참고 앱의 기능 요약, 설계, 코드 생성, 구현 검토에 적용됩니다. 새 요청에는 새 설정이 적용되며, 이미 시작한 작업은 시작 당시의 설정을 사용합니다.

Docker는 Codex 로그인을 `account` 볼륨에, 모델 선택을 `projects` 볼륨의 `model-selection.json`에 저장합니다. **Disconnect from Appkin**은 작업 공간의 모델 선택을 지우고 진행 중인 로그인을 취소합니다. Codex 계정에서 로그아웃하려면 다음을 실행하세요.

```bash
docker compose exec appkin codex logout
```

직접 설치해 실행하는 경우 Codex CLI를 설치하고 `codex login`을 실행하세요. Appkin에서 **Check connection again**을 선택하세요. 기본 주소는 [localhost:4173](http://localhost:4173)입니다.

OpenAI 콜백은 1455 포트를 사용합니다. Appkin을 실행하는 컴퓨터의 콜백 주소에 접근할 수 있는 브라우저로 로그인하세요. 로컬 작업 공간에서는 같은 계정 연결을 공유합니다.

[설치와 일상적인 사용](getting-started.md) · [계정 연결과 모델 선택](model-accounts.md) · [참고 앱, 설계, APK 빌드](project-workflow.md)

[README로 돌아가기](../../../README.ko.md)
