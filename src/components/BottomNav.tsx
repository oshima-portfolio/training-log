'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

/**
 * 下部ナビ（UI刷新 案A 第1段階）。
 *
 * 何をしているか:
 * - 主要4画面（ホーム／記録／グラフ／履歴）へ1タップで移動できる固定ナビを表示する
 * - 現在の画面をアクセント色で示す（aria-current も付ける）
 * - ログイン・パスワードリセット画面では表示しない（認証前の画面にナビを出さない）
 *
 * UX原則「押す回数は減るほどいい」のための部品。
 * その他の画面（体重・マスタ・ドロップセット・CSV・チャット）は
 * トップメニューから辿る（第2段階でメニュー整理予定）。
 */
const NAV_ITEMS = [
  { href: '/', label: 'ホーム', icon: '🏠' },
  { href: '/workout', label: '記録', icon: '🏋️' },
  { href: '/chart', label: 'グラフ', icon: '📈' },
  { href: '/history', label: '履歴', icon: '🗓️' },
] as const

const HIDDEN_PATHS = ['/login', '/reset-password']

export function BottomNav() {
  const pathname = usePathname()

  if (HIDDEN_PATHS.includes(pathname)) {
    return null
  }

  return (
    <nav
      aria-label="主要画面"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-night-border bg-night-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto flex max-w-md">
        {NAV_ITEMS.map((item) => {
          const isCurrent =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href)
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={isCurrent ? 'page' : undefined}
                className={`flex flex-col items-center gap-0.5 py-2 text-xs font-bold ${
                  isCurrent ? 'text-accent-strong' : 'text-night-muted'
                }`}
              >
                <span aria-hidden="true" className="text-lg leading-none">
                  {item.icon}
                </span>
                {item.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
