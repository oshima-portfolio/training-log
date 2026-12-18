'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { fetchAllSets } from '@/lib/fetchAllSets'
import { fetchActiveExerciseCategories } from '@/lib/queries'
import { getTodayJST } from '@/utils/date'
import { calculatePartDaysAgo } from '@/app/topPageUtil'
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
  // 最新の体重記録（kg）。進捗バー用。未取得・記録なしは null
  const [latestWeight, setLatestWeight] = useState<number | null>(null)

  // 部位ごとの最終トレーニング日からの経過日数を取得
  useEffect(() => {
    /**
     * 過去の全記録から各部位の最終トレーニング日を特定し、
     * 今日までの経過日数を計算して画面を更新する
     */
    const fetchPartDaysAgo = async () => {
      // 種目マスタとトレーニングデータは互いに依存しないため並行に取得する。
      // （今日の記録は下の別effectで取得しており、そちらとも並行に走る）
      // 部位ごとの最終日特定には種目と日付しか使わないため列を絞る。
      // 長期間やっていない部位も表示するため期間では絞らない
      const [
        { data: exercisesData, error: exercisesError },
        { data: setsData, error: setsError },
      ] = await Promise.all([
        fetchActiveExerciseCategories(),
        fetchAllSets<LatestSet>((from, to) => supabase
          .from('sets')
          .select('exercise, date')
          .order('date', { ascending: false })
          .order('id', { ascending: true })
          .range(from, to)),
      ])

      if (exercisesError || setsError) {
        console.error('データ取得失敗:', exercisesError?.message ?? setsError?.message)
        showToast('データの取得に失敗しました', 'error')
      }

      // 種目マスタかトレーニング記録のどちらか一方が取得できない場合は強制終了
      if (!exercisesData || !setsData) return

      // 今日の日付文字列（YYYY-MM-DD形式）を取得
      const todayStr = getTodayJST()

      // 過去の全記録から各部位の最終トレーニング日を特定し、今日までの経過日数を計算してソートしたリストを返す
      const records = calculatePartDaysAgo(exercisesData, setsData, todayStr)

      // 計算結果をステートに入れて画面を再描画
      setPartDaysAgo(records)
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
    }

    fetchTodaySets()
  }, [showToast])

  // 最新の体重記録を取得（進捗バー用。失敗してもトップ表示は止めない）
  useEffect(() => {
    const fetchLatestWeight = async () => {
      const { data, error } = await supabase
        .from('weights')
        .select('weight, date')
        .order('date', { ascending: false })
        .range(0, 0)
      if (error) {
        console.error('weights取得失敗:', error.message)
        return
      }
      const weight = data?.[0]?.weight
      setLatestWeight(typeof weight === 'number' ? weight : null)
    }
    fetchLatestWeight()
  }, [])

  return { partDaysAgo, todaySets, latestWeight }
}
