'use client'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  type ScriptableContext,
} from 'chart.js'
import type { WeightSummary } from '../hooks/graphSummary'
import { WEIGHT_GOAL_KG, weightGoalProgressPercent } from '@/app/components/WeightGoalProgress'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip)

/**
 * 体重カード（グラフ画面 第1段階）
 *
 * 何をしているか: 最新体重・目標60kgまでの残り・進捗バーと、
 * 週平均の推移線（目標の破線付き）を事実だけ表示する。
 * 日々の上下ではなく週平均で推移を見る。
 */

type Props = {
  summary: WeightSummary
}

const createFillGradient = (context: ScriptableContext<'line'>) => {
  const { ctx, chartArea } = context.chart
  if (!chartArea) return 'rgba(255, 176, 46, 0.25)'
  const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom)
  gradient.addColorStop(0, 'rgba(255, 176, 46, 0.35)')
  gradient.addColorStop(1, 'rgba(255, 176, 46, 0)')
  return gradient
}

export default function WeightCard({ summary }: Props) {
  const { latest, latestDate, remainingToGoal, weeklyAverages } = summary
  const percent = latest !== null ? weightGoalProgressPercent(latest) : 0

  const values = weeklyAverages.map(p => p.average)
  const yMin = values.length > 0 ? Math.floor(Math.min(...values) - 1) : 55
  const yMax = Math.ceil(Math.max(WEIGHT_GOAL_KG, ...(values.length > 0 ? values : [0])) + 0.5)

  const chartData = {
    labels: weeklyAverages.map(p => p.weekStart.slice(5).replace('-', '/')),
    datasets: [
      {
        label: '週平均 (kg)',
        data: values,
        borderColor: '#ffb02e',
        backgroundColor: createFillGradient,
        fill: true,
        borderWidth: 3,
        pointRadius: (context: ScriptableContext<'line'>) =>
          context.dataIndex === values.length - 1 ? 5 : 0,
        pointHoverRadius: 6,
        pointBackgroundColor: '#ffb02e',
        pointBorderColor: '#0b0f1a',
        pointBorderWidth: 2,
        tension: 0.35,
      },
      {
        label: `目標 ${WEIGHT_GOAL_KG}kg`,
        data: weeklyAverages.map(() => WEIGHT_GOAL_KG),
        borderColor: 'rgba(154, 167, 194, 0.8)',
        borderDash: [6, 6],
        borderWidth: 1.5,
        pointRadius: 0,
        pointHoverRadius: 0,
        fill: false,
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#1c2740',
        titleColor: '#f3f4f6',
        bodyColor: '#f3f4f6',
        borderColor: '#2a3654',
        borderWidth: 1,
        padding: 12,
        displayColors: false,
        callbacks: {
          label: (item: { parsed: { y: number | null } }) =>
            `${(item.parsed.y ?? 0).toFixed(1)} kg`,
        },
      },
    },
    scales: {
      y: {
        min: yMin,
        max: yMax,
        ticks: {
          color: '#9aa7c2',
          font: { size: 12 },
          maxTicksLimit: 5,
          callback: (value: string | number) => `${Number(value).toFixed(0)}`,
        },
        grid: { color: 'rgba(42, 54, 84, 0.55)' },
        border: { display: false },
      },
      x: {
        ticks: { color: '#9aa7c2', font: { size: 12 }, maxTicksLimit: 6, maxRotation: 0, autoSkip: true },
        grid: { display: false },
        border: { display: false },
      },
    },
    interaction: { mode: 'index' as const, intersect: false },
  }

  return (
    <section
      aria-label="体重"
      className="bg-night-surface border border-night-border rounded-2xl shadow p-4 md:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base md:text-lg font-semibold text-night-muted">体重</h2>
        {latestDate && <p className="text-sm text-night-muted">{latestDate} 時点</p>}
      </div>

      {latest === null ? (
        <p className="mt-4 text-night-muted">体重の記録がまだありません</p>
      ) : (
        <>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="text-4xl md:text-5xl font-extrabold tracking-tight">
              {latest.toFixed(1)}
              <span className="ml-1 text-lg font-bold text-night-muted">kg</span>
            </p>
            <p className="text-sm text-night-muted">
              目標 {WEIGHT_GOAL_KG}kg
              {remainingToGoal !== null && remainingToGoal > 0 && ` まであと ${remainingToGoal.toFixed(1)}kg`}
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
          {weeklyAverages.length > 0 && (
            <div className="mt-4 w-full" style={{ height: '200px' }}>
              <Line data={chartData} options={options} />
            </div>
          )}
          <p className="mt-2 text-xs text-night-muted">週平均の推移（破線は目標 {WEIGHT_GOAL_KG}kg）</p>
        </>
      )}
    </section>
  )
}
