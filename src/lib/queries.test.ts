import { describe, it, expect, vi, beforeEach } from 'vitest'
import { supabase } from '@/lib/supabase'
import {
    fetchActiveExerciseCategories,
    fetchExercises,
    fetchActiveExercises,
    fetchStatuses,
    fetchRecordStatuses,
} from './queries'

// Supabaseクライアントをモックし、クエリの組み立て（テーブル・列・絞り込み・並び順）を記録する
vi.mock('@/lib/supabase', () => ({
    supabase: { from: vi.fn() },
}))

type RecordedCall = { method: string; args: unknown[] }

const mockQuery = (result: { data: unknown; error: null }) => {
    const calls: RecordedCall[] = []
    const query = {
        select: vi.fn((...args: unknown[]) => { calls.push({ method: 'select', args }); return query }),
        eq: vi.fn((...args: unknown[]) => { calls.push({ method: 'eq', args }); return query }),
        order: vi.fn((...args: unknown[]) => { calls.push({ method: 'order', args }); return query }),
        then: (onfulfilled: (value: typeof result) => unknown) => onfulfilled(result),
    }
    return { query, calls }
}

describe('lib/queries（マスタデータ取得の集約）', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('fetchActiveExerciseCategories は表示中の種目の名前・カテゴリを表示順で取得すること', async () => {
        const { query, calls } = mockQuery({ data: [{ name: 'ベンチプレス', category: '胸' }], error: null })
        vi.mocked(supabase.from).mockReturnValue(query as never)

        const { data, error } = await fetchActiveExerciseCategories()

        expect(supabase.from).toHaveBeenCalledWith('exercises')
        expect(calls).toEqual([
            { method: 'select', args: ['name, category'] },
            { method: 'eq', args: ['is_active', true] },
            { method: 'order', args: ['exercises_id', { ascending: true }] },
        ])
        expect(data).toEqual([{ name: 'ベンチプレス', category: '胸' }])
        expect(error).toBeNull()
    })

    it('fetchExercises は非表示も含む全種目を表示順で取得すること', async () => {
        const { query, calls } = mockQuery({ data: [], error: null })
        vi.mocked(supabase.from).mockReturnValue(query as never)

        await fetchExercises()

        expect(supabase.from).toHaveBeenCalledWith('exercises')
        expect(calls).toEqual([
            { method: 'select', args: ['exercises_id, name, category, is_active'] },
            { method: 'order', args: ['exercises_id', { ascending: true }] },
        ])
    })

    it('fetchActiveExercises は表示中の種目だけを表示順で取得すること', async () => {
        const { query, calls } = mockQuery({ data: [], error: null })
        vi.mocked(supabase.from).mockReturnValue(query as never)

        await fetchActiveExercises()

        expect(supabase.from).toHaveBeenCalledWith('exercises')
        expect(calls).toEqual([
            { method: 'select', args: ['exercises_id, name, category, is_active'] },
            { method: 'eq', args: ['is_active', true] },
            { method: 'order', args: ['exercises_id', { ascending: true }] },
        ])
    })

    it('fetchStatuses は全ステータスを表示順で取得すること', async () => {
        const { query, calls } = mockQuery({ data: [], error: null })
        vi.mocked(supabase.from).mockReturnValue(query as never)

        await fetchStatuses()

        expect(supabase.from).toHaveBeenCalledWith('statuses')
        expect(calls).toEqual([
            { method: 'select', args: ['id, name, statuses_id'] },
            { method: 'order', args: ['statuses_id', { ascending: true }] },
        ])
    })

    it('fetchRecordStatuses はレストポーズ・フォーム確認を除いて返すこと', async () => {
        const all = [
            { id: 's1', name: 'ウォームアップ', statuses_id: 1 },
            { id: 's2', name: 'メイン', statuses_id: 2 },
            { id: 's3', name: 'レストポーズ', statuses_id: 3 },
            { id: 's4', name: 'フォーム確認', statuses_id: 4 },
        ]
        const { query } = mockQuery({ data: all, error: null })
        vi.mocked(supabase.from).mockReturnValue(query as never)

        const { data, error } = await fetchRecordStatuses()

        expect(data?.map(s => s.name)).toEqual(['ウォームアップ', 'メイン'])
        expect(error).toBeNull()
    })
})
