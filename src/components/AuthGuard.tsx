'use client'
import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { isGuestUser } from '@/lib/passwordReset'
import {
  resolveAuthRedirect,
  shouldHideContent,
  shouldShowLogoutButton,
} from '@/lib/authRouting'
import { PageSkeleton } from '@/components/Skeleton'
import { AuthContext } from '@/components/auth/authContext'
import { LogoutButton } from '@/components/auth/AuthChrome'
import { useAuthSession } from '@/components/auth/useAuthSession'

/**
 * セッションガード（組み立て役）
 *
 * 何をしているか:
 * - セッション状態（useAuthSession）と現在のパスから、
 *   リダイレクト・スケルトン表示・通常表示を切り替える
 * - 確定した認証状態をAuthContextで全画面へ配る
 *
 * 責務の分割:
 * - 遷移ルールの判定 … src/lib/authRouting.ts（純粋関数）
 * - セッション取得・ログアウト … src/components/auth/useAuthSession.ts
 * - 状態の共有と参照用フック … src/components/auth/authContext.tsx
 * - ログアウトボタン等の表示 … src/components/auth/AuthChrome.tsx
 *
 * 既存の import 先を変えずに済むよう、参照用フックと案内表示は
 * ここから再exportする。
 */
export { useIsGuest, useGuestGuard } from '@/components/auth/authContext'
export { GuestNotice } from '@/components/auth/AuthChrome'

export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { session, isLoggingOut, logout } = useAuthSession()

  useEffect(() => {
    const redirectTo = resolveAuthRedirect(session, pathname)
    if (redirectTo) {
      router.replace(redirectTo)
    }
  }, [session, pathname, router])

  // セッション確認中はスケルトン、リダイレクト待ちの間は画面を出さない
  if (session === undefined) {
    return <PageSkeleton />
  }
  if (shouldHideContent(session, pathname)) {
    return null
  }

  const isGuest = isGuestUser(session?.user.app_metadata)

  return (
    <AuthContext.Provider value={{ isGuest, isLoggingOut, logout }}>
      {shouldShowLogoutButton(session, pathname) && <LogoutButton />}
      {children}
    </AuthContext.Provider>
  )
}
