/**
 * 読み込み中表示（スケルトン）
 * データ取得中や画面遷移中に、実画面のレイアウトに近い灰色の
 * プレースホルダーを表示して体感待ち時間を減らします。
 * 操作は増やさず、表示のみのコンポーネントです。
 */
export function PageSkeleton({ label = '読み込み中' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      aria-busy="true"
      className="mx-auto min-h-screen w-full max-w-4xl space-y-6 bg-night p-6"
    >
      <span className="sr-only">{label}...</span>
      <div aria-hidden="true" className="space-y-6 animate-pulse">
        <div className="flex items-center justify-between">
          <div className="h-8 w-48 rounded bg-night-raised" />
          <div className="h-9 w-24 rounded-lg bg-night-raised" />
        </div>
        <div className="space-y-3 rounded-xl border border-night-border bg-night-surface p-4">
          <div className="h-5 w-1/3 rounded bg-night-raised" />
          <div className="h-4 w-full rounded bg-night-raised" />
          <div className="h-4 w-5/6 rounded bg-night-raised" />
          <div className="h-4 w-2/3 rounded bg-night-raised" />
        </div>
        <div className="space-y-3 rounded-xl border border-night-border bg-night-surface p-4">
          <div className="h-5 w-1/4 rounded bg-night-raised" />
          <div className="h-4 w-full rounded bg-night-raised" />
          <div className="h-4 w-4/5 rounded bg-night-raised" />
        </div>
      </div>
    </div>
  )
}
