# システム設計書: Training Log

最終更新: 2026-12-11（コードおよび実DBスキーマと照合して書き直し）

## 1. システム概要

日々の筋力トレーニング（種目、重量、回数など）と体重を記録し、推移を可視化する個人用Webアプリケーション。本番URLは https://training-log-one.vercel.app/ 。

利用者の使い方はABCローテーション（A: ダンベルプレス＋ダンベルショルダープレス、B: ワンハンドロウ、C: ブルガリアンスクワット）、1回約20分・最大2種目。種目マスタには多数の種目が登録されているが、表示種目（`is_active = true`）は上記4種目のみで、他は非表示（論理削除）になっている。

## 2. 技術構成

- フレームワーク: Next.js 15.5.9（App Router、Turbopack）、React 19.1.0、TypeScript 5
- スタイリング: Tailwind CSS 4
- チャート: Chart.js 4 / react-chartjs-2 5
- 日付処理: date-fns / date-fns-tz（「今日」はJST基準、`src/utils/date.ts` の `getTodayJST`）
- CSV: PapaParse、file-saver
- AI: Vercel AI SDK（`ai`、`@ai-sdk/react`、`@ai-sdk/groq`）。モデルは Groq `llama-3.3-70b-versatile`（`src/app/api/chat/route.ts`）。`@ai-sdk/google` は依存にあるがコードでは未使用
- バックエンド/DB: Supabase（PostgreSQL）。ブラウザから `@supabase/supabase-js` で直接アクセスする。クライアントは `src/lib/supabase.ts` で `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_ANON_KEY`（anon key）を使って生成する
- ホスティング: Vercel（GitHubのmainへのpushで自動デプロイ）
- テスト: Vitest + Testing Library（`npm test`）

認証は無い。RLSポリシーの実態はリポジトリ内に無く未確認。

## 3. ディレクトリ構成（`src/`）

- `app/`: ページルーティング（下記画面一覧）と `api/chat/route.ts`（AIチャット用Route Handler）
- `components/`: 再利用可能なReactコンポーネント（チャート等）
- `lib/`: Supabaseクライアント
- `types/`: 共通型定義（`types.ts`）
- `utils/`: 日付等のユーティリティ

各画面は概ね `page.tsx`（表示）＋ `hooks/`（データ取得・状態管理）＋ `components/`・`utils/`（画面内）の構成。

## 4. 画面一覧

| 画面 | パス | 内容 |
| :--- | :--- | :--- |
| トップ | `/` | 各画面へのリンク、部位ごとの経過日数（表示種目のカテゴリについて最終実施日からの日数）、今日の記録（ステータスがメイン・レストポーズのセットを `exercise_order` 順に表示） |
| 筋トレ記録 | `/workout` | セット単位の記録入力。種目選択肢は表示種目のみ（`is_active = true`）。ステータスがメインの場合、前回重量とセット番号を自動入力。インターバルタイマー、選択種目の履歴表示あり |
| 短時間用筋トレ記録 | `/dropset` | `dropset_routines` テーブルのルーチンに基づく記録。昇格/降格しきい値と連続成功/失敗数で設定重量を自動調整する |
| 体重記録 | `/weight` | 体重の入力・保存（同日分があれば更新）。履歴に前週比・先月比、月別平均を表示 |
| グラフ表示 | `/chart` | 種目ごとの総負荷量・最大重量・推定1RM（Epley式）・セット数を、日/週/月単位・期間フィルター付きで表示。非表示種目も選択可能 |
| 履歴表示 | `/history` | 過去記録の一覧・絞り込み・編集。非表示種目も選択可能 |
| AIコーチング | `/chat` | 直近30件のセット記録を文脈としてGroqのモデルに渡し、アドバイスをストリーミング表示する（`/api/chat`） |
| CSV出力 | `/csv` | セット記録と体重データのCSVエクスポート |
| マスタ管理 | `/master` | 種目・ステータスの追加・編集。種目の削除は物理削除を廃止し、非表示/再表示（`is_active` の切替）に変更済み。「非表示種目も表示」トグルあり |
| 実験用ページ | `/develop` | 技術実験用（バイブレーション＋音声再生のテスト、メインセットの一覧表示） |

## 5. データの流れ

- 画面はすべてクライアントコンポーネントで、ブラウザからSupabaseへ直接クエリする。サーバー側の処理はAIチャットのRoute Handlerのみ。
- 記録の中心は `sets` テーブルで、1行が1セット。種目・ステータスはIDではなく名前（text）で保持する。
- 種目マスタ（`exercises`）の取得は5箇所（トップ、workout、history、chart、master）。このうちトップとworkoutは `is_active = true` で絞り込み、history・chart・masterは全件取得する。

## 6. 重要な設計意図

### exercise_order はセット単位の通し番号

`sets.exercise_order` は「その日の何番目の種目か」ではなく、**その日のセット単位の通し番号**である。採番は「今日のセット総数+1」（`src/app/workout/hooks/useWorkoutForm.ts` の `fetchOrder`）。

理由は、CSVで「どの順番でトレーニングしたか」を記録するため。スーパーセットのように種目を行き来する場合でも、実施順序がそのまま残る。種目単位の順序ではこの情報が消えるため、セット単位の通し番号が正しい設計である。カラム名は実態とずれているが、採番ロジックは意図通りなので変更しないこと。

### 種目の論理削除（is_active）

種目は物理削除しない。`exercises.is_active = false` で非表示にする。

理由は過去記録との整合性。`sets.exercise` は種目名を保持するため、物理削除すると記録自体は残るが、履歴フィルタやチャートの選択肢から種目が消え、記録を絞り込めなくなる。論理削除なら、記録フォームの選択肢からは消しつつ、履歴・チャートでは過去記録として選択できる。

- 非表示種目を除外する画面: workout（記録フォーム）、トップ（部位別経過日数の計算）
- 非表示種目も含める画面: history、chart、master（再表示のため）

## 7. 既知の注意点

- `sets` の全件取得は `src/lib/fetchAllSets.ts` でページング取得（1000件ずつ `range()`）しており、Supabase/PostgRESTのデフォルト上限1000行を超えても古い記録が欠落しない（2026-12-11に解消。同日時点で `sets` は2,359件）。
- `/api/chat` は認証が無く、URLを知られれば第三者がGroq APIキーを消費しうる。
- 型定義 `src/types/types.ts` の `WorkoutSet.exercise_order` のコメントは「その日の何番目の種目か」となっており、実態（セット通し番号）とずれている。

## 8. 関連ドキュメント

- DBスキーマ: `docs/dbSchema.md`
- その他: `docs/` 配下（画面別詳細設計等）
