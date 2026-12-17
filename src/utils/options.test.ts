import { describe, it, expect } from 'vitest'
import { BODY_WEIGHT_OPTIONS, REPS_OPTIONS, WEIGHT_OPTIONS_KG } from './options'

describe('options（プルダウン選択肢）', () => {
  it('重量は0〜300kgを2.5kg刻みで121件ある', () => {
    expect(WEIGHT_OPTIONS_KG).toHaveLength(121)
    expect(WEIGHT_OPTIONS_KG[0]).toBe(0)
    expect(WEIGHT_OPTIONS_KG[1]).toBe(2.5)
    expect(WEIGHT_OPTIONS_KG[120]).toBe(300)
  })

  it('体重は30.0〜150.0kgを0.1kg刻みで1201件ある', () => {
    expect(BODY_WEIGHT_OPTIONS).toHaveLength(1201)
    expect(BODY_WEIGHT_OPTIONS[0]).toBe('30.0')
    expect(BODY_WEIGHT_OPTIONS[1]).toBe('30.1')
    expect(BODY_WEIGHT_OPTIONS[1200]).toBe('150.0')
  })

  it('回数は1〜30回で30件ある', () => {
    expect(REPS_OPTIONS).toHaveLength(30)
    expect(REPS_OPTIONS[0]).toBe(1)
    expect(REPS_OPTIONS[29]).toBe(30)
  })
})
