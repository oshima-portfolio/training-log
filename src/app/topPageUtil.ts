// 型定義
// 種目マスタ
export type ExerciseMaster = {
    name: string
    // DB上はnull許容。nullの種目は部位判定の対象外にする
    category: string | null
}

// トレーニング記録 
export type RawSet = {
    // 欠損した記録も受け取り、関数側で無視する
    exercise?: string
    date?: string
    // 種目と日付以外のデータは何であっても許容する
    [key: string]: unknown
}

// BIG3はマスタのカテゴリより優先して部位を決める（従来仕様）
export const PART_OVERRIDES: Record<string, string> = {
    'ベンチプレス': '胸',
    'デッドリフト': '背中',
    'スクワット': '脚',
}

/**
 * 部位ごとに、その部位に属する種目名をまとめる。
 * トップ画面が部位ごとの最新記録だけを取得するために使う
 * （全履歴を取得せず、部位の数だけ最新1件を引く。候補5）。
 * BIG3はマスタに無くても・非表示でも従来どおり部位判定の対象にする。
 */
export function groupExerciseNamesByPart(exercisesData: ExerciseMaster[]): Record<string, string[]> {
    const byPart: Record<string, string[]> = {}
    const add = (part: string, name: string) => {
        byPart[part] = byPart[part] ?? []
        if (!byPart[part].includes(name)) byPart[part].push(name)
    }
    exercisesData.forEach(ex => {
        const part = PART_OVERRIDES[ex.name] || ex.category
        if (part) add(part, ex.name)
    })
    Object.entries(PART_OVERRIDES).forEach(([name, part]) => add(part, name))
    return byPart
}

/**
 * 過去の全記録から各部位の最終トレーニング日を特定し、
 * 今日までの経過日数を計算してソートしたリストを返す関数
 */
export function calculatePartDaysAgo(
    exercisesData: ExerciseMaster[],
    setsData: RawSet[],
    todayStr: string
) {
    // 種目マスタから種目名(key):部位(value)の辞書を作成
    const exerciseToCategory: Record<string, string> = {}
    exercisesData.forEach(ex => {
        if (ex.category) exerciseToCategory[ex.name] = ex.category
    })

    const overrides = PART_OVERRIDES

    // 各部位毎の最新トレーニング日を記録する辞書
    const latestDatesByPart: Record<string, string> = {}

    // 取得した全トレーニング記録(setsData)を1つずつループして解析
    setsData.forEach(set => {
        const exercise = set.exercise
        if (!exercise) return

        // 日付がない、または無効な日付の場合はスキップ
        if (!set.date || isNaN(new Date(set.date).getTime())) return

        // 種目名から部位を特定（BIG3優先ルール → 通常マスタの順で適用）
        const category = overrides[exercise] || exerciseToCategory[exercise]

        // 種目が存在しない場合はそのレコードは強制終了
        if (!category) return

        // 各部位に対しトレーニング日付が無い場合は日付を記載する
        if (!latestDatesByPart[category]) {
            latestDatesByPart[category] = set.date
        } else {
            // トレーニング日付がより最新の場合は上書きする
            if (new Date(set.date) > new Date(latestDatesByPart[category])) {
                latestDatesByPart[category] = set.date
            }
        }
    })

    // 今日の日付を取得
    const today = new Date(todayStr)
    if (isNaN(today.getTime())) return []

    // 経過日数を計算
    const records = Object.entries(latestDatesByPart).map(([part, date]) => {
        const daysAgo = Math.floor(
            (today.getTime() - new Date(date).getTime()) / (1000 * 60 * 60 * 24)
        )
        return { part, daysAgo }
    })

    // 経過日数が長い順にソート
    records.sort((a, b) => b.daysAgo - a.daysAgo)

    return records
}