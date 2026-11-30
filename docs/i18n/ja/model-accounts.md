# アカウント接続とモデル選択

[English](../../model-accounts.md) · [简体中文](../zh-CN/model-accounts.md) · [한국어](../ko/model-accounts.md) · [日本語](model-accounts.md) · [Español](../es/model-accounts.md)

Docker には Codex CLI が含まれます。[localhost:4174](http://localhost:4174) を開き、**Sign in with OpenAI**、**Open OpenAI sign-in** を選択します。OpenAI でログインし、Appkin に戻ってください。

接続を確認できたらモデルと推論レベルを選べます。推奨の初期設定は **GPT-6.1 Sol · Medium** です。**Continue to Appkin** でワークスペースへ進みます。あとから画面上部のアカウント設定で変更できます。

選択した設定は参考アプリの機能要約、設計、コード生成、実装レビューに使われます。新しいリクエストには新しい設定が適用され、開始済みの作業は開始時の設定を使います。

Docker は Codex のログインを `account` ボリュームに、モデル選択を `projects` ボリューム内の `model-selection.json` に保存します。**Disconnect from Appkin** はモデル選択を消去し、進行中のログインを取り消します。Codex からログアウトするには次を実行します。

```bash
docker compose exec appkin codex logout
```

直接実行する場合は Codex CLI をインストールして `codex login` を実行し、Appkin で **Check connection again** を選びます。初期アドレスは [localhost:4173](http://localhost:4173) です。

OpenAI のコールバックは 1455 を使います。Appkin を実行しているコンピューターのコールバック先へアクセスできるブラウザーでログインしてください。ローカルのワークスペース内では同じアカウント接続を共有します。

[インストールと日常の使い方](getting-started.md) · [アカウント接続とモデル選択](model-accounts.md) · [参考アプリ、設計、APK ビルド](project-workflow.md)

[README に戻る](../../../README.ja.md)
