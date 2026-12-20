import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { fetchActiveExercises, fetchRecordStatuses } from '@/lib/queries'
import type { Exercise, Status, WorkoutSet } from '@/types/types'
import { getTodayJST } from '@/utils/date'
import { useToast } from '@/components/Toast'

/**
 * ワークアウトフォームの状態管理フック
 * 
 * トレーニング記録フォームの状態管理とデータ取得を行うカスタムフック。
 * 種目・ステータスのマスタデータ取得、フォーム入力値の管理、
 * 自動値設定（前回重量、前回1セット目の回数、セット番号など）、選択種目の履歴取得を提供します。
 * 
 * @returns {Object} フォーム関連の状態とデータ
 */
/** 記録画面に表示する選択種目の履歴の上限（直近分） */
export const EXERCISE_HISTORY_LIMIT = 100

export const useWorkoutForm = () => {
    const { showToast } = useToast()
    // 今日の日付（YYYY-MM-DD形式）
    const today = getTodayJST()

    // === マスタデータ ===
    // const [箱, 変更箱] = 箱と変更箱を紐づける関数<入れる配列名[]>(空の配列からスタート)
    const [exercises, setExercises] = useState<Exercise[]>([])
    const [statuses, setStatuses] = useState<Status[]>([])
    // マスタ初回取得中かどうか（読み込み表示用。候補6）
    const [isLoading, setIsLoading] = useState(true)

    // 記録日（デフォルトは今日。付け忘れの後入れ用に変更可能）
    const [recordDate, setRecordDate] = useState(today)

    // === フォーム入力値 ===
    const [exercise, setExercise] = useState('')
    const [status, setStatus] = useState('')
    const [weight, setWeight] = useState('')
    const [reps, setReps] = useState('')
    const [note, setNote] = useState('')
    const [setNumber, setSetNumber] = useState('')
    const [exerciseOrder, setExerciseOrder] = useState('')

    // === 選択種目の履歴表示用 ===
    const [selectedExercise, setSelectedExercise] = useState('')
    const [exerciseHistory, setExerciseHistory] = useState<WorkoutSet[]>([])
    const [historyTrigger, setHistoryTrigger] = useState(0)

    /**
     * いつ見てみも気持ち悪い
     * function refreshHistory() {        
     *     function updateCounter(prev) {
     *         return prev + 1;
     *     }
     *     return setHistoryTrigger(updateCounter);
     * }
     */
    // 仮想DOM(prev)のsetHistoryTriggerを見ている為、確実に正しい値に更新できるらしい
    const refreshHistory = () => setHistoryTrigger(prev => prev + 1)

    /**
     * マスタデータ（種目とステータス）を取得
     * コンポーネントマウント時に1回だけ実行
     */
    useEffect(() => {
        const fetchMasters = async () => {
            // 種目・ステータスの両マスタは互いに依存しないため並行に取得する
            const [
                { data: ex, error: exError },
                { data: st, error: stError },
            ] = await Promise.all([
                fetchActiveExercises(),
                fetchRecordStatuses(),
            ])

            if (exError || stError) {
                console.error('マスタデータ取得失敗:', exError?.message ?? stError?.message)
                showToast('マスタデータの取得に失敗しました', 'error')
            }

            //各ステートに対して、データがあれば入れる、無ければ空を入れる
            setExercises(ex ?? [])
            setStatuses(st ?? [])
            setIsLoading(false)
        }
        fetchMasters()
    }, [showToast])

    /**
     * 画面にて、種目、ステータス、重量、レップ、日付が変わった際に実行される処理
     * 種目順序（exercise_order）を自動設定
     * 今日の記録数に基づいて次の順序番号を設定します
     */
    useEffect(() => {
        const fetchOrder = async () => {
            // 記録日に行ったトレーニングセット数を知りたいためIDだけ取得
            const { data } = await supabase
                .from('sets')
                .select('id')
                .eq('date', recordDate)

            // 今日行ったトレーニングセット数をカウント、何も行っていなければ0を入れる
            const count = data?.length ?? 0
            // 次のトレーニングセット数にする為＋1する
            setExerciseOrder(String(count + 1))
        }

        fetchOrder()
    // ユーザーが画面で表示している内容が変わっていないか監視する
    }, [exercise, status, recordDate])

    /**
     * 画面にて、種目、ステータス、日付が変わった際に実行される処理
     * メインセットの自動値設定
     * ステータスが「メイン」の場合、前回の重量とセット番号を
     * 自動設定します（種目変更時に上書きする現行仕様）
     */
    useEffect(() => {
        const fetchAutoValues = async () => {
            // メインセット以外、または種目が未選択の場合はスキップ
            if (status !== 'メイン' || !exercise) return

            // 前回の重量と記録日のセット数は互いに依存しないため並行に取得する
            const [{ data: previousData }, { data: todayData }] = await Promise.all([
                // 前回の重量を取得（同じ種目のメインセットから）
                supabase
                    .from('sets')
                    .select('date, weight')
                    .eq('exercise', exercise)
                    .eq('status', 'メイン')
                    .order('date', { ascending: false })
                    .limit(1),
                // 記録日の同じ種目・メインセットの数を取得してセット番号を設定
                supabase
                    .from('sets')
                    .select('set_number')
                    .eq('date', recordDate)
                    .eq('exercise', exercise)
                    .eq('status', 'メイン'),
            ])

            // データ取得が行えなかった場合はundefinedになる
            const previous = previousData?.[0]

            // 前回データがあれば重量を自動設定※undefinedの場合はelseに入る
            if (previous) {
                setWeight(String(previous.weight))
            } else {
                setWeight('')
            }


            // データ取得が行えなかった場合はundefinedになる
            const count = todayData?.length ?? 0
            setSetNumber(String(count + 1))
        }

        fetchAutoValues()
    // ユーザーが画面で表示している内容が変わっていないか監視する
    }, [status, exercise, recordDate])

    /**
     * 回数の初期表示（2026-12-19 ヨタロウ決定）
     * 同じ種目＋同じステータスの前回の記録の中で、セット数
     * （set_number、無ければ種目順）が一番少ない回の回数を
     * 初期表示します（1セット目が無く2セット目からでもその回数）。
     * ステータスを切り替えたときも、そのステータスの前回に上書きします。
     * 該当記録がなければ未入力に戻します。
     * 記録日の記録は「前回」ではないので除きます。
     * セット記録後の次のセットは、入力中の回数をそのまま残します
     * （2026-12-20 ヨタロウ決定。このeffectは種目・ステータス・記録日の変更時だけ走る）。
     */
    useEffect(() => {
        const fetchPreviousReps = async () => {
            if (!exercise || !status) return

            // 前回（記録日より前の直近日）の同種目・同ステータスを引く
            const { data } = await supabase
                .from('sets')
                .select('date, reps, set_number, exercise_order')
                .eq('exercise', exercise)
                .eq('status', status)
                .lt('date', recordDate)
                .order('date', { ascending: false })
                .order('set_number', { ascending: true })
                .limit(20)

            // 直近日の記録の中で、セット数（無ければ種目順）が
            // 一番少ない回の回数を初期表示にする
            const latestDate = data?.[0]?.date
            const previousReps = (data ?? [])
                .filter(row => row.date === latestDate)
                .sort(
                    (a, b) =>
                        (a.set_number ?? a.exercise_order ?? Number.MAX_SAFE_INTEGER) -
                        (b.set_number ?? b.exercise_order ?? Number.MAX_SAFE_INTEGER)
                )[0]
            if (previousReps) {
                setReps(String(previousReps.reps))
            } else {
                setReps('')
            }
        }

        fetchPreviousReps()
    }, [exercise, status, recordDate])

    /**
     * 選択種目の履歴を取得
     * 種目を選択すると、その種目の直近の記録を新しい順で取得します
     */
    useEffect(() => {
        const fetchExerciseHistory = async () => {
            if (!selectedExercise) {
                setExerciseHistory([])
                return
            }

            // 記録画面の下部表示用なので直近分だけ取得する（候補5）。
            // 全期間の記録は履歴画面で絞り込んで見られる。
            const { data, error } = await supabase
                .from('sets')
                .select('*')
                .eq('exercise', selectedExercise)
                .order('date', { ascending: false })
                .order('set_number', { ascending: true })
                .order('id', { ascending: true })
                .limit(EXERCISE_HISTORY_LIMIT)

            if (error) {
                console.error('sets取得失敗:', error.message)
                showToast('履歴の取得に失敗しました', 'error')
            }

            setExerciseHistory(data ?? [])
        }

        fetchExerciseHistory()
    }, [selectedExercise, historyTrigger, showToast])

    return {
        // 日付
        today,
        recordDate,
        setRecordDate,
        // マスタデータ
        isLoading,
        exercises,
        statuses,
        // フォーム入力値
        exercise,
        setExercise,
        status,
        setStatus,
        weight,
        setWeight,
        reps,
        setReps,
        note,
        setNote,
        setNumber,
        setSetNumber,
        exerciseOrder,
        // 履歴表示用
        selectedExercise,
        setSelectedExercise,
        exerciseHistory,
        refreshHistory
    }
}
