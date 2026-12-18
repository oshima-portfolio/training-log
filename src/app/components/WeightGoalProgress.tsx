/**
 * トップ画面の体重目標進捗バー（UI刷新 案A 第2段階）。
 *
 * 何をしているか: 最新体重と目標60kgまでの残り・進捗バーを表示する。
 * 進捗は開始目安57kgから60kgまでの割合（0〜100%に丸める）。
 * 最新体重が未取得（null）の間は何も表示しない。
 */

export const WEIGHT_GOAL_KG = 60
export const WEIGHT_START_KG = 57

/** 開始目安から目標までの進捗率（0〜100） */
export function weightGoalProgressPercent(latestWeight: number): number {
  const ratio = (latestWeight - WEIGHT_START_KG) / (WEIGHT_GOAL_KG - WEIGHT_START_KG)
  return Math.min(100, Math.max(0, Math.round(ratio * 100)))
}

type WeightGoalProgressProps = {
  /** 最新の体重記録（kg）。未取得・記録なしは null */
  latestWeight: number | null
}

export function WeightGoalProgress({ latestWeight }: WeightGoalProgressProps) {
  if (latestWeight === null) return null
  const percent = weightGoalProgressPercent(latestWeight)
  const remaining = Math.max(0, WEIGHT_GOAL_KG - latestWeight)
  return (
    <section
      aria-label="体重目標の進捗"
      className="w-full max-w-3xl rounded-lg border border-night-border bg-night-surface p-4 shadow"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-sm font-semibold text-night-muted">体重目標</h2>
        <p className="text-sm text-foreground">
          <span className="text-2xl font-extrabold text-amber-gym">{latestWeight}</span> kg
          <span className="text-night-muted"> / 目標 {WEIGHT_GOAL_KG}kg</span>
        </p>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label={`目標まで${percent}%`}
        className="mt-3 h-3 overflow-hidden rounded-full bg-night-raised"
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2 text-right text-xs text-night-muted">
        {remaining > 0 ? `あと ${remaining.toFixed(1)}kg` : '目標達成🎉'}
      </p>
    </section>
  )
}
