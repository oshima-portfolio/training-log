'use client'
import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { isGuestUser } from '@/lib/passwordReset'
import { useToast } from '@/components/Toast'
import { PageSkeleton } from '@/components/Skeleton'

/**
 * セッションガード
 * 未ログイン時はログイン画面へ、ログイン済みでログイン画面にいる場合は
 * トップへリダイレクトします。セッションは supabase-js が
 * localStorage に保持し、自動更新されるため、端末ごとに初回ログイン
 * すれば以降の操作は増えません。
 */
type AuthContextValue = {
  isGuest: boolean
  isLoggingOut: boolean
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue>({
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

/**
 * ログアウトボタン。全画面共通で右上に小さく控えめに固定表示する。
 * 各画面ヘッダーの右上要素（「戻る」等）と重ならないよう、
 * 余白部分に収まる小さなテキスト表示にしている。
 */
function LogoutButton() {
  const { isLoggingOut, logout } = useContext(AuthContext)
  return (
    <button
      type="button"
      onClick={logout}
      disabled={isLoggingOut}
      className="fixed top-1 right-3 z-50 text-[11px] leading-none text-gray-400 hover:text-gray-600 transition disabled:opacity-50"
    >
      ログアウト
    </button>
  )
}

/** ゲストログイン中に表示する閲覧専用の案内 */
export function GuestNotice() {
  return (
    <p className="text-sm text-gray-500 bg-gray-100 rounded px-3 py-2">
      👀 ゲスト（閲覧専用）です。画面や記録は確認できますが、追加・編集・削除はできません。
    </p>
  )
}

/**
 * 未ログインでも表示してよい画面。
 * /reset-password はリセットメールのリンク先で、セッションが
 * 作られる前（または期限切れ）でも画面自体は表示する必要がある。
 */
const PUBLIC_PATHS = ['/login', '/reset-password']

export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { showToast } = useToast()
  // undefined = 確認中、null = 未ログイン
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
    })
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session === undefined) return
    if (!session && !PUBLIC_PATHS.includes(pathname)) {
      router.replace('/login')
    } else if (session && pathname === '/login') {
      router.replace('/')
    }
  }, [session, pathname, router])

  const logout = async () => {
    if (isLoggingOut) return
    setIsLoggingOut(true)
    try {
      // scope: 'local' でこの端末のセッションだけを破棄する。
      // 既定の global はサーバー側のセッション失効APIを呼ぶため、
      // その呼び出しが失敗するとローカルのセッションが残り、
      // ログアウトできない状態になることがある。
      const { error } = await supabase.auth.signOut({ scope: 'local' })
      if (error) {
        // 失敗しても画面上は未ログイン状態にしてログイン画面へ戻す
        console.error('signOut failed', error)
      }
      // リダイレクト判定との競合でトップへ戻されないよう、
      // 先にセッション状態を未ログインに確定させる
      setSession(null)
      showToast('ログアウトしました')
      router.replace('/login')
    } finally {
      setIsLoggingOut(false)
    }
  }

  // セッション確認中、またはリダイレクト待ちの間は画面を出さない
  if (session === undefined) {
    return <PageSkeleton />
  }
  if (!session && !PUBLIC_PATHS.includes(pathname)) {
    return null
  }

  const isGuest = isGuestUser(session?.user.app_metadata)

  return (
    <AuthContext.Provider value={{ isGuest, isLoggingOut, logout }}>
      {session && !PUBLIC_PATHS.includes(pathname) && <LogoutButton />}
      {children}
    </AuthContext.Provider>
  )
}
