import { Modal } from '@/components/Modal'
import type { Exercise } from '@/types/types'
import { toJSTString } from '@/utils/date'
import { WEIGHT_OPTIONS_KG } from '@/utils/options'
import type { HistoryEditForm } from '../hooks/useHistoryData'

/**
 * 履歴の記録編集モーダルの表示部品。
 *
 * なぜ分離するか: page.tsx を画面全体の組み立てだけにし、
 * 入力フォームの見た目の変更をこのファイルだけで読めるようにする。
 * 何をしているか: 日付・種目・重量・回数・セット数・ステータス・備考の
 * 入力欄と、キャンセル／更新ボタンの配置まで。フォーム状態の保持と
 * 保存の実行（ゲスト遮断を含む）は useHistoryData 側が持ち、
 * ここは props 経由で値を渡し合うだけ。
 * ゲストでもモーダルは同じに見せ、保存だけを止める既存仕様のまま。
 */
type HistoryEditModalProps = {
  /** モーダルが開いているかどうか */
  isOpen: boolean
  /** 入力フォームの現在値 */
  form: HistoryEditForm
  /** 種目マスタ（種目プルダウンの選択肢） */
  exercises: Exercise[]
  /** ステータス名の一覧（ステータスプルダウンの選択肢） */
  statuses: string[]
  /** 入力のたびにフォーム全体の新しい値を返す */
  onFormChange: (form: HistoryEditForm) => void
  /** キャンセル・閉じる操作 */
  onClose: () => void
  /** フォーム送信（保存の実行は useHistoryData 側） */
  onSubmit: (e: React.FormEvent) => void
}

export default function HistoryEditModal({
  isOpen,
  form,
  exercises,
  statuses,
  onFormChange,
  onClose,
  onSubmit,
}: HistoryEditModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="記録を編集">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="history-edit-date" className="block text-sm text-night-muted">日付</label>
          <input
            id="history-edit-date"
            type="date"
            required
            className="mt-1 block w-full rounded-xl border border-night-border bg-night-raised p-2 focus:outline-none focus:ring-2 focus:ring-accent"
            value={form.date ? toJSTString(form.date) : ''}
            onChange={e => onFormChange({ ...form, date: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="history-edit-time" className="block text-sm text-night-muted">時刻（空欄で時刻なし）</label>
          <input
            id="history-edit-time"
            type="time"
            className="mt-1 block w-full rounded-xl border border-night-border bg-night-raised p-2 focus:outline-none focus:ring-2 focus:ring-accent"
            value={form.recorded_time ? form.recorded_time.slice(0, 5) : ''}
            onChange={e => onFormChange({ ...form, recorded_time: e.target.value || null })}
          />
        </div>
        <div>
          <label htmlFor="history-edit-exercise" className="block text-sm text-night-muted">種目</label>
          <select
            id="history-edit-exercise"
            required
            className="mt-1 block w-full rounded-xl border border-night-border bg-night-raised p-2 focus:outline-none focus:ring-2 focus:ring-accent"
            value={form.exercise || ''}
            onChange={e => onFormChange({ ...form, exercise: e.target.value })}
          >
            <option value="">選択してください</option>
            {exercises.map(ex => (
              <option key={ex.exercises_id} value={ex.name}>
                {ex.name}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="history-edit-weight" className="block text-sm text-night-muted">重量 (kg)</label>
            <select
              id="history-edit-weight"
              required
              className="mt-1 block w-full rounded-xl border border-night-border bg-night-raised p-2 focus:outline-none focus:ring-2 focus:ring-accent"
              value={form.weight || ''}
              onChange={e => onFormChange({ ...form, weight: parseFloat(e.target.value) })}
            >
              <option value="">選択してください</option>
              {WEIGHT_OPTIONS_KG.map(n => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="history-edit-reps" className="block text-sm text-night-muted">回数</label>
            <input
              id="history-edit-reps"
              type="number"
              required
              className="mt-1 block w-full rounded-xl border border-night-border bg-night-raised p-2 focus:outline-none focus:ring-2 focus:ring-accent"
              value={form.reps || ''}
              onChange={e => onFormChange({ ...form, reps: parseInt(e.target.value) })}
            />
          </div>
        </div>
        <div>
          <label htmlFor="history-edit-set-number" className="block text-sm text-night-muted">セット数</label>
          <input
            id="history-edit-set-number"
            type="number"
            className="mt-1 block w-full rounded-xl border border-night-border bg-night-raised p-2 focus:outline-none focus:ring-2 focus:ring-accent"
            value={form.set_number || ''}
            onChange={e => onFormChange({ ...form, set_number: parseInt(e.target.value) })}
          />
        </div>
        <div>
          <label htmlFor="history-edit-status" className="block text-sm text-night-muted">ステータス</label>
          <select
            id="history-edit-status"
            required
            className="mt-1 block w-full rounded-xl border border-night-border bg-night-raised p-2 focus:outline-none focus:ring-2 focus:ring-accent"
            value={form.status || ''}
            onChange={e => onFormChange({ ...form, status: e.target.value })}
          >
            <option value="">選択してください</option>
            {statuses.map(st => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="history-edit-note" className="block text-sm text-night-muted">備考</label>
          <textarea
            id="history-edit-note"
            className="mt-1 block w-full rounded-xl border border-night-border bg-night-raised p-2 focus:outline-none focus:ring-2 focus:ring-accent"
            value={form.note || ''}
            onChange={e => onFormChange({ ...form, note: e.target.value })}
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
            更新
          </button>
        </div>
      </form>
    </Modal>
  )
}
