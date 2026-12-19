import type { MonthlyAverage } from '@/types/types'

/**
 * 月別平均体重の表示部品（UI刷新第2弾）。
 *
 * 何をしているか: 月ごとの平均体重を、表ではなくカード内の行で並べる。
 * 年月は「2026年12月」形式、平均は右に大きく表示する。
 * 互換レイヤー頼みの明色クラスは使わず、night トークンを直接使う。
 */

type MonthlyAverageTableProps = {
    /** 月別平均データ */
    data: MonthlyAverage[]
}

/** 'YYYY-MM' を 'YYYY年M月' にする */
const formatMonth = (month: string) => {
    const [year, m] = month.split('-')
    return `${year}年${Number(m)}月`
}

export default function MonthlyAverageTable({ data }: MonthlyAverageTableProps) {
    if (data.length === 0) {
        return <p className="text-night-muted">データがありません</p>
    }

    return (
        <div className="overflow-hidden rounded-2xl border border-night-border bg-night-surface">
            <div className="flex items-center justify-between border-b border-night-border px-5 py-2 text-xs text-night-muted">
                <span>月</span>
                <span>平均</span>
            </div>
            <ul>
                {data.map((entry, index) => (
                    <li
                        key={entry.month}
                        className={`flex items-center justify-between px-5 py-3 ${index % 2 === 1 ? 'bg-night-raised' : ''}`}
                    >
                        <span className="text-sm">{formatMonth(entry.month)}</span>
                        <span className="text-lg font-semibold tabular-nums">
                            {entry.average}
                            <span className="ml-1 text-xs font-medium text-night-muted">kg</span>
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    )
}
