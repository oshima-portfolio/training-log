import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { WeightGoalProgress, weightGoalProgressPercent } from './WeightGoalProgress'

describe('体重目標進捗バー', () => {
  it('進捗率は開始57kgで0%、目標60kgで100%に丸められる', () => {
    expect(weightGoalProgressPercent(57)).toBe(0)
    expect(weightGoalProgressPercent(58.5)).toBe(50)
    expect(weightGoalProgressPercent(60)).toBe(100)
    expect(weightGoalProgressPercent(62)).toBe(100)
    expect(weightGoalProgressPercent(55)).toBe(0)
  })

  it('最新体重と残りを表示する', () => {
    render(<WeightGoalProgress latestWeight={58.5} />)
    expect(screen.getByText('58.5')).toBeInTheDocument()
    expect(screen.getByText('あと 1.5kg')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50')
  })

  it('最新体重がなければ何も表示しない', () => {
    const { container } = render(<WeightGoalProgress latestWeight={null} />)
    expect(container).toBeEmptyDOMElement()
  })
})
