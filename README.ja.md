<p align="center"><img src="docs/demos/appkin-logo.svg" width="76" height="76" alt="Appkin" /></p>

<h1 align="center">Appkin</h1>

<p align="center"><a href="README.md" lang="en">English</a> · <a href="README.zh-CN.md" lang="zh-CN">简体中文</a> · <a href="README.ko.md" lang="ko">한국어</a> · <a href="README.ja.md" lang="ja">日本語</a> · <a href="README.es.md" lang="es">Español</a></p>

<p align="center"><strong>ナプキンのアイデアを、アプリに。</strong></p>

<p align="center">コーディングやプロンプト作成の経験は必要ありません。</p>

<p align="center">夕食中のナプキンに書くように、思いついたことを気軽にメモしてください。Appkin がアイデアを設計にまとめ、アプリを作り、一緒に改善を重ねていきます。</p>

<p align="center"><a href="#demos">デモを見る</a> · <a href="#quick-start">使い始める</a> · <a href="https://docs.docker.com/get-docker/">Docker をインストール</a> · <a href="https://recast.relithlab.com/">フルバージョンを試す</a></p>

<a id="demos"></a>

## デモを見る

以下ではデモ全編を繰り返し再生しています。動画をクリックすると、英語のナレーション付きで視聴できます。

### Mina’s Orders

オーダーケーキを作る Mina は、作るもの、次の受け取り予定、支払い済みの内金を一か所で確認したいと考えています。

[![Mina’s Orders](docs/demos/minas-orders-preview.webp)](https://drive.google.com/file/d/182COhewIsPbqV2mEpRuHnC5GnDDKFR1N/view)

[Mina’s Orders を見る · 1:25](https://drive.google.com/file/d/182COhewIsPbqV2mEpRuHnC5GnDDKFR1N/view) · [Docker をインストール](https://docs.docker.com/get-docker/)

### Aster Invest

ファンドへの追加出資の期日をきっかけに、Alex は保有資産、使える現金、今後の支払いをまとめて確認できるアプリを作ります。

[![Aster Invest](docs/demos/aster-invest-preview.webp)](https://drive.google.com/file/d/1CP0vb1eRQLdEO_fT7bTQ6yTjt6nxKzwd/view)

[Aster Invest を見る · 1:38](https://drive.google.com/file/d/1CP0vb1eRQLdEO_fT7bTQ6yTjt6nxKzwd/view) · [Docker をインストール](https://docs.docker.com/get-docker/)

## Appkin でアプリを作る流れ

1. **アイデアを伝える。** やりたいことを、自分の言葉で説明します。
2. **調査して設計する。** Appkin が関連する Android アプリを調べ、最大三つを参考に設計します。ほかの検索結果は **More references** で展開できます。
3. **設計を確認する。** 画面と使い方を読み、直接編集したり変更を伝えたりしてから承認します。
4. **ビルドして使い、改善する。** APK をダウンロードして Android で試します。同じプロジェクトに戻り、変更を伝えて次のバージョンを作れます。

<a id="quick-start"></a>

## クイックスタート

[Docker をインストールして起動](https://docs.docker.com/get-docker/)し、[Git をインストール](https://git-scm.com/downloads)してから、ターミナルで次のコマンドを実行します。

```bash
git clone https://github.com/relithlab/appkin.git
cd appkin
docker compose build
docker compose run --rm appkin setup
docker compose up -d
```

setup で Android SDK のライセンスを読み、同意します。Appkin が Android ツールをインストールし、今後のビルドにも使えるよう保存します。

[localhost:4174](http://localhost:4174) を開き、OpenAI アカウントを接続して、作りたいアプリを説明します。設計を承認すると、APK をビルドしてダウンロードできます。

Docker には Node.js 24、Python、JDK 17、Android SDK 35、ビルドツール 35.0.0 が含まれます。イメージは Linux AMD64 を使用し、Apple Silicon では Docker のエミュレーションで実行します。

プロジェクト、アカウント接続、ビルドキャッシュ、Android 署名鍵は Docker ボリュームに保存されます。停止には `docker compose down`、再起動には `docker compose up -d` を使います。

### コンピューターで直接実行する

直接実行するには Node.js 24、Python 3.10+、JDK 17+、Android SDK 35、platform-tools、build-tools 35.0.0 を用意します。SDK ライセンスに同意し、`JAVA_HOME` と `MELD_ANDROID_SDK` を実際のインストール先に設定してください。リポジトリをクローンしてそのフォルダーへ移動し、次を実行します。

```bash
git clone https://github.com/relithlab/appkin.git
cd appkin
npm install -g @openai/codex
codex login
npm run setup
npm run build
npm start
```

直接実行した場合は [localhost:4173](http://localhost:4173) を開きます。

## 使い方のドキュメント

- [インストールと日常の使い方](docs/i18n/ja/getting-started.md)
- [アカウント接続とモデル選択](docs/i18n/ja/model-accounts.md)
- [参考アプリ、設計、APK ビルド](docs/i18n/ja/project-workflow.md)

## 技術ガイド

- [承認したデザインを実際の UI にする](docs/i18n/ja/concept-fidelity.md)
- [Appkin のデザインを編集する](docs/i18n/ja/design-doc-interaction.md)
- [Codex によるビジュアル中心の設計](docs/i18n/ja/visual-first-design.md)
- [Android の UI ガイドと実装例](docs/i18n/ja/implementation-learning.md)
- [UI 設計とコーディングのスキル](docs/i18n/ja/ui-coding-skills.md)

## ライセンス

Appkin は Relith Lab が開発し、[Apache License 2.0](LICENSE) で公開しています。第三者のライセンス表記は各コンポーネントに含まれます。

## Appkin のフルバージョンを試す

フルバージョンでは参考アプリを詳しく調べて比較し、取り入れる機能を個別に選び、生成した Android アプリをブラウザーで試せます。

[Appkin のフルバージョンを試す](https://recast.relithlab.com/)。Google または GitHub でログインして、自分のワークスペースを作成できます。
