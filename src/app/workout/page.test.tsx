import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useState } from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import WorkoutForm from './page'
import { submitWorkoutData } from './utils/workoutHelpers'

// 記録成功後も重量・回数を残し、セット番号だけ進むことを固定する
// （2026-12-20 ヨタロウ決定「2セット目以降も回数をそのまま残して」）。

vi.mock('./hooks/useWorkoutForm', () => ({
  useWorkoutForm: () => {
    const [weight, setWeight] = useState('17.5')
    const [reps, setReps] = useState('10')
    const [setNumber, setSetNumber] = useState('1')
    const [note, setNote] = useState('')
    const [recordDate, setRecordDate] = useState('2026-12-20')
    return {
      today: '2026-12-20',
      isLoading: false,
      recordDate,
      setRecordDate,
      exercises: [],
      statuses: [],
      exercise: 'ダンベルプレス',
      setExercise: vi.fn(),
      status: 'メイン',
      setStatus: vi.fn(),
      weight,
      setWeight,
      reps,
      setReps,
      note,
      setNote,
      setNumber,
      setSetNumber,
      exerciseOrder: '1',
      selectedExercise: 'ダンベルプレス',
      setSelectedExercise: vi.fn(),
      exerciseHistory: [],
      refreshHistory: vi.fn(),
    }
  },
}))

vi.mock('./components/WorkoutFormInputs', () => ({
  default: ({ weight, reps, setNumber }: { weight: string; reps: string; setNumber: string }) => (
    <div>
      <span data-testid="weight">{weight}</span>
      <span data-testid="reps">{reps}</span>
      <span data-testid="set-number">{setNumber}</span>
    </div>
  ),
}))

vi.mock('./components/ExerciseHistoryTable', () => ({
  default: () => null,
}))

vi.mock('./utils/workoutHelpers', () => ({
  validateWorkoutForm: () => true,
  submitWorkoutData: vi.fn(),
}))

vi.mock('@/components/Toast', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}))

vi.mock('@/components/AuthGuard', () => ({
  GuestNotice: () => null,
  useGuestGuard: () => () => false,
  useIsGuest: () => false,
}))

vi.mock('@/components/Skeleton', () => ({
  PageSkeleton: () => null,
}))

vi.mock('@/components/BackButton', () => ({
  BackButton: () => null,
}))

describe('記録画面（記録後の入力値）', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('記録成功後も重量・回数をそのまま残し、セット番号だけ進むこと', async () => {
    vi.mocked(submitWorkoutData).mockResolvedValue({ success: true })

    render(<WorkoutForm />)

    expect(screen.getByTestId('weight')).toHaveTextContent('17.5')
    expect(screen.getByTestId('reps')).toHaveTextContent('10')
    expect(screen.getByTestId('set-number')).toHaveTextContent('1')

    fireEvent.click(screen.getByRole('button', { name: /記録する/ }))

    await waitFor(() => {
      expect(screen.getByTestId('set-number')).toHaveTextContent('2')
    })
    expect(screen.getByTestId('weight')).toHaveTextContent('17.5')
    expect(screen.getByTestId('reps')).toHaveTextContent('10')
  })
})
