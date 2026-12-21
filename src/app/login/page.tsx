'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import {
  PASSWORD_RESET_REDIRECT_TO,
  PASSWORD_RESET_SENT_MESSAGE,
  isGuestEmail,
} from '@/lib/passwordReset'
import { useToast } from '@/components/Toast'

// ゲストは読み取り専用アカウントのため、認証情報が公開されても
// 問題ない設計です（RLS有効化後に読み取りのみ許可されます）。
const guestEmail = process.env.NEXT_PUBLIC_GUEST_EMAIL
const guestPassword = process.env.NEXT_PUBLIC_GUEST_PASSWORD

export default function LoginPage() {
  const router = useRouter()
  const { showToast } = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSendingReset, setIsSendingReset] = useState(false)

  const signIn = async (signInEmail: string, signInPassword: string) => {
    if (isSubmitting) return
    setIsSubmitting(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: signInEmail,
        password: signInPassword,
      })
      if (error) {
        showToast('ログインに失敗しました。メールアドレスとパスワードを確認してください', 'error')
        return
      }
      showToast('ログインしました')
      router.replace('/')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) {
      showToast('メールアドレスとパスワードを入力してください', 'error')
      return
    }
    signIn(email, password)
  }

  /**
   * パスワード再設定用のメールを送る。
   * ゲスト用メール宛の場合は送信しない（公開ゲストログインを壊さないためと、
   * リセットメール連打の防止）。アカウントの有無やゲスト用メールかどうかを
   * 漏らさないよう、送信した場合もしない場合も同じ文言を表示する。
   */
  const handlePasswordReset = async () => {
    if (isSendingReset) return
    if (!email.trim()) {
      showToast('メールアドレスを入力してください', 'error')
      return
    }
    if (isGuestEmail(email, guestEmail)) {
      showToast(PASSWORD_RESET_SENT_MESSAGE)
      return
    }
    setIsSendingReset(true)
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: PASSWORD_RESET_REDIRECT_TO,
      })
      if (error) {
        console.error('password reset email failed', error)
      }
      showToast(PASSWORD_RESET_SENT_MESSAGE)
    } finally {
      setIsSendingReset(false)
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-night p-6 space-y-8">
      <h1 className="text-2xl font-bold text-foreground">🏋️ トレーニング記録</h1>

      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-4 rounded-lg border border-night-border bg-night-surface p-6 shadow"
      >
        <div className="space-y-1">
          <label htmlFor="email" className="block text-sm text-night-muted">
            メールアドレス
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded border border-night-border px-3 py-2"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="password" className="block text-sm text-night-muted">
            パスワード
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded border border-night-border px-3 py-2"
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded bg-accent px-4 py-2 font-bold text-white shadow hover:bg-accent-strong disabled:opacity-50 transition"
        >
          {isSubmitting ? 'ログイン中...' : 'ログイン'}
        </button>
        <button
          type="button"
          disabled={isSendingReset}
          onClick={handlePasswordReset}
          className="w-full text-center text-sm text-accent-strong hover:underline disabled:opacity-50 transition"
        >
          {isSendingReset ? '送信中...' : 'パスワードを忘れた方'}
        </button>
      </form>

      {guestEmail && guestPassword && (
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => signIn(guestEmail, guestPassword)}
          className="w-full max-w-sm rounded-lg border border-night-border bg-night-surface p-4 text-center shadow hover:shadow-md hover:bg-night-raised disabled:opacity-50 transition"
        >
          👀 ゲストで見る
        </button>
      )}
    </main>
  )
}
