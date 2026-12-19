import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { supabase } from '@/lib/supabase'
import { fetchActiveExercises, fetchStatuses } from '@/lib/queries'
import { fetchAllSets } from '@/lib/fetchAllSets'
import { useWorkoutForm } from './useWorkoutForm'

// 取得系とToastはモックし、フックの自動値設定（前回重量・前回1セット目の回数・セット番号・種目順序）を検証する
vi.mock('@/lib/supabase', () => ({
  supabase: { from: vi.fn() },
}))
vi.mock('@/lib/queries', () => ({
  fetchActiveExercises: vi.fn(),
  fetchStatuses: vi.fn(),
}))
vi.mock('@/lib/fetchAllSets', () => ({
  fetchAllSets: vi.fn(),
}))
const showToast = vi.fn()
vi.mock('@/components/Toast', () => ({
  useToast: () => ({ showToast }),
}))

// supabaseのクエリチェーン（select/eq/order/limit/range）を記録し、
// select列の内容で結果を出し分けるモックを作る
type QueryResult = { data: unknown; error: { message: string } | null }
const mockSetsQueries = (results: Record<string, QueryResult>) => {
  vi.mocked(supabase.from).mockImplementation(() => {
    let selectColumns = ''
    let statusFilter = ''
    const query: Record<string, unknown> = {}
    query.select = vi.fn((columns: string) => {
      selectColumns = columns
      return query
    })
    query.eq = vi.fn((column: string, value: unknown) => {
      if (column === 'status') statusFilter = String(value)
      return query
    })
    query.lt = vi.fn(() => query)
    query.order = vi.fn(() => query)
    query.limit = vi.fn(() => query)
    query.range = vi.fn(() => query)
    query.then = (onfulfilled: (value: QueryResult) => unknown) =>
      onfulfilled(
        results[`${selectColumns}:${statusFilter}`] ??
          results[selectColumns] ??
          { data: [], error: null }
      )
    return query as never
  })
}

describe('useWorkoutForm（記録フォームの自動値設定）', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(fetchActiveExercises).mockResolvedValue({
      data: [
        { exercises_id: 1, name: 'ダンベルプレス', category: '胸', is_active: true },
      ],
      error: null,
    } as never)
    vi.mocked(fetchStatuses).mockResolvedValue({
      data: [{ id: 'status-1', name: 'メイン', statuses_id: 1 }],
      error: null,
    } as never)
    vi.mocked(fetchAllSets).mockResolvedValue({ data: [], error: null } as never)
    mockSetsQueries({})
  })

  it('マウント時に種目・ステータスのマスタを取得すること', async () => {
    const { result } = renderHook(() => useWorkoutForm())

    await waitFor(() => expect(result.current.exercises).toHaveLength(1))
    expect(result.current.exercises[0].name).toBe('ダンベルプレス')
    expect(result.current.statuses[0].name).toBe('メイン')
    // 記録日の初期値は今日
    expect(result.current.recordDate).toBe(result.current.today)
  })

  it('種目順序は記録日の既存セット数+1に自動設定されること', async () => {
    mockSetsQueries({
      id: { data: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], error: null },
    })
    const { result } = renderHook(() => useWorkoutForm())

    await waitFor(() => expect(result.current.exerciseOrder).toBe('4'))
  })

  it('メイン選択時は前回重量で上書きし、セット番号を当日の同種目メイン数+1にすること', async () => {
    mockSetsQueries({
      id: { data: [], error: null },
      'date, weight': { data: [{ date: '2026-12-09', weight: 17.5 }], error: null },
      set_number: { data: [{ set_number: 1 }, { set_number: 2 }], error: null },
    })
    const { result } = renderHook(() => useWorkoutForm())
    await waitFor(() => expect(result.current.exercises).toHaveLength(1))

    // 手入力した重量があっても、前回重量の自動設定で上書きされる（現行仕様）
    act(() => result.current.setWeight('20'))
    act(() => result.current.setExercise('ダンベルプレス'))
    act(() => result.current.setStatus('メイン'))

    await waitFor(() => expect(result.current.weight).toBe('17.5'))
    expect(result.current.setNumber).toBe('3')
  })

  it('メイン選択時は前回1セット目の回数を初期表示し、手入力を上書きすること', async () => {
    mockSetsQueries({
      id: { data: [], error: null },
      'date, weight': { data: [{ date: '2026-12-09', weight: 17.5 }], error: null },
      'date, reps, set_number, exercise_order': { data: [{ date: '2026-12-09', reps: 10, set_number: 1, exercise_order: 1 }], error: null },
      set_number: { data: [], error: null },
    })
    const { result } = renderHook(() => useWorkoutForm())
    await waitFor(() => expect(result.current.exercises).toHaveLength(1))

    act(() => result.current.setReps('5'))
    act(() => result.current.setExercise('ダンベルプレス'))
    act(() => result.current.setStatus('メイン'))

    await waitFor(() => expect(result.current.reps).toBe('10'))
  })

  it('ステータスを切り替えると、そのステータスの前回1セット目の回数に上書きすること', async () => {
    mockSetsQueries({
      id: { data: [], error: null },
      'date, weight': { data: [{ date: '2026-12-09', weight: 17.5 }], error: null },
      'date, reps, set_number, exercise_order:メイン': { data: [{ date: '2026-12-09', reps: 10, set_number: 1, exercise_order: 1 }], error: null },
      'date, reps, set_number, exercise_order:ウォームアップ': {
        data: [{ date: '2026-12-09', reps: 15, set_number: 1, exercise_order: 1 }],
        error: null,
      },
      set_number: { data: [], error: null },
    })
    const { result } = renderHook(() => useWorkoutForm())
    await waitFor(() => expect(result.current.exercises).toHaveLength(1))

    act(() => result.current.setExercise('ダンベルプレス'))
    act(() => result.current.setStatus('メイン'))
    await waitFor(() => expect(result.current.reps).toBe('10'))

    act(() => result.current.setStatus('ウォームアップ'))
    await waitFor(() => expect(result.current.reps).toBe('15'))

    // 該当記録が無いステータスでは未入力に戻る
    act(() => result.current.setStatus('ドロップ'))
    await waitFor(() => expect(result.current.reps).toBe(''))
  })

  it('前回に1セット目が無ければ、一番少ないセット数の回の回数を初期表示すること', async () => {
    mockSetsQueries({
      id: { data: [], error: null },
      'date, weight': { data: [{ date: '2026-12-09', weight: 17.5 }], error: null },
      // 前回は2セット目（8回）・3セット目（6回）だけ。古い日の1セット目（12回）は使わない
      'date, reps, set_number, exercise_order': {
        data: [
          { date: '2026-12-09', reps: 6, set_number: 3, exercise_order: 3 },
          { date: '2026-12-09', reps: 8, set_number: 2, exercise_order: 2 },
          { date: '2026-12-07', reps: 12, set_number: 1, exercise_order: 1 },
        ],
        error: null,
      },
      set_number: { data: [], error: null },
    })
    const { result } = renderHook(() => useWorkoutForm())
    await waitFor(() => expect(result.current.exercises).toHaveLength(1))

    act(() => result.current.setExercise('ダンベルプレス'))
    act(() => result.current.setStatus('メイン'))

    await waitFor(() => expect(result.current.reps).toBe('8'))
  })

  it('前回記録が無いメイン種目は重量が空になり、セット番号は1になること', async () => {
    mockSetsQueries({
      id: { data: [], error: null },
      'date, weight': { data: [], error: null },
      set_number: { data: [], error: null },
    })
    const { result } = renderHook(() => useWorkoutForm())
    await waitFor(() => expect(result.current.exercises).toHaveLength(1))

    act(() => result.current.setWeight('20'))
    act(() => result.current.setReps('8'))
    act(() => result.current.setExercise('ダンベルプレス'))
    act(() => result.current.setStatus('メイン'))

    await waitFor(() => expect(result.current.weight).toBe(''))
    // 前回1セット目の回数が無ければ未入力（—回）に戻る
    expect(result.current.reps).toBe('')
    expect(result.current.setNumber).toBe('1')
  })

  it('メイン以外では前回重量の自動設定が走らず、手入力が残ること', async () => {
    const { result } = renderHook(() => useWorkoutForm())
    await waitFor(() => expect(result.current.exercises).toHaveLength(1))

    act(() => result.current.setWeight('10'))
    act(() => result.current.setExercise('ダンベルプレス'))
    act(() => result.current.setStatus('ウォームアップ'))

    // 自動設定のeffectが走る時間を与えても重量は変わらない
    await act(async () => {})
    expect(result.current.weight).toBe('10')
  })

  it('マスタ取得に失敗したらエラートーストを出すこと', async () => {
    vi.mocked(fetchActiveExercises).mockResolvedValue({
      data: null,
      error: { message: 'fetch failed' },
    } as never)
    renderHook(() => useWorkoutForm())

    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith(
        'マスタデータの取得に失敗しました',
        'error'
      )
    )
  })

  it('種目を選択すると履歴を取得し、refreshHistoryで再取得すること', async () => {
    const history = [
      {
        id: 'set-1',
        date: '2026-12-09',
        exercise: 'ダンベルプレス',
        weight: 17.5,
        reps: 10,
        set_number: 1,
        status: 'メイン',
        note: '',
        exercise_order: 1,
      },
    ]
    vi.mocked(fetchAllSets).mockResolvedValue({
      data: history,
      error: null,
    } as never)
    const { result } = renderHook(() => useWorkoutForm())
    await waitFor(() => expect(result.current.exercises).toHaveLength(1))

    act(() => result.current.setSelectedExercise('ダンベルプレス'))
    await waitFor(() => expect(result.current.exerciseHistory).toEqual(history))
    expect(fetchAllSets).toHaveBeenCalledTimes(1)

    act(() => result.current.refreshHistory())
    await waitFor(() => expect(fetchAllSets).toHaveBeenCalledTimes(2))
  })
})
