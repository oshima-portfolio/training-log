import { Modal } from '@/components/Modal'
import type { ExerciseForm } from '../hooks/useMasterData'

/**
 * 種目の追加・編集モーダルの表示部品。
 *
 * なぜ分離するか: page.tsx を画面全体の組み立てだけにし、
 * 入力フォームの見た目の変更をこのファイルだけで読めるようにする。
 * 何をしているか: 種目ID・種目名・カテゴリの入力欄と、
 * キャンセル／追加・更新ボタンの配置まで。フォーム状態の保持と
 * 保存の実行（重複チェック・名称変更RPC・ゲスト遮断）は
 * useMasterData 側が持ち、ここは props 経由で値を渡し合うだけ。
 */
type ExerciseModalProps = {
  /** モーダルが開いているかどうか */
  isOpen: boolean
  /** 既存種目の編集かどうか（falseなら新規追加。タイトルとボタン文言が変わる） */
  isEditing: boolean
  /** 入力フォームの現在値 */
  form: ExerciseForm
  /** 入力のたびにフォーム全体の新しい値を返す */
  onFormChange: (form: ExerciseForm) => void
  /** キャンセル・閉じる操作 */
  onClose: () => void
  /** フォーム送信（保存の実行は useMasterData 側） */
  onSubmit: (e: React.FormEvent) => void
}

export function ExerciseModal({
  isOpen,
  isEditing,
  form,
  onFormChange,
  onClose,
  onSubmit,
}: ExerciseModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? '種目を編集' : '新しい種目'}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="exercise-modal-id" className="block text-sm text-night-muted">種目ID (exercises_id)</label>
          <input
            id="exercise-modal-id"
            type="number"
            required
            className="mt-1 block w-full rounded-xl border border-night-border bg-night-raised p-2 focus:outline-none focus:ring-2 focus:ring-accent"
            value={form.exercises_id}
            onChange={e => onFormChange({ ...form, exercises_id: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="exercise-modal-name" className="block text-sm text-night-muted">種目名</label>
          <input
            id="exercise-modal-name"
            type="text"
            required
            className="mt-1 block w-full rounded-xl border border-night-border bg-night-raised p-2 focus:outline-none focus:ring-2 focus:ring-accent"
            value={form.name}
            onChange={e => onFormChange({ ...form, name: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="exercise-modal-category" className="block text-sm text-night-muted">カテゴリ</label>
          <input
            id="exercise-modal-category"
            type="text"
            required
            className="mt-1 block w-full rounded-xl border border-night-border bg-night-raised p-2 focus:outline-none focus:ring-2 focus:ring-accent"
            value={form.category}
            onChange={e => onFormChange({ ...form, category: e.target.value })}
          />
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-night-border bg-night-raised px-4 py-2 text-sm font-medium transition hover:border-accent"
          >
            キャンセル
          </button>
          <button
            type="submit"
            className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent-strong"
          >
            {isEditing ? '更新' : '追加'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
