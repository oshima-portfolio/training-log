import type { Exercise } from '@/types/types'

/**
 * 履歴フィルターコンポーネント
 * 
 * 種目、ステータス、期間でトレーニング履歴を絞り込むためのフィルターUI。
 */

type HistoryFilterProps = {
    /** 種目フィルター値 */
    filterExercise: string
    /** 種目フィルター変更ハンドラ */
    onExerciseChange: (value: string) => void
    /** ステータスフィルター値 */
    filterStatus: string
    /** ステータスフィルター変更ハンドラ */
    onStatusChange: (value: string) => void
    /** 開始日フィルター値 */
    filterStartDate: string
    /** 開始日フィルター変更ハンドラ */
    onStartDateChange: (value: string) => void
    /** 終了日フィルター値 */
    filterEndDate: string
    /** 終了日フィルター変更ハンドラ */
    onEndDateChange: (value: string) => void
    /** 種目マスタデータ */
    exercises: Exercise[]
    /** ステータスマスタデータ */
    statuses: string[]
    /** フィルター実行ハンドラ */
    onFilter: () => void
}

export default function HistoryFilter({
    filterExercise,
    onExerciseChange,
    filterStatus,
    onStatusChange,
    filterStartDate,
    onStartDateChange,
    filterEndDate,
    onEndDateChange,
    exercises,
    statuses,
    onFilter
}: HistoryFilterProps) {
    return (
        <section className="rounded-2xl border border-night-border bg-night-surface p-5">
            {/* 検索フォーム（種目・ステータスはプルダウンのまま。
                ピル化すると種目数が多いときにタップ・スクロールが増えるため） */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                {/* 種目フィルター */}
                <div>
                    <label htmlFor="history-filter-exercise" className="mb-1 block text-sm text-night-muted">種目</label>
                    <select
                        id="history-filter-exercise"
                        value={filterExercise}
                        onChange={e => onExerciseChange(e.target.value)}
                        className="w-full rounded-xl border border-night-border bg-night-raised p-2 focus:outline-none focus:ring-2 focus:ring-accent"
                    >
                        <option value="">すべて</option>
                        {exercises.map(ex => (
                            <option key={ex.exercises_id} value={ex.name}>
                                【{ex.category}】 {ex.name}
                            </option>
                        ))}
                    </select>
                </div>

                {/* ステータスフィルター */}
                <div>
                    <label htmlFor="history-filter-status" className="mb-1 block text-sm text-night-muted">ステータス</label>
                    <select
                        id="history-filter-status"
                        value={filterStatus}
                        onChange={e => onStatusChange(e.target.value)}
                        className="w-full rounded-xl border border-night-border bg-night-raised p-2 focus:outline-none focus:ring-2 focus:ring-accent"
                    >
                        <option value="">すべて</option>
                        {statuses.map(name => (
                            <option key={name} value={name}>
                                {name}
                            </option>
                        ))}
                    </select>
                </div>

                {/* 開始日フィルター */}
                <div>
                    <label htmlFor="history-filter-start-date" className="mb-1 block text-sm text-night-muted">開始日</label>
                    <input
                        id="history-filter-start-date"
                        type="date"
                        value={filterStartDate}
                        onChange={e => onStartDateChange(e.target.value)}
                        className="w-full rounded-xl border border-night-border bg-night-raised p-2 focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                </div>

                {/* 終了日フィルター */}
                <div>
                    <label htmlFor="history-filter-end-date" className="mb-1 block text-sm text-night-muted">終了日</label>
                    <input
                        id="history-filter-end-date"
                        type="date"
                        value={filterEndDate}
                        onChange={e => onEndDateChange(e.target.value)}
                        className="w-full rounded-xl border border-night-border bg-night-raised p-2 focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                </div>
            </div>

            {/* 絞り込みボタン */}
            <button
                onClick={onFilter}
                className="mt-4 rounded-xl bg-accent px-6 py-2 font-semibold text-white transition hover:bg-accent-strong"
            >
                絞り込む
            </button>
            <p className="mt-2 text-xs text-night-muted">直近100件を表示中・絞り込みは全期間</p>
        </section>
    )
}
