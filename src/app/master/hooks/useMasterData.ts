'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { fetchExercises, fetchStatuses } from '@/lib/queries'
import type { Exercise, Status } from '@/types/types'
import { useToast } from '@/components/Toast'
import { useGuestGuard } from '@/components/AuthGuard'

/**
 * 種目モーダルの入力フォーム。
 * IDは入力欄（type=number）の値をそのまま持つため string | number で、
 * 保存時に Number() で数値化する。新規追加時は空文字から始まる。
 */
export type ExerciseForm = {
  exercises_id: string | number
  name: string
  category: string
}

/**
 * ステータスモーダルの入力フォーム。
 * ID（表示順のstatuses_id）の扱いは ExerciseForm と同じ。
 */
export type StatusForm = {
  statuses_id: string | number
  name: string
}

/**
 * マスタ管理画面のデータ取得・CRUDロジック。
 *
 * なぜ分離するか: page.tsx は表示（JSX）だけにし、状態と操作をここへ寄せることで、
 * 画面の見た目を変える変更と、保存・削除の挙動を変える変更を別々に読めるようにする。
 * 何をしているか: 種目・ステータスの取得、モーダルの開閉とフォーム状態、
 * 追加・名前変更（RPC）・表示切替・削除の実行と、失敗時のトースト表示までを持つ。
 *
 * ゲスト（閲覧専用）の遮断は useGuestGuard を各CUD実行前に呼ぶ既存仕組みのまま。
 * モーダルを開く・入力するのはゲストでも可能で、保存・切替・削除だけを止める。
 */
export function useMasterData() {
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [showInactiveExercises, setShowInactiveExercises] = useState(false)
  const [statuses, setStatuses] = useState<Status[]>([])
  // 初回取得中かどうか（読み込み表示用。再取得では出さない。候補6）
  const [isLoading, setIsLoading] = useState(true)
  const { showToast } = useToast()
  const blockGuest = useGuestGuard()

  // 種目モーダルの状態（開閉・編集中の種目・入力フォーム）
  const [isExerciseModalOpen, setIsExerciseModalOpen] = useState(false)
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null)
  const [exerciseForm, setExerciseForm] = useState<ExerciseForm>({ exercises_id: '', name: '', category: '' })

  // ステータスモーダルの状態（開閉・編集中のステータス・入力フォーム）
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false)
  const [editingStatus, setEditingStatus] = useState<Status | null>(null)
  const [statusForm, setStatusForm] = useState<StatusForm>({ statuses_id: '', name: '' })

  // 種目・ステータスの両マスタを取得して一覧へ反映する。
  // 追加・更新・削除の成功後もこれを呼んで再取得する（楽観更新はしない）。
  // showToastは安定した参照（ToastProviderでuseCallback済み）なので、
  // useCallbackで固定しても初回取得はマウント時の1回だけになる。
  const fetchMasters = useCallback(async () => {
    // 種目・ステータスの両マスタは互いに依存しないため並行に取得する
    const [
      { data: ex, error: exError },
      { data: st, error: stError },
    ] = await Promise.all([
      fetchExercises(),
      fetchStatuses(),
    ])
    if (exError) console.error('exercises取得失敗:', exError.message)
    if (stError) console.error('statuses取得失敗:', stError.message)
    if (exError || stError) showToast('マスタデータの取得に失敗しました', 'error')
    setExercises(ex ?? [])
    setStatuses(st ?? [])
    setIsLoading(false)
  }, [showToast])

  useEffect(() => {
    fetchMasters()
  }, [fetchMasters])

  // === 種目（exercises）の操作 ===
  const openAddExerciseModal = () => {
    setEditingExercise(null)
    setExerciseForm({ exercises_id: '', name: '', category: '' })
    setIsExerciseModalOpen(true)
  }

  const openEditExerciseModal = (ex: Exercise) => {
    setEditingExercise(ex)
    setExerciseForm({ exercises_id: ex.exercises_id ?? '', name: ex.name, category: ex.category ?? '' })
    setIsExerciseModalOpen(true)
  }

  const handleExerciseSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    // ゲストは閲覧専用（追加・編集画面は開けるが、保存だけ止める）
    if (blockGuest()) return
    const currentExercisesId = Number(exerciseForm.exercises_id);
    const exerciseName = exerciseForm.name.trim()
    // 同名の別種目がある場合は変更・追加を止める（RPC側でも最終チェックする）
    if (exercises.some(ex => ex.name === exerciseName && ex.exercises_id !== editingExercise?.exercises_id)) {
      showToast('同じ名前の種目が既にあります', 'error')
      return
    }
    if (editingExercise) {
      // exercises_idが無い行はRPCで特定できないため止める（実データでは起きない想定）
      if (editingExercise.exercises_id === null) {
        showToast('種目IDが未設定のため更新できません', 'error')
        return
      }
      // 更新（名前変更時は過去記録・短時間用ルーチンの種目名もRPCで一括追随させる）
      const { error } = await supabase.rpc('rename_exercise', {
        p_exercises_id: editingExercise.exercises_id,
        p_new_exercises_id: currentExercisesId,
        p_new_name: exerciseName,
        p_new_category: exerciseForm.category,
      })

      if (!error) {
        setIsExerciseModalOpen(false)
        fetchMasters()
      } else if (error.message.includes('duplicate_exercise_name')) {
        showToast('同じ名前の種目が既にあります', 'error')
      } else if (error.message.includes('duplicate_exercises_id')) {
        showToast('同じ種目IDが既にあります', 'error')
      } else {
        showToast('種目の更新に失敗しました', 'error')
      }
    } else {
      // 追加
      const { error } = await supabase
        .from('exercises')
        .insert([{ exercises_id: currentExercisesId, name: exerciseName, category: exerciseForm.category }])

      if (!error) {
        setIsExerciseModalOpen(false)
        fetchMasters()
      } else {
        showToast('種目の追加に失敗しました', 'error')
      }
    }
  }

  // 種目の表示/非表示を切り替える（論理削除。過去記録との整合性のためレコードは残す）
  const handleToggleExerciseActive = async (ex: Exercise) => {
    // ゲストは閲覧専用（確認ダイアログの前に止める）
    if (blockGuest()) return
    if (ex.is_active && !confirm(`「${ex.name}」を非表示にしますか？過去の記録はそのまま残ります。`)) return
    // exercises_idが無い行は特定できないため止める（実データでは起きない想定）
    if (ex.exercises_id === null) {
      showToast('種目IDが未設定のため切り替えできません', 'error')
      return
    }

    const { error } = await supabase
      .from('exercises')
      .update({ is_active: !ex.is_active })
      .eq('exercises_id', ex.exercises_id)

    if (!error) {
      fetchMasters()
    } else {
      showToast('種目の表示切替に失敗しました', 'error')
    }
  }

  // === ステータス（statuses）の操作 ===
  const openAddStatusModal = () => {
    setEditingStatus(null)
    setStatusForm({ statuses_id: '', name: '' })
    setIsStatusModalOpen(true)
  }

  const openEditStatusModal = (st: Status) => {
    setEditingStatus(st)
    setStatusForm({ statuses_id: st.statuses_id ?? '', name: st.name })
    setIsStatusModalOpen(true)
  }

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    // ゲストは閲覧専用（追加・編集画面は開けるが、保存だけ止める）
    if (blockGuest()) return
    const currentStatusesId = Number(statusForm.statuses_id)
    const statusName = statusForm.name.trim()
    // 同名の別ステータスがある場合は変更・追加を止める（RPC側でも最終チェックする）
    if (statuses.some(st => st.name === statusName && st.id !== editingStatus?.id)) {
      showToast('同じ名前のステータスが既にあります', 'error')
      return
    }
    if (editingStatus) {
      // 更新（idはUUID主キーのため変更せず、表示順のstatuses_idを更新する。
      // 名前変更時は過去記録のステータス名もRPCで一括追随させる）
      const { error } = await supabase.rpc('rename_status', {
        p_id: editingStatus.id,
        p_new_statuses_id: currentStatusesId,
        p_new_name: statusName,
      })

      if (!error) {
        setIsStatusModalOpen(false)
        fetchMasters()
      } else if (error.message.includes('duplicate_status_name')) {
        showToast('同じ名前のステータスが既にあります', 'error')
      } else {
        showToast('ステータスの更新に失敗しました', 'error')
      }
    } else {
      // 追加
      const { error } = await supabase
        .from('statuses')
        .insert([{ statuses_id: currentStatusesId, name: statusName }])

      if (!error) {
        setIsStatusModalOpen(false)
        fetchMasters()
      } else {
        showToast('ステータスの追加に失敗しました', 'error')
      }
    }
  }

  const handleDeleteStatus = async (id: string) => {
    // ゲストは閲覧専用（確認ダイアログの前に止める）
    if (blockGuest()) return
    if (!confirm('Are you sure you want to delete this status?')) return

    const { error } = await supabase
      .from('statuses')
      .delete()
      .eq('id', id)

    if (!error) {
      fetchMasters()
    } else {
      showToast('ステータスの削除に失敗しました', 'error')
    }
  }

  return {
    // 一覧表示用データと、非表示種目の表示切替
    isLoading,
    exercises,
    statuses,
    showInactiveExercises,
    setShowInactiveExercises,
    // 種目モーダル
    isExerciseModalOpen,
    setIsExerciseModalOpen,
    editingExercise,
    exerciseForm,
    setExerciseForm,
    openAddExerciseModal,
    openEditExerciseModal,
    handleExerciseSubmit,
    handleToggleExerciseActive,
    // ステータスモーダル
    isStatusModalOpen,
    setIsStatusModalOpen,
    editingStatus,
    statusForm,
    setStatusForm,
    openAddStatusModal,
    openEditStatusModal,
    handleStatusSubmit,
    handleDeleteStatus,
  }
}
