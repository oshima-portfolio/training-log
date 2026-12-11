'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useWeightData } from './hooks/useWeightData'
import MonthlyAverageTable from './components/MonthlyAverageTable'
import WeightHistoryTable from './components/WeightHistoryTable'
import { getTodayJST } from '@/utils/date'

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
  const router = useRouter()
  // 日付をyyyy-mm-ddに変換する処理
  const today = getTodayJST()

  // フォーム体重入力値
  const [weight, setWeight] = useState('')

  // 体重データ（履歴、月次平均、前回体重）
  const { history, monthlyAverages, lastWeight, refetch } = useWeightData(today)

  // 入力欄に表示する体重（未入力なら前回体重を初期表示）
  const displayWeight = weight || (lastWeight?.toFixed(1) ?? '')

  /**
   * ±0.1kgステッパー
   * 表示中の体重を基準に0.1kg単位で増減します（30.0〜150.0kgの範囲内）
   */
  const stepWeight = (delta: number) => {
    const current = Number(displayWeight)
    if (Number.isNaN(current)) return
    const next = Math.min(150, Math.max(30, Math.round((current + delta) * 10) / 10))
    setWeight(next.toFixed(1))
  }

  /**
   * 体重登録ハンドラ
   * 既に今日の記録がある場合は更新、ない場合は新規登録します
   */
  const handleSubmit = async () => {
    const finalWeight = displayWeight
    if (!finalWeight) {
      alert('体重を入力してください')
      return
    }

    // 入力値のバリデーション（30.0〜150.0kg）
    const weightValue = Number(finalWeight)
    if (Number.isNaN(weightValue) || weightValue < 30 || weightValue > 150) {
      alert('体重は30.0〜150.0kgの範囲で入力してください')
      return
    }

    // 今日の記録が既に存在するかチェック
    const { data: existing } = await supabase
      .from('weights')
      .select('id')
      .eq('date', today)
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
        .insert([{ date: today, weight: weightValue }])
      // supabase連携が正しくできていればNULLが入る
        error = insertError
    }

    // supabase連携が正しくできていればNULLが入る
    if (error) {
      alert('登録失敗: ' + error.message)
    } else {
      alert('✅ 体重を記録しました！')
      setWeight('')
      // 全画面リロードせず、データだけ再取得して画面に反映
      await refetch()
    }
  }

  return (
    <main className="max-w-md mx-auto p-6 space-y-6 bg-white rounded shadow">
      <h1 className="text-xl font-bold">⚖️ 体重記録</h1>
      {/* 今日の日付をyyyy-mm-dd形式で表示 */}
      <p className="text-gray-600">📅 日付: {today}</p>

      {/* 体重入力フォーム */}
      <div className="flex flex-col space-y-2">
        <label htmlFor="weight" className="font-medium">
          体重 (kg)
        </label>
        {/* 体重入力（数値入力＋±0.1ステッパー） */}
        <div className="flex items-stretch space-x-2">
          <button
            type="button"
            onClick={() => stepWeight(-0.1)}
            aria-label="0.1kg減らす"
            className="border px-4 rounded text-lg hover:bg-gray-100 transition"
          >
            −
          </button>
          <input
            id="weight"
            type="number"
            inputMode="decimal"
            step="0.1"
            min="30"
            max="150"
            // ユーザーが入力した体重であればそれを表示
            // 入力していなければ前回の体重を表示
            value={displayWeight}
            onChange={e => setWeight(e.target.value)}
            placeholder="例: 58.5"
            className="border p-2 rounded flex-1 text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="button"
            onClick={() => stepWeight(0.1)}
            aria-label="0.1kg増やす"
            className="border px-4 rounded text-lg hover:bg-gray-100 transition"
          >
            ＋
          </button>
        </div>

        <button
          onClick={handleSubmit}
          className="bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition"
        >
          記録する
        </button>
      </div>

      {/* 戻るボタン */}
      <button
        onClick={() => router.back()}
        className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
      >
        戻る
      </button>

      {/* 月別平均体重 */}
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">📅 月別平均体重</h2>
        <MonthlyAverageTable data={monthlyAverages} />
      </section>

      {/* 直近1ヶ月の記録 */}
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">📊 直近1か月の記録</h2>
        <WeightHistoryTable data={history} />
      </section>
    </main>
  )
}
