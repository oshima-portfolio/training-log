import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import VolumeChart, { CHART_TYPE_CONFIG, formatChartValue } from './VolumeChart'

// Chart.jsの実描画はせず、Lineへ渡るデータ・オプションを捕まえて検証する
const captured: { data?: unknown; options?: unknown } = {}
vi.mock('react-chartjs-2', () => ({
  Line: (props: { data: unknown; options: unknown }) => {
    captured.data = props.data
    captured.options = props.options
    return null
  },
}))

const sampleData = [
  { label: '12/9', value: 525 },
  { label: '12/18', value: 490 },
]

describe('VolumeChart（グラフ改善案1）', () => {
  it('オレンジレッドの太線＋グラデーション塗りで描く', () => {
    render(<VolumeChart data={sampleData} chartType="volume" />)
    const data = captured.data as {
      datasets: {
        borderColor: string
        borderWidth: number
        fill: boolean
        backgroundColor: (ctx: unknown) => unknown
        pointRadius: (ctx: { dataIndex: number }) => number
      }[]
    }
    const dataset = data.datasets[0]
    expect(dataset.borderColor).toBe('#ff4d2e')
    expect(dataset.borderWidth).toBeGreaterThanOrEqual(3.5)
    expect(dataset.fill).toBe(true)

    // 描画領域が決まればグラデーション、決まる前は半透明の単色
    const gradient = { addColorStop: vi.fn() }
    const withArea = dataset.backgroundColor({
      chart: {
        ctx: { createLinearGradient: vi.fn(() => gradient) },
        chartArea: { top: 0, bottom: 300 },
      },
    })
    expect(withArea).toBe(gradient)
    expect(gradient.addColorStop).toHaveBeenCalledWith(0, '#ff4d2e59')
    expect(gradient.addColorStop).toHaveBeenCalledWith(1, '#ff4d2e00')
    expect(
      dataset.backgroundColor({ chart: { ctx: {}, chartArea: undefined } })
    ).toBe('#ff4d2e40')

    // 点は最新値だけ大きく出す
    expect(dataset.pointRadius({ dataIndex: 1 })).toBe(6)
    expect(dataset.pointRadius({ dataIndex: 0 })).toBe(0)
  })

  it('凡例を出さず、軸は最小限にする', () => {
    render(<VolumeChart data={sampleData} chartType="volume" />)
    const options = captured.options as {
      plugins: { legend: { display: boolean } }
      scales: {
        y: { ticks: { maxTicksLimit: number }; border: { display: boolean } }
        x: { grid: { display: boolean }; border: { display: boolean } }
      }
    }
    expect(options.plugins.legend.display).toBe(false)
    expect(options.scales.y.ticks.maxTicksLimit).toBe(5)
    expect(options.scales.y.border.display).toBe(false)
    expect(options.scales.x.grid.display).toBe(false)
    expect(options.scales.x.border.display).toBe(false)
  })

  it('指標ごとの色・単位と数値表示形式が案Aに揃っている', () => {
    expect(CHART_TYPE_CONFIG.volume).toEqual({ label: 'ボリューム', unit: 'kg', color: '#ff4d2e' })
    expect(CHART_TYPE_CONFIG.setCount.unit).toBe('セット')
    expect(formatChartValue(1234.6, 'volume')).toBe('1,235')
    expect(formatChartValue(17.5, 'maxWeight')).toBe('17.5')
    expect(formatChartValue(21.04, 'estimatedMax')).toBe('21.0')
    expect(formatChartValue(9, 'setCount')).toBe('9')
  })
})
