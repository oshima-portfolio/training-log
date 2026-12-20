import type { Exercise } from '@/types/types'

/**
 * 種目一覧セクションの表示部品。
 *
 * なぜ分離するか: page.tsx を画面全体の組み立てだけにし、
 * 一覧の見た目の変更をこのファイルだけで読めるようにする。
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
  const visibleExercises = exercises.filter(ex => showInactiveExercises || ex.is_active)

  return (
    <section className="rounded-2xl border border-night-border bg-night-surface p-5">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold">種目（表示順）</h2>
        <label className="ml-auto flex items-center gap-2 text-sm text-night-muted">
          <input
            type="checkbox"
            checked={showInactiveExercises}
            onChange={e => onShowInactiveExercisesChange(e.target.checked)}
            className="h-4 w-4 accent-[#ff4d2e]"
          />
          非表示種目も表示
        </label>
        <button
          onClick={onAddExercise}
          aria-label="種目を追加"
          className="rounded-xl bg-accent px-4 py-2 font-semibold text-white transition hover:bg-accent-strong"
        >
          ＋ 追加
        </button>
      </div>
      <ul className="overflow-hidden rounded-xl border border-night-border">
        {visibleExercises.map((ex, index) => (
          <li
            key={ex.exercises_id}
            className={`flex items-center gap-3 px-4 py-3 ${index % 2 === 1 ? 'bg-night-raised' : ''} ${ex.is_active ? '' : 'opacity-50'}`}
          >
            <span className="w-8 shrink-0 text-center text-lg font-bold tabular-nums text-night-muted">
              {ex.exercises_id}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{ex.name}</span>
              <span className="block text-xs text-night-muted">
                {ex.category}
                {!ex.is_active && '・非表示中'}
              </span>
            </span>
            <button
              onClick={() => onEditExercise(ex)}
              aria-label={`${ex.name}を編集`}
              className="shrink-0 rounded-full border border-night-border px-3 py-1 text-xs font-medium transition hover:border-accent"
            >
              編集
            </button>
            <button
              onClick={() => onToggleExerciseActive(ex)}
              aria-label={`${ex.name}を${ex.is_active ? '非表示' : '再表示'}`}
              className={`shrink-0 rounded-full border border-night-border px-3 py-1 text-xs font-medium transition hover:border-accent ${ex.is_active ? 'text-accent-strong' : 'text-amber-gym'}`}
            >
              {ex.is_active ? '非表示' : '再表示'}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
