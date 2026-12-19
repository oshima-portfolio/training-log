import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { fetchAllSets, fetchAllRows } from '@/lib/fetchAllSets'
import type { WorkoutSet } from '@/types/types'
import { toJSTString } from '@/utils/date'
import { useToast } from '@/components/Toast'

/**
 * CSV出力用データ取得フック
 * 
 * トレーニングセットと体重データを取得し、CSV出力用に整形します。
 * 
 * @returns {Object} CSVデータと体重マップ
 */
export const useCSVData = () => {
    const { showToast } = useToast()
    const [sets, setSets] = useState<WorkoutSet[]>([])
    const [weightsMap, setWeightsMap] = useState<Record<string, number>>({})
    // 取得完了前にダウンロードして空CSVを出さないための状態（候補6）
    const [isLoading, setIsLoading] = useState(true)
    const [hasError, setHasError] = useState(false)

    /**
     * トレーニングセットと体重データを取得
     */
    useEffect(() => {
        const fetchData = async () => {
            // 2件とも互いに依存しないため並行に取得する（待ち時間を合計から最長1件分へ）。
            // 失敗時のトーストは従来どおり下で1回だけ出す。
            const [
                { data: setsData, error: setsError },
                { data: weightsData, error: weightsError },
            ] = await Promise.all([
                // トレーニングセットデータを取得（新しい順）
                fetchAllSets<WorkoutSet>((from, to) => supabase
                    .from('sets')
                    .select('*')
                    .order('date', { ascending: false })
                    .order('exercise_order', { ascending: true })
                    .order('id', { ascending: true })
                    .range(from, to)),
                // 体重データを取得（CSV出力は全期間分が前提。1000件上限で
                // 古い記録が切れないようページング取得する）
                fetchAllRows<{ date: string; weight: number }>((from, to) => supabase
                    .from('weights')
                    .select('date, weight')
                    .order('date', { ascending: true })
                    .order('id', { ascending: true })
                    .range(from, to)),
            ])

            if (setsError || weightsError) {
                console.error('データ取得失敗:', setsError?.message ?? weightsError?.message)
                showToast('データの取得に失敗しました', 'error')
                setHasError(true)
            }

            if (setsError) {
                // トースト表示済み。setsは空のままにする
            } else {
                setSets(setsData ?? [])
            }

            if (weightsError) {
                // トースト表示済み。weightsMapは空のままにする
            } else {
                // 体重データを日付キーのマップに変換
                const map: Record<string, number> = {}
                weightsData?.forEach(entry => {
                    const dateKey = toJSTString(entry.date)
                    map[dateKey] = entry.weight
                })
                setWeightsMap(map)
            }
            setIsLoading(false)
        }

        fetchData()
    }, [showToast])

    return {
        sets,
        weightsMap,
        isLoading,
        hasError
    }
}
