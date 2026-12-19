'use client'
import { useState } from 'react'
import { BackButton } from '@/components/BackButton'
import { supabase } from '@/lib/supabase'
import { useWeightData } from './hooks/useWeightData'
import MonthlyAverageTable from './components/MonthlyAverageTable'
import WeightHistoryTable from './components/WeightHistoryTable'
import { getTodayJST } from '@/utils/date'
import { BODY_WEIGHT_OPTIONS } from '@/utils/options'
import { useToast } from '@/components/Toast'
import { GuestNotice, useGuestGuard, useIsGuest } from '@/components/AuthGuard'
import { PageSkeleton } from '@/components/Skeleton'

/**
 * 体重記録ページ
 * 
 * 体重の記録と履歴確認を行うページです。
 * 以下の機能を提供します：
 * - 体重の入力・保存（同日の場合は更新）
 * - 直近1ヶ月の記録と前週比・先月比の表示
 * - 月別平均体重の表示
 * - 前回体重の自動セット（デフォルト値）
 */
export default function WeightForm() {
  // 画面の移動用の処理
  const { showToast } = useToast()
  const isGuest = useIsGuest()
  const blockGuest = useGuestGuard()
  // 日付をyyyy-mm-ddに変換する処理
  const today = getTodayJST()

  // 記録日（デフォルトは今日。付け忘れの後入れ用に変更可能）
  const [recordDate, setRecordDate] = useState(today)

  // フォーム体重入力値
  const [weight, setWeight] = useState('')

  // 体重データ（履歴、月次平均、前回体重）
  const { history, monthlyAverages, lastWeight, isLoading, refetch } = useWeightData(today)
  // 送信中フラグ（二重登録防止。候補6）
  const [isSubmitting, setIsSubmitting] = useState(false)

  // 入力欄に表示する体重（未入力なら前回体重を初期表示）
  const displayWeight = weight || (lastWeight?.toFixed(1) ?? '')

  // 最新値カード用: 目標60kgまでの距離（数字だけ。進捗ゲージは付けない）
  const goalDistance = lastWeight === null ? null : 60 - lastWeight

  /**
   * 体重登録ハンドラ
   * 既に今日の記録がある場合は更新、ない場合は新規登録します
   */
  const handleSubmit = async () => {
    if (isSubmitting) return
    // ゲストは閲覧専用（入力・表示は本人と同じで、送信だけ止める）
    if (blockGuest()) return
    // 日付が未入力・未来日の場合は強制終了（max属性でも制限しているが念のため）
    if (!recordDate || recordDate > today) {
      showToast('⚠️ 日付は今日以前の日付を選んでください。', 'error')
      return
    }

    const finalWeight = displayWeight
    if (!finalWeight) {
      showToast('体重を入力してください', 'error')
      return
    }

    // 入力値のバリデーション（30.0〜150.0kg）
    const weightValue = Number(finalWeight)
    if (Number.isNaN(weightValue) || weightValue < 30 || weightValue > 150) {
      showToast('体重は30.0〜150.0kgの範囲で入力してください', 'error')
      return
    }

    setIsSubmitting(true)
    try {
    // 記録日の記録が既に存在するかチェック
    const { data: existing } = await supabase
      .from('weights')
      .select('id')
      .eq('date', recordDate)
      .limit(1)
      .single()

    // 今日の体重データがある場合は更新、無い場合は新規データを挿入
    let error
    if (existing) {
      // 既存データを更新
      const { error: updateError } = await supabase
        .from('weights')
        .update({ weight: weightValue })
        .eq('id', existing.id)
      // supabase連携が正しくできていればNULLが入る
      error = updateError
    } else {
      // 新規データを挿入
      const { error: insertError } = await supabase
        .from('weights')
        .insert([{ date: recordDate, weight: weightValue }])
      // supabase連携が正しくできていればNULLが入る
        error = insertError
    }

    // supabase連携が正しくできていればNULLが入る
    if (error) {
      showToast('登録失敗: ' + error.message, 'error')
    } else {
      showToast('✅ 体重を記録しました！', 'success')
      setWeight('')
      // 全画面リロードせず、データだけ再取得して画面に反映
      await refetch()
    }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) return <PageSkeleton />

  return (
    <main className="mx-auto w-full max-w-md space-y-6 p-6">
      <BackButton />
      <h1 className="text-2xl font-bold">体重</h1>
      {isGuest && <GuestNotice />}

      {/* 最新値カード（UI刷新第2弾）: 最新値を大きく、目標までの距離は数字だけ。
          進捗ゲージはヨタロウ決定（2026-12-19）で付けない */}
      {lastWeight !== null && goalDistance !== null && (
        <section className="rounded-2xl border border-night-border bg-night-surface p-5">
          <p className="text-sm text-night-muted">最新</p>
          <p className="mt-1 text-5xl font-bold tabular-nums">
            {lastWeight.toFixed(1)}
            <span className="ml-1 text-lg font-medium text-night-muted">kg</span>
          </p>
          <p className="mt-2 text-sm text-night-muted">
            目標60kgまで{' '}
            <span className="font-semibold text-amber-gym">
              {goalDistance > 0
                ? `あと${goalDistance.toFixed(1)}kg`
                : goalDistance < 0
                  ? `${Math.abs(goalDistance).toFixed(1)}kg上回る`
                  : '到達'}
            </span>
          </p>
        </section>
      )}

      {/* 入力カード: 前回値を初期表示した0.1kg刻みプルダウンのまま。
          ステッパーにするとタップ数が増えるため（ヨタロウ指摘 2026-12-20） */}
      <section className="space-y-4 rounded-2xl border border-night-border bg-night-surface p-5">
        <h2 className="text-base font-semibold">今日の体重を記録</h2>
        <div className="flex items-center gap-3">
          <label htmlFor="recordDate" className="shrink-0 text-sm text-night-muted">日付</label>
          <input
            id="recordDate"
            type="date"
            value={recordDate}
            max={today}
            onChange={e => setRecordDate(e.target.value)}
            className="w-full rounded-xl border border-night-border bg-night-raised p-2 focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="weight" className="text-sm text-night-muted">
            体重 (kg)
          </label>
          <select
            id="weight"
            value={displayWeight}
            onChange={e => setWeight(e.target.value)}
            className="w-full rounded-xl border border-night-border bg-night-raised p-3 text-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-accent"
          >
            <option value="" disabled>
              選択してください
            </option>
            {BODY_WEIGHT_OPTIONS.map(option => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="w-full rounded-xl bg-accent py-3 font-semibold text-white transition hover:bg-accent-strong disabled:opacity-50"
        >
          {isSubmitting ? '記録中…' : '記録する'}
        </button>
      </section>

      {/* 月別平均体重 */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">月平均</h2>
        <MonthlyAverageTable data={monthlyAverages} />
      </section>

      {/* 直近1ヶ月の記録 */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">直近1か月の記録</h2>
        <WeightHistoryTable data={history} />
      </section>
    </main>
  )
}
