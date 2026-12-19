'use client'
import { useState } from 'react'
import { useGraphSummary } from './hooks/useGraphSummary'
import ActivityCard from './components/ActivityCard'
import WeightCard from './components/WeightCard'
import ExerciseCards from './components/ExerciseCards'
import DetailedAnalysis from './components/DetailedAnalysis'
import { PageSkeleton } from '@/components/Skeleton'
import { BackButton } from '@/components/BackButton'

/**
 * グラフ画面（2026-12-19 目的から設計し直した修正版）
 *
 * 何をしているか: 事実だけを淡々と並べる。
 * ①実施日数 ②体重 ③種目ごとの記録 を開いた瞬間に見せ、
 * 従来の分析（ボリュームなど）は最下部「詳しく見る」に畳む。
 * 「詳しく見る」は開いた時だけ描画・取得する。
 * 励まし・評価の文言は入れない。
 */
export default function ChartPage() {
  const summary = useGraphSummary()
  const [showDetails, setShowDetails] = useState(false)

  return (
    <main className="mx-auto w-full max-w-5xl min-h-screen bg-night text-foreground p-4 md:p-6 space-y-4 md:space-y-6">
      <BackButton />
      <h1 className="text-2xl md:text-3xl font-bold">📈 グラフ</h1>

      {summary.error ? (
        <div className="bg-night-surface border border-night-border rounded-2xl shadow p-6">
          <p className="text-red-400">{summary.error}</p>
        </div>
      ) : summary.loading || !summary.activity || !summary.weight || !summary.exercises ? (
        <PageSkeleton />
      ) : (
        <>
          <ActivityCard summary={summary.activity} />
          <WeightCard summary={summary.weight} />
          <ExerciseCards summary={summary.exercises} />
        </>
      )}

      <section
        aria-label="詳しく見る"
        className="bg-night-surface border border-night-border rounded-2xl shadow p-4 md:p-6"
      >
        <button
          type="button"
          aria-expanded={showDetails}
          onClick={() => setShowDetails(prev => !prev)}
          className="w-full text-left font-semibold text-night-muted"
        >
          詳しく見る（ボリューム・最大重量・推定1RM・セット数）{showDetails ? ' ▲' : ' ▼'}
        </button>
        {showDetails && (
          <div className="mt-4">
            <DetailedAnalysis />
          </div>
        )}
      </section>

    </main>
  )
}
