'use client'
import { useState } from 'react'
import VolumeChart from '@/components/VolumeChart'
import { formatSession, type ExerciseSummary } from '../hooks/graphSummary'

/**
 * 種目ごとの記録カード（グラフ画面 第2段階）
 *
 * 何をしているか:
 * - いまの種目をカードで縦に並べ、最新記録と4週前の記録を数値で併記する
 * - カードをタップした時だけ、その種目の推移グラフ（ボリューム）を開く
 * - 過去の種目は畳んで残す（履歴は消えない）
 * 評価・励ましの文言は入れない。
 */

type Props = {
  summary: ExerciseSummary
}

export default function ExerciseCards({ summary }: Props) {
  const [openName, setOpenName] = useState<string | null>(null)

  return (
    <section aria-label="種目ごとの記録" className="space-y-3">
      <h2 className="text-base md:text-lg font-semibold text-night-muted">種目ごとの記録</h2>

      {summary.current.length === 0 && (
        <div className="bg-night-surface border border-night-border rounded-2xl shadow p-6">
          <p className="text-night-muted">直近8週の記録がまだありません</p>
        </div>
      )}

      {summary.current.map(card => {
        const isOpen = openName === card.name
        return (
          <div
            key={card.name}
            className="bg-night-surface border border-night-border rounded-2xl shadow"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenName(isOpen ? null : card.name)}
              className="w-full p-4 md:p-5 text-left"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-bold">{card.name}</span>
                <span className="text-sm text-night-muted">{card.latest.date}</span>
              </div>
              <p className="mt-1 text-2xl font-extrabold tracking-tight">
                {formatSession(card.latest)}
              </p>
              {card.fourWeeksAgo && (
                <p className="mt-1 text-sm text-night-muted">
                  4週前（{card.fourWeeksAgo.date}）: {formatSession(card.fourWeeksAgo)}
                </p>
              )}
              <p className="mt-2 text-xs text-night-muted">
                {isOpen ? '推移を閉じる ▲' : '推移を見る ▼'}
              </p>
            </button>
            {isOpen && card.trend.length > 0 && (
              <div className="px-4 pb-4 md:px-5">
                <VolumeChart data={card.trend} chartType="volume" />
                <p className="mt-1 text-xs text-night-muted">直近12週・日ごとのボリューム（重量×回数の合計、kg）</p>
              </div>
            )}
          </div>
        )
      })}

      {summary.past.length > 0 && (
        <details className="bg-night-surface border border-night-border rounded-2xl shadow p-4 md:p-5">
          <summary className="cursor-pointer font-semibold text-night-muted">
            過去の種目（{summary.past.length}件）
          </summary>
          <ul className="mt-3 space-y-2">
            {summary.past.map(exercise => (
              <li key={exercise.name} className="flex justify-between gap-4 text-sm">
                <span>{exercise.name}</span>
                <span className="text-night-muted">最新記録 {exercise.lastDate}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
