import { BackButton } from '@/components/BackButton'

/**
 * 存在しないURLへのアクセス時の受け皿（候補6）。
 * トップへの導線だけをシンプルに出す。
 */
export default function NotFound() {
  return (
    <main className="min-h-screen bg-night text-foreground p-6 space-y-6">
      <h1 className="text-2xl font-bold">ページが見つかりません</h1>
      <p className="text-night-muted">URLが変わったか、削除されたページの可能性があります。</p>
      <BackButton />
    </main>
  )
}
