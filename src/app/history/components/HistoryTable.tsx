import type { WorkoutSet } from '@/types/types'
import { toJSTString, formatRecordedTime } from '@/utils/date'
import { useGuestGuard } from '@/components/AuthGuard'

/**
 * 履歴一覧の表示部品（UI刷新第2弾）。
 *
 * 何をしているか: トレーニングセットの履歴を、横スクロールの表ではなく
 * カード内の1記録1行で並べる。日付＋時刻（不明は「-」）・種目・
 * ステータスを左に、重量×回数を右に大きく表示し、セット番号・順序・
 * その日の体重・備考は補助行に添える。編集・削除ボタンは行末に置く。
 * 互換レイヤー頼みの明色クラスは使わず、night トークンを直接使う。
 * ゲストの削除遮断は従来どおり確認ダイアログの前に行う。
 */

type HistoryTableProps = {
    /** 表示するトレーニングセットデータ */
    sets: WorkoutSet[]
    /** 日付ごとの体重マップ */
    weights: Record<string, number>
    /** 削除時のコールバック */
    onDelete: (id: string) => Promise<void>
    /** 編集時のコールバック */
    onEdit: (set: WorkoutSet) => void
}

export default function HistoryTable({ sets, weights, onDelete, onEdit }: HistoryTableProps) {
    const blockGuest = useGuestGuard()
    const handleDelete = async (id: string) => {
        // ゲストは閲覧専用（確認ダイアログの前に止める）
        if (blockGuest()) return
        if (confirm('本当にこの記録を削除しますか？')) {
            await onDelete(id)
        }
    }

    if (sets.length === 0) {
        return (
            <p className="rounded-2xl border border-night-border bg-night-surface px-5 py-8 text-center text-night-muted">
                条件に一致するデータがありません
            </p>
        )
    }

    return (
        <div className="overflow-hidden rounded-2xl border border-night-border bg-night-surface">
            <ul>
                {sets.map((set, index) => {
                    const date = toJSTString(set.date)
                    const bodyWeight = weights[date]
                    return (
                        <li
                            key={set.id}
                            className={`px-5 py-3 ${index % 2 === 1 ? 'bg-night-raised' : ''}`}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-xs tabular-nums text-night-muted">
                                        {date} {formatRecordedTime(set.recorded_time)}
                                    </p>
                                    <p className="mt-0.5 truncate font-semibold">{set.exercise}</p>
                                    <p className="text-xs text-night-muted">
                                        {set.status}
                                        {set.set_number !== null && `・セット${set.set_number}`}
                                        {`・順序${set.exercise_order}`}
                                        {bodyWeight !== undefined && `・体重${bodyWeight}kg`}
                                    </p>
                                    {set.note && (
                                        <p className="mt-1 break-words text-xs text-night-muted">{set.note}</p>
                                    )}
                                </div>
                                <div className="shrink-0 text-right">
                                    <p className="text-xl font-bold tabular-nums">
                                        {set.weight}
                                        <span className="ml-0.5 text-xs font-medium text-night-muted">kg</span>
                                        <span className="mx-1 text-night-muted">×</span>
                                        {set.reps}
                                        <span className="ml-0.5 text-xs font-medium text-night-muted">回</span>
                                    </p>
                                    <p className="mt-1 whitespace-nowrap">
                                        <button
                                            onClick={() => onEdit(set)}
                                            aria-label={`${date} ${set.exercise}の記録を編集`}
                                            className="rounded-full border border-night-border px-3 py-1 text-xs font-medium transition hover:border-accent"
                                        >
                                            編集
                                        </button>
                                        <button
                                            onClick={() => handleDelete(set.id)}
                                            aria-label={`${date} ${set.exercise}の記録を削除`}
                                            className="ml-2 rounded-full border border-night-border px-3 py-1 text-xs font-medium text-accent-strong transition hover:border-accent"
                                        >
                                            削除
                                        </button>
                                    </p>
                                </div>
                            </div>
                        </li>
                    )
                })}
            </ul>
        </div>
    )
}
