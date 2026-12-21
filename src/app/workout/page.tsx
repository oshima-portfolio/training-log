'use client'
import { useRef, useState } from 'react'
import { useWorkoutForm } from './hooks/useWorkoutForm'
import WorkoutFormInputs from './components/WorkoutFormInputs'
import ExerciseHistoryTable from './components/ExerciseHistoryTable'
import { validateWorkoutForm, submitWorkoutData } from './utils/workoutHelpers'
import { useToast } from '@/components/Toast'
import { GuestNotice, useGuestGuard, useIsGuest } from '@/components/AuthGuard'
import { PageSkeleton } from '@/components/Skeleton'
import { BackButton } from '@/components/BackButton'

/**
 * ワークアウト記録ページ（UI刷新 案A 第3段階）
 *
 * 何をしているか:
 * - 重量・回数は大きな±ステッパーで調整する（WorkoutFormInputs）
 * - 記録ボタンは下部ナビの上に固定した大きな1ボタン「記録する」
 * - 記録後はそのまま入力画面で次のセット入力に移る（セット番号は自動で進む）
 * - インターバルタイマーは2026-12-19にヨタロウの決定で削除した
 *
 * 前回重量・前回1セット目の回数の自動設定（上書き仕様）・セット番号・
 * 種目順序の自動設定、ゲストのCUD遮断は既存仕組みのまま。
 */
export default function WorkoutForm() {
  const { showToast } = useToast()
  const isGuest = useIsGuest()
  const blockGuest = useGuestGuard()

  // 送信中フラグ（二重登録防止）
  const [isSubmitting, setIsSubmitting] = useState(false)

  // 冪等キー（次期候補3）。通信失敗で同じ入力のまま再試行する間は
  // 同じキーを使い回し、サーバー側のユニーク制約で二重登録を防ぐ。
  // 入力が変わったら新しいキー、成功したら破棄して次セットは新規キー
  const pendingRequestRef = useRef<{ key: string; fingerprint: string } | null>(null)

  const {
    today,
    isLoading,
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


  const isMain = status === 'メイン'

  /**
   * フォーム送信ハンドラ
   * バリデーション → データ保存 →（メインのみ）セット番号を進める
   * 重量・回数は次のセットでもそのまま使えるよう残す
   * （2026-12-20 ヨタロウ決定。種目・ステータス切替時の初期表示は従来どおり）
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

    // 入力内容の指紋。記録時刻は含めない（再試行で時刻が変わっても
    // 同じ送信として扱うため）
    const fingerprint = JSON.stringify([
      recordDate, exercise, status, weight, reps, note, setNumber, exerciseOrder,
    ])
    if (pendingRequestRef.current?.fingerprint !== fingerprint) {
      pendingRequestRef.current = { key: crypto.randomUUID(), fingerprint }
    }
    const clientRequestId = pendingRequestRef.current.key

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
        exerciseOrder,
        clientRequestId
      )

      if (!result.success) {
        // 失敗時はキーを保持し、同じ入力での再試行に使い回す
        showToast('登録失敗: ' + result.error, 'error')
        return
      }

      // 成功（既に記録済みの duplicate 含む）したらキーを破棄し、
      // 次のセットは新しいキーで送る
      pendingRequestRef.current = null
      showToast(result.duplicate ? '✅ 記録済みです' : '✅ 記録しました！', 'success')
      refreshHistory()

      // 重量・回数はそのまま残し、2セット目以降は必要な分だけ直して記録できる

      // メインセットの場合、セット番号を増やしてそのまま次のセット入力へ
      if (isMain) {
        setSetNumber(prev => String(Number(prev) + 1))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const recordSubLabel = exercise
    ? `${isMain && setNumber ? `セット${setNumber} ・ ` : ''}${exercise}${weight ? ` ${weight}kg` : ''}${reps ? ` × ${reps}回` : ''}`
    : '種目を選んでください'

  if (isLoading) return <PageSkeleton />

  return (
    <main className="mx-auto max-w-md space-y-5 p-4 pb-44">
      <BackButton />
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

      <ExerciseHistoryTable
        selectedExercise={selectedExercise}
        history={exerciseHistory}
      />

      {/* 下部固定の記録ボタン（下部ナビの上に置き、重ならないよう余白を確保） */}
      <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 px-4">
        <div className="mx-auto max-w-md">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full rounded-2xl bg-accent py-4 text-white shadow-lg transition disabled:opacity-50"
          >
            <span className="block text-lg font-extrabold">
              {isSubmitting ? '記録中...' : '記録する'}
            </span>
            <span className="block text-xs opacity-90">{recordSubLabel}</span>
          </button>
        </div>
      </div>
    </main>
  )
}
