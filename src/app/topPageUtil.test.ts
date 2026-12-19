import { describe, it, expect } from 'vitest'
import { calculatePartDaysAgo, groupExerciseNamesByPart } from './topPageUtil'

describe('groupExerciseNamesByPart（候補5：部位ごとの最新取得用）', () => {
  it('種目を部位ごとにまとめ、カテゴリなしは除くこと', () => {
    const grouped = groupExerciseNamesByPart([
      { name: 'ダンベルプレス', category: '胸' },
      { name: 'ダンベルショルダープレス', category: '肩' },
      { name: '謎の種目', category: null },
    ])
    expect(grouped['胸']).toContain('ダンベルプレス')
    expect(grouped['肩']).toEqual(['ダンベルショルダープレス'])
    expect(Object.values(grouped).flat()).not.toContain('謎の種目')
  })

  it('BIG3はマスタに無くても従来どおり部位判定の対象になること', () => {
    const grouped = groupExerciseNamesByPart([])
    expect(grouped['胸']).toEqual(['ベンチプレス'])
    expect(grouped['背中']).toEqual(['デッドリフト'])
    expect(grouped['脚']).toEqual(['スクワット'])
  })

  it('BIG3はマスタのカテゴリより優先されること', () => {
    const grouped = groupExerciseNamesByPart([
      { name: 'スクワット', category: '全身' },
    ])
    expect(grouped['脚']).toEqual(['スクワット'])
    expect(grouped['全身']).toBeUndefined()
  })
})

describe('calculatePartDaysAgo（部位ごとの最新1件だけでも同じ結果）', () => {
  it('最新記録だけを渡しても経過日数が計算できること', () => {
    const records = calculatePartDaysAgo(
      [{ name: 'ダンベルプレス', category: '胸' }],
      [{ exercise: 'ダンベルプレス', date: '2026-12-18' }],
      '2026-12-20'
    )
    expect(records).toEqual([{ part: '胸', daysAgo: 2 }])
  })
})
