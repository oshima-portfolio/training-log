'use client'
import type { ActivitySummary } from '../hooks/graphSummary'

/**
 * 実施日数カード（グラフ画面 第1段階）
 *
 * 何をしているか: 直近12週の週次バーと、今週／直近4週／直近12週の
 * 実施日数を事実だけ表示する。実施なしの週は薄色の低いバーで置く。
 */

type Props = {
  summary: ActivitySummary
}

export default function ActivityCard({ summary }: Props) {
  const maxDays = 7
  return (
    <section
      aria-label="実施日数"
      className="bg-night-surface border border-night-border rounded-2xl shadow p-4 md:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base md:text-lg font-semibold text-night-muted">実施日数</h2>
        <p className="text-sm text-night-muted">
          今週 <span className="text-xl font-extrabold text-foreground">{summary.thisWeekDays}</span> 日
          <span className="mx-2">/</span>
          直近4週 <span className="font-bold text-foreground">{summary.last4WeeksDays}</span> 日
          <span className="mx-2">/</span>
          直近12週 <span className="font-bold text-foreground">{summary.last12WeeksDays}</span> 日
        </p>
      </div>

      <div className="mt-4 flex h-24 items-end gap-1.5" role="img" aria-label={`直近12週の週ごとの実施日数、今週は${summary.thisWeekDays}日`}>
        {summary.weeks.map((week, index) => {
          const isThisWeek = index === summary.weeks.length - 1
          // バーの高さはpxで指定する。%指定だと親（高さautoの縦flex）の
          // 高さが確定しておらず、バーが潰れて何も見えなくなるため。
          const barHeightPx =
            week.days === 0 ? 4 : Math.round(16 + (week.days / maxDays) * 56)
          return (
            <div key={week.weekStart} className="flex flex-1 flex-col items-center gap-1">
              <span className={`text-xs ${week.days === 0 ? 'text-night-muted/60' : 'text-night-muted'}`}>
                {week.days}
              </span>
              <div
                title={`${week.weekStart}の週: ${week.days}日`}
                className={`w-full rounded-t-md ${
                  week.days === 0
                    ? 'bg-night-raised'
                    : isThisWeek
                      ? 'bg-accent'
                      : 'bg-amber-gym/80'
                }`}
                style={{ height: `${barHeightPx}px` }}
              />
            </div>
          )
        })}
      </div>
      <div className="mt-1 flex justify-between text-xs text-night-muted">
        <span>12週前</span>
        <span>今週</span>
      </div>
    </section>
  )
}
