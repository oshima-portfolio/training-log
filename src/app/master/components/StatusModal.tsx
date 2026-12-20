import { Modal } from '@/components/Modal'
import type { StatusForm } from '../hooks/useMasterData'

/**
 * ステータスの追加・編集モーダルの表示部品。
 *
 * なぜ分離するか: page.tsx を画面全体の組み立てだけにし、
 * 入力フォームの見た目の変更をこのファイルだけで読めるようにする。
 * 何をしているか: ステータスID・ステータス名の入力欄と、
 * キャンセル／追加・更新ボタンの配置まで。フォーム状態の保持と
 * 保存の実行（重複チェック・名称変更RPC・ゲスト遮断）は
 * useMasterData 側が持ち、ここは props 経由で値を渡し合うだけ。
 */
type StatusModalProps = {
  /** モーダルが開いているかどうか */
  isOpen: boolean
  /** 既存ステータスの編集かどうか（falseなら新規追加。タイトルとボタン文言が変わる） */
  isEditing: boolean
  /** 入力フォームの現在値 */
  form: StatusForm
  /** 入力のたびにフォーム全体の新しい値を返す */
  onFormChange: (form: StatusForm) => void
  /** キャンセル・閉じる操作 */
  onClose: () => void
  /** フォーム送信（保存の実行は useMasterData 側） */
  onSubmit: (e: React.FormEvent) => void
}

export function StatusModal({
  isOpen,
  isEditing,
  form,
  onFormChange,
  onClose,
  onSubmit,
}: StatusModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'ステータスを編集' : '新しいステータス'}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="status-modal-id" className="block text-sm text-night-muted">ステータスID (statuses_id)</label>
          <input
            id="status-modal-id"
            type="number"
            required
            className="mt-1 block w-full rounded-xl border border-night-border bg-night-raised p-2 focus:outline-none focus:ring-2 focus:ring-accent"
            value={form.statuses_id}
            onChange={e => onFormChange({ ...form, statuses_id: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="status-modal-name" className="block text-sm text-night-muted">ステータス名</label>
          <input
            id="status-modal-name"
            type="text"
            required
            className="mt-1 block w-full rounded-xl border border-night-border bg-night-raised p-2 focus:outline-none focus:ring-2 focus:ring-accent"
            value={form.name}
            onChange={e => onFormChange({ ...form, name: e.target.value })}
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
