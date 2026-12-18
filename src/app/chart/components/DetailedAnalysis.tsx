'use client'
import VolumeChart, { CHART_TYPE_CONFIG, formatChartValue } from '@/components/VolumeChart'
import { useChartData } from '../hooks/useChartData'
import ChartFilter from './ChartFilter'

/**
 * 詳しく見る（グラフ画面 第3段階）
 *
 * 何をしているか: 従来の分析（総負荷量／最大重量／推定1RM／セット数×
 * 日別・週別・月別×種目・部位）をそのまま残す。
 * 画面側で「詳しく見る」を開いた時だけこの部品を描画するため、
 * 開くまではデータ取得も走らない。
 */

/** 表示モードに応じた日本語名を取得 */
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

export default function DetailedAnalysis() {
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
    error,
  } = useChartData()

  if (error) {
    return <p className="text-red-400">{error}</p>
  }

  const displayTarget = targetType === 'exercise' ? exercise : bodyPart
  const chartTitle = `${displayTarget}の${getModeName(mode)}${CHART_TYPE_CONFIG[chartType].label}`
  const latest = chartData[chartData.length - 1]
  const previous = chartData[chartData.length - 2]
  const diff = latest && previous ? latest.value - previous.value : null

  return (
    <div className="space-y-4">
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

      {loading && chartData.length === 0 ? (
        <p className="text-night-muted">読み込み中…</p>
      ) : chartData.length > 0 && latest ? (
        <div>
          <div className="flex flex-wrap items-end justify-between gap-2 mb-2">
            <h3 className="text-base md:text-lg font-semibold text-night-muted">{chartTitle}</h3>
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
        <p className="text-center text-night-muted">選択した条件に該当する記録がまだありません</p>
      )}
    </div>
  )
}
