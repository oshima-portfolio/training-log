import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { fetchAllSets, fetchAllRows } from '@/lib/fetchAllSets'
import { fetchExercises, fetchStatuses } from '@/lib/queries'
import type { WorkoutSet, Exercise } from '@/types/types'
import { toJSTString, normalizeRecordedTimeInput } from '@/utils/date'
import { useToast } from '@/components/Toast'
import { useGuestGuard } from '@/components/AuthGuard'

/**
 * 履歴編集モーダルの入力フォーム。
 * 編集中の記録の値をそのまま持つため WorkoutSet の部分型で、
 * 保存時にそのまま update の引数として渡す。
 */
export type HistoryEditForm = Partial<WorkoutSet>

/**
 * 履歴画面のデータ取得・フィルタリング・編集／削除ロジック。
 *
 * なぜ分離するか: page.tsx は画面全体の組み立てだけにし、状態と操作を
 * ここへ寄せることで、見た目の変更と保存・削除の挙動の変更を
 * 別々に読めるようにする。
 * 何をしているか: トレーニングセットの全履歴・体重データ・マスタデータの
 * 取得、フィルター状態、編集モーダルの開閉とフォーム状態、
 * 更新・削除の実行と失敗時のトースト表示までを持つ。
 *
 * ゲスト（閲覧専用）の遮断は useGuestGuard を更新・削除の実行前に呼ぶ
 * 既存仕組みのまま。編集モーダルを開く・入力するのはゲストでも可能で、
 * 保存と削除だけを止める。
 */
export const useHistoryData = () => {
    const { showToast } = useToast()
    const blockGuest = useGuestGuard()
    // データ状態
    const [sets, setSets] = useState<WorkoutSet[]>([])
    const [filteredSets, setFilteredSets] = useState<WorkoutSet[]>([])
    const [weights, setWeights] = useState<Record<string, number>>({})
    const [exercises, setExercises] = useState<Exercise[]>([])
    const [statuses, setStatuses] = useState<string[]>([])
    // 初回取得中かどうか（読み込み表示用。候補6）
    const [isLoading, setIsLoading] = useState(true)

    // フィルター状態
    const [filterExercise, setFilterExercise] = useState('')
    const [filterStatus, setFilterStatus] = useState('')
    const [filterStartDate, setFilterStartDate] = useState('')
    const [filterEndDate, setFilterEndDate] = useState('')

    // 編集モーダルの状態（開閉・編集中の記録・入力フォーム）
    const [isEditModalOpen, setIsEditModalOpen] = useState(false)
    const [editingSet, setEditingSet] = useState<WorkoutSet | null>(null)
    const [editForm, setEditForm] = useState<HistoryEditForm>({})

    /**
     * 履歴データとマスタデータを取得
     */
    useEffect(() => {
        const fetchData = async () => {
            // 4件とも互いに依存しないため並行に取得する（待ち時間を合計から最長1件分へ）。
            // 失敗時のトーストは従来どおり下で1回だけ出す。
            const [
                { data: setsData, error: setsError },
                { data: weightsData, error: weightsError },
                { data: exData, error: exError },
                { data: stData, error: stError },
            ] = await Promise.all([
                // トレーニングセットデータを取得（新しい順）
                fetchAllSets<WorkoutSet>((from, to) => supabase
                    .from('sets')
                    .select('*')
                    .order('date', { ascending: false })
                    .order('exercise_order', { ascending: true })
                    .order('set_number', { ascending: true })
                    .order('id', { ascending: true })
                    .range(from, to)),
                // 体重データを取得（履歴の日付に紐付けるため全期間分が必要。
                // 使うのはdateとweightだけなので列を絞り、1000件上限で
                // 古い記録が切れないようページング取得する）
                fetchAllRows<{ date: string; weight: number }>((from, to) => supabase
                    .from('weights')
                    .select('date, weight')
                    .order('date', { ascending: true })
                    .order('id', { ascending: true })
                    .range(from, to)),
                // 種目マスタを取得
                fetchExercises(),
                // ステータスマスタを取得（名前だけ使うが、並び順は他画面と揃える）
                fetchStatuses(),
            ])

            if (setsError || weightsError || exError || stError) {
                console.error('データ取得失敗:', setsError?.message ?? weightsError?.message ?? exError?.message ?? stError?.message)
                showToast('データの取得に失敗しました', 'error')
            }

            // 体重データを日付キーのマップに変換
            const weightMap: Record<string, number> = {}
            weightsData?.forEach(w => {
                const date = toJSTString(w.date)
                weightMap[date] = w.weight
            })

            setSets(setsData ?? [])
            setFilteredSets(setsData ?? [])
            setWeights(weightMap)
            setExercises(exData ?? [])
            setStatuses(stData?.map(s => s.name) ?? [])
            setIsLoading(false)
        }

        fetchData()
    }, [showToast])

    /**
     * フィルター条件に基づいてデータを絞り込む
     */
    const handleFilter = () => {
        const filtered = sets.filter(set => {
            const date = toJSTString(set.date)
            return (
                (!filterExercise || set.exercise === filterExercise) &&
                (!filterStatus || set.status === filterStatus) &&
                (!filterStartDate || date >= filterStartDate) &&
                (!filterEndDate || date <= filterEndDate)
            )
        })
        setFilteredSets(filtered)
    }

    /**
     * 指定されたIDのトレーニングセットを更新する
     * @param id 更新するセットのID
     * @param updates 更新するデータ
     */
    const updateSet = async (id: string, updates: Partial<WorkoutSet>) => {
        const { error } = await supabase
            .from('sets')
            .update(updates)
            .eq('id', id)

        if (error) {
            console.error('Error updating set:', error)
            throw error
        }

        // 状態を更新
        const newSets = sets.map(s => s.id === id ? { ...s, ...updates } : s)
        setSets(newSets)

        // フィルター適用後の状態も更新
        setFilteredSets(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s))
    }

    /**
     * 指定されたIDのトレーニングセットを削除する
     * @param id 削除するセットのID
     */
    const deleteSet = async (id: string) => {
        const { error } = await supabase
            .from('sets')
            .delete()
            .eq('id', id)

        if (error) {
            console.error('Error deleting set:', error)
            throw error
        }

        // 状態を更新
        const newSets = sets.filter(s => s.id !== id)
        setSets(newSets)

        // フィルター適用後の状態も更新
        // 現在のフィルター条件で再フィルタリングするか、単純に削除するか
        // ここでは単純に削除（フィルター条件が変わらないため）
        setFilteredSets(prev => prev.filter(s => s.id !== id))
    }

    /**
     * 履歴テーブルの「削除」ボタン。確認ダイアログはテーブル側で済ませ、
     * ここではゲスト遮断と削除の実行・失敗時のトーストだけを持つ。
     */
    const handleDeleteSet = async (id: string) => {
        if (blockGuest()) return
        try {
            await deleteSet(id)
        } catch {
            showToast('記録の削除に失敗しました', 'error')
        }
    }

    /**
     * 履歴テーブルの「編集」ボタン。対象の記録をフォームへ写して
     * 編集モーダルを開く（ゲストでも開ける。保存だけ止める）。
     */
    const openEditModal = (set: WorkoutSet) => {
        setEditingSet(set)
        setEditForm({
            date: set.date,
            exercise: set.exercise,
            weight: set.weight,
            reps: set.reps,
            set_number: set.set_number,
            status: set.status,
            note: set.note || '',
            exercise_order: set.exercise_order,
            // 時刻入力欄（HH:mm）に合わせて分までを写す。時刻なしはnull
            recorded_time: set.recorded_time ? set.recorded_time.slice(0, 5) : null
        })
        setIsEditModalOpen(true)
    }

    /** 編集モーダルの送信。ゲスト遮断のうえで更新し、成功したら閉じる。 */
    const handleEditSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        // ゲストは閲覧専用（編集画面は開けるが、保存だけ止める）
        if (blockGuest()) return
        if (!editingSet) return

        try {
            // 時刻は空欄なら時刻なし（null）、入力があれば HH:mm:ss に整える
            await updateSet(editingSet.id, {
                ...editForm,
                recorded_time: normalizeRecordedTimeInput(editForm.recorded_time ?? ''),
            })
            setIsEditModalOpen(false)
            setEditingSet(null)
        } catch {
            showToast('記録の更新に失敗しました', 'error')
        }
    }

    return {
        // データ
        isLoading,
        filteredSets,
        weights,
        exercises,
        statuses,
        // フィルター状態
        filterExercise,
        setFilterExercise,
        filterStatus,
        setFilterStatus,
        filterStartDate,
        setFilterStartDate,
        filterEndDate,
        setFilterEndDate,
        // 編集モーダル
        isEditModalOpen,
        setIsEditModalOpen,
        editForm,
        setEditForm,
        openEditModal,
        handleEditSubmit,
        // 操作
        handleFilter,
        handleDeleteSet
    }
}
