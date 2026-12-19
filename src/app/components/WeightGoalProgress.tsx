/**
 * 体重目標の定数と進捗率の計算（グラフ画面の体重カード用）。
 *
 * トップ画面の体重目標ゲージは2026-12-19にヨタロウ決定で削除した。
 * 目標60kg・開始目安57kgと進捗率の計算はグラフ画面
 * （src/app/chart/components/WeightCard.tsx 等）が使うため、ここに残す。
 */

export const WEIGHT_GOAL_KG = 60
export const WEIGHT_START_KG = 57

/** 開始目安から目標までの進捗率（0〜100） */
export function weightGoalProgressPercent(latestWeight: number): number {
  const ratio = (latestWeight - WEIGHT_START_KG) / (WEIGHT_GOAL_KG - WEIGHT_START_KG)
  return Math.min(100, Math.max(0, Math.round(ratio * 100)))
}
