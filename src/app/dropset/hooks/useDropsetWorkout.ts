'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { DropsetRoutine } from '@/types/types'
import { getTodayJST } from '@/utils/date'
import { calculateNextRoutine } from '../utils/dropsetLogic'

export function useDropsetWorkout() {
  const [routines, setRoutines] = useState<DropsetRoutine[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchRoutines = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('dropset_routines')
      .select('*')
      .order('routine_name', { ascending: true })
      .order('sequence_number', { ascending: true })

    if (error) {
      setError(error.message)
    } else {
      // DB上はnull許容の列があるため、アプリ側の形に寄せてから入れる
      setRoutines((data ?? []).map(row => ({
        id: row.id,
        routine_name: row.routine_name ?? '',
        exercise: row.exercise ?? '',
        weight: row.weight ?? 0,
        threshold_reps: row.threshold_reps ?? 0,
        demotion_threshold: row.demotion_threshold ?? 0,
        consecutive_success: row.consecutive_success ?? 0,
        consecutive_failure: row.consecutive_failure ?? 0,
        sequence_number: row.sequence_number ?? 0,
        is_completed: row.is_completed,
      })))
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchRoutines()
  }, [])

  const saveSet = async (routine: DropsetRoutine, reps: number, note: string = '', clientRequestId?: string) => {
    const today = getTodayJST()

    // 1. 重量更新ロジックの適用
    const { updatedRoutine, message } = calculateNextRoutine(routine, reps)

    // 2. sets への insert と dropset_routines の更新を RPC で1トランザクションで行う
    //    set_number / exercise_order の採番も関数側で行う。
    //    clientRequestId が同じ再送は二重記録にならない（冪等）。
    const { error } = await supabase.rpc('save_dropset_set', {
      p_routine_id: routine.id,
      p_date: today,
      p_exercise: routine.exercise,
      p_weight: routine.weight,
      p_reps: reps,
      p_note: note,
      p_next_weight: updatedRoutine.weight,
      p_next_consecutive_success: updatedRoutine.consecutive_success,
      p_next_consecutive_failure: updatedRoutine.consecutive_failure,
      p_client_request_id: clientRequestId ?? null,
    })

    if (error) {
      return { success: false, error: error.message }
    }

    // ローカルの状態を更新
    const updatedWithCompletion = { ...updatedRoutine, is_completed: today }
    setRoutines(prev => prev.map(r => r.id === routine.id ? updatedWithCompletion : r))

    return { success: true, message }
  }

  return { routines, loading, error, saveSet, refresh: fetchRoutines }
}
