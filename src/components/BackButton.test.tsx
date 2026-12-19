import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import '@testing-library/jest-dom'
import { BackButton } from './BackButton'

/**
 * 共通戻るボタン（候補11）の回帰テスト。
 * 文言「← 戻る」と戻り先（トップ固定）を全画面共通の仕様として固定する。
 */
describe('BackButton', () => {
  it('「← 戻る」を表示し、トップへリンクする', () => {
    render(<BackButton />)
    expect(screen.getByRole('link', { name: '← 戻る' })).toHaveAttribute('href', '/')
  })

  it('タイトルが長い画面でも折り返さず1行に固定する', () => {
    render(<BackButton />)
    expect(screen.getByRole('link', { name: '← 戻る' })).toHaveClass(
      'shrink-0',
      'whitespace-nowrap',
    )
  })

  it('配置用の className を追加できる', () => {
    render(<BackButton className="mt-2" />)
    expect(screen.getByRole('link', { name: '← 戻る' })).toHaveClass('mt-2')
  })
})
