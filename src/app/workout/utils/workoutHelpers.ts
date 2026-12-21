import { supabase } from '@/lib/supabase'
import { resolveRecordedTime } from '@/utils/date'

/**
 * ワークアウトフォームのバリデーション
 * 
 * フォームの必須項目がすべて入力されているかチェックします。
 * メインセットの場合はセット番号も必須となります。
 * 
 * @param exercise - 種目名
 * @param status - ステータス
 * @param weight - 重量
 * @param reps - 回数
 * @param exerciseOrder - 種目順序
 * @param setNumber - セット番号（メインの場合のみ必須）
 * @returns {boolean} バリデーション成功の場合true
 */
export const validateWorkoutForm = (
    exercise: string,
    status: string,
    weight: string,
    reps: string,
    exerciseOrder: string,
    setNumber: string
): boolean => {
    // 基本的な必須項目チェック
    if (!exercise || !status || !weight || !reps || !exerciseOrder) {
        return false
    }

    // メインセットの場合はセット番号も必須
    if (status === 'メイン' && !setNumber) {
        return false
    }

    return true
}

/** submitWorkoutData の結果。duplicate は冪等キーで既に記録済みだった場合 true */
export type SubmitWorkoutResult =
    | { success: true; duplicate: boolean }
    | { success: false; error: string }

/**
 * ワークアウトデータをデータベースに登録
 * 
 * フォームの入力値を使用してデータベースにトレーニング記録を保存します。
 * 
 * @param today - 記録日
 * @param exercise - 種目名
 * @param status - ステータス
 * @param weight - 重量
 * @param reps - 回数
 * @param note - 備考
 * @param setNumber - セット番号
 * @param exerciseOrder - 種目順序
 * @param clientRequestId - 冪等キー（同じ送信の再試行では同じ値を渡す）
 * @returns 登録結果。冪等キーのユニーク違反（23505）は
 *   「既に記録済み」として success 扱いし、duplicate: true で区別する
 */
export const submitWorkoutData = async (
    today: string,
    exercise: string,
    status: string,
    weight: string,
    reps: string,
    note: string,
    setNumber: string,
    exerciseOrder: string,
    clientRequestId: string
): Promise<SubmitWorkoutResult> => {
    const { error } = await supabase.from('sets').insert([
        {
            date: today,
            exercise,
            status,
            weight: Number(weight),
            reps: Number(reps),
            note,
            set_number: status === 'メイン' ? Number(setNumber) : null,
            exercise_order: Number(exerciseOrder),
            // 記録日が今日のときだけ現在時刻（JST）を残す。過去日付の
            // 後入れ登録は時刻なし（null）で、レストの読み取りを誤らせない
            recorded_time: resolveRecordedTime(today),
            // 冪等キー。通信失敗などで同じ送信を再試行しても、
            // 部分ユニークインデックス sets_client_request_id_key が
            // 二重登録を防ぐ（次期候補3、2026-12-21）
            client_request_id: clientRequestId
        }
    ])

    if (error) {
        // ユニーク違反 = 同じ冪等キーの記録が既に入っている。
        // 前回の送信が実は届いていたケースなので、失敗ではなく
        // 記録済みとして成功扱いにする
        if (error.code === '23505') {
            return { success: true, duplicate: true }
        }
        return { success: false, error: error.message }
    }

    return { success: true, duplicate: false }
}
