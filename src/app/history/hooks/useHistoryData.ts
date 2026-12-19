import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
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

/** 履歴を1回に取得・表示する件数（直近分から「もっと見る」で追加。候補5） */
export const HISTORY_PAGE_SIZE = 100

/** 履歴の絞り込み条件（適用済みの条件で追加取得するために保持する） */
export type HistoryFilters = {
    exercise: string
    status: string
    startDate: string
    endDate: string
}

export const EMPTY_HISTORY_FILTERS: HistoryFilters = {
    exercise: '',
    status: '',
    startDate: '',
    endDate: '',
}

/**
 * 取得した1ページ分の件数から、続きがあるかを判定する。
 * ページサイズちょうど返ってきたら続きがある可能性がある。
 */
export const hasMoreHistory = (pageLength: number): boolean =>
    pageLength >= HISTORY_PAGE_SIZE

/**
 * 履歴画面のデータ取得・フィルタリング・編集／削除ロジック。
 *
 * なぜ分離するか: page.tsx は画面全体の組み立てだけにし、状態と操作を
 * ここへ寄せることで、見た目の変更と保存・削除の挙動の変更を
 * 別々に読めるようにする。
 * 何をしているか: トレーニングセットの履歴（直近分からページング取得。
 * 絞り込みは全期間に対してサーバー側で効く）・表示中日付の体重データ・
 * マスタデータの取得、フィルター状態、編集モーダルの開閉とフォーム状態、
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
    // 「もっと見る」で追加取得中かどうか／続きがあるか（候補5）
    const [isLoadingMore, setIsLoadingMore] = useState(false)
    const [hasMore, setHasMore] = useState(false)
    // 適用済みの絞り込み条件（追加取得はこの条件で続ける）
    const [appliedFilters, setAppliedFilters] = useState<HistoryFilters>(EMPTY_HISTORY_FILTERS)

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
     * 絞り込み条件で履歴を1ページ分取得する。
     * 条件は全期間に対してサーバー側で効くため、直近分だけ表示しても
     * 古い記録が絞り込みから漏れることはない（候補5）。
     */
    const fetchSetsPage = async (filters: HistoryFilters, from: number) => {
        let query = supabase.from('sets').select('*')
        if (filters.exercise) query = query.eq('exercise', filters.exercise)
        if (filters.status) query = query.eq('status', filters.status)
        if (filters.startDate) query = query.gte('date', filters.startDate)
        if (filters.endDate) query = query.lte('date', filters.endDate)
        return query
            .order('date', { ascending: false })
            .order('exercise_order', { ascending: true })
            .order('set_number', { ascending: true })
            .order('id', { ascending: true })
            .range(from, from + HISTORY_PAGE_SIZE - 1)
    }

    /**
     * 表示中の記録の日付に対応する体重だけを取得してマップへ足す。
     * 体重の全期間取得はしない（候補5）。
     */
    const fetchWeightsFor = async (pageSets: WorkoutSet[]) => {
        const dates = [...new Set(pageSets.map(set => toJSTString(set.date)))]
        if (dates.length === 0) return { data: [], error: null }
        return supabase
            .from('weights')
            .select('date, weight')
            .in('date', dates)
    }

    const mergeWeights = (rows: { date: string; weight: number }[] | null) => {
        if (!rows || rows.length === 0) return
        setWeights(prev => {
            const next = { ...prev }
            rows.forEach(w => {
                next[toJSTString(w.date)] = w.weight
            })
            return next
        })
    }

    /**
     * 履歴データとマスタデータを取得（履歴は直近1ページ分だけ）
     */
    useEffect(() => {
        const fetchData = async () => {
            // 3件とも互いに依存しないため並行に取得する（待ち時間を合計から最長1件分へ）。
            // 失敗時のトーストは従来どおり下で1回だけ出す。
            const [
                { data: setsData, error: setsError },
                { data: exData, error: exError },
                { data: stData, error: stError },
            ] = await Promise.all([
                fetchSetsPage(EMPTY_HISTORY_FILTERS, 0),
                // 種目マスタを取得
                fetchExercises(),
                // ステータスマスタを取得（名前だけ使うが、並び順は他画面と揃える）
                fetchStatuses(),
            ])

            // 体重は表示する日付分だけ後から取得する
            const { data: weightsData, error: weightsError } =
                await fetchWeightsFor(setsData ?? [])

            if (setsError || weightsError || exError || stError) {
                console.error('データ取得失敗:', setsError?.message ?? weightsError?.message ?? exError?.message ?? stError?.message)
                showToast('データの取得に失敗しました', 'error')
            }

            setSets(setsData ?? [])
            setFilteredSets(setsData ?? [])
            setHasMore(hasMoreHistory(setsData?.length ?? 0))
            mergeWeights(weightsData)
            setExercises(exData ?? [])
            setStatuses(stData?.map(s => s.name) ?? [])
            setIsLoading(false)
        }

        fetchData()
    // 初回取得は1回だけ
    }, [showToast])

    /**
     * フィルター条件を適用して先頭ページから取得し直す。
     * 絞り込みは全期間に効く（候補5の表示仕様）。
     */
    const handleFilter = async () => {
        const filters: HistoryFilters = {
            exercise: filterExercise,
            status: filterStatus,
            startDate: filterStartDate,
            endDate: filterEndDate,
        }
        setIsLoadingMore(true)
        const { data: setsData, error: setsError } = await fetchSetsPage(filters, 0)
        const { data: weightsData, error: weightsError } =
            await fetchWeightsFor(setsData ?? [])
        if (setsError || weightsError) {
            console.error('データ取得失敗:', setsError?.message ?? weightsError?.message)
            showToast('データの取得に失敗しました', 'error')
        } else {
            setAppliedFilters(filters)
            setSets(setsData ?? [])
            setFilteredSets(setsData ?? [])
            setHasMore(hasMoreHistory(setsData?.length ?? 0))
            mergeWeights(weightsData)
        }
        setIsLoadingMore(false)
    }

    /**
     * 「もっと見る」：適用済みの絞り込み条件のまま次のページを追加する。
     */
    const loadMore = async () => {
        if (isLoadingMore || !hasMore) return
        setIsLoadingMore(true)
        const { data: setsData, error: setsError } =
            await fetchSetsPage(appliedFilters, sets.length)
        const { data: weightsData, error: weightsError } =
            await fetchWeightsFor(setsData ?? [])
        if (setsError || weightsError) {
            console.error('データ取得失敗:', setsError?.message ?? weightsError?.message)
            showToast('データの取得に失敗しました', 'error')
        } else {
            const page = setsData ?? []
            setSets(prev => [...prev, ...page])
            setFilteredSets(prev => [...prev, ...page])
            setHasMore(hasMoreHistory(page.length))
            mergeWeights(weightsData)
        }
        setIsLoadingMore(false)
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
        handleDeleteSet,
        // ページング（候補5）
        hasMore,
        isLoadingMore,
        loadMore
    }
}
