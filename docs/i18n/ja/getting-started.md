# インストールと日常の使い方

[English](../../getting-started.md) · [简体中文](../zh-CN/getting-started.md) · [한국어](../ko/getting-started.md) · [日本語](getting-started.md) · [Español](../es/getting-started.md)

[Docker をインストール](https://docs.docker.com/get-docker/)

## 1. Docker を用意する

上の公式リンクから OS に合った Docker をインストールします。Windows と macOS では Docker Desktop をインストールして起動してください。`docker compose version` を実行して Compose が使えることを確認します。


リポジトリのクローンと更新に使う [Git もインストール](https://git-scm.com/downloads)してください。

## 2. クローンして起動する

以下のコマンドはリポジトリのルートで実行します。setup で Android SDK のライセンスに同意すると、必要なツールがインストールされます。

```bash
git clone https://github.com/relithlab/appkin-community.git
cd appkin-community
docker compose build
docker compose run --rm appkin setup
docker compose up -d
```

## 3. アカウントを接続して最初のアプリを作る

[localhost:4174](http://localhost:4174) を開き、**Sign in with OpenAI**、**Open OpenAI sign-in** の順に選びます。OpenAI でログインして Appkin に戻り、モデルと推論レベルを選んで **Continue to Appkin** を押します。

作りたいアプリを説明し、**Research and generate design** を選びます。Appkin は最大三つの参考アプリを自動的に使います。説明だけから始める場合は **Generate design from description** を選べます。

画面と流れを確認し、編集を保存して **Approve design and build app** を選びます。完了したら APK をダウンロードし、Android にインストールしてください。検証の状態によって **Download Android app** または **Download preview APK** が表示されます。preview は端末での検証が残っていることを表します。

## 4. プロジェクトを続ける

ワークスペースを開き直して、保存済みのプロジェクトを続けられます。同じプロジェクトの設計を変更し、承認すると次のバージョンを作れます。

次のコマンドで実行状態と最近の起動ログを確認し、停止や再起動を行えます。

```bash
docker compose ps
docker compose logs --tail=100 appkin
docker compose down
docker compose up -d
```

プロジェクト、ログイン、キャッシュ、署名鍵は名前付きボリュームに保存されます。`docker compose down` はデータを保持し、`docker compose down -v` はボリューム内のデータを削除します。バックアップと復元では compose.yaml にある六つのボリュームをまとめて扱ってください。

## 5. ポートと更新

Docker のワークスペースは 4174、OpenAI のログインコールバックは 1455 を使います。ほかのプログラムが使用している場合は、そのプログラムを終了してから `docker compose up -d` を実行します。Docker を動かしているコンピューターのブラウザーでログインしてください。

実行中の作業が終わってから、コードを更新してイメージを再ビルドします。

```bash
git pull --ff-only
docker compose build
docker compose up -d
```

## 6. コンピューターで直接実行する

直接実行するには Node.js 24、Python 3.10+、JDK 17+、Android SDK 35、platform-tools、build-tools 35.0.0 を用意します。SDK ライセンスに同意し、`JAVA_HOME` と `MELD_ANDROID_SDK` を実際のインストール先に設定してください。リポジトリをクローンしてそのフォルダーへ移動し、次を実行します。

```bash
git clone https://github.com/relithlab/appkin-community.git
cd appkin-community
npm install -g @openai/codex
codex login
npm run setup
npm run build
npm start
```

直接実行する場合のアドレスは [localhost:4173](http://localhost:4173) です。起動前に `MELD_API_PORT` を設定するとポートを変更できます。`npm run doctor -- --url http://127.0.0.1:4173` で環境を確認してください。プロジェクトとビルドは `frontend/.meld-cache` に保存されます。

ADB があれば、ダウンロードしたファイルを app.apk として `adb install -r app.apk` を実行し、接続した Android 端末へインストールできます。

[インストールと日常の使い方](getting-started.md) · [アカウント接続とモデル選択](model-accounts.md) · [参考アプリ、設計、APK ビルド](project-workflow.md)

[README に戻る](../../../README.ja.md)
