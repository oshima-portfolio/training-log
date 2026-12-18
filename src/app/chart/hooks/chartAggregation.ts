import { parseISO, getISOWeek, getISOWeekYear, format, subMonths } from 'date-fns'
import type { ChartDataPoint, ChartMode, ChartType, PeriodFilter } from '@/types/types'

/**
 * チャート集計の純粋関数群。
 *
 * useChartData フックから集計ロジックだけを切り出したもの。
 * React の状態やデータ取得には依存せず、入力（生データ・モード・グラフ種類・
 * 期間フィルター）から出力（チャートデータ・開始日）が決まるため、
 * 単体テストでそのまま検証できる。
 */

/** 集計の元になる1セット分の生データ（DBのsetsテーブルから取得した行） */
export type RawChartSet = {
    /** 記録日（YYYY-MM-DD） */
    date: string
    /** 種目名 */
    exercise: string
    /** 重量（kg） */
    weight: number
    /** 回数 */
    reps: number
}

/**
 * 推定1RMを計算する（Epley式）。
 * 1RM = weight × (1 + reps / 30)。1回だけ挙げた場合は重量そのまま。
 */
export const calculateEstimated1RM = (weight: number, reps: number): number => {
    if (reps === 1) return weight
    return weight * (1 + reps / 30)
}

/**
 * 日付文字列を表示モードに応じた集計キーに変換する。
 * - daily: YYYY-MM-DD（そのまま）
 * - weekly: YYYY-W##（ISO週番号。年は暦年ではなくISO週年を使う。
 *   年末年始に同じ週が分裂したり、別の週と衝突したりするのを防ぐため）
 * - monthly: YYYY-MM
 */
export const getChartKey = (dateStr: string, mode: ChartMode): string => {
    if (mode === 'weekly') {
        const date = parseISO(dateStr)
        const year = getISOWeekYear(date)
        const week = getISOWeek(date)
        return `${year}-W${week.toString().padStart(2, '0')}`
    } else if (mode === 'monthly') {
        return dateStr.slice(0, 7)
    } else {
        return dateStr
    }
}

/**
 * 1期間分のセット群から、グラフ種類に応じた値を計算する。
 * - volume: 総負荷量（重量 × 回数の合計）
 * - maxWeight: 期間内の最大重量
 * - estimatedMax: 期間内の最大推定1RM
 * - setCount: 期間内のセット数
 */
export const calculateChartValue = (
    sets: { weight: number; reps: number }[],
    chartType: ChartType
): number => {
    switch (chartType) {
        case 'volume':
            return sets.reduce((sum, s) => sum + s.weight * s.reps, 0)
        case 'maxWeight':
            return Math.max(...sets.map(s => s.weight))
        case 'estimatedMax':
            return Math.max(...sets.map(s => calculateEstimated1RM(s.weight, s.reps)))
        case 'setCount':
            return sets.length
    }
}

/**
 * 生データをモード（日別／週別／月別）でグループ化し、
 * グラフ種類に応じた値へ集計してチャートデータにする。
 * 並び順は生データに現れたキーの順（取得側で日付昇順に並んでいる前提）。
 */
export const aggregateChartData = (
    rawData: RawChartSet[],
    mode: ChartMode,
    chartType: ChartType
): ChartDataPoint[] => {
    // 日付ごと/週ごと/月ごとにデータをグループ化
    const grouped = new Map<string, { weight: number; reps: number }[]>()

    rawData.forEach(set => {
        const key = getChartKey(set.date, mode)
        if (!grouped.has(key)) grouped.set(key, [])
        grouped.get(key)?.push({
            // weight/repsはDBからnumberで返る
            weight: set.weight,
            reps: set.reps,
        })
    })

    const result: ChartDataPoint[] = []
    grouped.forEach((sets, label) => {
        result.push({ label, value: calculateChartValue(sets, chartType) })
    })
    return result
}

/**
 * 期間フィルターから取得開始日（YYYY-MM-DD）を計算する。
 * 'all' の場合は開始日なし（null）で全期間を取得する。
 * now を引数で受け取ることで、テストでは固定日時で検証できる。
 */
export const getPeriodStartDate = (period: PeriodFilter, now: Date): string | null => {
    switch (period) {
        case '3months':
            return format(subMonths(now, 3), 'yyyy-MM-dd')
        case '6months':
            return format(subMonths(now, 6), 'yyyy-MM-dd')
        case '1year':
            return format(subMonths(now, 12), 'yyyy-MM-dd')
        case 'all':
        default:
            return null
    }
}
