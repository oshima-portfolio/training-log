import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { fetchAllRows } from '@/lib/fetchAllSets'
import { addMonthsToDateString } from '@/utils/date'
import type { WeightRecord, WeightHistoryEntry, MonthlyAverage } from '@/types/types'
import {
    enrichWeightData,
    filterRecentMonth,
    calculateMonthlyAverages
} from '../utils/weightCalculations'
import { useToast } from '@/components/Toast'

/**
 * 体重データ管理フック
 * 
 * 体重データの取得と計算を行うカスタムフック。
 * 全データ取得、前週比・先月比の計算、月別平均の計算、
 * 前回体重の取得（デフォルト値として使用）を提供します。
 * 保存後の再取得用に refetch も返します。
 * 
 * @param today - 今日の日付（YYYY-MM-DD形式）
 * @returns {Object} 体重データ関連の状態
 */
export const useWeightData = (today: string) => {
    const { showToast } = useToast()
    // 直近1ヶ月の体重履歴（前週比・先月比付き）
    const [history, setHistory] = useState<WeightHistoryEntry[]>([])
    // 月別平均体重
    const [monthlyAverages, setMonthlyAverages] = useState<MonthlyAverage[]>([])
    // 前回の体重（今日以外で最新のもの）
    const [lastWeight, setLastWeight] = useState<number | null>(null)
    // 初回取得中かどうか（読み込み表示用。候補6）
    const [isLoading, setIsLoading] = useState(true)

    /**
     * 体重データを取得して各種計算を実行
     */
    const fetchWeights = useCallback(async () => {
        // すべての体重データを新しい順で取得
        // 月別平均は全期間分を表示するため全件必要。1000件上限で
        // 古い記録が黙って切れないよう、rangeでページング取得する
        const { data, error } = await fetchAllRows<WeightRecord>((from, to) => supabase
            .from('weights')
            .select('date, weight')
            .order('date', { ascending: false })
            .order('id', { ascending: true })
            .range(from, to))

        if (error) {
            console.error('取得失敗:', error.message)
            showToast('体重データの取得に失敗しました', 'error')
            setIsLoading(false)
            return
        }

        if (!data) {
            setIsLoading(false)
            return
        }

        // 前週比・先月比を計算して付与
        // 表示するのは直近1ヶ月分だけなので、計算対象も直近4ヶ月分に絞る
        // （表示分の先月比・前週比に必要な過去データはこの範囲に収まる）
        const enrichFrom = addMonthsToDateString(today, -4)
        const enriched = enrichWeightData(data.filter(e => e.date >= enrichFrom))

        // 直近1ヶ月分にフィルタして履歴にセット
        const filtered = filterRecentMonth(enriched)
        setHistory(filtered)

        // 一番新しいレコードの体重をセット
        const latest = data[0]
        if (latest) setLastWeight(latest.weight)

        // 月別平均を計算
        const averages = calculateMonthlyAverages(data)
        setMonthlyAverages(averages)
        setIsLoading(false)
    }, [today, showToast])

    useEffect(() => {
        fetchWeights()
    }, [today, fetchWeights])

    return {
        history,
        monthlyAverages,
        lastWeight,
        isLoading,
        // 保存後に全画面リロードせず画面へ反映するための再取得
        refetch: fetchWeights
    }
}
