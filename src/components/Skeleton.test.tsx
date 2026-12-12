import React from 'react'
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { PageSkeleton } from './Skeleton'

describe('PageSkeleton Component', () => {
  it('読み込み中であることを支援技術に伝えること', () => {
    render(<PageSkeleton />)
    const status = screen.getByRole('status', { name: '読み込み中' })
    expect(status).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByText('読み込み中...')).toBeInTheDocument()
  })
})
