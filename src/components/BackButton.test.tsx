import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import '@testing-library/jest-dom'
import { BackButton } from './BackButton'

/**
 * 共通戻るボタン（候補11／UI刷新第2弾 案A）の回帰テスト。
 * シェブロンの丸ボタン（40px）と戻り先（トップ固定）、
 * aria-label「戻る」を全画面共通の仕様として固定する。
 */
describe('BackButton', () => {
  it('aria-label「戻る」でトップへリンクする', () => {
    render(<BackButton />)
    expect(screen.getByRole('link', { name: '戻る' })).toHaveAttribute('href', '/')
  })

  it('40pxの丸ボタンで、文字はシェブロンだけ', () => {
    render(<BackButton />)
    const link = screen.getByRole('link', { name: '戻る' })
    expect(link).toHaveClass('h-10', 'w-10', 'rounded-full', 'shrink-0')
    expect(link.textContent).toBe('‹')
  })

  it('配置用の className を追加できる', () => {
    render(<BackButton className="mt-2" />)
    expect(screen.getByRole('link', { name: '戻る' })).toHaveClass('mt-2')
  })
})
