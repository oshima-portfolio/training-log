import { describe, it, expect } from 'vitest'
import {
    calculateEstimated1RM,
    getChartKey,
    calculateChartValue,
    aggregateChartData,
    getPeriodStartDate,
    type RawChartSet,
} from './chartAggregation'

// リファクタ6で useChartData から切り出した集計の純粋関数の単体テスト。
// フック経由の回帰テスト（useChartData.test.ts）と合わせて、
// 集計結果が分離前と変わらないことを固定する。

describe('calculateEstimated1RM（推定1RM・Epley式）', () => {
    it('1回だけのセットは重量そのまま', () => {
        expect(calculateEstimated1RM(70, 1)).toBe(70)
    })

    it('複数回は weight × (1 + reps / 30)', () => {
        expect(calculateEstimated1RM(60, 10)).toBe(80)
        expect(calculateEstimated1RM(90, 2)).toBe(96)
    })
})

describe('getChartKey（集計キー変換）', () => {
    it('daily は日付そのまま、monthly は年月', () => {
        expect(getChartKey('2026-01-05', 'daily')).toBe('2026-01-05')
        expect(getChartKey('2026-01-05', 'monthly')).toBe('2026-01')
    })

    it('weekly はISO週年＋週番号で、年末年始も同じ週にまとまる', () => {
        // 2025-12-29（月）と2026-01-01（木）はどちらもISO週2026-W01
        expect(getChartKey('2025-12-29', 'weekly')).toBe('2026-W01')
        expect(getChartKey('2026-01-01', 'weekly')).toBe('2026-W01')
        expect(getChartKey('2026-01-05', 'weekly')).toBe('2026-W02')
    })
})

describe('calculateChartValue（グラフ種類ごとの値）', () => {
    const sets = [
        { weight: 60, reps: 10 },
        { weight: 50, reps: 5 },
    ]

    it('volume は重量×回数の合計', () => {
        expect(calculateChartValue(sets, 'volume')).toBe(850)
    })

    it('maxWeight は最大重量、setCount はセット数', () => {
        expect(calculateChartValue(sets, 'maxWeight')).toBe(60)
        expect(calculateChartValue(sets, 'setCount')).toBe(2)
    })

    it('estimatedMax は推定1RMの最大', () => {
        expect(calculateChartValue(sets, 'estimatedMax')).toBe(80)
    })
})

describe('aggregateChartData（グループ化＋集計）', () => {
    const rawData: RawChartSet[] = [
        { date: '2025-12-29', exercise: 'ベンチプレス', weight: 60, reps: 10 },
        { date: '2025-12-29', exercise: 'ベンチプレス', weight: 50, reps: 5 },
        { date: '2026-01-01', exercise: 'ベンチプレス', weight: 70, reps: 1 },
    ]

    it('日別・総負荷量で集計する', () => {
        expect(aggregateChartData(rawData, 'daily', 'volume')).toEqual([
            { label: '2025-12-29', value: 850 },
            { label: '2026-01-01', value: 70 },
        ])
    })

    it('週別では年末年始が同じ週にまとまる', () => {
        expect(aggregateChartData(rawData, 'weekly', 'volume')).toEqual([
            { label: '2026-W01', value: 920 },
        ])
    })

    it('空データは空配列', () => {
        expect(aggregateChartData([], 'daily', 'volume')).toEqual([])
    })
})

describe('getPeriodStartDate（期間フィルターの開始日）', () => {
    const now = new Date(2026, 11, 18) // 2026-12-18（ローカル）

    it('3months / 6months / 1year はその月数前の日付', () => {
        expect(getPeriodStartDate('3months', now)).toBe('2026-09-18')
        expect(getPeriodStartDate('6months', now)).toBe('2026-06-18')
        expect(getPeriodStartDate('1year', now)).toBe('2025-12-18')
    })

    it('all は開始日なし（null）', () => {
        expect(getPeriodStartDate('all', now)).toBeNull()
    })
})
