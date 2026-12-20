import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import HistoryFilter from './HistoryFilter'

/**
 * 候補7（アクセシビリティ底上げ）の回帰テスト。
 * ラベルと入力欄が htmlFor / id で関連付いていることを、
 * ラベル名で入力欄を引けることで固定する。
 */
describe('HistoryFilter のラベル関連付け', () => {
  it('種目・ステータス・開始日・終了日をラベル名で引けること', () => {
    render(
      <HistoryFilter
        filterExercise=""
        onExerciseChange={vi.fn()}
        filterStatus=""
        onStatusChange={vi.fn()}
        filterStartDate=""
        onStartDateChange={vi.fn()}
        filterEndDate=""
        onEndDateChange={vi.fn()}
        exercises={[]}
        statuses={[]}
        onFilter={vi.fn()}
      />
    )
    expect(screen.getByLabelText('種目')).toBeInTheDocument()
    expect(screen.getByLabelText('ステータス')).toBeInTheDocument()
    expect(screen.getByLabelText('開始日')).toBeInTheDocument()
    expect(screen.getByLabelText('終了日')).toBeInTheDocument()
  })
})
