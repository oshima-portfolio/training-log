import { describe, it, expect } from 'vitest'
import { weekStartOf, summarizeActivity, summarizeWeight } from './graphSummary'

describe('weekStartOf', () => {
  it('月曜始まりの週開始日を返す', () => {
    // 2026-12-19 は土曜日、その週の月曜は 2026-12-14
    expect(weekStartOf('2026-12-19')).toBe('2026-12-14')
    expect(weekStartOf('2026-12-14')).toBe('2026-12-14')
    // 日曜日は前週の月曜に属する
    expect(weekStartOf('2026-12-20')).toBe('2026-12-14')
  })
})

describe('summarizeActivity', () => {
  it('直近12週の実施日数を数え、実施なし週も0で含める', () => {
    const summary = summarizeActivity(
      ['2026-12-18', '2026-12-17', '2026-12-18', '2026-12-09'],
      '2026-12-19'
    )
    expect(summary.weeks).toHaveLength(12)
    // 今週（12/14〜）は 12/17・12/18 の2日（同日重複は1日）
    expect(summary.thisWeekDays).toBe(2)
    // 直近4週には 12/9 も入る
    expect(summary.last4WeeksDays).toBe(3)
    expect(summary.last12WeeksDays).toBe(3)
    // 実施なし週が0で存在する
    expect(summary.weeks.some(w => w.days === 0)).toBe(true)
    expect(summary.weeks[summary.weeks.length - 1].weekStart).toBe('2026-12-14')
  })

  it('記録がなければ全て0', () => {
    const summary = summarizeActivity([], '2026-12-19')
    expect(summary.thisWeekDays).toBe(0)
    expect(summary.last12WeeksDays).toBe(0)
  })
})

describe('summarizeWeight', () => {
  it('最新値・目標までの残り・週平均を返す', () => {
    const summary = summarizeWeight(
      [
        { date: '2026-12-07', weight: 59.6 },
        { date: '2026-12-08', weight: 57.5 },
        { date: '2026-12-10', weight: 58.5 },
      ],
      60
    )
    expect(summary.latest).toBe(58.5)
    expect(summary.latestDate).toBe('2026-12-10')
    expect(summary.remainingToGoal).toBe(1.5)
    // 12/7週（12/7・12/8）と12/7の翌週ではなく同週判定: 12/7月曜週に3件とも入る
    expect(summary.weeklyAverages).toEqual([{ weekStart: '2026-12-07', average: 58.5 }])
  })

  it('記録がなければ null と空配列', () => {
    const summary = summarizeWeight([], 60)
    expect(summary.latest).toBeNull()
    expect(summary.remainingToGoal).toBeNull()
    expect(summary.weeklyAverages).toEqual([])
  })

  it('目標を超えたら残りは0', () => {
    expect(summarizeWeight([{ date: '2026-12-19', weight: 60.4 }], 60).remainingToGoal).toBe(0)
  })
})
