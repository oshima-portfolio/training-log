import type { WeightHistoryEntry } from '@/types/types'

/**
 * 体重履歴の表示部品（UI刷新第2弾）。
 *
 * 何をしているか: 直近1ヶ月の体重記録をカード内の行で並べる。
 * 日付・体重を主役にし、前週比・先月比は補助文字で添える。
 * 差分の色分けは従来どおり（増加: 赤系、減少: 青系、変化なし: 補助色）。
 * 互換レイヤー頼みの明色クラスは使わず、night トークンを直接使う。
 */

type WeightHistoryTableProps = {
    /** 体重履歴データ */
    data: WeightHistoryEntry[]
}

/** 差分を色付きでフォーマット（null は「—」） */
const formatDiff = (diff: string | null) => {
    if (diff === null) return <span className="text-night-muted">—</span>

    const num = parseFloat(diff)
    const color =
        num > 0
            ? 'text-accent-strong' // 増加はオレンジレッド系
            : num < 0
                ? 'text-sky-300' // 減少は青系
                : 'text-night-muted' // 変化なしは補助色

    return (
        <span className={color}>
            {num > 0 ? '+' : ''}
            {diff} kg
        </span>
    )
}

export default function WeightHistoryTable({ data }: WeightHistoryTableProps) {
    if (data.length === 0) {
        return <p className="text-night-muted">まだ記録がありません</p>
    }

    return (
        <div className="overflow-hidden rounded-2xl border border-night-border bg-night-surface">
            <ul>
                {data.map((entry, index) => (
                    <li
                        key={entry.date}
                        className={`px-5 py-3 ${index % 2 === 1 ? 'bg-night-raised' : ''}`}
                    >
                        <div className="flex items-baseline justify-between">
                            <span className="text-sm text-night-muted">{entry.date}</span>
                            <span className="text-xl font-semibold tabular-nums">
                                {entry.weight.toFixed(1)}
                                <span className="ml-1 text-xs font-medium text-night-muted">kg</span>
                            </span>
                        </div>
                        <p className="mt-1 text-right text-xs tabular-nums">
                            <span className="text-night-muted">前週比 </span>
                            {formatDiff(entry.diffFromLastWeek)}
                            <span className="ml-3 text-night-muted">先月比 </span>
                            {formatDiff(entry.diffFromLastMonth)}
                        </p>
                    </li>
                ))}
            </ul>
        </div>
    )
}
