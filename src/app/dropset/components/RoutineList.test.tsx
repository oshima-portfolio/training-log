import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import { RoutineList } from './RoutineList'
import { DropsetRoutine } from '@/types/types'

// Toast とゲスト判定はこの配線テストの対象外なので、素通しのモックにする
vi.mock('@/components/Toast', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}))
vi.mock('@/components/AuthGuard', () => ({
  useGuestGuard: () => () => false,
}))

const routine: DropsetRoutine = {
  id: 1,
  routine_name: 'テストルーチン',
  exercise: 'ダンベルプレス',
  weight: 17.5,
  threshold_reps: 10,
  demotion_threshold: 5,
  consecutive_success: 0,
  consecutive_failure: 0,
  sequence_number: 1,
  is_completed: null,
}

// レップ数を選んで「記録」ボタンを押す
function recordReps(reps: string) {
  fireEvent.change(screen.getByDisplayValue('レップ数'), { target: { value: reps } })
  fireEvent.click(screen.getByRole('button', { name: '記録' }))
}

describe('RoutineList の冪等キー配線', () => {
  it('保存時に clientRequestId（冪等キー）が onSave の第4引数まで渡ること', async () => {
    const onSave = vi.fn().mockResolvedValue({ success: true, message: null })
    render(<RoutineList routines={[routine]} onSave={onSave} />)

    recordReps('10')

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    const [savedRoutine, reps, note, clientRequestId] = onSave.mock.calls[0]
    expect(savedRoutine).toEqual(routine)
    expect(reps).toBe(10)
    expect(note).toBe('')
    // 空でない文字列のキーが渡ること（ここが null/undefined だと RPC の冪等が効かない）
    expect(typeof clientRequestId).toBe('string')
    expect(clientRequestId.length).toBeGreaterThan(0)
  })

  it('保存に失敗して再送しても、同じ clientRequestId が使われること', async () => {
    const onSave = vi
      .fn()
      .mockResolvedValueOnce({ success: false, message: null, error: '通信エラー' })
      .mockResolvedValueOnce({ success: true, message: null })
    render(<RoutineList routines={[routine]} onSave={onSave} />)

    recordReps('8')
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))

    // 失敗後はレップ数が残っているので、そのまま再送できる
    fireEvent.click(screen.getByRole('button', { name: '記録' }))
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2))

    const firstKey = onSave.mock.calls[0][3]
    const secondKey = onSave.mock.calls[1][3]
    expect(firstKey).toBeTruthy()
    expect(secondKey).toBe(firstKey)
  })

  it('保存に成功した次の記録では、新しい clientRequestId が発行されること', async () => {
    const onSave = vi.fn().mockResolvedValue({ success: true, message: null })
    render(<RoutineList routines={[routine]} onSave={onSave} />)

    recordReps('10')
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))

    recordReps('9')
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2))

    const firstKey = onSave.mock.calls[0][3]
    const secondKey = onSave.mock.calls[1][3]
    expect(firstKey).toBeTruthy()
    expect(secondKey).toBeTruthy()
    expect(secondKey).not.toBe(firstKey)
  })
})
