import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { ToastProvider, useToast } from './Toast'

// トーストの案Aダークトーン化（2026-12-20）の回帰テスト。
// 成功はアンバー、失敗はオレンジレッドのラインとアイコンで区別し、
// 緑/赤ベタ塗りに戻らないことを固定する。

function Trigger() {
  const { showToast } = useToast()
  return (
    <>
      <button type="button" onClick={() => showToast('記録しました', 'success')}>
        成功
      </button>
      <button type="button" onClick={() => showToast('登録失敗', 'error')}>
        失敗
      </button>
    </>
  )
}

describe('Toast（案Aダークトーン）', () => {
  it('成功はダークカード＋アンバーのラインと✓で表示されること', () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>
    )

    fireEvent.click(screen.getByRole('button', { name: '成功' }))

    const toast = screen.getByRole('status')
    expect(toast).toHaveTextContent('記録しました')
    expect(toast).toHaveTextContent('✓')
    expect(toast.className).toContain('bg-night-raised')
    expect(toast.className).not.toContain('bg-green-600')
    expect(toast.style.borderLeftColor).toBe('var(--amber)')
  })

  it('失敗はダークカード＋オレンジレッドのラインと!で表示されること', () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>
    )

    fireEvent.click(screen.getByRole('button', { name: '失敗' }))

    const toast = screen.getByRole('alert')
    expect(toast).toHaveTextContent('登録失敗')
    expect(toast).toHaveTextContent('!')
    expect(toast.className).toContain('bg-night-raised')
    expect(toast.className).not.toContain('bg-red-600')
    expect(toast.style.borderLeftColor).toBe('var(--accent)')
  })
})
