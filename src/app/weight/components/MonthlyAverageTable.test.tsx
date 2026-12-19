import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import MonthlyAverageTable from './MonthlyAverageTable'
import WeightHistoryTable from './WeightHistoryTable'

describe('体重画面の行表示（UI刷新第2弾）', () => {
  it('月平均は年月を「YYYY年M月」形式で、平均を kg 付きで表示する', () => {
    render(
      <MonthlyAverageTable
        data={[
          { month: '2026-12', average: '58.5' },
          { month: '2026-11', average: '58.0' },
        ]}
      />
    )
    expect(screen.getByText('2026年12月')).toBeTruthy()
    expect(screen.getByText('2026年11月')).toBeTruthy()
    expect(screen.getByText('58.5')).toBeTruthy()
  })

  it('偶数行は互換レイヤーの明色ではなくダークテーマの面色を使う', () => {
    // even:bg-gray-50 は互換レイヤーで読み替えられず白帯になっていた（2026-12-19）。
    // 行表示化後も偶数行は bg-night-raised を直接使う
    render(
      <MonthlyAverageTable
        data={[
          { month: '2026-12', average: '58.5' },
          { month: '2026-11', average: '58.0' },
        ]}
      />
    )
    const row = screen.getByText('2026年11月').closest('li')
    expect(row?.className).toContain('bg-night-raised')
    expect(row?.className).not.toContain('bg-gray-50')
  })

  it('直近記録は日付・体重・前週比・先月比を表示する', () => {
    render(
      <WeightHistoryTable
        data={[
          {
            date: '2026-12-10',
            weight: 58.5,
            diffFromLastWeek: '+0.3',
            diffFromLastMonth: null,
          },
        ]}
      />
    )
    expect(screen.getByText('2026-12-10')).toBeTruthy()
    expect(screen.getByText('58.5')).toBeTruthy()
    expect(screen.getByText(/\+0\.3 kg/)).toBeTruthy()
  })
})
