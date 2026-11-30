# Appkin のデザインを編集する

[English](../../design-doc-interaction.md) · [简体中文](../zh-CN/design-doc-interaction.md) · [한국어](../ko/design-doc-interaction.md) · [日本語](design-doc-interaction.md) · [Español](../es/design-doc-interaction.md)

[Appkin ワークスペース](../../../README.ja.md#quick-start)で要件を説明するか、確認した Google Play の掲載情報を使って始めます。編集可能な概要には目的、機能、画面、見た目が記録されます。

- フィールドを直接編集し、新しい概要バージョンを保存します。
- 変更したい点を説明して更新後の概要を確認し、意図に合った時点で承認します。
- 概要を承認すると Android の詳細設計を生成し、ビルドを開始します。
- APK を試し、フィードバックで同じプロジェクトを再ビルドします。大きな変更はデザインに戻って行えます。

サーバーは APK のコンパイル前に参照と承認バージョンを検証します。生成ファイルと履歴は `frontend/.meld-cache/` に保存し、以前のビルドとデザインバージョンも保持します。

バージョン確認、冪等リクエスト、ビルド成果物、検証については[プロジェクトの流れと API](project-workflow.md)をご覧ください。
