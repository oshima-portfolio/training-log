import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import WorkoutFormInputs from './WorkoutFormInputs'

// UI刷新 案A 第3段階: ステッパーとステータスチップの回帰テスト。
// 前回重量の自動設定そのものは useWorkoutForm.test.ts で固定済み。

const baseProps = {
  exercises: [
    { exercises_id: 1, name: 'ダンベルプレス', category: '胸', is_active: true },
  ],
  statuses: [
    { id: 's1', name: 'メイン', statuses_id: 1 },
    { id: 's2', name: 'ウォームアップ', statuses_id: 2 },
  ],
  exercise: 'ダンベルプレス',
  onExerciseChange: vi.fn(),
  status: 'メイン',
  onStatusChange: vi.fn(),
  weight: '17.5',
  onWeightChange: vi.fn(),
  reps: '10',
  onRepsChange: vi.fn(),
  setNumber: '2',
  onSetNumberChange: vi.fn(),
  note: '',
  onNoteChange: vi.fn(),
  exerciseOrder: '3',
  onSelectedExerciseChange: vi.fn(),
}

describe('WorkoutFormInputs（ステッパー）', () => {
  it('重量は2.5kg刻み、回数は1回刻みで増減すること', () => {
    const onWeightChange = vi.fn()
    const onRepsChange = vi.fn()
    render(
      <WorkoutFormInputs
        {...baseProps}
        onWeightChange={onWeightChange}
        onRepsChange={onRepsChange}
      />
    )

    fireEvent.click(screen.getByLabelText('重量を2.5kg増やす'))
    expect(onWeightChange).toHaveBeenCalledWith('20')
    fireEvent.click(screen.getByLabelText('重量を2.5kg減らす'))
    expect(onWeightChange).toHaveBeenCalledWith('15')
    fireEvent.click(screen.getByLabelText('回数を1回減らす'))
    expect(onRepsChange).toHaveBeenCalledWith('9')
    fireEvent.click(screen.getByLabelText('回数を1回増やす'))
    expect(onRepsChange).toHaveBeenCalledWith('11')
  })

  it('未入力から＋を押すと最小値になり、現在値とセット番号バッジが表示されること', () => {
    const onRepsChange = vi.fn()
    render(
      <WorkoutFormInputs {...baseProps} reps="" onRepsChange={onRepsChange} />
    )

    expect(screen.getByText('17.5')).toBeTruthy()
    expect(screen.getByText('セット 2')).toBeTruthy()
    fireEvent.click(screen.getByLabelText('回数を1回増やす'))
    expect(onRepsChange).toHaveBeenCalledWith('1')
  })

  it('ステータスチップで切り替えでき、選択中がaria-pressedで分かること', () => {
    const onStatusChange = vi.fn()
    render(
      <WorkoutFormInputs {...baseProps} onStatusChange={onStatusChange} />
    )

    expect(
      screen.getByRole('button', { name: 'メイン' }).getAttribute('aria-pressed')
    ).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'ウォームアップ' }))
    expect(onStatusChange).toHaveBeenCalledWith('ウォームアップ')
  })
})
