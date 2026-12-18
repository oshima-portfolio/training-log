import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, waitFor, act, cleanup } from '@testing-library/react'
import { useMasterData } from './useMasterData'
import { supabase } from '@/lib/supabase'
import { fetchExercises, fetchStatuses } from '@/lib/queries'

// マスタ管理フックの回帰テスト。
// page.tsx からロジックを分離するリファクタ（リファクタ7）で、
// ゲスト遮断・同名重複チェック・名称変更RPCの引数が変わっていないことを固定する。
// 取得とDB操作はモックし、フックの判断だけを検証する。
const { mockShowToast, mockBlockGuest } = vi.hoisted(() => ({
  mockShowToast: vi.fn(),
  mockBlockGuest: vi.fn(),
}))

vi.mock('@/components/Toast', () => ({
  useToast: () => ({ showToast: mockShowToast }),
}))

vi.mock('@/components/AuthGuard', () => ({
  useGuestGuard: () => mockBlockGuest,
}))

vi.mock('@/lib/supabase', () => ({
  supabase: { from: vi.fn(), rpc: vi.fn() },
}))

vi.mock('@/lib/queries', () => ({
  fetchExercises: vi.fn(),
  fetchStatuses: vi.fn(),
}))

const mockFrom = vi.mocked(supabase.from)
const mockRpc = vi.mocked(supabase.rpc)
const mockFetchExercises = vi.mocked(fetchExercises)
const mockFetchStatuses = vi.mocked(fetchStatuses)

const EXERCISES = [
  { exercises_id: 1, name: 'ダンベルプレス', category: '胸', is_active: true },
  { exercises_id: 2, name: 'ワンハンドロウ', category: '背中', is_active: false },
]
const STATUSES = [
  { id: 'status-uuid-1', name: 'メイン', statuses_id: 1 },
  { id: 'status-uuid-2', name: 'ウォームアップ', statuses_id: 2 },
]

// フォーム送信イベントの最小モック（preventDefaultだけ使う）
const submitEvent = () =>
  ({ preventDefault: vi.fn() }) as unknown as React.FormEvent

const renderLoadedHook = async () => {
  const hook = renderHook(() => useMasterData())
  await waitFor(() => {
    expect(hook.result.current.exercises).toHaveLength(2)
    expect(hook.result.current.statuses).toHaveLength(2)
  })
  return hook
}

describe('useMasterData（マスタ管理）', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  beforeEach(() => {
    vi.clearAllMocks()
    // 既定は本人（ゲスト遮断なし）
    mockBlockGuest.mockReturnValue(false)
    mockFetchExercises.mockResolvedValue({ data: EXERCISES, error: null })
    mockFetchStatuses.mockResolvedValue({ data: STATUSES, error: null })
    mockRpc.mockResolvedValue({ error: null } as never)
  })

  it('初期表示で種目・ステータスの両マスタを取得する', async () => {
    const { result } = await renderLoadedHook()
    expect(result.current.exercises).toEqual(EXERCISES)
    expect(result.current.statuses).toEqual(STATUSES)
    expect(result.current.showInactiveExercises).toBe(false)
  })

  it('種目・ステータスの取得を並行に開始する（片方の完了を待たない）', async () => {
    // 種目取得を未完了のまま止めても、ステータス取得が既に始まっていること
    let resolveExercises!: (value: { data: typeof EXERCISES; error: null }) => void
    mockFetchExercises.mockReturnValue(
      new Promise((resolve) => { resolveExercises = resolve }) as never
    )
    const hook = renderHook(() => useMasterData())
    expect(mockFetchExercises).toHaveBeenCalledTimes(1)
    expect(mockFetchStatuses).toHaveBeenCalledTimes(1)
    await act(async () => {
      resolveExercises({ data: EXERCISES, error: null })
    })
    await waitFor(() => {
      expect(hook.result.current.exercises).toHaveLength(2)
      expect(hook.result.current.statuses).toHaveLength(2)
    })
  })

  it('ゲストは保存・表示切替・削除を実行できない（確認ダイアログも出さない）', async () => {
    mockBlockGuest.mockReturnValue(true)
    const confirmMock = vi.fn(() => true)
    vi.stubGlobal('confirm', confirmMock)
    const { result } = await renderLoadedHook()

    act(() => result.current.openAddExerciseModal())
    act(() => result.current.setExerciseForm({ exercises_id: 3, name: '新規種目', category: '脚' }))
    await act(async () => { await result.current.handleExerciseSubmit(submitEvent()) })
    await act(async () => { await result.current.handleToggleExerciseActive(EXERCISES[0]) })
    await act(async () => { await result.current.handleDeleteStatus(STATUSES[0].id) })

    expect(mockRpc).not.toHaveBeenCalled()
    expect(mockFrom).not.toHaveBeenCalled()
    expect(confirmMock).not.toHaveBeenCalled()
  })

  it('同名の別種目がある場合は追加を止めてトーストを出す', async () => {
    const { result } = await renderLoadedHook()
    act(() => result.current.openAddExerciseModal())
    act(() => result.current.setExerciseForm({ exercises_id: 3, name: ' ダンベルプレス ', category: '胸' }))
    await act(async () => { await result.current.handleExerciseSubmit(submitEvent()) })

    expect(mockFrom).not.toHaveBeenCalled()
    expect(mockShowToast).toHaveBeenCalledWith('同じ名前の種目が既にあります', 'error')
    expect(result.current.isExerciseModalOpen).toBe(true)
  })

  it('種目の編集はrename_exercise RPCで保存し、成功でモーダルを閉じて再取得する', async () => {
    const { result } = await renderLoadedHook()
    act(() => result.current.openEditExerciseModal(EXERCISES[0]))
    act(() => result.current.setExerciseForm({ exercises_id: 10, name: 'ダンベルプレス改', category: '胸' }))
    await act(async () => { await result.current.handleExerciseSubmit(submitEvent()) })

    expect(mockRpc).toHaveBeenCalledWith('rename_exercise', {
      p_exercises_id: 1,
      p_new_exercises_id: 10,
      p_new_name: 'ダンベルプレス改',
      p_new_category: '胸',
    })
    expect(result.current.isExerciseModalOpen).toBe(false)
    // 初期取得＋保存後の再取得
    expect(mockFetchExercises).toHaveBeenCalledTimes(2)
  })

  it('RPCがduplicate_exercise_nameを返したら同名トーストを出し、モーダルは開いたまま', async () => {
    mockRpc.mockResolvedValue({ error: { message: 'duplicate_exercise_name' } } as never)
    const { result } = await renderLoadedHook()
    act(() => result.current.openEditExerciseModal(EXERCISES[0]))
    act(() => result.current.setExerciseForm({ exercises_id: 1, name: 'ワンハンドロウ', category: '胸' }))
    // クライアント側の同名チェックでも止まる名前なので、RPC側だけを検証するため
    // 一覧にない名前へ差し替えてからRPCエラーを踏ませる
    act(() => result.current.setExerciseForm({ exercises_id: 1, name: '競合した種目名', category: '胸' }))
    await act(async () => { await result.current.handleExerciseSubmit(submitEvent()) })

    expect(mockShowToast).toHaveBeenCalledWith('同じ名前の種目が既にあります', 'error')
    expect(result.current.isExerciseModalOpen).toBe(true)
  })

  it('種目の追加はexercisesへinsertする（名前はtrim、IDは数値化）', async () => {
    const insert = vi.fn().mockResolvedValue({ error: null })
    mockFrom.mockReturnValue({ insert } as never)
    const { result } = await renderLoadedHook()
    act(() => result.current.openAddExerciseModal())
    act(() => result.current.setExerciseForm({ exercises_id: '3', name: ' ブルガリアンスクワット ', category: '脚' }))
    await act(async () => { await result.current.handleExerciseSubmit(submitEvent()) })

    expect(mockFrom).toHaveBeenCalledWith('exercises')
    expect(insert).toHaveBeenCalledWith([
      { exercises_id: 3, name: 'ブルガリアンスクワット', category: '脚' },
    ])
    expect(result.current.isExerciseModalOpen).toBe(false)
  })

  it('種目の非表示は確認ダイアログでキャンセルしたら実行しない', async () => {
    vi.stubGlobal('confirm', vi.fn(() => false))
    const { result } = await renderLoadedHook()
    await act(async () => { await result.current.handleToggleExerciseActive(EXERCISES[0]) })
    expect(mockFrom).not.toHaveBeenCalled()
  })

  it('種目の再表示は確認なしでis_activeを反転更新する', async () => {
    const eq = vi.fn().mockResolvedValue({ error: null })
    const update = vi.fn().mockReturnValue({ eq })
    mockFrom.mockReturnValue({ update } as never)
    const confirmMock = vi.fn(() => true)
    vi.stubGlobal('confirm', confirmMock)
    const { result } = await renderLoadedHook()
    // 非表示（is_active=false）の種目の再表示
    await act(async () => { await result.current.handleToggleExerciseActive(EXERCISES[1]) })

    expect(confirmMock).not.toHaveBeenCalled()
    expect(update).toHaveBeenCalledWith({ is_active: true })
    expect(eq).toHaveBeenCalledWith('exercises_id', 2)
  })

  it('ステータスの編集はrename_status RPCで保存する', async () => {
    const { result } = await renderLoadedHook()
    act(() => result.current.openEditStatusModal(STATUSES[0]))
    act(() => result.current.setStatusForm({ statuses_id: 5, name: 'メイン改' }))
    await act(async () => { await result.current.handleStatusSubmit(submitEvent()) })

    expect(mockRpc).toHaveBeenCalledWith('rename_status', {
      p_id: 'status-uuid-1',
      p_new_statuses_id: 5,
      p_new_name: 'メイン改',
    })
    expect(result.current.isStatusModalOpen).toBe(false)
  })

  it('同名の別ステータスがある場合は追加を止める', async () => {
    const { result } = await renderLoadedHook()
    act(() => result.current.openAddStatusModal())
    act(() => result.current.setStatusForm({ statuses_id: 3, name: 'メイン' }))
    await act(async () => { await result.current.handleStatusSubmit(submitEvent()) })

    expect(mockFrom).not.toHaveBeenCalled()
    expect(mockShowToast).toHaveBeenCalledWith('同じ名前のステータスが既にあります', 'error')
  })

  it('ステータスの削除は確認後にidでdeleteする', async () => {
    const eq = vi.fn().mockResolvedValue({ error: null })
    const deleteFn = vi.fn().mockReturnValue({ eq })
    mockFrom.mockReturnValue({ delete: deleteFn } as never)
    vi.stubGlobal('confirm', vi.fn(() => true))
    const { result } = await renderLoadedHook()
    await act(async () => { await result.current.handleDeleteStatus(STATUSES[0].id) })

    expect(mockFrom).toHaveBeenCalledWith('statuses')
    expect(eq).toHaveBeenCalledWith('id', 'status-uuid-1')
  })
})
