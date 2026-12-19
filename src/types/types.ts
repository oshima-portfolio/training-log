/**
 * Training Log アプリケーション共通型定義
 * 
 * このファイルには、アプリケーション全体で使用される共通の型を定義しています。
 * 各ページで重複していた型定義を集約し、一元管理することで保守性を向上させます。
 */

/**
 * 種目情報
 * データベースのexercisesテーブルに対応
 */
export type Exercise = {
  /** 種目ID */
  /** DB上はnull許容（実データは全件入っている） */
  exercises_id: number | null
  /** 種目名（例: "ベンチプレス", "スクワット"） */
  name: string
  /** カテゴリ（例: "胸", "脚"） */
  /** DB上はnull許容（実データは全件入っている） */
  category: string | null
  /** 表示状態（false: 非表示。過去記録との整合性のためレコード自体は残す） */
  is_active: boolean
}

/**
 * ステータス情報
 * データベースのstatusesテーブルに対応
 */
export type Status = {
  /** ステータスID（UUID、主キー） */
  id: string
  /** ステータス名（例: "メイン", "ウォームアップ"） */
  name: string
  /** 表示順（記録画面・マスタ画面共通の並び替えキー） */
  statuses_id: number | null
}

/**
 * トレーニングセット情報
 * データベースのsetsテーブルに対応
 */
export type WorkoutSet = {
  /** セットID */
  id: string
  /** 記録日（YYYY-MM-DD形式） */
  date: string
  /** 種目名 */
  exercise: string
  /** 重量（kg） */
  weight: number
  /** 回数（rep） */
  reps: number
  /** セット番号（メインセットの場合のみ） */
  set_number: number | null
  /** ステータス */
  status: string
  /** 備考 */
  /** DB上はnull許容（備考なしの記録はnull） */
  note: string | null
  /** 種目順序（その日の何番目の種目か） */
  /** DB上はnull許容（実データは全件入っている） */
  exercise_order: number | null
  /** 記録時刻（HH:mm:ss、JST）。過去日付の後入れ・旧記録はnull */
  recorded_time: string | null
}

/**
 * 体重記録情報
 * データベースのweightsテーブルに対応
 */
export type WeightRecord = {
  /** 記録ID */
  id?: string
  /** 記録日（YYYY-MM-DD形式） */
  date: string
  /** 体重（kg） */
  weight: number
}

/**
 * 体重履歴情報（差分計算込み）
 * 表示用に前週比・先月比を含む拡張型
 */
export type WeightHistoryEntry = WeightRecord & {
  /** 前週比（kg、データがない場合はnull） */
  diffFromLastWeek: string | null
  /** 先月比（kg、データがない場合はnull） */
  diffFromLastMonth: string | null
}

/**
 * 月別平均体重情報
 */
export type MonthlyAverage = {
  /** 年月（YYYY-MM形式） */
  month: string
  /** 平均体重（kg） */
  average: string
}

/**
 * チャート表示モード
 */
export type ChartMode = 'daily' | 'weekly' | 'monthly'

/**
 * グラフタイプ
 * 表示するデータの種類を指定
 */
export type ChartType = 'volume' | 'maxWeight' | 'estimatedMax' | 'setCount'

/**
 * 期間フィルター
 * データの表示期間を指定
 */
export type PeriodFilter = 'all' | '3months' | '6months' | '1year'

/**
 * チャートデータポイント
 * グラフ表示用の汎用データ構造
 */
export type ChartDataPoint = {
  /** ラベル（日付、週、月など） */
  label: string
  /** 値（グラフタイプに応じて総負荷量、最大重量、推定1RM、セット数など） */
  value: number
}

/**
 * ドロップセットルーチン情報
 * データベースのdropset_routinesテーブルに対応
 */
export type DropsetRoutine = {
  /** ルーチンID（DBはbigint） */
  id: number
  /** ルーチン名（例: "DAY1", "DAY2"） */
  routine_name: string
  /** 種目名 */
  exercise: string
  /** 重量（kg） */
  weight: number
  /** 昇格しきい値（rep） */
  threshold_reps: number
  /** 降格しきい値（rep） */
  demotion_threshold: number
  /** 連続成功数 */
  consecutive_success: number
  /** 連続失敗数 */
  consecutive_failure: number
  /** 並び順 */
  sequence_number: number
  /** 完了日（YYYY-MM-DD） */
  is_completed?: string | null
  /** 作成日時 */
  created_at?: string
}

