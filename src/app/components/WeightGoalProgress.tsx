/**
 * 体重目標の定数（グラフ画面の体重カード用）。
 *
 * 体重目標ゲージ（57kg→60kgの進捗バー）はトップ画面・グラフ画面とも
 * 2026-12-19にヨタロウ決定で削除した。目標60kgの定数は
 * グラフ画面（src/app/chart/components/WeightCard.tsx 等）が
 * 「目標60kgまであと○kg」の文言と推移グラフの目標破線に使うため残す。
 */

export const WEIGHT_GOAL_KG = 60
