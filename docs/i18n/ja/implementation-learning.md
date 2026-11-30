# Android の UI ガイドと実装例

[English](../../implementation-learning.md) · [简体中文](../zh-CN/implementation-learning.md) · [한국어](../ko/implementation-learning.md) · [日本語](implementation-learning.md) · [Español](../es/implementation-learning.md)

Appkin は参照アプリを見た目と製品設計の土台にします。設計と実装には、レビュー済みの簡潔な Android UI ルールと、コミットを固定したオープンソース実装の機能別抜粋を追加で使用します。

## Android UI ガイド

`pipeline/config/android-ui-guidelines.json` は公式資料のリンク、確認日、階層、レイアウト、可変ウィンドウ、タッチ領域、文字拡大、セマンティクス、コントラスト、システム余白、戻る操作、テーマのチェック項目を記録します。概要設計、詳細設計/workbench、ソース計画・生成・調整、実装レビューに渡し、承認した基礎マッピングと要件を補います。SDK 35/Compose と設定済みの端末検証を使用します。

ルールはローカルで読み込み、追加のモデル呼び出しや通信は行いません。ビルドは `android-ui-guidelines.json` にフィンガープリントを固定します。再開中にルールを変える場合は新しいビルドを開始します。

公式資料：[Android モバイルデザイン](https://developer.android.com/design/ui/mobile)、[レイアウトの基本](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-basics)、[アクセシビリティ](https://developer.android.com/design/ui/mobile/guides/foundations/accessibility)、[Compose のタッチ領域とセマンティクス](https://developer.android.com/develop/ui/compose/accessibility/api-defaults)、[可変ウィンドウサイズ](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)、[システムバー](https://developer.android.com/design/ui/mobile/guides/foundations/system-bars)、[戻る操作](https://developer.android.com/design/ui/mobile/guides/patterns/predictive-back)。

## コーディング時のソース参照

承認後、概要の機能から必要な能力を選びます。以前の形式のプロジェクトでは現在の詳細設計を使います。承認済みの設計を入力とし、追加の質問票は設けません。

| 承認した能力 | 固定した実装参照 | エージェントが確認する点 |
| --- | --- | --- |
| タイマー | AOSP DeskClock `Timer.kt`、`TimerDAO.kt` | 時計から求める残り時間、明示的な状態、保存項目。 |
| 永続 CRUD | Android Architecture Samples `TaskDao.kt` | Room の upsert、クエリ、監視可能なローカル行。 |
| 購入プレビュー | Compose Samples / Jetsnack `CartViewModel.kt` | 不変コレクションの更新を独立したプレビュー状態に適用。 |
| アプリテーマ | Compose Samples / Jetnews `Theme.kt` | 色、形、文字の役割を単一のルート Material テーマで適用。 |

レビュー済みカタログは 3 リポジトリから最大 5 ファイルを選びます。`backend/reference-sources/catalog.json` にコミット ID、SHA-256、抜粋位置、適用メモを固定します。許可済み HTTPS エンドポイントから取得し、検証済み内容をキャッシュします。

各ビルドは入力ソース、行番号付き抜粋、リポジトリリンク、ハッシュ、ライセンス、対象範囲を `source-references.json` に保存します。計画、Kotlin 生成、調整、レビューは同じ資料を使用します。再開は元の資料を検証し、新しいビルドで取得状況を更新できます。ソースは参照データとして扱います。

適用メモは、タイマーの注入可能な時計と再起動方針、台帳の整数セントとアトミックな書き込み、購入サンドボックスの独立プレビューと冪等な確定など、アプリ固有の動作へ変換します。APK の `assets/meld-reference-notices.txt` に出典と Apache 2.0 ライセンスを含めます。

参照を追加する場合は、固定コミット、検証済みダイジェスト、明確な抜粋位置をレビュー済みカタログへ追加し、能力選択テストも用意します。ソース準備は概要承認後に行う、上限付きのファイル・通信処理です。

## 証拠と検証

自動テストは公式出典 ID、ルール固定、承認能力の選択、正確なソース行、キャッシュ再利用、入力整合性を対象にします。ビルド検証は生成とレビューの文脈を確認し、設定済みの端末・視覚検証は実際の APK を確認します。
