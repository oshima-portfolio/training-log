import { describe, it, expect } from 'vitest'
import { weightGoalProgressPercent } from './WeightGoalProgress'

describe('体重目標の進捗率', () => {
  it('進捗率は開始57kgで0%、目標60kgで100%に丸められる', () => {
    expect(weightGoalProgressPercent(57)).toBe(0)
    expect(weightGoalProgressPercent(58.5)).toBe(50)
    expect(weightGoalProgressPercent(60)).toBe(100)
    expect(weightGoalProgressPercent(62)).toBe(100)
    expect(weightGoalProgressPercent(55)).toBe(0)
  })
})
