'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { fetchActiveExerciseCategories } from '@/lib/queries'
import { getTodayJST } from '@/utils/date'
import { calculatePartDaysAgo, groupExerciseNamesByPart } from '@/app/topPageUtil'
import { useToast } from '@/components/Toast'

/** 部位ごとの最終トレーニング日からの経過日数（「胸：3日前」など） */
export type PartDaysAgo = {
  part: string
  daysAgo: number
}

/** 今日のトレーニング実施内容（種目・重量・回数など） */
export type TodaySet = {
  exercise: string
  weight: number
  reps: number
  set_number: number | null
  exercise_order: number | null
}

// 部位ごとの最終トレーニング日特定に使う最小限の記録
type LatestSet = {
  exercise: string
  date: string
}

/**
 * トップ画面のデータ取得ロジック。
 *
 * なぜ分離するか: page.tsx は画面全体の組み立てだけにし、取得と計算を
 * ここへ寄せることで、見た目の変更とデータの変更を別々に読めるようにする。
 * 何をしているか: 部位ごとの経過日数と、今日の記録（メイン・レストポーズ）を
 * 画面表示時に一度だけ取得し、失敗時はトーストで知らせる。
 * 表示は ../components/ 配下の各コンポーネントが持つ。
 */
export function useTopPageData() {
  const { showToast } = useToast()
  // 部位ごとの放置期間（「胸：3日前」など）を格納するステート
  const [partDaysAgo, setPartDaysAgo] = useState<PartDaysAgo[]>([])
  // 今日のトレーニング実施内容（種目・重量・回数など）のリストを格納するステート
  const [todaySets, setTodaySets] = useState<TodaySet[]>([])
  // 初回取得中かどうか（2つの取得が両方終わるまで読み込み表示。候補6）
  const [partDaysLoaded, setPartDaysLoaded] = useState(false)
  const [todaySetsLoaded, setTodaySetsLoaded] = useState(false)

  // 部位ごとの最終トレーニング日からの経過日数を取得
  useEffect(() => {
    /**
     * 過去の全記録から各部位の最終トレーニング日を特定し、
     * 今日までの経過日数を計算して画面を更新する
     */
    const fetchPartDaysAgo = async () => {
      // 部位ごとの最終日だけが必要なので、全履歴は取得しない（候補5）。
      // 種目マスタから部位ごとの種目名をまとめ、部位ごとに最新1件だけを
      // 並行に取得する。長期間やっていない部位も表示するため期間では絞らない。
      // （今日の記録は下の別effectで取得しており、そちらとも並行に走る）
      const { data: exercisesData, error: exercisesError } =
        await fetchActiveExerciseCategories()

      if (exercisesError || !exercisesData) {
        console.error('データ取得失敗:', exercisesError?.message)
        showToast('データの取得に失敗しました', 'error')
        setPartDaysLoaded(true)
        return
      }

      const namesByPart = groupExerciseNamesByPart(exercisesData)
      const latestResults = await Promise.all(
        Object.values(namesByPart).map(names => supabase
          .from('sets')
          .select('exercise, date')
          .in('exercise', names)
          .order('date', { ascending: false })
          .limit(1))
      )
      const setsError = latestResults.find(r => r.error)?.error
      if (setsError) {
        console.error('データ取得失敗:', setsError.message)
        showToast('データの取得に失敗しました', 'error')
        setPartDaysLoaded(true)
        return
      }
      const setsData: LatestSet[] = latestResults.flatMap(r => r.data ?? [])

      // 今日の日付文字列（YYYY-MM-DD形式）を取得
      const todayStr = getTodayJST()

      // 部位ごとの最新記録から経過日数を計算してソートしたリストを返す
      const records = calculatePartDaysAgo(exercisesData, setsData, todayStr)

      // 計算結果をステートに入れて画面を再描画
      setPartDaysAgo(records)
      setPartDaysLoaded(true)
    }

    fetchPartDaysAgo()
  }, [showToast])

  // 今日のトレーニングステータスがメイン・レストポーズである全種目の記録を取得
  useEffect(() => {
    /**
     * 今日実施したトレーニングセット（メイン・レストポーズ）を取得し、
     * 画面の「今日の記録」を更新する
     */
    const fetchTodaySets = async () => {
      // 今日の日付を取得
      const today = getTodayJST()

      const { data: setsData, error: setsError } = await supabase
        .from('sets')
        .select('exercise, weight, reps, set_number, exercise_order')
        .eq('date', today)
        .in('status', ['メイン', 'レストポーズ'])

      if (setsError) {
        console.error('sets取得失敗:', setsError.message)
        showToast('今日の記録の取得に失敗しました', 'error')
      }

      // 今日の記録が存在する場合、種目順（exercise_orderの昇順）に並べてステートを更新する
      if (setsData) {
        // 元のデータを汚さないようコピーしてからソートする
        const sortedSets = [...setsData].sort((a, b) => (a.exercise_order ?? 0) - (b.exercise_order ?? 0))
        setTodaySets(sortedSets)
      }
      setTodaySetsLoaded(true)
    }

    fetchTodaySets()
  }, [showToast])

  return { partDaysAgo, todaySets, isLoading: !(partDaysLoaded && todaySetsLoaded) }
}
