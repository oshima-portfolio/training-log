'use client'
import { useContext } from 'react'
import { AuthContext } from '@/components/auth/authContext'

/**
 * 認証まわりの共通表示部品
 *
 * 何をしているか:
 * - 全画面共通のログアウトボタンと、ゲスト向け閲覧専用案内を描画する
 *
 * なぜ分けるか:
 * 表示だけの部品を、セッション判定やリダイレクトのロジックから
 * 切り離して読みやすくするため。見た目と文言は従来どおり。
 */

/**
 * ログアウトボタン。全画面共通で右上に小さく控えめに固定表示する。
 * 各画面ヘッダーの右上要素（「戻る」等）と重ならないよう、
 * 余白部分に収まる小さなテキスト表示にしている。
 */
export function LogoutButton() {
  const { isLoggingOut, logout } = useContext(AuthContext)
  return (
    <button
      type="button"
      onClick={logout}
      disabled={isLoggingOut}
      className="fixed top-1 right-3 z-50 text-[11px] leading-none text-night-muted hover:text-foreground transition disabled:opacity-50"
    >
      ログアウト
    </button>
  )
}

/** ゲストログイン中に表示する閲覧専用の案内 */
export function GuestNotice() {
  return (
    <p className="text-sm text-night-muted bg-night-raised rounded px-3 py-2">
      👀 ゲスト（閲覧専用）です。画面や記録は確認できますが、追加・編集・削除はできません。
    </p>
  )
}
