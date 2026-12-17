/**
 * プルダウン選択肢の共通定義
 *
 * 何をしているか: 重量・体重・回数のプルダウンに出す数値の並びを1か所で作る。
 * なぜ共通化するか: 同じ刻み・範囲を画面ごとに書くと、片方だけ変えて
 * 記録画面と履歴編集画面で選べる値が食い違う事故が起きるため。
 * 値の範囲・刻みを変えるときはこのファイルだけを直せばよい。
 */

/** 筋トレ重量の選択肢（kg）: 0〜300kgを2.5kg刻み。記録画面と履歴編集画面で共用する。 */
export const WEIGHT_OPTIONS_KG: readonly number[] = Array.from(
  { length: 121 },
  (_, i) => i * 2.5
)

/** 体重の選択肢（kg）: 30.0〜150.0kgを0.1kg刻み。表示・保存とも小数1桁の文字列で扱う。 */
export const BODY_WEIGHT_OPTIONS: readonly string[] = Array.from(
  { length: 1201 },
  (_, i) => ((300 + i) / 10).toFixed(1)
)

/** 回数の選択肢（rep）: 1〜30回。 */
export const REPS_OPTIONS: readonly number[] = Array.from(
  { length: 30 },
  (_, i) => i + 1
)
