import { describe, it, expect } from 'vitest'
import { WEIGHT_GOAL_KG } from './WeightGoalProgress'

describe('体重目標', () => {
  it('目標は60kg', () => {
    expect(WEIGHT_GOAL_KG).toBe(60)
  })
})
