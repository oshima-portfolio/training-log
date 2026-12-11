# データベース設計書 (dbSchema)

本ドキュメントは、「Training Log」アプリケーションが使用するデータベース（Supabase/PostgreSQL）の構造を説明します。

最終更新: 2026-12-11。実DB（`information_schema.columns` および `pg_constraint`）と照合済み。

注意: テーブル間に外部キー制約は存在しない。`sets.exercise` と `exercises.name` の対応などは、アプリ側の規約による論理的な対応である。`created_at` カラムはどのテーブルにも無い。

---

## 1. Entity Relationship (ER) 図

```mermaid
erDiagram
    exercises {
        uuid id PK
        text name UK "種目名 (ユニーク)"
        text category "部位カテゴリ (NULL可)"
        int exercises_id "表示順に使う数値ID (NULL可)"
        boolean is_active "表示状態 (false: 非表示、デフォルトtrue)"
    }

    statuses {
        uuid id PK
        text name UK "ステータス名 (ユニーク)"
        int statuses_id "表示順に使う数値ID (NULL可)"
    }

    sets {
        uuid id PK
        date date "記録日 (デフォルト CURRENT_DATE)"
        text exercise "種目名 (exercises.nameと対応、FK制約なし)"
        text status "ステータス名 (statuses.nameと対応、FK制約なし)"
        int set_number "セット番号 (NULL可)"
        numeric weight "重量 (kg)"
        int reps "回数"
        text note "備考 (NULL可)"
        int exercise_order "その日のセット通し番号 (NULL可)"
    }

    weights {
        uuid id PK
        date date "記録日 (デフォルト CURRENT_DATE、ユニーク制約なし)"
        numeric weight "体重 (kg)"
    }

    dropset_routines {
        bigint id PK
        text routine_name "ルーチン名 (NULL可、デフォルト空文字)"
        text exercise "種目名 (exercises.nameと対応、FK制約なし)"
        numeric weight "現在の設定重量 (kg、NULL可)"
        int reps "回数 (NULL可)"
        text note "備考 (NULL可、デフォルト空文字)"
        int sequence_number "並び順 (NULL可)"
        int consecutive_success "連続成功数 (NULL可)"
        int threshold_reps "昇格しきい値 (NULL可)"
        int consecutive_failure "連続失敗数 (NULL可)"
        int demotion_threshold "降格しきい値 (NULL可)"
        date is_completed "最終完了日 (NULL可)"
    }

    exercises ||--o{ sets : "nameで対応 (論理的)"
    statuses ||--o{ sets : "nameで対応 (論理的)"
    exercises ||--o{ dropset_routines : "nameで対応 (論理的)"
```

---

## 2. テーブル定義詳細

### 2.1 exercises (種目マスタ)

トレーニング種目を管理するマスタテーブルです。削除は物理削除ではなく `is_active = false` による論理削除（非表示）で行います。非表示種目は記録フォームとトップページの部位別経過日数計算から除外されますが、履歴・チャートでは過去記録として選択でき、マスタ画面から再表示できます。理由は過去記録との整合性のためです（詳細は `design_doc.md` の「種目の論理削除」を参照）。

| カラム名 | データ型 | 制約 | Null | 初期値 | 説明 |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | uuid | PK | NO | `uuid_generate_v4()` | レコードの一意な識別子 |
| `name` | text | UK | NO | - | 種目名（例: `ダンベルプレス`）。`sets.exercise` 等から名前で参照される |
| `category` | text | - | YES | - | 部位カテゴリ（例: `胸`, `背中`, `脚`, `肩`） |
| `exercises_id` | integer | - | YES | - | 一覧の表示順（ソート）に使う数値ID。PKではない |
| `is_active` | boolean | - | NO | `true` | 表示状態。`false` は非表示（論理削除） |

### 2.2 statuses (ステータスマスタ)

セット種別（メイン、UP、レストポーズ等）を管理するマスタテーブルです。

| カラム名 | データ型 | 制約 | Null | 初期値 | 説明 |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | uuid | PK | NO | `uuid_generate_v4()` | レコードの一意な識別子 |
| `name` | text | UK | NO | - | ステータス名（例: `メイン`, `UP`, `レストポーズ`）。`sets.status` から名前で参照される |
| `statuses_id` | integer | - | YES | - | 一覧の表示順（ソート）に使う数値ID。PKではない |

なお、型定義 `src/types/types.ts` の `Status` は `id: string` と `name: string` のみで、`statuses_id` を含まない。

### 2.3 sets (トレーニングセット記録)

日々のトレーニング結果をセット単位で記録するトランザクションテーブルです。1行が1セットです。

| カラム名 | データ型 | 制約 | Null | 初期値 | 説明 |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | uuid | PK | NO | `uuid_generate_v4()` | レコードの一意な識別子 |
| `date` | date | - | NO | `CURRENT_DATE` | 記録日 (YYYY-MM-DD) |
| `exercise` | text | - | NO | - | 種目名。`exercises.name` と対応（FK制約なし） |
| `status` | text | - | NO | - | ステータス名。`statuses.name` と対応（FK制約なし） |
| `set_number` | integer | - | YES | - | メインセット時のセット番号（それ以外はNULLの場合がある） |
| `weight` | numeric | - | NO | - | 重量 (kg) |
| `reps` | integer | - | NO | - | 回数 |
| `note` | text | - | YES | - | 備考 |
| `exercise_order` | integer | - | YES | - | **その日のセット単位の通し番号**。採番は「今日のセット総数+1」 |

`exercise_order` について: 名前は「種目順序」だが、実態は種目の順序ではなくセットの実施順序である。CSVで「どの順番でトレーニングしたか」を記録するためであり、スーパーセット（種目を行き来する）でも実施順序がそのまま残る設計。意図通りの実装なので、種目単位の順序に直さないこと。

### 2.4 weights (体重記録)

日々の体重を記録するテーブルです。`date` にユニーク制約は無いが、アプリ側で同日分があれば更新する形で1日1件に保っている（`src/app/weight/page.tsx`）。

| カラム名 | データ型 | 制約 | Null | 初期値 | 説明 |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | uuid | PK | NO | `uuid_generate_v4()` | レコードの一意な識別子 |
| `date` | date | - | NO | `CURRENT_DATE` | 記録日 (YYYY-MM-DD) |
| `weight` | numeric | - | NO | - | 体重 (kg) |

### 2.5 dropset_routines (短時間用筋トレ/ドロップセットルーチン)

短時間用トレーニングのルーチンと、重量自動調整（プログレッシブオーバーロード）の進捗を管理するテーブルです。

| カラム名 | データ型 | 制約 | Null | 初期値 | 説明 |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `id` | bigint | PK | NO | - | レコードの一意な識別子 |
| `routine_name` | text | - | YES | `''` | ルーチン名（例: `DAY1`, `DAY2`） |
| `exercise` | text | - | YES | `''` | 種目名。`exercises.name` と対応（FK制約なし） |
| `weight` | numeric | - | YES | - | 現在の設定重量 (kg) |
| `reps` | integer | - | YES | - | 回数 |
| `note` | text | - | YES | `''` | 備考 |
| `sequence_number` | integer | - | YES | - | ルーチン内での並び順 |
| `consecutive_success` | integer | - | YES | - | 連続成功数 |
| `threshold_reps` | integer | - | YES | - | 昇格しきい値（回数） |
| `consecutive_failure` | integer | - | YES | - | 連続失敗数 |
| `demotion_threshold` | integer | - | YES | - | 降格しきい値（回数） |
| `is_completed` | date | - | YES | - | 最終完了日 (YYYY-MM-DD) |

型定義 `src/types/types.ts` の `DropsetRoutine` は `id: string` としており、`reps`・`note` を含まず、代わりに実DBに無い `created_at` を任意項目として持つ。型と実スキーマに差異がある点に注意。

---

## 3. 制約一覧（実DB確認済み）

- PK: 全テーブルにあり（`exercises.id`, `statuses.id`, `sets.id`, `weights.id`, `dropset_routines.id`）
- UK: `exercises.name`, `statuses.name`
- FK: 無し
- RLSポリシー: リポジトリ内に定義が無く未確認
