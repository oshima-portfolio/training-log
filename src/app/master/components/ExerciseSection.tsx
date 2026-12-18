import type { Exercise } from '@/types/types'

/**
 * 種目一覧セクションの表示部品。
 *
 * なぜ分離するか: page.tsx を画面全体の組み立てだけにし、
 * 一覧テーブルの見た目の変更をこのファイルだけで読めるようにする。
 * 何をしているか: 種目の一覧表示、非表示種目の表示切替チェック、
 * 追加・編集・表示切替ボタンの配置まで。データ取得や保存の実行は
 * useMasterData 側が持ち、ここは props のコールバックを呼ぶだけ。
 * ゲストでもボタンは同じに見せ、CUDの遮断は実行側で行う既存仕様のまま。
 */
type ExerciseSectionProps = {
  /** 種目一覧（非表示種目を含む全件。絞り込みはこの中で行う） */
  exercises: Exercise[]
  /** 非表示種目も一覧に出すかどうか */
  showInactiveExercises: boolean
  /** 非表示種目の表示切替チェックの変更 */
  onShowInactiveExercisesChange: (show: boolean) => void
  /** 「追加」ボタン（新規追加モーダルを開く） */
  onAddExercise: () => void
  /** 行の「編集」ボタン（編集モーダルを開く） */
  onEditExercise: (exercise: Exercise) => void
  /** 行の「非表示／再表示」ボタン（表示状態の切替を実行する） */
  onToggleExerciseActive: (exercise: Exercise) => void
}

export function ExerciseSection({
  exercises,
  showInactiveExercises,
  onShowInactiveExercisesChange,
  onAddExercise,
  onEditExercise,
  onToggleExerciseActive,
}: ExerciseSectionProps) {
  return (
    <section className="bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-gray-700">🏋️‍♂️ 種目一覧</h2>
        <label className="flex items-center gap-2 text-sm text-gray-600">
          <input
            type="checkbox"
            checked={showInactiveExercises}
            onChange={e => onShowInactiveExercisesChange(e.target.checked)}
          />
          非表示種目も表示
        </label>
        <button
          onClick={onAddExercise}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition flex items-center gap-2"
        >
          <span>+</span> 追加
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">種目名</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">カテゴリ</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {exercises.filter(ex => showInactiveExercises || ex.is_active).map(ex => (
              <tr key={ex.exercises_id} className={ex.is_active ? 'hover:bg-gray-50' : 'bg-gray-100 opacity-60'}>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{ex.exercises_id}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{ex.name}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{ex.category}</td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button
                    onClick={() => onEditExercise(ex)}
                    className="text-indigo-600 hover:text-indigo-900 mr-4"
                  >
                    編集
                  </button>
                  <button
                    onClick={() => onToggleExerciseActive(ex)}
                    className={ex.is_active ? 'text-red-600 hover:text-red-900' : 'text-green-600 hover:text-green-900'}
                  >
                    {ex.is_active ? '非表示' : '再表示'}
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
