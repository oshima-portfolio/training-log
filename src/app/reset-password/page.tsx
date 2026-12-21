'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { isGuestUser } from '@/lib/passwordReset'
import { useToast } from '@/components/Toast'
import { PageSkeleton } from '@/components/Skeleton'

/**
 * 新パスワード設定ページ
 *
 * 何をしているか:
 * パスワードリセットメールのリンクから来たユーザーが、新しいパスワードを
 * 設定する画面。リンクを開くと supabase-js がURL内のトークンから
 * セッションを作るので、そのセッションで updateUser を呼ぶ。
 *
 * ゲストセッションでは設定できない:
 * ゲストは公開ログイン用の読み取り専用アカウントのため、パスワードを
 * 変えられると「ゲストで見る」が壊れる。表示の時点で止め、送信時にも
 * セッションを取り直して再確認する。
 */
export default function ResetPasswordPage() {
  const router = useRouter()
  const { showToast } = useToast()
  // undefined = セッション確認中、null = セッションなし（リンク期限切れ等）
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    if (password.length < 8) {
      showToast('パスワードは8文字以上で入力してください', 'error')
      return
    }
    if (password !== passwordConfirm) {
      showToast('パスワードが一致しません', 'error')
      return
    }
    setIsSubmitting(true)
    try {
      // 送信直前にセッションを取り直し、ゲストでないことを再確認する
      const { data } = await supabase.auth.getSession()
      if (!data.session) {
        showToast('リンクの有効期限が切れています。もう一度リセットメールを送信してください', 'error')
        return
      }
      if (isGuestUser(data.session.user.app_metadata)) {
        showToast('👀 ゲストは閲覧専用です', 'error')
        return
      }
      const { error } = await supabase.auth.updateUser({ password })
      if (error) {
        showToast('パスワードの変更に失敗しました。時間をおいて再度お試しください', 'error')
        return
      }
      showToast('パスワードを変更しました')
      router.replace('/')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (session === undefined) {
    return <PageSkeleton />
  }

  const isGuest = session ? isGuestUser(session.user.app_metadata) : false

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-night p-6 space-y-8">
      <h1 className="text-2xl font-bold text-foreground">🏋️ トレーニング記録</h1>

      {!session ? (
        <div className="w-full max-w-sm space-y-4 rounded-lg border border-night-border bg-night-surface p-6 shadow">
          <p className="text-sm text-night-muted">
            リンクの有効期限が切れているか、無効なリンクです。
            ログイン画面からもう一度パスワード再設定用のメールを送信してください。
          </p>
          <Link
            href="/login"
            className="block w-full rounded bg-accent px-4 py-2 text-center font-bold text-white shadow hover:bg-accent-strong transition"
          >
            ログイン画面へ
          </Link>
        </div>
      ) : isGuest ? (
        <div className="w-full max-w-sm space-y-4 rounded-lg border border-night-border bg-night-surface p-6 shadow">
          <p className="text-sm text-night-muted">
            👀 ゲストは閲覧専用です。パスワードの変更はできません。
          </p>
          <Link
            href="/"
            className="block w-full rounded bg-accent px-4 py-2 text-center font-bold text-white shadow hover:bg-accent-strong transition"
          >
            トップへ
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-sm space-y-4 rounded-lg border border-night-border bg-night-surface p-6 shadow"
        >
          <p className="text-sm text-night-muted">新しいパスワードを設定してください。</p>
          <div className="space-y-1">
            <label htmlFor="new-password" className="block text-sm text-night-muted">
              新しいパスワード（8文字以上）
            </label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded border border-night-border px-3 py-2"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="new-password-confirm" className="block text-sm text-night-muted">
              新しいパスワード（確認）
            </label>
            <input
              id="new-password-confirm"
              type="password"
              autoComplete="new-password"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              className="w-full rounded border border-night-border px-3 py-2"
            />
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded bg-accent px-4 py-2 font-bold text-white shadow hover:bg-accent-strong disabled:opacity-50 transition"
          >
            {isSubmitting ? '変更中...' : 'パスワードを変更する'}
          </button>
        </form>
      )}
    </main>
  )
}
