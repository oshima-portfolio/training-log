import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { supabase } from '@/lib/supabase'
import { fetchExercises, fetchStatuses } from '@/lib/queries'
import { useHistoryData, HISTORY_PAGE_SIZE, hasMoreHistory } from './useHistoryData'

// 候補5：履歴は直近1ページ分だけ取得し、「もっと見る」で追加する。
// 絞り込みはサーバー側で全期間に効くことを検証する。
vi.mock('@/lib/supabase', () => ({
  supabase: { from: vi.fn() },
}))
vi.mock('@/lib/queries', () => ({
  fetchExercises: vi.fn(),
  fetchStatuses: vi.fn(),
}))
const showToast = vi.fn()
vi.mock('@/components/Toast', () => ({
  useToast: () => ({ showToast }),
}))
vi.mock('@/components/AuthGuard', () => ({
  useGuestGuard: () => () => false,
}))

type Row = Record<string, unknown>
const makeSets = (count: number, offset = 0): Row[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `set-${offset + i}`,
    date: '2026-12-19',
    exercise: 'ダンベルプレス',
    weight: 17.5,
    reps: 10,
    set_number: 1,
    status: 'メイン',
    note: '',
    exercise_order: 1,
    recorded_time: null,
  }))

// sets取得のrange開始位置と絞り込み条件を記録するモック
const rangeStarts: number[] = []
const eqCalls: [string, unknown][] = []
let pageResults: Record<number, Row[]> = {}

const mockSupabase = () => {
  vi.mocked(supabase.from).mockImplementation(((table: string) => {
    let rangeFrom = 0
    const query: Record<string, unknown> = {}
    query.select = vi.fn(() => query)
    query.eq = vi.fn((column: string, value: unknown) => {
      eqCalls.push([column, value])
      return query
    })
    query.gte = vi.fn(() => query)
    query.lte = vi.fn(() => query)
    query.in = vi.fn(() => query)
    query.order = vi.fn(() => query)
    query.range = vi.fn((from: number) => {
      rangeFrom = from
      rangeStarts.push(from)
      return query
    })
    query.then = (onfulfilled: (value: unknown) => unknown) =>
      onfulfilled({
        data: table === 'sets' ? (pageResults[rangeFrom] ?? []) : [],
        error: null,
      })
    return query
  }) as never)
}

describe('hasMoreHistory', () => {
  it('ページサイズちょうどなら続きあり、未満なら続きなし', () => {
    expect(hasMoreHistory(HISTORY_PAGE_SIZE)).toBe(true)
    expect(hasMoreHistory(HISTORY_PAGE_SIZE - 1)).toBe(false)
    expect(hasMoreHistory(0)).toBe(false)
  })
})

describe('useHistoryData（候補5：ページング取得）', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    rangeStarts.length = 0
    eqCalls.length = 0
    pageResults = {}
    vi.mocked(fetchExercises).mockResolvedValue({ data: [], error: null } as never)
    vi.mocked(fetchStatuses).mockResolvedValue({ data: [], error: null } as never)
    mockSupabase()
  })

  it('初回は直近1ページ分だけ取得し、続きがあればhasMoreが立つこと', async () => {
    pageResults = { 0: makeSets(HISTORY_PAGE_SIZE) }
    const { result } = renderHook(() => useHistoryData())
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.filteredSets).toHaveLength(HISTORY_PAGE_SIZE)
    expect(result.current.hasMore).toBe(true)
    expect(rangeStarts).toEqual([0])
  })

  it('「もっと見る」で次のページを追加取得すること', async () => {
    pageResults = {
      0: makeSets(HISTORY_PAGE_SIZE),
      [HISTORY_PAGE_SIZE]: makeSets(3, HISTORY_PAGE_SIZE),
    }
    const { result } = renderHook(() => useHistoryData())
    await waitFor(() => expect(result.current.hasMore).toBe(true))

    await act(async () => {
      await result.current.loadMore()
    })

    expect(result.current.filteredSets).toHaveLength(HISTORY_PAGE_SIZE + 3)
    expect(result.current.hasMore).toBe(false)
    expect(rangeStarts).toEqual([0, HISTORY_PAGE_SIZE])
  })

  it('絞り込みはサーバー側の条件として先頭ページから取得し直すこと', async () => {
    pageResults = { 0: makeSets(2) }
    const { result } = renderHook(() => useHistoryData())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    act(() => result.current.setFilterExercise('ワンハンドロウ'))
    await act(async () => {
      await result.current.handleFilter()
    })

    expect(eqCalls).toContainEqual(['exercise', 'ワンハンドロウ'])
    expect(rangeStarts).toEqual([0, 0])
    expect(result.current.filteredSets).toHaveLength(2)
  })
})
