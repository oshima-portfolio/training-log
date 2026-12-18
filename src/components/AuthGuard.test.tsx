import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'

/**
 * AuthGuard の回帰テスト。
 * 分割後も「未ログイン→/login」「公開画面は表示可」
 * 「ログイン時は表示＋ログアウトボタン」が変わらないことを固定する。
 */

const mockReplace = vi.fn()
let mockPathname = '/'
let mockSession: unknown = null

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
  usePathname: () => mockPathname,
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: () => Promise.resolve({ data: { session: mockSession } }),
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      }),
      signOut: () => Promise.resolve({ error: null }),
    },
  },
}))

vi.mock('@/components/Toast', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}))

import { AuthGuard, useIsGuest } from './AuthGuard'

function GuestProbe() {
  return <p>{useIsGuest() ? 'ゲスト' : '本人'}</p>
}

function renderGuard() {
  return render(
    <AuthGuard>
      <p>画面本体</p>
      <GuestProbe />
    </AuthGuard>
  )
}

beforeEach(() => {
  mockReplace.mockClear()
  mockPathname = '/'
  mockSession = null
})

describe('AuthGuard', () => {
  it('未ログインで通常画面は /login へリダイレクトし画面を出さない', async () => {
    renderGuard()
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/login'))
    expect(screen.queryByText('画面本体')).not.toBeInTheDocument()
  })

  it('未ログインでも /reset-password は表示できる', async () => {
    mockPathname = '/reset-password'
    renderGuard()
    expect(await screen.findByText('画面本体')).toBeInTheDocument()
    expect(mockReplace).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'ログアウト' })).not.toBeInTheDocument()
  })

  it('ログイン済みは画面とログアウトボタンを表示する', async () => {
    mockSession = { user: { app_metadata: {} } }
    renderGuard()
    expect(await screen.findByText('画面本体')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'ログアウト' })).toBeInTheDocument()
    expect(screen.getByText('本人')).toBeInTheDocument()
    expect(mockReplace).not.toHaveBeenCalled()
  })

  it('ゲストは本人と同じ画面を表示し、ゲスト判定が伝わる', async () => {
    mockSession = { user: { app_metadata: { role: 'guest' } } }
    renderGuard()
    expect(await screen.findByText('画面本体')).toBeInTheDocument()
    expect(screen.getByText('ゲスト')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'ログアウト' })).toBeInTheDocument()
  })

  it('ログイン済みで /login にいる場合はトップへリダイレクト', async () => {
    mockPathname = '/login'
    mockSession = { user: { app_metadata: {} } }
    renderGuard()
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'))
  })
})
