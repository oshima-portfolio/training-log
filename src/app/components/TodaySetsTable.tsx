import type { TodaySet } from '../hooks/useTopPageData'

/**
 * トップ画面「今日の記録」テーブルの表示部品。
 *
 * なぜ分離するか: page.tsx を画面全体の組み立てだけにし、テーブルの
 * 見た目の変更をこのファイルだけで読めるようにする。
 * 何をしているか: 今日実施したセット（メイン・レストポーズ）を
 * 受け取った順序のまま一覧表示するだけ。取得と種目順のソートは
 * useTopPageData 側が持つ。
 */
type TodaySetsTableProps = {
  /** 今日の記録（種目順にソート済み） */
  todaySets: TodaySet[]
}

export function TodaySetsTable({ todaySets }: TodaySetsTableProps) {
  return (
    <div className="bg-night-surface border border-night-border rounded-lg shadow p-4 w-full max-w-3xl">
      <h2 className="text-lg font-semibold mb-4">今日の記録</h2>
      <table className="min-w-full table-auto border border-night-border text-sm">
        <thead className="bg-night-raised">
          <tr>
            <th className="border px-3 py-2 text-left">種目</th>
            <th className="border px-3 py-2 text-right">重量 (kg)</th>
            <th className="border px-3 py-2 text-right">セット番号</th>
            <th className="border px-3 py-2 text-right">レップ数</th>
          </tr>
        </thead>
        <tbody>
          {todaySets.map((set, idx) => (
            <tr key={idx} className="hover:bg-night-raised">
              <td className="border px-3 py-2">{set.exercise}</td>
              <td className="border px-3 py-2 text-right">{set.weight}</td>
              <td className="border px-3 py-2 text-right">{set.set_number ?? '—'}</td>
              <td className="border px-3 py-2 text-right">{set.reps}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
