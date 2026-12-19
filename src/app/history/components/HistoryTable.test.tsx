import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import HistoryTable from './HistoryTable'
import type { WorkoutSet } from '@/types/types'

// ゲスト遮断はこのテストの対象外のため、常に許可する形にモックする
vi.mock('@/components/AuthGuard', () => ({
  useGuestGuard: () => () => false,
}))

const baseSet: WorkoutSet = {
  id: 'set-1',
  date: '2026-12-19',
  exercise: 'ダンベルプレス',
  weight: 17.5,
  reps: 10,
  set_number: 1,
  status: 'メイン',
  note: '',
  exercise_order: 1,
  recorded_time: '20:56:23',
}

describe('HistoryTable（履歴の時刻表示）', () => {
  it('時刻がある記録は HH:mm で表示される', () => {
    render(
      <HistoryTable
        sets={[baseSet]}
        weights={{}}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
      />
    )

    expect(screen.getByText('時刻')).toBeTruthy()
    expect(screen.getByText('20:56')).toBeTruthy()
  })

  it('時刻がない記録（旧記録・後入れ）は - で表示される', () => {
    render(
      <HistoryTable
        sets={[{ ...baseSet, recorded_time: null }]}
        weights={{}}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
      />
    )

    expect(screen.getAllByText('-').length).toBeGreaterThan(0)
    expect(screen.queryByText('20:56')).toBeNull()
  })
})
