import type { PostgrestError } from '@supabase/supabase-js'

/**
 * Supabase/PostgRESTが1回の取得で返す最大行数（デフォルト上限）
 */
export const SETS_PAGE_SIZE = 1000

type SetsQueryResult<T> = {
    data: T[] | null
    error: PostgrestError | null
}

/**
 * テーブルの全件をページング取得する
 *
 * PostgRESTのデフォルト上限（1000行）を超える記録があるため、
 * range()で1000件ずつ繰り返し取得し、取得件数が1000未満になったら終了する。
 * 呼び出し側は既存のselect・絞り込み・並び順を維持したまま、
 * 最後にrange(from, to)を付けたクエリを返すこと。
 * ページングで重複・欠落が起きないよう、並び順の最後に
 * 一意なキー（id等）を含めること。
 *
 * @param buildQuery range(from, to)を適用したクエリを返す関数
 * @returns 全件分のdataとerror（Supabaseの取得結果と同じ形）。
 *          途中でエラーになった場合は部分的なデータを返さずdataをnullにする
 */
export const fetchAllRows = async <T>(
    buildQuery: (from: number, to: number) => PromiseLike<SetsQueryResult<T>>
): Promise<SetsQueryResult<T>> => {
    const all: T[] = []

    for (let from = 0; ; from += SETS_PAGE_SIZE) {
        const { data, error } = await buildQuery(from, from + SETS_PAGE_SIZE - 1)

        if (error) {
            return { data: null, error }
        }

        const page = data ?? []
        all.push(...page)

        if (page.length < SETS_PAGE_SIZE) {
            return { data: all, error: null }
        }
    }
}

/**
 * setsテーブル用に付けた従来の名前（既存の呼び出し・テスト互換用）
 */
export const fetchAllSets = fetchAllRows
