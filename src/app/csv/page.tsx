'use client'
import { BackButton } from '@/components/BackButton'
import { useCSVData } from './hooks/useCSVData'
import { generateTrainingCSV, downloadCSV } from './utils/csvExport'

/**
 * CSV出力ページ（UI刷新第2弾）。
 *
 * 何をしているか: トレーニング履歴をCSV形式でダウンロードする。
 * ダウンロード前に行数と列名を見せる。出力内容・列は従来どおり
 * （date, recorded_time, body_weight, exercise, set_number, weight,
 * reps, status, note, exercise_order）。期間の絞り込みは付けない
 * （バックアップ用途のため全期間が前提で、押す回数も増やさない）。
 */
export default function CsvPage() {
  const { sets, weightsMap, isLoading, hasError } = useCSVData()

  /** CSVダウンロードハンドラ */
  const handleDownload = () => {
    const csvContent = generateTrainingCSV(sets, weightsMap)
    downloadCSV(csvContent, 'training_log')
  }

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 p-6">
      <BackButton />
      <h1 className="text-2xl font-bold">CSV出力</h1>

      <section className="space-y-4 rounded-2xl border border-night-border bg-night-surface p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold">トレーニング記録</h2>
          <p className="text-sm tabular-nums text-night-muted">
            {isLoading ? '読み込み中…' : `${sets.length}行`}
          </p>
        </div>
        <p className="break-all font-mono text-xs leading-relaxed text-night-muted">
          date, recorded_time, body_weight, exercise, set_number, weight, reps, status, note, exercise_order
        </p>
        <button
          onClick={handleDownload}
          disabled={isLoading || hasError}
          className="w-full rounded-xl bg-accent py-3 font-semibold text-white transition hover:bg-accent-strong disabled:opacity-50"
        >
          {isLoading ? '読み込み中…' : 'CSVをダウンロード'}
        </button>
        {hasError && (
          <p className="text-sm text-accent-strong">データの取得に失敗したため、ダウンロードできません。再読み込みしてください。</p>
        )}
        <p className="text-xs text-night-muted">バックアップ用。全期間分を出力します。</p>
      </section>
    </main>
  )
}
