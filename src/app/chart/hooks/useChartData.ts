import { useState, useEffect, useMemo } from 'react'
import { supabase } from '@/lib/supabase'
import { fetchAllSets } from '@/lib/fetchAllSets'
import { fetchExercises } from '@/lib/queries'
import type { ChartMode, ChartType, PeriodFilter, Exercise } from '@/types/types'
import { aggregateChartData, getPeriodStartDate, type RawChartSet } from './chartAggregation'
import { useToast } from '@/components/Toast'

// 型を再エクスポート
export type { ChartDataPoint, ChartMode, ChartType, PeriodFilter } from '@/types/types'

export type TargetType = 'exercise' | 'bodyPart'

/**
 * チャートデータ取得・管理フック
 * 
 * 全種目に対応し、複数のグラフタイプ（総負荷量/最大重量/推定1RM/セット数）と
 * 期間フィルターをサポートするカスタムフック。
 * 種目別・部位別の集計に対応。
 * 
 * @returns {Object} チャート関連の状態とデータ
 */
export const useChartData = () => {
    const { showToast } = useToast()
    // === マスタデータ ===
    const [exercises, setExercises] = useState<Exercise[]>([])
    const [categories, setCategories] = useState<string[]>([])

    // === フィルター状態 ===
    const [targetType, setTargetType] = useState<TargetType>('exercise')
    const [exercise, setExercise] = useState('')
    const [bodyPart, setBodyPart] = useState('')
    const [mode, setMode] = useState<ChartMode>('daily')
    const [chartType, setChartType] = useState<ChartType>('volume')
    const [period, setPeriod] = useState<PeriodFilter>('all')

    // === チャートデータ ===
    // 取得した生データ。集計（モード・グラフ種類）はこのデータから
    // クライアント側で計算し、表示切替のたびに再取得しない
    const [rawData, setRawData] = useState<RawChartSet[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    /**
     * 種目マスタを取得
     */
    useEffect(() => {
        const loadExercises = async () => {
            try {
                const { data, error } = await fetchExercises()

                if (error) throw error

                setExercises(data ?? [])

                // 部位リストを作成（重複排除）
                if (data) {
                    const uniqueCategories = Array.from(new Set(data.map(ex => ex.category).filter((c): c is string => c !== null))).sort()
                    setCategories(uniqueCategories)

                    // 初期値設定
                    if (data.length > 0) {
                        const benchPress = data.find(ex => ex.name === 'ベンチプレス')
                        setExercise(benchPress?.name ?? data[0].name)
                        setBodyPart(benchPress?.category ?? uniqueCategories[0] ?? '')
                    }
                }
            } catch (err: unknown) {
                console.error('種目マスタの取得に失敗:', err)
                showToast('種目マスタの取得に失敗しました', 'error')
            }
        }

        loadExercises()
    }, [showToast])

    /**
     * チャートデータを取得・計算
     */
    useEffect(() => {
        const fetchData = async () => {
            if (targetType === 'exercise' && !exercise) return
            if (targetType === 'bodyPart' && !bodyPart) return

            setLoading(true)
            setError(null)
            try {
                // 期間フィルターに基づいた開始日の計算
                const startDate = getPeriodStartDate(period, new Date())

                // 部位別の場合、その部位に属する全種目を対象にする
                const targetExercises = targetType === 'bodyPart'
                    ? exercises
                        .filter(ex => ex.category === bodyPart)
                        .map(ex => ex.name)
                    : []

                if (targetType === 'bodyPart' && targetExercises.length === 0) {
                    setRawData([])
                    setLoading(false)
                    return
                }

                // 1000件上限を超えても欠落しないようページング取得する
                const { data, error } = await fetchAllSets<RawChartSet>((from, to) => {
                    let query = supabase
                        .from('sets')
                        .select('date, exercise, weight, reps')
                        .order('date', { ascending: true })
                        .order('id', { ascending: true })

                    // 対象種目の絞り込み
                    if (targetType === 'exercise') {
                        query = query.eq('exercise', exercise)
                    } else {
                        query = query.in('exercise', targetExercises)
                    }

                    // 期間フィルターを適用
                    if (startDate) {
                        query = query.gte('date', startDate)
                    }

                    return query.range(from, to)
                })

                if (error) throw error
                if (!data) return

                setRawData(data)
            } catch (err: unknown) {
                console.error(err)
                if (err instanceof Error) {
                    setError(err.message)
                } else {
                    setError('データの取得に失敗しました')
                }
            } finally {
                setLoading(false)
            }
        }

        fetchData()
        // mode・chartTypeは集計側（下のuseMemo）で使うため、ここでは再取得しない
    }, [exercise, bodyPart, targetType, period, exercises])

    /**
     * 取得済みの生データをモード・グラフ種類に応じて集計する
     * 表示切替だけでは再取得せず、この計算だけが走る
     */
    const chartData = useMemo(
        () => aggregateChartData(rawData, mode, chartType),
        [rawData, mode, chartType]
    )

    return {
        // マスタデータ
        exercises,
        categories,
        // フィルター状態
        targetType,
        setTargetType,
        exercise,
        setExercise,
        bodyPart,
        setBodyPart,
        mode,
        setMode,
        chartType,
        setChartType,
        period,
        setPeriod,
        // チャートデータ
        chartData,
        loading,
        error
    }
}
