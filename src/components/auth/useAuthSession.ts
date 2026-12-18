'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/components/Toast'

/**
 * セッション状態の取得とログアウト操作
 *
 * 何をしているか:
 * - Supabaseのセッションを購読し、現在の状態を返す
 *   （undefined = 確認中、null = 未ログイン）
 * - ログアウト操作（この端末のセッション破棄＋ログイン画面へ）を返す
 *
 * なぜ分けるか:
 * Supabaseとのやり取りをAuthGuardの描画・リダイレクト判定から
 * 切り離し、それぞれ単体で読めるようにするため。
 * セッションは supabase-js が localStorage に保持し自動更新されるため、
 * 端末ごとに初回ログインすれば以降の操作は増えない。
 */
export function useAuthSession() {
  const router = useRouter()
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

  return { session, isLoggingOut, logout }
}
