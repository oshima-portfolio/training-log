import type { Status } from '@/types/types'

/**
 * ステータス一覧セクションの表示部品。
 *
 * なぜ分離するか: page.tsx を画面全体の組み立てだけにし、
 * 一覧テーブルの見た目の変更をこのファイルだけで読めるようにする。
 * 何をしているか: ステータスの一覧表示と、追加・編集・削除ボタンの配置まで。
 * データ取得や削除の実行は useMasterData 側が持ち、
 * ここは props のコールバックを呼ぶだけ。
 * ゲストでもボタンは同じに見せ、CUDの遮断は実行側で行う既存仕様のまま。
 */
type StatusSectionProps = {
  /** ステータス一覧（表示順 statuses_id の順で渡ってくる） */
  statuses: Status[]
  /** 「追加」ボタン（新規追加モーダルを開く） */
  onAddStatus: () => void
  /** 行の「編集」ボタン（編集モーダルを開く） */
  onEditStatus: (status: Status) => void
  /** 行の「削除」ボタン（UUID主キーを渡して削除を実行する） */
  onDeleteStatus: (id: string) => void
}

export function StatusSection({
  statuses,
  onAddStatus,
  onEditStatus,
  onDeleteStatus,
}: StatusSectionProps) {
  return (
    <section className="bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-gray-700">📌 ステータス一覧</h2>
        <button
          onClick={onAddStatus}
          className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition flex items-center gap-2"
        >
          <span>+</span> 追加
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ステータス名</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {statuses.map(st => (
              <tr key={st.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{st.statuses_id}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{st.name}</td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button
                    onClick={() => onEditStatus(st)}
                    className="text-indigo-600 hover:text-indigo-900 mr-4"
                  >
                    編集
                  </button>
                  <button
                    onClick={() => onDeleteStatus(st.id)}
                    className="text-red-600 hover:text-red-900"
                  >
                    削除
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
