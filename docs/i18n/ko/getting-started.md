# 설치와 일상적인 사용

[English](../../getting-started.md) · [简体中文](../zh-CN/getting-started.md) · [한국어](getting-started.md) · [日本語](../ja/getting-started.md) · [Español](../es/getting-started.md)

[Docker 설치](https://docs.docker.com/get-docker/)

## 1. Docker 준비

위 공식 설치 링크에서 운영체제에 맞는 Docker를 설치하세요. Windows와 macOS에서는 Docker Desktop을 설치한 뒤 실행하세요. 터미널에서 `docker compose version`을 실행해 Compose가 준비되었는지 확인하세요.


저장소 복제와 코드 업데이트를 위해 [Git도 설치](https://git-scm.com/downloads)하세요.

## 2. 복제하고 시작

아래 명령은 저장소의 루트 폴더에서 실행합니다. setup에서 Android SDK 라이선스에 동의하면 필요한 도구가 설치됩니다.

```bash
git clone https://github.com/relithlab/appkin-community.git
cd appkin-community
docker compose build
docker compose run --rm appkin setup
docker compose up -d
```

## 3. 계정을 연결하고 첫 앱 만들기

[localhost:4174](http://localhost:4174)를 열고 **Sign in with OpenAI**, **Open OpenAI sign-in**을 차례로 선택하세요. OpenAI 페이지에서 로그인한 뒤 Appkin으로 돌아와 모델과 추론 수준을 선택하고 **Continue to Appkin**을 누르세요.

원하는 앱을 설명하고 **Research and generate design**을 선택하세요. Appkin이 최대 세 개의 참고 앱을 자동으로 사용합니다. 설명부터 바로 시작하려면 **Generate design from description**을 선택하세요.

화면과 흐름을 확인하고 편집 내용을 저장한 뒤 **Approve design and build app**을 누르세요. 완료되면 APK를 다운로드해 Android에 설치하세요. 검증 상태에 따라 버튼은 **Download Android app** 또는 **Download preview APK**로 표시됩니다. preview는 기기 검증이 남아 있다는 뜻입니다.

## 4. 프로젝트 이어서 작업하기

작업 공간을 다시 열면 저장한 프로젝트를 계속 사용할 수 있습니다. 같은 프로젝트의 설계를 변경하고 승인해 다음 버전을 만드세요.

아래 명령으로 상태와 최근 시작 로그를 확인하고 중지하거나 다시 시작할 수 있습니다.

```bash
docker compose ps
docker compose logs --tail=100 appkin
docker compose down
docker compose up -d
```

프로젝트, 로그인, 빌드 캐시, 서명 키는 이름이 있는 볼륨에 저장됩니다. `docker compose down`은 데이터를 보존합니다. `docker compose down -v`는 볼륨의 데이터를 삭제합니다. 백업과 복구 시 compose.yaml에 정의된 여섯 개의 볼륨을 함께 보관하세요.

## 5. 포트와 업데이트

Docker 작업 공간은 4174, OpenAI 로그인 콜백은 1455 포트를 사용합니다. 이 포트를 사용하는 다른 프로그램이 있다면 종료하고 `docker compose up -d`를 실행하세요. Docker를 실행하는 컴퓨터의 브라우저에서 로그인하세요.

진행 중인 작업이 끝나면 코드를 업데이트하고 이미지를 다시 빌드하세요.

```bash
git pull --ff-only
docker compose build
docker compose up -d
```

## 6. 컴퓨터에서 직접 실행

직접 실행하려면 Node.js 24, Python 3.10+, JDK 17+, Android SDK 35, platform-tools, build-tools 35.0.0이 필요합니다. SDK 라이선스에 동의하고 `JAVA_HOME`과 `MELD_ANDROID_SDK`를 실제 설치 경로로 설정하세요. 저장소를 복제해 해당 폴더로 이동한 뒤 아래 명령을 실행하세요.

```bash
git clone https://github.com/relithlab/appkin-community.git
cd appkin-community
npm install -g @openai/codex
codex login
npm run setup
npm run build
npm start
```

직접 실행할 때의 주소는 [localhost:4173](http://localhost:4173)입니다. 시작 전에 `MELD_API_PORT`로 다른 포트를 지정할 수 있습니다. `npm run doctor -- --url http://127.0.0.1:4173`으로 설치를 확인하세요. 프로젝트와 빌드 파일은 `frontend/.meld-cache`에 저장됩니다.

ADB가 설치되어 있다면 APK 파일 이름을 app.apk로 지정하고 `adb install -r app.apk`를 실행해 연결된 Android 기기에 설치할 수 있습니다.

[설치와 일상적인 사용](getting-started.md) · [계정 연결과 모델 선택](model-accounts.md) · [참고 앱, 설계, APK 빌드](project-workflow.md)

[README로 돌아가기](../../../README.ko.md)
