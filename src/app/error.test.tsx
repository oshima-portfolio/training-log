import { render, screen, fireEvent } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom'
import ErrorPage from './error'
import NotFound from './not-found'

/**
 * 候補6：例外・404の受け皿の回帰テスト。
 * 内部詳細を出さず、再試行とトップへの導線があることを固定する。
 */
describe('ErrorPage / NotFound', () => {
  it('エラー画面は内部詳細を出さず、再試行と戻る導線を出す', () => {
    const reset = vi.fn()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<ErrorPage error={new Error('secret detail')} reset={reset} />)
    expect(screen.getByText('エラーが発生しました')).toBeInTheDocument()
    expect(screen.queryByText(/secret detail/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'もう一度試す' }))
    expect(reset).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('link', { name: '← 戻る' })).toHaveAttribute('href', '/')
  })

  it('404画面はトップへの導線を出す', () => {
    render(<NotFound />)
    expect(screen.getByText('ページが見つかりません')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '← 戻る' })).toHaveAttribute('href', '/')
  })
})
