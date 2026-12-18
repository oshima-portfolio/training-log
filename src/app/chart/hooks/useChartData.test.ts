import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, waitFor, act, cleanup } from '@testing-library/react'
import { useChartData } from './useChartData'
import { fetchExercises } from '@/lib/queries'
import { fetchAllSets } from '@/lib/fetchAllSets'

// チャート集計（日別／週別／月別 × 総負荷量／最大重量／推定1RM／セット数）の回帰テスト。
// 集計ロジックをフックから分離するリファクタ（リファクタ6）の安全網として、
// 現在の集計結果をそのまま固定する。取得はモックし、集計だけを検証する。
vi.mock('@/components/Toast', () => ({
    useToast: () => ({ showToast: vi.fn() }),
}))

vi.mock('@/lib/supabase', () => ({
    supabase: { from: vi.fn() },
}))

vi.mock('@/lib/queries', () => ({
    fetchExercises: vi.fn(),
}))

vi.mock('@/lib/fetchAllSets', () => ({
    fetchAllSets: vi.fn(),
}))

const mockFetchExercises = vi.mocked(fetchExercises)
const mockFetchAllSets = vi.mocked(fetchAllSets)

// 集計の元データ。
// 2025-12-29（月）と2026-01-01（木）はどちらもISO週2026-W01に入る（年末年始の境界）。
const RAW_SETS = [
    { date: '2025-12-29', exercise: 'ベンチプレス', weight: 60, reps: 10 },
    { date: '2025-12-29', exercise: 'ベンチプレス', weight: 50, reps: 5 },
    { date: '2026-01-01', exercise: 'ベンチプレス', weight: 70, reps: 1 },
    { date: '2026-01-05', exercise: 'ベンチプレス', weight: 80, reps: 5 },
    { date: '2026-02-02', exercise: 'ベンチプレス', weight: 90, reps: 2 },
]

const renderLoadedHook = async () => {
    const hook = renderHook(() => useChartData())
    await waitFor(() => {
        expect(hook.result.current.chartData.length).toBeGreaterThan(0)
        expect(hook.result.current.loading).toBe(false)
    })
    return hook
}

describe('useChartData（チャート集計）', () => {
    afterEach(() => {
        cleanup()
    })

    beforeEach(() => {
        vi.clearAllMocks()
        mockFetchExercises.mockResolvedValue({
            data: [
                { exercises_id: 1, name: 'スクワット', category: '脚', is_active: true },
                { exercises_id: 2, name: 'ベンチプレス', category: '胸', is_active: true },
                { exercises_id: 3, name: '謎種目', category: null, is_active: true },
            ],
            error: null,
        })
        mockFetchAllSets.mockResolvedValue({ data: RAW_SETS, error: null })
    })

    it('初期値はベンチプレスを選択し、部位リストは重複とnullを除いて並べる', async () => {
        const { result } = await renderLoadedHook()
        expect(result.current.exercise).toBe('ベンチプレス')
        // sort()の既定（文字コード順）で並ぶ現行挙動を固定する
        expect(result.current.categories).toEqual(['胸', '脚'])
        expect(result.current.mode).toBe('daily')
        expect(result.current.chartType).toBe('volume')
    })

    it('日別・総負荷量：同じ日の重量×回数を合計する', async () => {
        const { result } = await renderLoadedHook()
        expect(result.current.chartData).toEqual([
            { label: '2025-12-29', value: 850 }, // 60×10 + 50×5
            { label: '2026-01-01', value: 70 }, // 70×1
            { label: '2026-01-05', value: 400 }, // 80×5
            { label: '2026-02-02', value: 180 }, // 90×2
        ])
    })

    it('週別・総負荷量：ISO週でまとめ、年末年始はISO週年で同じ週になる', async () => {
        const { result } = await renderLoadedHook()
        act(() => result.current.setMode('weekly'))
        expect(result.current.chartData).toEqual([
            { label: '2026-W01', value: 920 }, // 2025-12-29分850 + 2026-01-01分70
            { label: '2026-W02', value: 400 },
            { label: '2026-W06', value: 180 },
        ])
    })

    it('月別・総負荷量：年月でまとめる', async () => {
        const { result } = await renderLoadedHook()
        act(() => result.current.setMode('monthly'))
        expect(result.current.chartData).toEqual([
            { label: '2025-12', value: 850 },
            { label: '2026-01', value: 470 }, // 70 + 400
            { label: '2026-02', value: 180 },
        ])
    })

    it('日別・最大重量：期間内の最大重量を取る', async () => {
        const { result } = await renderLoadedHook()
        act(() => result.current.setChartType('maxWeight'))
        expect(result.current.chartData).toEqual([
            { label: '2025-12-29', value: 60 },
            { label: '2026-01-01', value: 70 },
            { label: '2026-01-05', value: 80 },
            { label: '2026-02-02', value: 90 },
        ])
    })

    it('日別・推定1RM：Epley式の最大を取り、1回だけのセットは重量そのまま', async () => {
        const { result } = await renderLoadedHook()
        act(() => result.current.setChartType('estimatedMax'))
        expect(result.current.chartData).toEqual([
            { label: '2025-12-29', value: 80 }, // 60×(1+10/30)=80 が最大
            { label: '2026-01-01', value: 70 }, // 1回なので70そのまま
            { label: '2026-01-05', value: 80 * (1 + 5 / 30) },
            { label: '2026-02-02', value: 96 }, // 90×(1+2/30)=96
        ])
    })

    it('週別・セット数：期間内のセット数を数える', async () => {
        const { result } = await renderLoadedHook()
        act(() => {
            result.current.setMode('weekly')
            result.current.setChartType('setCount')
        })
        expect(result.current.chartData).toEqual([
            { label: '2026-W01', value: 3 },
            { label: '2026-W02', value: 1 },
            { label: '2026-W06', value: 1 },
        ])
    })

    it('表示切替（モード・グラフ種類）だけでは再取得しない', async () => {
        const { result } = await renderLoadedHook()
        const fetchCountAfterLoad = mockFetchAllSets.mock.calls.length
        act(() => {
            result.current.setMode('monthly')
            result.current.setChartType('maxWeight')
        })
        expect(mockFetchAllSets.mock.calls.length).toBe(fetchCountAfterLoad)
    })

    it('記録がなければ空のチャートデータを返す', async () => {
        mockFetchAllSets.mockResolvedValue({ data: [], error: null })
        const { result } = renderHook(() => useChartData())
        await waitFor(() => expect(result.current.exercise).toBe('ベンチプレス'))
        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(result.current.chartData).toEqual([])
        expect(result.current.error).toBeNull()
    })

    it('取得に失敗したらエラーメッセージを返す', async () => {
        mockFetchAllSets.mockResolvedValue({
            data: null,
            // PostgrestErrorはErrorインスタンスではないため、汎用文言になる
            error: { message: 'db error' } as never,
        })
        const { result } = renderHook(() => useChartData())
        await waitFor(() => expect(result.current.error).toBe('データの取得に失敗しました'))
        expect(result.current.chartData).toEqual([])
    })
})
