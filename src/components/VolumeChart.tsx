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
import type { ChartDataPoint, ChartType } from '@/types/types'

// Chart.jsに必要なコンポーネントを登録（Fillerは線の下のグラデーション塗りに使う）
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip)

/**
 * グラフ表示コンポーネント（UI刷新 案A「夜のジム」＋グラフ改善案1）
 *
 * 何をしているか:
 * - オレンジレッドの太い線＋下へのグラデーション塗りで、伸びを一目で見せる
 * - 凡例は出さず、最新値は画面側（chart/page.tsx）で大きく表示する
 * - 軸は最小限（Y軸は目盛り5個まで・X軸はグリッドなし・軸タイトルなし）
 *
 * 集計ロジック（chartAggregation）には触らず、表示だけを担う。
 */

type Props = {
  /** グラフデータ（ラベルと値の配列） */
  data: ChartDataPoint[]
  /** グラフタイプ */
  chartType: ChartType
}

/** グラフタイプごとの表示名・単位・線の色（案Aのアクセント系に統一） */
export const CHART_TYPE_CONFIG: Record<ChartType, { label: string; unit: string; color: string }> = {
  volume: { label: 'ボリューム', unit: 'kg', color: '#ff4d2e' },
  maxWeight: { label: '最大重量', unit: 'kg', color: '#ffb02e' },
  estimatedMax: { label: '推定1RM', unit: 'kg', color: '#ff6a4d' },
  setCount: { label: 'セット数', unit: 'セット', color: '#ffb02e' },
}

/** 数値の表示形式（ボリュームは整数＋桁区切り、重量系は小数1桁、セット数は整数） */
export const formatChartValue = (value: number, chartType: ChartType): string => {
  if (chartType === 'volume') return Math.round(value).toLocaleString('ja-JP')
  if (chartType === 'setCount') return String(Math.round(value))
  return value.toFixed(1)
}

/**
 * 線の下を塗るグラデーションを作る。
 * 描画領域（chartArea）が決まる前は半透明の単色を返し、決まったら
 * 上（線の近く）が濃く下へ透明になるグラデーションに切り替わる。
 */
const createFillGradient = (context: ScriptableContext<'line'>, color: string) => {
  const { ctx, chartArea } = context.chart
  if (!chartArea) return `${color}40`
  const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom)
  gradient.addColorStop(0, `${color}59`)
  gradient.addColorStop(1, `${color}00`)
  return gradient
}

export default function VolumeChart({ data, chartType }: Props) {
  const config = CHART_TYPE_CONFIG[chartType]
  const lastIndex = data.length - 1

  const chartData = {
    labels: data.map(d => d.label),
    datasets: [
      {
        label: `${config.label} (${config.unit})`,
        data: data.map(d => d.value),
        borderColor: config.color,
        // 線の下のグラデーション塗り（案1の見た目の核）
        backgroundColor: (context: ScriptableContext<'line'>) =>
          createFillGradient(context, config.color),
        fill: true,
        borderWidth: 3.5,
        // 点は最新値だけ大きく出し、他はホバー・タップ時だけ見せる
        pointRadius: (context: ScriptableContext<'line'>) =>
          context.dataIndex === lastIndex ? 6 : 0,
        pointHoverRadius: 7,
        pointBackgroundColor: config.color,
        pointBorderColor: '#0b0f1a',
        pointBorderWidth: 2,
        tension: 0.35,
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      // 凡例は出さない（タイトルと最新値表示で何のグラフか分かるため）
      legend: { display: false },
      tooltip: {
        enabled: true,
        backgroundColor: '#1c2740',
        titleColor: '#f3f4f6',
        bodyColor: '#f3f4f6',
        borderColor: '#2a3654',
        borderWidth: 1,
        bodyFont: { size: 14, weight: 'bold' as const },
        titleFont: { size: 13 },
        padding: 12,
        displayColors: false,
        callbacks: {
          label: (item: { parsed: { y: number | null } }) =>
            `${formatChartValue(item.parsed.y ?? 0, chartType)} ${config.unit}`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        // 軸は最小限：目盛りは最大5個、軸線とタイトルは出さない
        ticks: {
          color: '#9aa7c2',
          font: { size: 12 },
          maxTicksLimit: 5,
          callback: (value: string | number) => formatChartValue(Number(value), chartType),
        },
        grid: { color: 'rgba(42, 54, 84, 0.55)' },
        border: { display: false },
      },
      x: {
        ticks: {
          color: '#9aa7c2',
          font: { size: 12 },
          maxTicksLimit: 6,
          maxRotation: 0,
          autoSkip: true,
        },
        grid: { display: false },
        border: { display: false },
      },
    },
    interaction: {
      mode: 'index' as const,
      intersect: false,
    },
  }

  return (
    <div className="w-full" style={{ height: '360px' }}>
      <Line data={chartData} options={options} />
    </div>
  )
}
