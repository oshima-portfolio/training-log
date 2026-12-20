import type { Status } from '@/types/types'

/**
 * ステータス一覧セクションの表示部品。
 *
 * なぜ分離するか: page.tsx を画面全体の組み立てだけにし、
 * 一覧の見た目の変更をこのファイルだけで読めるようにする。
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
    <section className="rounded-2xl border border-night-border bg-night-surface p-5">
      <div className="mb-4 flex items-center gap-3">
        <h2 className="text-lg font-semibold">ステータス</h2>
        <button
          onClick={onAddStatus}
          aria-label="ステータスを追加"
          className="ml-auto rounded-xl bg-accent px-4 py-2 font-semibold text-white transition hover:bg-accent-strong"
        >
          ＋ 追加
        </button>
      </div>
      <ul className="overflow-hidden rounded-xl border border-night-border">
        {statuses.map((st, index) => (
          <li
            key={st.id}
            className={`flex items-center gap-3 px-4 py-3 ${index % 2 === 1 ? 'bg-night-raised' : ''}`}
          >
            <span className="w-8 shrink-0 text-center text-lg font-bold tabular-nums text-night-muted">
              {st.statuses_id}
            </span>
            <span className="min-w-0 flex-1 truncate font-semibold">{st.name}</span>
            <button
              onClick={() => onEditStatus(st)}
              aria-label={`${st.name}を編集`}
              className="shrink-0 rounded-full border border-night-border px-3 py-1 text-xs font-medium transition hover:border-accent"
            >
              編集
            </button>
            <button
              onClick={() => onDeleteStatus(st.id)}
              aria-label={`${st.name}を削除`}
              className="shrink-0 rounded-full border border-night-border px-3 py-1 text-xs font-medium text-accent-strong transition hover:border-accent"
            >
              削除
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
