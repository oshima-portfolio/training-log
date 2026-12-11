'use client'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/components/Toast'

/**
 * セッションガード
 * 未ログイン時はログイン画面へ、ログイン済みでログイン画面にいる場合は
 * トップへリダイレクトします。セッションは supabase-js が
 * localStorage に保持し、自動更新されるため、端末ごとに初回ログイン
 * すれば以降の操作は増えません。
 */
export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { showToast } = useToast()
  // undefined = 確認中、null = 未ログイン
  const [session, setSession] = useState<Session | null | undefined>(undefined)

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
    if (!session && pathname !== '/login') {
      router.replace('/login')
    } else if (session && pathname === '/login') {
      router.replace('/')
    }
  }, [session, pathname, router])

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) {
      showToast('ログアウトに失敗しました', 'error')
      return
    }
    showToast('ログアウトしました')
    router.replace('/login')
  }

  // セッション確認中、またはリダイレクト待ちの間は画面を出さない
  if (session === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-gray-500">読み込み中...</p>
      </div>
    )
  }
  if (!session && pathname !== '/login') {
    return null
  }

  return (
    <>
      {session && pathname !== '/login' && (
        <button
          type="button"
          onClick={handleLogout}
          className="fixed right-4 top-4 z-50 rounded border bg-white px-3 py-1 text-sm text-gray-600 shadow hover:bg-gray-50 transition"
        >
          ログアウト
        </button>
      )}
      {children}
    </>
  )
}
