import { addDaysToDateString } from '@/utils/date'

/**
 * グラフ画面（事実だけを並べる構成）の集計純粋関数群。
 *
 * 何をしているか:
 * - 実施日数: 直近12週を月曜始まりの週に分け、週ごとの実施日数を数える
 * - 体重: 記録を週平均に平滑化し、最新値と目標までの残りを出す
 *
 * 評価・励ましの文言は作らない。数値だけを返し、表示は画面側が担う。
 * today は引数で受け取るため、テストでは固定日で検証できる。
 */

/** 週の開始日（月曜日）の日付文字列を返す */
export const weekStartOf = (dateStr: string): string => {
  const [year, month, day] = dateStr.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  // getUTCDay: 日曜=0。月曜始まりにするため (day + 6) % 7 日戻す
  const offset = (date.getUTCDay() + 6) % 7
  return addDaysToDateString(dateStr, -offset)
}

export type WeeklyActivity = {
  /** 週の開始日（月曜日、YYYY-MM-DD） */
  weekStart: string
  /** その週にトレーニングした日数（同じ日の複数記録は1日） */
  days: number
}

export type ActivitySummary = {
  /** 直近12週（古い順、今週が最後） */
  weeks: WeeklyActivity[]
  /** 今週の実施日数 */
  thisWeekDays: number
  /** 直近4週（今週含む）の実施日数 */
  last4WeeksDays: number
  /** 直近12週（今週含む）の実施日数 */
  last12WeeksDays: number
}

/**
 * 記録日の一覧から直近12週の実施日数を集計する。
 * 実施のない週も days=0 で含める（画面側で薄色のバーとして置く）。
 */
export const summarizeActivity = (recordDates: string[], today: string): ActivitySummary => {
  const thisWeekStart = weekStartOf(today)
  const uniqueDates = new Set(recordDates)

  const weeks: WeeklyActivity[] = []
  for (let i = 11; i >= 0; i--) {
    const weekStart = addDaysToDateString(thisWeekStart, -7 * i)
    let days = 0
    for (let d = 0; d < 7; d++) {
      if (uniqueDates.has(addDaysToDateString(weekStart, d))) days++
    }
    weeks.push({ weekStart, days })
  }

  const sumLast = (n: number) => weeks.slice(-n).reduce((sum, w) => sum + w.days, 0)
  return {
    weeks,
    thisWeekDays: weeks[weeks.length - 1].days,
    last4WeeksDays: sumLast(4),
    last12WeeksDays: sumLast(12),
  }
}

export type WeightPoint = {
  /** 週の開始日（月曜日、YYYY-MM-DD） */
  weekStart: string
  /** その週の体重記録の平均（kg、小数1桁） */
  average: number
}

export type WeightSummary = {
  /** 最新の体重記録（kg）。記録がなければ null */
  latest: number | null
  /** 最新記録の日付。記録がなければ null */
  latestDate: string | null
  /** 目標までの残り（kg、0未満にはならない）。記録がなければ null */
  remainingToGoal: number | null
  /** 週平均の推移（古い順、記録のある週だけ） */
  weeklyAverages: WeightPoint[]
}

/**
 * 体重記録から最新値・目標までの残り・週平均の推移を集計する。
 * 週平均にすることで日々の上下ではなく推移が見えるようにする。
 */
export const summarizeWeight = (
  records: { date: string; weight: number }[],
  goalKg: number
): WeightSummary => {
  if (records.length === 0) {
    return { latest: null, latestDate: null, remainingToGoal: null, weeklyAverages: [] }
  }

  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date))
  const latestRecord = sorted[sorted.length - 1]

  const byWeek = new Map<string, number[]>()
  for (const record of sorted) {
    const weekStart = weekStartOf(record.date)
    const list = byWeek.get(weekStart) ?? []
    list.push(record.weight)
    byWeek.set(weekStart, list)
  }
  const weeklyAverages: WeightPoint[] = [...byWeek.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([weekStart, weights]) => ({
      weekStart,
      average: Math.round((weights.reduce((s, w) => s + w, 0) / weights.length) * 10) / 10,
    }))

  return {
    latest: latestRecord.weight,
    latestDate: latestRecord.date,
    remainingToGoal: Math.max(0, Math.round((goalKg - latestRecord.weight) * 10) / 10),
    weeklyAverages,
  }
}

/** 種目カード集計の元になる1セット分（メインセット判定に set_number を使う） */
export type ExerciseSetRecord = {
  date: string
  exercise: string
  weight: number
  reps: number
  set_number: number | null
}

/** 1日分の記録（同じ種目・同じ日のメインセット群） */
export type ExerciseSession = {
  date: string
  sets: { weight: number; reps: number; setNumber: number }[]
}

export type ExerciseCardData = {
  name: string
  /** 最新の記録日とその日のセット */
  latest: ExerciseSession
  /** 最新記録の4週前以前で最も新しい記録。なければ null */
  fourWeeksAgo: ExerciseSession | null
  /** 直近12週の推移（日ごとのボリューム＝重量×回数の合計、古い順） */
  trend: { label: string; value: number }[]
}

export type PastExercise = {
  name: string
  /** 取得範囲内での最新記録日 */
  lastDate: string
}

export type ExerciseSummary = {
  /** いまの種目（表示中かつ直近8週に記録あり、直近記録順） */
  current: ExerciseCardData[]
  /** 過去の種目（非表示、または8週以上記録なし） */
  past: PastExercise[]
}

/**
 * 種目マスタとセット記録から種目カードを集計する（第2段階）。
 * 種目名は固定せずマスタから出すため、種目の追加・入れ替えに追従する。
 * 集計対象はメインセット（set_number が付いた行）だけ。
 */
export const summarizeExercises = (
  exercises: { name: string; is_active: boolean }[],
  sets: ExerciseSetRecord[],
  today: string
): ExerciseSummary => {
  const mainSets = sets.filter(
    (s): s is ExerciseSetRecord & { set_number: number } => s.set_number !== null
  )

  // 種目 → 日付 → セット群
  const byExercise = new Map<string, Map<string, ExerciseSession['sets']>>()
  for (const set of mainSets) {
    const byDate = byExercise.get(set.exercise) ?? new Map()
    const list = byDate.get(set.date) ?? []
    list.push({ weight: set.weight, reps: set.reps, setNumber: set.set_number })
    byDate.set(set.date, list)
    byExercise.set(set.exercise, byDate)
  }

  const sessionsOf = (name: string): ExerciseSession[] =>
    [...(byExercise.get(name)?.entries() ?? [])]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, sessionSets]) => ({
        date,
        sets: [...sessionSets].sort((a, b) => a.setNumber - b.setNumber),
      }))

  const recentThreshold = addDaysToDateString(today, -7 * 8)
  const trendStart = addDaysToDateString(weekStartOf(today), -7 * 11)

  const current: ExerciseCardData[] = []
  const past: PastExercise[] = []

  for (const exercise of exercises) {
    const sessions = sessionsOf(exercise.name)
    if (sessions.length === 0) continue
    const latest = sessions[sessions.length - 1]

    if (exercise.is_active && latest.date >= recentThreshold) {
      const fourWeeksBeforeLatest = addDaysToDateString(latest.date, -28)
      const older = sessions.filter(s => s.date <= fourWeeksBeforeLatest)
      current.push({
        name: exercise.name,
        latest,
        fourWeeksAgo: older.length > 0 ? older[older.length - 1] : null,
        trend: sessions
          .filter(s => s.date >= trendStart)
          .map(s => ({
            label: s.date.slice(5).replace('-', '/'),
            // 重量は長く固定されるため、推移は回数の伸びも見える
            // ボリューム（メインセットの重量×回数の合計）で出す
            value:
              Math.round(s.sets.reduce((sum, set) => sum + set.weight * set.reps, 0) * 10) / 10,
          })),
      })
    } else {
      past.push({ name: exercise.name, lastDate: latest.date })
    }
  }

  current.sort((a, b) => b.latest.date.localeCompare(a.latest.date))
  past.sort((a, b) => b.lastDate.localeCompare(a.lastDate))
  return { current, past }
}

/** セッションの表示文字列（例: 17.5kg × 10・9・9） */
export const formatSession = (session: ExerciseSession): string => {
  const weights = new Set(session.sets.map(s => s.weight))
  if (weights.size === 1) {
    return `${session.sets[0].weight}kg × ${session.sets.map(s => s.reps).join('・')}`
  }
  return session.sets.map(s => `${s.weight}kg×${s.reps}`).join(' / ')
}
