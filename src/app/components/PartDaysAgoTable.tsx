import type { PartDaysAgo } from '../hooks/useTopPageData'

/**
 * トップ画面「トレーニング頻度」テーブルの表示部品。
 *
 * なぜ分離するか: page.tsx を画面全体の組み立てだけにし、テーブルの
 * 見た目の変更をこのファイルだけで読めるようにする。
 * 何をしているか: 部位ごとの経過日数を一覧表示するだけ。
 * 経過日数の計算と取得は useTopPageData 側が持つ。
 */
type PartDaysAgoTableProps = {
  /** 部位ごとの経過日数（経過日数が長い順。空なら「データがありません」を表示） */
  partDaysAgo: PartDaysAgo[]
}

export function PartDaysAgoTable({ partDaysAgo }: PartDaysAgoTableProps) {
  return (
    <div className="bg-night-surface border border-night-border rounded-lg shadow p-4 w-full max-w-3xl">
      <h2 className="text-lg font-semibold mb-4">トレーニング頻度</h2>
      <table className="min-w-full table-auto border border-night-border text-sm">
        <thead className="bg-night-raised">
          <tr>
            <th className="border px-3 py-2 text-left">部位</th>
            <th className="border px-3 py-2 text-right">経過日数</th>
          </tr>
        </thead>
        <tbody>
          {/* データがあれば部位の数だけ行を表示し、空ならメッセージの1行だけを表示する */}
          {partDaysAgo.length > 0 ? (
            partDaysAgo.map(record => (
              <tr key={record.part} className="hover:bg-night-raised">
                <td className="border px-3 py-2">{record.part}</td>
                <td className="border px-3 py-2 text-right">{record.daysAgo} 日前</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={2} className="border px-3 py-2 text-center text-night-muted">
                データがありません
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
