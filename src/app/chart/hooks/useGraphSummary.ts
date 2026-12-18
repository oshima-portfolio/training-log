import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { fetchAllSets } from '@/lib/fetchAllSets'
import { getTodayJST, addDaysToDateString, addMonthsToDateString } from '@/utils/date'
import { WEIGHT_GOAL_KG } from '@/app/components/WeightGoalProgress'
import { fetchExercises } from '@/lib/queries'
import {
  summarizeActivity,
  summarizeWeight,
  summarizeExercises,
  weekStartOf,
  type ActivitySummary,
  type WeightSummary,
  type ExerciseSummary,
  type ExerciseSetRecord,
} from './graphSummary'

/**
 * グラフ画面上部（実施日数・体重）のデータ取得フック（第1段階）
 *
 * 何をしているか:
 * - sets は直近12週分、weights は直近6ヶ月分だけを取得する
 *   （全件取得を避ける。候補5の全件取得対策と競合しない範囲）
 * - 集計は graphSummary の純粋関数に任せる
 */

type GraphSummaryState = {
  activity: ActivitySummary | null
  weight: WeightSummary | null
  exercises: ExerciseSummary | null
  loading: boolean
  error: string | null
}

export const useGraphSummary = (): GraphSummaryState => {
  const [activity, setActivity] = useState<ActivitySummary | null>(null)
  const [weight, setWeight] = useState<WeightSummary | null>(null)
  const [exercises, setExercises] = useState<ExerciseSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      const today = getTodayJST()
      // 実施日数は直近12週（今週の月曜から11週前）から
      const activityStart = addDaysToDateString(weekStartOf(today), -7 * 11)
      // 体重は直近6ヶ月から
      const weightStart = addMonthsToDateString(today, -6)

      try {
        const [setsResult, weightsResult, exercisesResult] = await Promise.all([
          fetchAllSets<ExerciseSetRecord>((from, to) =>
            supabase
              .from('sets')
              .select('date, exercise, weight, reps, set_number')
              .gte('date', activityStart)
              .order('date', { ascending: true })
              .order('id', { ascending: true })
              .range(from, to)
          ),
          supabase
            .from('weights')
            .select('date, weight')
            .gte('date', weightStart)
            .order('date', { ascending: true }),
          fetchExercises(),
        ])

        if (setsResult.error) throw setsResult.error
        if (weightsResult.error) throw weightsResult.error
        if (exercisesResult.error) throw exercisesResult.error

        setActivity(summarizeActivity((setsResult.data ?? []).map(s => s.date), today))
        setWeight(summarizeWeight(weightsResult.data ?? [], WEIGHT_GOAL_KG))
        setExercises(
          summarizeExercises(exercisesResult.data ?? [], setsResult.data ?? [], today)
        )
      } catch (err: unknown) {
        console.error(err)
        setError(err instanceof Error ? err.message : 'データの取得に失敗しました')
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  return { activity, weight, exercises, loading, error }
}
