'use client'
import { createContext, useContext } from 'react'
import { useToast } from '@/components/Toast'

/**
 * 認証状態の共有（Contextと参照用フック）
 *
 * 何をしているか:
 * - AuthGuardが確定させた認証状態（ゲストかどうか・ログアウト中か・
 *   ログアウト操作）を、全画面から参照できる形で配る
 *
 * なぜ分けるか:
 * セッション取得・リダイレクト（AuthGuard本体）と、画面側が使う
 * 参照用フックの責務を分けるため。
 */
export type AuthContextValue = {
  isGuest: boolean
  isLoggingOut: boolean
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue>({
  isGuest: false,
  isLoggingOut: false,
  logout: async () => {},
})

/** ゲスト（閲覧専用）でログイン中かどうか */
export function useIsGuest() {
  return useContext(AuthContext).isGuest
}

/**
 * ゲストの書き込み（作成・更新・削除）を止めるガード。
 * 戻り値の関数をCUD実行前に呼ぶと、ゲストの場合はトーストを出して
 * true を返すので、呼び出し側はそのまま return する。
 * 画面表示・入力は本人と同じにし、実行だけを止めるためのもの。
 * （DB側でもRLSで弾かれるが、こちらはUX目的のガード）
 */
export function useGuestGuard() {
  const isGuest = useIsGuest()
  const { showToast } = useToast()
  return () => {
    if (!isGuest) return false
    showToast('👀 ゲストは閲覧専用です', 'error')
    return true
  }
}
