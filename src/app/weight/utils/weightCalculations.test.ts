import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
    calculateWeekDiff,
    calculateMonthDiff,
    enrichWeightData,
    filterRecentMonth,
    calculateMonthlyAverages,
} from './weightCalculations'
import type { WeightHistoryEntry, WeightRecord } from '@/types/types'

// 体重計算（前週比・先月比・月別平均）の回帰テスト。
// 日付の境界（7日前を含む／8日前と当日を含まない、先月のみ、年跨ぎ）を固定する。
describe('weightCalculations（体重計算）', () => {
    describe('calculateWeekDiff（前週比）', () => {
        it('7日前〜1日前の平均との差を返す（8日前と当日は含めない）', () => {
            const data: WeightRecord[] = [
                { date: '2026-12-10', weight: 50.0 }, // 8日前：対象外
                { date: '2026-12-11', weight: 58.0 }, // 7日前：対象
                { date: '2026-12-17', weight: 59.0 }, // 1日前：対象
                { date: '2026-12-18', weight: 100.0 }, // 当日：対象外
            ]
            // 前週平均 (58 + 59) / 2 = 58.5、60.0 - 58.5 = 1.5
            expect(calculateWeekDiff('2026-12-18', 60.0, data)).toBe('1.5')
        })

        it('前週のデータがなければnullを返す', () => {
            const data: WeightRecord[] = [
                { date: '2026-12-10', weight: 58.0 }, // 8日前のみ
                { date: '2026-12-18', weight: 60.0 }, // 当日のみ
            ]
            expect(calculateWeekDiff('2026-12-18', 60.0, data)).toBeNull()
            expect(calculateWeekDiff('2026-12-18', 60.0, [])).toBeNull()
        })

        it('減っている場合は負の差を返す', () => {
            const data: WeightRecord[] = [{ date: '2026-12-15', weight: 58.0 }]
            expect(calculateWeekDiff('2026-12-18', 57.0, data)).toBe('-1.0')
        })

        it('複数日の平均で計算し、小数第1位まで返す', () => {
            const data: WeightRecord[] = [
                { date: '2026-12-12', weight: 57.0 },
                { date: '2026-12-14', weight: 58.0 },
                { date: '2026-12-16', weight: 59.0 },
            ]
            // 平均58.0、58.4 - 58.0 = 0.4
            expect(calculateWeekDiff('2026-12-18', 58.4, data)).toBe('0.4')
        })
    })

    describe('calculateMonthDiff（先月比）', () => {
        it('先月の平均との差を返す（今月と先々月は含めない）', () => {
            const data: WeightRecord[] = [
                { date: '2026-10-20', weight: 50.0 }, // 先々月：対象外
                { date: '2026-11-05', weight: 57.0 }, // 先月：対象
                { date: '2026-11-25', weight: 59.0 }, // 先月：対象
                { date: '2026-12-01', weight: 100.0 }, // 今月：対象外
            ]
            // 先月平均 (57 + 59) / 2 = 58.0、60.0 - 58.0 = 2.0
            expect(calculateMonthDiff('2026-12-18', 60.0, data)).toBe('2.0')
        })

        it('1月は前年12月を先月として扱う（年跨ぎ）', () => {
            const data: WeightRecord[] = [
                { date: '2025-11-20', weight: 50.0 },
                { date: '2025-12-20', weight: 58.0 },
                { date: '2026-01-05', weight: 100.0 },
            ]
            expect(calculateMonthDiff('2026-01-15', 59.0, data)).toBe('1.0')
        })

        it('3月31日でも先月は2月として扱う（月末日）', () => {
            const data: WeightRecord[] = [
                { date: '2026-01-31', weight: 50.0 },
                { date: '2026-02-28', weight: 58.0 },
            ]
            expect(calculateMonthDiff('2026-03-31', 58.5, data)).toBe('0.5')
        })

        it('先月のデータがなければnullを返す', () => {
            const data: WeightRecord[] = [{ date: '2026-12-01', weight: 58.0 }]
            expect(calculateMonthDiff('2026-12-18', 60.0, data)).toBeNull()
            expect(calculateMonthDiff('2026-12-18', 60.0, [])).toBeNull()
        })
    })

    describe('enrichWeightData（前週比・先月比の付与）', () => {
        it('各記録に前週比・先月比を付け、元の項目と並び順を保つ', () => {
            const data: WeightRecord[] = [
                { date: '2026-11-10', weight: 57.0 },
                { date: '2026-12-11', weight: 58.0 },
                { date: '2026-12-18', weight: 60.0 },
            ]
            expect(enrichWeightData(data)).toEqual([
                // 前週・先月ともデータなし
                { date: '2026-11-10', weight: 57.0, diffFromLastWeek: null, diffFromLastMonth: null },
                // 前週（12/4〜12/10）なし、先月11月平均57.0との差は1.0
                { date: '2026-12-11', weight: 58.0, diffFromLastWeek: null, diffFromLastMonth: '1.0' },
                // 前週（12/11〜12/17）平均58.0との差は2.0、先月平均57.0との差は3.0
                { date: '2026-12-18', weight: 60.0, diffFromLastWeek: '2.0', diffFromLastMonth: '3.0' },
            ])
        })

        it('空配列は空配列を返す', () => {
            expect(enrichWeightData([])).toEqual([])
        })
    })

    describe('filterRecentMonth（直近1ヶ月）', () => {
        beforeEach(() => {
            vi.useFakeTimers()
            // JST 2026-12-18 12:00（UTC 03:00）
            vi.setSystemTime(new Date('2026-12-18T03:00:00Z'))
        })

        afterEach(() => {
            vi.useRealTimers()
        })

        const entry = (date: string): WeightHistoryEntry => ({
            date,
            weight: 58.0,
            diffFromLastWeek: null,
            diffFromLastMonth: null,
        })

        it('1ヶ月前の同日を含み、それより前を除く', () => {
            const data = [entry('2026-11-17'), entry('2026-11-18'), entry('2026-12-18')]
            expect(filterRecentMonth(data).map((e) => e.date)).toEqual([
                '2026-11-18',
                '2026-12-18',
            ])
        })
    })

    describe('calculateMonthlyAverages（月別平均）', () => {
        it('月ごとに平均し、新しい月順に返す', () => {
            const data: WeightRecord[] = [
                { date: '2026-11-05', weight: 57.0 },
                { date: '2026-12-01', weight: 60.0 },
                { date: '2026-11-20', weight: 59.0 },
                { date: '2026-12-18', weight: 61.0 },
            ]
            expect(calculateMonthlyAverages(data)).toEqual([
                { month: '2026-12', average: '60.5' },
                { month: '2026-11', average: '58.0' },
            ])
        })

        it('年を跨いでも新しい月順に並ぶ', () => {
            const data: WeightRecord[] = [
                { date: '2025-12-31', weight: 58.0 },
                { date: '2026-01-01', weight: 59.0 },
            ]
            expect(calculateMonthlyAverages(data)).toEqual([
                { month: '2026-01', average: '59.0' },
                { month: '2025-12', average: '58.0' },
            ])
        })

        it('空配列は空配列を返す', () => {
            expect(calculateMonthlyAverages([])).toEqual([])
        })
    })
})
