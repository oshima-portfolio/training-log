'use client'
import VolumeChart, { CHART_TYPE_CONFIG, formatChartValue } from '@/components/VolumeChart'
import { useRouter } from 'next/navigation'
import { useChartData } from './hooks/useChartData'
import ChartFilter from './components/ChartFilter'
import { PageSkeleton } from '@/components/Skeleton'
import { useGraphSummary } from './hooks/useGraphSummary'
import ActivityCard from './components/ActivityCard'
import WeightCard from './components/WeightCard'
import ExerciseCards from './components/ExerciseCards'

/**
 * 表示モードに応じた日本語名を取得
 */
const getModeName = (mode: string): string => {
  switch (mode) {
    case 'daily':
      return '日別'
    case 'weekly':
      return '週別'
    case 'monthly':
      return '月別'
    default:
      return ''
  }
}

export default function ChartPage() {
  const router = useRouter()
  const {
    exercises,
    categories,
    targetType,
    setTargetType,
    exercise,
    setExercise,
    bodyPart,
    setBodyPart,
    mode,
    setMode,
    chartType,
    setChartType,
    period,
    setPeriod,
    chartData,
    loading,
    error
  } = useChartData()
  const summary = useGraphSummary()

  if (loading && chartData.length === 0) {
    return <PageSkeleton />
  }

  if (error) {
    return <div className="p-6 text-red-400">{error}</div>
  }

  // グラフタイトルと最新値（案1：最新値を大きく表示する）
  const displayTarget = targetType === 'exercise' ? exercise : bodyPart
  const chartTitle = `${displayTarget}の${getModeName(mode)}${CHART_TYPE_CONFIG[chartType].label}`
  const latest = chartData[chartData.length - 1]
  const previous = chartData[chartData.length - 2]
  const diff = latest && previous ? latest.value - previous.value : null

  return (
    <main className="min-h-screen bg-night text-foreground p-4 md:p-6 space-y-4 md:space-y-6">
      <h1 className="text-2xl md:text-3xl font-bold">📈 グラフ</h1>

      {summary.error ? (
        <div className="bg-night-surface border border-night-border rounded-2xl shadow p-6">
          <p className="text-red-400">{summary.error}</p>
        </div>
      ) : summary.loading || !summary.activity || !summary.weight || !summary.exercises ? (
        <div className="bg-night-surface border border-night-border rounded-2xl shadow p-6">
          <p className="text-night-muted">読み込み中…</p>
        </div>
      ) : (
        <>
          <ActivityCard summary={summary.activity} />
          <WeightCard summary={summary.weight} />
          <ExerciseCards summary={summary.exercises} />
        </>
      )}

      <ChartFilter
        exercises={exercises}
        categories={categories}
        targetType={targetType}
        setTargetType={setTargetType}
        exercise={exercise}
        setExercise={setExercise}
        bodyPart={bodyPart}
        setBodyPart={setBodyPart}
        chartType={chartType}
        setChartType={setChartType}
        period={period}
        setPeriod={setPeriod}
        mode={mode}
        setMode={setMode}
      />

      {chartData.length > 0 && latest ? (
        <div className="bg-night-surface border border-night-border rounded-2xl shadow p-4 md:p-6">
          <div className="flex flex-wrap items-end justify-between gap-2 mb-2">
            <h2 className="text-base md:text-lg font-semibold text-night-muted">
              {chartTitle}
            </h2>
            <p className="text-sm text-night-muted">{latest.label}</p>
          </div>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-4">
            <p className="text-4xl md:text-5xl font-extrabold tracking-tight">
              {formatChartValue(latest.value, chartType)}
              <span className="ml-1 text-lg font-bold text-night-muted">
                {CHART_TYPE_CONFIG[chartType].unit}
              </span>
            </p>
            {diff !== null && (
              <p className={`text-sm font-bold ${diff > 0 ? 'text-amber-gym' : 'text-night-muted'}`}>
                前回比 {diff > 0 ? '+' : ''}
                {formatChartValue(diff, chartType)} {CHART_TYPE_CONFIG[chartType].unit}
              </p>
            )}
          </div>
          <VolumeChart data={chartData} chartType={chartType} />
        </div>
      ) : (
        <div className="bg-night-surface border border-night-border rounded-2xl shadow p-6 text-center">
          <p className="text-night-muted">選択した条件に該当する記録がまだありません</p>
        </div>
      )}

      <button
        onClick={() => router.back()}
        className="w-full md:w-auto bg-night-raised border border-night-border text-foreground px-6 py-3 rounded-full hover:border-accent transition font-medium"
      >
        ← 戻る
      </button>
    </main>
  )
}
