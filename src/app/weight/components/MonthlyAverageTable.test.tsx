import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import MonthlyAverageTable from './MonthlyAverageTable'
import WeightHistoryTable from './WeightHistoryTable'

describe('体重テーブルの偶数行', () => {
  it('明色のゼブラストライプではなくダークテーマの面色を使う', () => {
    // even:bg-gray-50 は互換レイヤーで読み替えられず、
    // 白帯になって明色文字が読めなくなっていた（2026-12-19）
    render(
      <MonthlyAverageTable
        data={[
          { month: '2026-12', average: '58.5' },
          { month: '2026-11', average: '58.0' },
        ]}
      />
    )
    const row = screen.getByText('2026-11').closest('tr')
    expect(row?.className).toContain('even:bg-night-raised')
    expect(row?.className).not.toContain('bg-gray-50')
  })

  it('直近記録テーブルも同じくダークテーマの面色を使う', () => {
    render(
      <WeightHistoryTable
        data={[
          {
            date: '2026-12-10',
            weight: 58.5,
            diffFromLastWeek: null,
            diffFromLastMonth: null,
          },
          {
            date: '2026-12-08',
            weight: 57.5,
            diffFromLastWeek: null,
            diffFromLastMonth: null,
          },
        ]}
      />
    )
    const row = screen.getByText('2026-12-08').closest('tr')
    expect(row?.className).toContain('even:bg-night-raised')
    expect(row?.className).not.toContain('bg-gray-50')
  })
})
