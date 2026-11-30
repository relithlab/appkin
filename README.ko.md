<p align="center"><img src="docs/demos/appkin-logo.svg" width="76" height="76" alt="Appkin" /></p>

<h1 align="center">Appkin</h1>

<p align="center"><a href="README.md" lang="en">English</a> · <a href="README.zh-CN.md" lang="zh-CN">简体中文</a> · <a href="README.ko.md" lang="ko">한국어</a> · <a href="README.ja.md" lang="ja">日本語</a> · <a href="README.es.md" lang="es">Español</a></p>

<p align="center"><strong>냅킨 위의 아이디어를 앱으로.</strong></p>

<p align="center">코딩이나 프롬프트 작성 경험이 없어도 됩니다.</p>

<p align="center">저녁 식사 중 냅킨에 떠오른 아이디어를 적어 보세요. Appkin이 아이디어를 설계로 정리하고 앱으로 만든 뒤, 함께 개선해 나갑니다.</p>

<p align="center"><a href="#demos">데모 보기</a> · <a href="#quick-start">시작하기</a> · <a href="https://docs.docker.com/get-docker/">Docker 설치</a> · <a href="https://recast.relithlab.com/">전체 버전 사용해 보기</a></p>

## Appkin 전체 기능 살펴보기

전체 버전에서는 참고 앱을 더 자세히 살펴보고 비교하며, 적용할 기능을 개별적으로 선택하고 생성한 Android 앱을 브라우저에서 실행할 수 있습니다.

[Appkin 전체 버전 사용해 보기](https://recast.relithlab.com/). Google 또는 GitHub로 로그인해 내 작업 공간을 만들 수 있습니다.

<a id="demos"></a>

## 데모 보기

아래에서 전체 데모가 반복 재생됩니다. 영상을 누르면 영어 내레이션과 함께 볼 수 있습니다.

### Mina’s Orders

주문 제작 케이크를 만드는 Mina는 만들 케이크, 다음 픽업 일정, 입금된 예약금을 한곳에서 확인하고 싶어 합니다.

[![Mina’s Orders](docs/demos/minas-orders-preview.webp)](https://drive.google.com/file/d/182COhewIsPbqV2mEpRuHnC5GnDDKFR1N/view)

[Mina’s Orders 보기 · 1:25](https://drive.google.com/file/d/182COhewIsPbqV2mEpRuHnC5GnDDKFR1N/view) · [Docker 설치](https://docs.docker.com/get-docker/)

### Aster Invest

다가오는 펀드 출자 요청을 계기로 Alex는 보유 자산, 사용할 수 있는 현금, 예정된 지급을 한눈에 보는 앱을 만듭니다.

[![Aster Invest](docs/demos/aster-invest-preview.webp)](https://drive.google.com/file/d/1CP0vb1eRQLdEO_fT7bTQ6yTjt6nxKzwd/view)

[Aster Invest 보기 · 1:38](https://drive.google.com/file/d/1CP0vb1eRQLdEO_fT7bTQ6yTjt6nxKzwd/view) · [Docker 설치](https://docs.docker.com/get-docker/)

## Appkin으로 앱 만들기

1. **아이디어를 설명하세요.** 해결하고 싶은 일을 평소 쓰는 말로 적으세요.
2. **조사하고 설계하세요.** Appkin이 관련 Android 앱을 찾아 최대 세 개를 참고해 설계를 만듭니다. 다른 검색 결과는 **More references**에서 펼쳐 볼 수 있습니다.
3. **설계를 확인하세요.** 화면과 사용 흐름을 읽고 직접 편집하거나 원하는 변경을 설명한 뒤 승인하세요.
4. **빌드하고 사용하며 개선하세요.** APK를 다운로드해 Android에서 사용하세요. 같은 프로젝트에서 변경을 요청하고 다음 버전을 빌드할 수 있습니다.

<a id="quick-start"></a>

## 빠른 시작

[Docker를 설치하고 실행](https://docs.docker.com/get-docker/)하고 [Git을 설치](https://git-scm.com/downloads)한 뒤 터미널에서 아래 명령을 실행하세요.

```bash
git clone https://github.com/relithlab/appkin.git
cd appkin
docker compose build
docker compose run --rm appkin setup
docker compose up -d
```

setup에서 Android SDK 라이선스를 읽고 동의하세요. Appkin이 Android 도구를 설치하고 다음 빌드에도 사용할 수 있도록 저장합니다.

[localhost:4174](http://localhost:4174)를 열고 OpenAI 계정을 연결한 다음 원하는 앱을 설명하세요. 설계를 승인하면 APK를 빌드하고 다운로드할 수 있습니다.

Docker에는 Node.js 24, Python, JDK 17, Android SDK 35, 빌드 도구 35.0.0이 포함됩니다. 이미지는 Linux AMD64를 사용하며 Apple Silicon에서는 Docker 에뮬레이션으로 실행됩니다.

프로젝트, 계정 연결, 빌드 캐시, Android 서명 키는 Docker 볼륨에 저장됩니다. `docker compose down`으로 중지하고 `docker compose up -d`로 다시 시작하세요.

### 컴퓨터에서 직접 실행

직접 실행하려면 Node.js 24, Python 3.10+, JDK 17+, Android SDK 35, platform-tools, build-tools 35.0.0이 필요합니다. SDK 라이선스에 동의하고 `JAVA_HOME`과 `MELD_ANDROID_SDK`를 실제 설치 경로로 설정하세요. 저장소를 복제해 해당 폴더로 이동한 뒤 아래 명령을 실행하세요.

```bash
git clone https://github.com/relithlab/appkin.git
cd appkin
npm install -g @openai/codex
codex login
npm run setup
npm run build
npm start
```

직접 실행한 작업 공간은 [localhost:4173](http://localhost:4173)에서 열 수 있습니다.

## 사용 가이드

- [설치와 일상적인 사용](docs/i18n/ko/getting-started.md)
- [계정 연결과 모델 선택](docs/i18n/ko/model-accounts.md)
- [참고 앱, 설계, APK 빌드](docs/i18n/ko/project-workflow.md)

## 기술 가이드

- [승인한 디자인을 실제 UI로 만들기](docs/i18n/ko/concept-fidelity.md)
- [Appkin 디자인 편집](docs/i18n/ko/design-doc-interaction.md)
- [Codex로 시각 중심 설계하기](docs/i18n/ko/visual-first-design.md)
- [Android UI 지침과 구현 참고 자료](docs/i18n/ko/implementation-learning.md)
- [UI 설계와 코딩 스킬](docs/i18n/ko/ui-coding-skills.md)

## 라이선스

Appkin은 Relith Lab이 개발하며 [Apache License 2.0](LICENSE)으로 배포합니다. 타사 고지 사항은 해당 구성 요소와 함께 제공됩니다.
