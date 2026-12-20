import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import HistoryEditModal from './HistoryEditModal'

/**
 * 候補7（アクセシビリティ底上げ）の回帰テスト。
 * 編集モーダルの全入力欄がラベルと関連付いていることを固定する。
 */
describe('HistoryEditModal のラベル関連付け', () => {
  it('全入力欄をラベル名で引けること', () => {
    render(
      <HistoryEditModal
        isOpen
        form={{}}
        exercises={[]}
        statuses={[]}
        onFormChange={vi.fn()}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />
    )
    for (const label of [
      '日付',
      '時刻（空欄で時刻なし）',
      '種目',
      '重量 (kg)',
      '回数',
      'セット数',
      'ステータス',
      '備考',
    ]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument()
    }
    // モーダル自体もタイトルで引ける（dialog ロール）
    expect(screen.getByRole('dialog', { name: '記録を編集' })).toBeInTheDocument()
  })
})
