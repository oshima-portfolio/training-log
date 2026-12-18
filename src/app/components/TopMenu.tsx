import Link from 'next/link'

/**
 * トップ画面のメインナビゲーションの表示部品。
 *
 * なぜ分離するか: page.tsx を画面全体の組み立てだけにし、メニューの
 * 項目・並び順・色の変更をこのファイルだけで読めるようにする。
 * 何をしているか: MENU_ITEMS の並び順どおりにリンクボタンを並べるだけ。
 * データ取得は持たない。
 */

// トップ画面のメニュー項目（表示順）。hoverClassNameはホバー時の背景色で、
// 短時間用だけ青、管理系（マスタ・実験用）は濃い赤、それ以外は薄い赤。
const MENU_ITEMS: { href: string; label: string; hoverClassName: string }[] = [
  { href: '/workout', label: '💪 筋トレ記録', hoverClassName: 'hover:bg-red-50' },
  { href: '/dropset', label: '🔥 短時間用筋トレ記録', hoverClassName: 'hover:bg-blue-50' },
  { href: '/weight', label: '⚖️ 体重記録', hoverClassName: 'hover:bg-red-50' },
  { href: '/chart', label: '📊 グラフ表示', hoverClassName: 'hover:bg-red-50' },
  { href: '/history', label: '📝 履歴表示', hoverClassName: 'hover:bg-red-50' },
  { href: '/chat', label: '🤖 AIコーチング', hoverClassName: 'hover:bg-red-50' },
  { href: '/csv', label: '🗂️ CSV出力', hoverClassName: 'hover:bg-red-50' },
  { href: '/master', label: '🛠️ マスタ管理', hoverClassName: 'hover:bg-red-100' },
  { href: '/develop', label: '🧪 実験用ページ', hoverClassName: 'hover:bg-red-100' },
]

export function TopMenu() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 w-full max-w-3xl">
      {/* 各リンクボタン（MENU_ITEMSの並び順どおりに表示する） */}
      {MENU_ITEMS.map(item => (
        <Link
          key={item.href}
          href={item.href}
          className={`bg-white border rounded-lg shadow hover:shadow-md p-4 text-center ${item.hoverClassName} transition`}
        >
          {item.label}
        </Link>
      ))}
    </div>
  )
}
