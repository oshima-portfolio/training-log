'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useWorkoutForm } from './hooks/useWorkoutForm'
import { useIntervalTimer } from './hooks/useIntervalTimer'
import IntervalTimer from './components/IntervalTimer'
import WorkoutFormInputs from './components/WorkoutFormInputs'
import ExerciseHistoryTable from './components/ExerciseHistoryTable'
import { validateWorkoutForm, submitWorkoutData } from './utils/workoutHelpers'
import { useToast } from '@/components/Toast'
import { GuestNotice, useGuestGuard, useIsGuest } from '@/components/AuthGuard'

/**
 * ワークアウト記録ページ
 * 
 * トレーニングの記録を入力・保存するページです。
 * 以下の機能を提供します：
 * - 種目、ステータス、重量、回数などの入力
 * - インターバルタイマー（セット間の休憩時間計測）
 * - 選択種目の履歴表示
 * - メインセットの自動値設定（前回重量、セット番号）
 */
export default function WorkoutForm() {
  // ページ遷移用の部品を定義
  const router = useRouter()
  const { showToast } = useToast()
  const isGuest = useIsGuest()
  const blockGuest = useGuestGuard()

  // 送信中フラグ（二重登録防止）
  const [isSubmitting, setIsSubmitting] = useState(false)

  // フォーム状態管理
  const {
    // 表示用データ（基本は書き換えないもの）
    today,
    recordDate,
    setRecordDate,
    exercises,
    statuses,
    // ステート(値が変わると画面が自動で再描画される)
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
    setExerciseOrder,
    selectedExercise,
    setSelectedExercise,
    exerciseHistory,
    refreshHistory
  } = useWorkoutForm()

  // インターバルタイマー
  const {
    // 現在のタイマーの状態
    remaining,
    isRunning,
    // タイマーを動かすためのスイッチ
    startTimer,
    stopTimer,
    resetTimer,
    restartTimer,
    setPreset
  } = useIntervalTimer()

  /**
   * フォーム送信ハンドラ
   * バリデーション → データ保存 → フォームリセット → タイマー再開
   * const 処理名 = 非同期か否か(ここに引数) => {処理}
   */
  const handleSubmit = async () => {
    // ゲストは閲覧専用（入力・表示は本人と同じで、送信だけ止める）
    if (blockGuest()) return
    // 送信中の二重送信を防ぐ
    if (isSubmitting) {
      return
    }

    // 日付が未入力・未来日の場合は強制終了（max属性でも制限しているが念のため）
    if (!recordDate || recordDate > today) {
      showToast('⚠️ 日付は今日以前の日付を選んでください。', 'error')
      return
    }

    // フォームの必須項目が入り切っていない場合、強制終了
    if (!validateWorkoutForm(exercise, status, weight, reps, exerciseOrder, setNumber)) {
      showToast('⚠️ 必須項目が未入力です。すべて入力してください。', 'error')
      return
    }

    setIsSubmitting(true)
    try {
    // データ送信
    const result = await submitWorkoutData(
      recordDate,
      exercise,
      status,
      weight,
      reps,
      note,
      setNumber,
      exerciseOrder
    )

    if (!result.success) {
      showToast('登録失敗: ' + result.error, 'error')
      return
    }

    // 登録成功
    showToast('✅ 記録しました！', 'success')

    // 選択種目の履歴テーブルを更新する関数を実行
    refreshHistory()

    // レップ数をクリア
    setReps('')

    // メインセットの場合、セット番号を増やしてタイマーを再開
    if (status === 'メイン') {
      // 再描画の際に変数が狂わないように仮想DOM(prev)を使った記述にするらしい
      setSetNumber(prev => String(Number(prev) + 1))
      restartTimer()
    }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="max-w-md mx-auto p-6 space-y-6 bg-white rounded shadow">
      <h1 className="text-2xl font-bold text-gray-800">💪 筋トレ記録</h1>
      {isGuest && <GuestNotice />}
      <div className="space-y-6">
      <div className="flex items-center gap-2">
        <label htmlFor="recordDate" className="text-gray-600">📅 日付:</label>
        <input
          id="recordDate"
          type="date"
          value={recordDate}
          max={today}
          onChange={e => setRecordDate(e.target.value)}
          className="border p-1 rounded text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* インターバルタイマー */}
      <IntervalTimer
        remaining={remaining}
        isRunning={isRunning}
        onStart={startTimer}
        onStop={stopTimer}
        onReset={resetTimer}
        onSetPreset={setPreset}
      />

      {/* フォーム入力部分 */}
      <WorkoutFormInputs
        exercises={exercises}
        statuses={statuses}
        exercise={exercise}
        onExerciseChange={setExercise}
        status={status}
        onStatusChange={setStatus}
        weight={weight}
        onWeightChange={setWeight}
        reps={reps}
        onRepsChange={setReps}
        setNumber={setNumber}
        onSetNumberChange={setSetNumber}
        note={note}
        onNoteChange={setNote}
        exerciseOrder={exerciseOrder}
        onExerciseOrderChange={setExerciseOrder}
        onSelectedExerciseChange={setSelectedExercise}
      />

      {/* 送信ボタン */}
      <button
        onClick={handleSubmit}
        disabled={isSubmitting}
        className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:bg-blue-300 transition"
      >
        {isSubmitting ? '記録中...' : '記録する'}
      </button>
      </div>

      {/* 戻るボタン */}
      <button
        onClick={() => router.back()}
        className="mt-2 bg-blue-600 text-white px-4 py-2 rounded hover:bg-gray-600 transition"
      >
        戻る
      </button>

      {/* 選択種目の履歴テーブル */}
      <ExerciseHistoryTable
        selectedExercise={selectedExercise}
        history={exerciseHistory}
      />
    </main>
  )
}
