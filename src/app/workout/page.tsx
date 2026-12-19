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
 * ワークアウト記録ページ（UI刷新 案A 第3段階）
 *
 * 何をしているか:
 * - 重量・回数は大きな±ステッパーで調整する（WorkoutFormInputs）
 * - 記録ボタンは下部ナビの上に固定した大きな1ボタン。
 *   メインセットでは「記録してタイマー開始」と明示し、
 *   1タップで保存→セット番号を進める→タイマー開始まで完結する
 * - 記録直後はタイマーを大きく表示し、「次のセットを入力する」で戻る
 * - メイン以外はタイマーを自動開始せず、ボタン文言も「記録する」のまま
 *
 * 前回重量の自動設定（上書き仕様）・セット番号・種目順序の自動設定、
 * ゲストのCUD遮断は既存仕組みのまま。
 */
export default function WorkoutForm() {
  const router = useRouter()
  const { showToast } = useToast()
  const isGuest = useIsGuest()
  const blockGuest = useGuestGuard()

  // 送信中フラグ（二重登録防止）
  const [isSubmitting, setIsSubmitting] = useState(false)
  // 記録直後のタイマー大表示を出しているか
  const [showTimerView, setShowTimerView] = useState(false)
  // タイマー大表示に出す、直前に記録したセットの説明
  const [lastRecordLabel, setLastRecordLabel] = useState('')

  const {
    today,
    recordDate,
    setRecordDate,
    exercises,
    statuses,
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
    selectedExercise,
    setSelectedExercise,
    exerciseHistory,
    refreshHistory
  } = useWorkoutForm()

  const {
    remaining,
    stopTimer,
    resetTimer,
    restartTimer,
    setPreset
  } = useIntervalTimer()

  const isMain = status === 'メイン'

  /**
   * フォーム送信ハンドラ
   * バリデーション → データ保存 → 回数クリア →（メインのみ）タイマー開始＋大表示
   */
  const handleSubmit = async () => {
    // ゲストは閲覧専用（入力・表示は本人と同じで、送信だけ止める）
    if (blockGuest()) return
    if (isSubmitting) return

    if (!recordDate || recordDate > today) {
      showToast('⚠️ 日付は今日以前の日付を選んでください。', 'error')
      return
    }

    if (!validateWorkoutForm(exercise, status, weight, reps, exerciseOrder, setNumber)) {
      showToast('⚠️ 必須項目が未入力です。すべて入力してください。', 'error')
      return
    }

    setIsSubmitting(true)
    try {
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

      showToast('✅ 記録しました！', 'success')
      refreshHistory()

      // タイマー大表示用に、記録した内容を控えてから回数をクリアする
      setLastRecordLabel(
        isMain
          ? `セット${setNumber} ・ ${exercise} ${weight}kg × ${reps}回`
          : `${exercise} ${weight}kg × ${reps}回`
      )
      setReps('')

      // メインセットの場合、セット番号を増やしてタイマーを開始し、大表示に切り替える
      if (isMain) {
        setSetNumber(prev => String(Number(prev) + 1))
        restartTimer()
        setShowTimerView(true)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const recordSubLabel = exercise
    ? `${isMain && setNumber ? `セット${setNumber} ・ ` : ''}${exercise}${weight ? ` ${weight}kg` : ''}${reps ? ` × ${reps}回` : ''}`
    : '種目を選んでください'

  return (
    <main className="mx-auto max-w-md space-y-5 p-4 pb-44">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-foreground">💪 筋トレ記録</h1>
        <div className="flex items-center gap-2">
          <label htmlFor="recordDate" className="text-sm text-night-muted">📅</label>
          <input
            id="recordDate"
            type="date"
            value={recordDate}
            max={today}
            onChange={e => setRecordDate(e.target.value)}
            className="rounded-xl border border-night-border p-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>
      </div>
      {isGuest && <GuestNotice />}

      {showTimerView ? (
        <>
          <p className="text-center font-bold text-foreground">
            ✅ {lastRecordLabel} を記録しました
          </p>
          <IntervalTimer
            remaining={remaining}
            variant="full"
            onStop={stopTimer}
            onReset={resetTimer}
            onSetPreset={setPreset}
          />
          <button
            type="button"
            onClick={() => setShowTimerView(false)}
            className="w-full rounded-2xl border border-night-border bg-night-surface py-4 text-lg font-bold text-foreground"
          >
            次のセットを入力する
          </button>
        </>
      ) : (
        <>
          <IntervalTimer
            remaining={remaining}
            variant="strip"
            onStop={stopTimer}
            onReset={resetTimer}
            onSetPreset={setPreset}
          />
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
            onSelectedExerciseChange={setSelectedExercise}
          />
        </>
      )}

      <button
        type="button"
        onClick={() => router.back()}
        className="rounded-full border border-night-border px-4 py-2 font-bold text-night-muted"
      >
        戻る
      </button>

      <ExerciseHistoryTable
        selectedExercise={selectedExercise}
        history={exerciseHistory}
      />

      {/* 下部固定の記録ボタン（下部ナビの上に置き、重ならないよう余白を確保） */}
      {!showTimerView && (
        <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 px-4">
          <div className="mx-auto max-w-md">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="w-full rounded-2xl bg-accent py-4 text-white shadow-lg transition disabled:opacity-50"
            >
              <span className="block text-lg font-extrabold">
                {isSubmitting
                  ? '記録中...'
                  : isMain
                    ? '記録してタイマー開始'
                    : '記録する'}
              </span>
              <span className="block text-xs opacity-90">{recordSubLabel}</span>
            </button>
          </div>
        </div>
      )}
    </main>
  )
}
