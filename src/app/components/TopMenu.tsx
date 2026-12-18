import Link from 'next/link'

/**
 * トップ画面のメインナビゲーションの表示部品（UI刷新 案A 第2段階）。
 *
 * なぜ分離するか: page.tsx を画面全体の組み立てだけにし、メニューの
 * 項目・並び順・色の変更をこのファイルだけで読めるようにする。
 * 何をしているか: 主要4件を常時表示し、残りは「その他」details に畳む。
 * 下部ナビ（ホーム／記録／グラフ／履歴）と合わせて、主要画面へは
 * 1タップで届く。データ取得は持たない。
 */

type MenuItem = { href: string; label: string }

// 主要メニュー（表示順）。毎日使う記録系を先に置く
const PRIMARY_ITEMS: MenuItem[] = [
  { href: '/workout', label: '💪 筋トレ記録' },
  { href: '/dropset', label: '🔥 短時間用筋トレ記録' },
  { href: '/weight', label: '⚖️ 体重記録' },
  { href: '/chart', label: '📊 グラフ表示' },
]

// その他メニュー（「その他」を開くと表示）
const OTHER_ITEMS: MenuItem[] = [
  { href: '/history', label: '📝 履歴表示' },
  { href: '/chat', label: '🤖 AIコーチング' },
  { href: '/csv', label: '🗂️ CSV出力' },
  { href: '/master', label: '🛠️ マスタ管理' },
  { href: '/develop', label: '🧪 実験用ページ' },
]

function MenuLink({ item }: { item: MenuItem }) {
  return (
    <Link
      href={item.href}
      className="bg-night-surface border border-night-border rounded-lg shadow hover:shadow-md hover:bg-night-raised p-4 text-center text-foreground font-semibold transition"
    >
      {item.label}
    </Link>
  )
}

export function TopMenu() {
  return (
    <div className="w-full max-w-3xl space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {PRIMARY_ITEMS.map(item => (
          <MenuLink key={item.href} item={item} />
        ))}
      </div>
      <details className="rounded-lg border border-night-border bg-night-surface">
        <summary className="cursor-pointer p-4 text-center font-semibold text-night-muted">
          その他
        </summary>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 pt-0">
          {OTHER_ITEMS.map(item => (
            <MenuLink key={item.href} item={item} />
          ))}
        </div>
      </details>
    </div>
  )
}
