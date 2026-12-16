import type { PostgrestError } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import type { Exercise, Status } from '@/types/types'

/**
 * マスタデータ（種目・ステータス）の取得を集約するモジュール
 *
 * 以前は各画面が個別に exercises / statuses を取得していて、
 * 取得列・並び順・is_active の絞り込みが画面ごとにばらついていた。
 * ここに集約し、並び順は常に表示順キー（exercises_id / statuses_id）の昇順に統一する。
 * 戻り値は Supabase の取得結果と同じ { data, error } の形で、
 * エラー表示（Toast 等）は呼び出し側の責務のままにする。
 */

type QueryResult<T> = {
    data: T[] | null
    error: PostgrestError | null
}

/** 種目名とカテゴリだけの最小形（トップ画面の部位判定用） */
export type ExerciseCategory = {
    name: string
    /** DB上はnull許容 */
    category: string | null
}

/**
 * 表示中の種目の名前とカテゴリを取得する（トップ画面用）
 * 非表示（is_active = false）の種目は部位判定の対象から外す。
 */
export const fetchActiveExerciseCategories = async (): Promise<QueryResult<ExerciseCategory>> => {
    return supabase
        .from('exercises')
        .select('name, category')
        .eq('is_active', true)
        .order('exercises_id', { ascending: true })
}

/**
 * 全種目を取得する（グラフ・履歴・マスタ画面用）
 * 非表示の種目も含める。過去記録に残る種目名の表示・管理に必要なため。
 */
export const fetchExercises = async (): Promise<QueryResult<Exercise>> => {
    return supabase
        .from('exercises')
        .select('exercises_id, name, category, is_active')
        .order('exercises_id', { ascending: true })
}

/**
 * 表示中の種目だけを取得する（記録画面用）
 * 非表示の種目は記録時の選択肢に出さない。
 */
export const fetchActiveExercises = async (): Promise<QueryResult<Exercise>> => {
    return supabase
        .from('exercises')
        .select('exercises_id, name, category, is_active')
        .eq('is_active', true)
        .order('exercises_id', { ascending: true })
}

/**
 * 全ステータスを表示順で取得する（記録・履歴・マスタ画面共通）
 * 履歴画面は名前だけ使うが、並び順を他画面と揃えるため同じ取得を使う。
 */
export const fetchStatuses = async (): Promise<QueryResult<Status>> => {
    return supabase
        .from('statuses')
        .select('id, name, statuses_id')
        .order('statuses_id', { ascending: true })
}
