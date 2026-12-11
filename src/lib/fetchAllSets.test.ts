import { describe, it, expect, vi } from 'vitest'
import { fetchAllSets, SETS_PAGE_SIZE } from './fetchAllSets'

describe('fetchAllSets', () => {
    it('1000件を超える記録をページングして全件取得すべき', async () => {
        const rows = Array.from({ length: 2359 }, (_, i) => ({ id: i }))
        const buildQuery = vi.fn(async (from: number, to: number) => ({
            data: rows.slice(from, to + 1),
            error: null,
        }))

        const { data, error } = await fetchAllSets(buildQuery)

        expect(error).toBeNull()
        expect(data).toHaveLength(2359)
        expect(data?.[0]).toEqual({ id: 0 })
        expect(data?.[2358]).toEqual({ id: 2358 })
        expect(buildQuery.mock.calls).toEqual([
            [0, SETS_PAGE_SIZE - 1],
            [SETS_PAGE_SIZE, SETS_PAGE_SIZE * 2 - 1],
            [SETS_PAGE_SIZE * 2, SETS_PAGE_SIZE * 3 - 1],
        ])
    })

    it('ちょうど1000件の場合は空の次ページを確認して終了すべき', async () => {
        const rows = Array.from({ length: SETS_PAGE_SIZE }, (_, i) => ({ id: i }))
        const buildQuery = vi.fn(async (from: number, to: number) => ({
            data: rows.slice(from, to + 1),
            error: null,
        }))

        const { data, error } = await fetchAllSets(buildQuery)

        expect(error).toBeNull()
        expect(data).toHaveLength(SETS_PAGE_SIZE)
        expect(buildQuery).toHaveBeenCalledTimes(2)
    })

    it('途中でエラーになった場合は部分的なデータを返さないべき', async () => {
        const rows = Array.from({ length: SETS_PAGE_SIZE }, (_, i) => ({ id: i }))
        const dbError = { message: 'boom' }
        const buildQuery = vi.fn(async (from: number, to: number) =>
            from === 0
                ? { data: rows.slice(from, to + 1), error: null }
                : { data: null, error: dbError as never }
        )

        const { data, error } = await fetchAllSets(buildQuery)

        expect(data).toBeNull()
        expect(error).toBe(dbError)
    })
})
