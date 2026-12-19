'use client'

import { useEffect } from 'react'
import { BackButton } from '@/components/BackButton'

/**
 * 予期しない例外時の受け皿（候補6）。
 * 真っ白な画面やブラウザ標準表示にせず、再試行とトップへの導線を出す。
 * エラーの内部詳細は画面に出さず、コンソールにだけ残す。
 */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="min-h-screen bg-night text-foreground p-6 space-y-6">
      <h1 className="text-2xl font-bold">エラーが発生しました</h1>
      <p className="text-night-muted">
        時間をおいて再度お試しください。直らない場合はトップに戻ってください。
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center bg-accent text-white px-4 py-2 rounded-full hover:opacity-90 transition font-medium"
        >
          もう一度試す
        </button>
        <BackButton />
      </div>
    </main>
  )
}
