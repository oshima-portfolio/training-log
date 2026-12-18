import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom'
import { BottomNav } from './BottomNav'

/**
 * 下部ナビ（UI刷新 案A 第1段階）の回帰テスト。
 * 主要4画面へのリンク、現在画面の表示、認証前画面での非表示を固定する。
 */
const mockPathname = vi.fn()
vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname(),
}))

describe('BottomNav', () => {
  it('主要4画面へのリンクを表示する', () => {
    mockPathname.mockReturnValue('/')
    render(<BottomNav />)
    expect(screen.getByRole('link', { name: /ホーム/ })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: /記録/ })).toHaveAttribute('href', '/workout')
    expect(screen.getByRole('link', { name: /グラフ/ })).toHaveAttribute('href', '/chart')
    expect(screen.getByRole('link', { name: /履歴/ })).toHaveAttribute('href', '/history')
  })

  it('現在の画面に aria-current を付ける', () => {
    mockPathname.mockReturnValue('/workout')
    render(<BottomNav />)
    expect(screen.getByRole('link', { name: /記録/ })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: /ホーム/ })).not.toHaveAttribute('aria-current')
  })

  it('ログイン画面では表示しない', () => {
    mockPathname.mockReturnValue('/login')
    const { container } = render(<BottomNav />)
    expect(container).toBeEmptyDOMElement()
  })

  it('パスワードリセット画面では表示しない', () => {
    mockPathname.mockReturnValue('/reset-password')
    const { container } = render(<BottomNav />)
    expect(container).toBeEmptyDOMElement()
  })
})
