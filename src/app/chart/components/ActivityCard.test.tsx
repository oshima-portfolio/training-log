import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ActivityCard from './ActivityCard'
import { summarizeActivity } from '../hooks/graphSummary'

describe('ActivityCard（実施日数）', () => {
  it('実施日数のバーがpx高さで描かれ、潰れない', () => {
    // 実記録の例: 今週（12/14週）に12/17・12/18の2日
    const summary = summarizeActivity(['2026-12-17', '2026-12-18'], '2026-12-19')
    render(<ActivityCard summary={summary} />)

    // 今週のバー: %指定だと親の高さ未確定で潰れるため、pxで高さを持つこと
    const thisWeekBar = screen.getByTitle('2026-12-14の週: 2日')
    expect(thisWeekBar.style.height).toMatch(/^\d+px$/)
    expect(parseInt(thisWeekBar.style.height, 10)).toBeGreaterThan(0)

    // 実施なしの週も薄色の低いバーとして残る
    const emptyBar = screen.getByTitle('2026-12-07の週: 0日')
    expect(parseInt(emptyBar.style.height, 10)).toBeGreaterThan(0)
    expect(parseInt(emptyBar.style.height, 10)).toBeLessThan(
      parseInt(thisWeekBar.style.height, 10)
    )

    // 見出しの集計も表示される
    expect(screen.getByLabelText('実施日数')).toBeTruthy()
  })
})
