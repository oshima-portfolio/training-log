'use client'
import { useHistoryData } from './hooks/useHistoryData'
import HistoryFilter from './components/HistoryFilter'
import HistoryTable from './components/HistoryTable'
import HistoryEditModal from './components/HistoryEditModal'
import { GuestNotice, useIsGuest } from '@/components/AuthGuard'
import { BackButton } from '@/components/BackButton'

/**
 * トレーニング履歴表示ページ。
 *
 * 過去のトレーニング記録を一覧表示し、種目・ステータス・期間で
 * 絞り込むことができる。このファイルは画面全体の組み立てだけを持つ。
 * データ取得・フィルター・編集モーダルの状態と更新／削除の実行は
 * useHistoryData（./hooks/useHistoryData.ts）、フィルター・テーブル・
 * 編集モーダルの表示は ./components/ 配下の各コンポーネントに
 * 分離してある。保存や削除の挙動を変えるときはフックを、見た目を
 * 変えるときは対象のコンポーネントを読むこと。
 */
export default function HistoryPage() {
  const isGuest = useIsGuest()

  // 履歴データとフィルター・編集モーダルの状態を取得
  const {
    filteredSets,
    weights,
    exercises,
    statuses,
    filterExercise,
    setFilterExercise,
    filterStatus,
    setFilterStatus,
    filterStartDate,
    setFilterStartDate,
    filterEndDate,
    setFilterEndDate,
    handleFilter,
    handleDeleteSet,
    hasMore,
    isLoadingMore,
    loadMore,
    isEditModalOpen,
    setIsEditModalOpen,
    editForm,
    setEditForm,
    openEditModal,
    handleEditSubmit
  } = useHistoryData()

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 p-6">
      <BackButton />
      <h1 className="text-2xl font-bold">履歴</h1>
      {isGuest && <GuestNotice />}

      <div>
        {/* フィルター */}
        <HistoryFilter
          filterExercise={filterExercise}
          onExerciseChange={setFilterExercise}
          filterStatus={filterStatus}
          onStatusChange={setFilterStatus}
          filterStartDate={filterStartDate}
          onStartDateChange={setFilterStartDate}
          filterEndDate={filterEndDate}
          onEndDateChange={setFilterEndDate}
          exercises={exercises}
          statuses={statuses}
          onFilter={handleFilter}
        />
      </div>

      {/* 履歴テーブル */}
      <HistoryTable
        sets={filteredSets}
        weights={weights}
        onDelete={handleDeleteSet}
        onEdit={openEditModal}
      />

      {/* 直近分だけ表示し、続きはここから追加する（候補5） */}
      {hasMore && (
        <div className="text-center">
          <button
            type="button"
            onClick={loadMore}
            disabled={isLoadingMore}
            className="rounded-full border border-night-border bg-night-raised px-6 py-2 text-sm font-medium transition hover:border-accent disabled:opacity-50"
          >
            {isLoadingMore ? '読み込み中…' : 'もっと見る'}
          </button>
        </div>
      )}

      {/* 編集モーダル */}
      <HistoryEditModal
        isOpen={isEditModalOpen}
        form={editForm}
        exercises={exercises}
        statuses={statuses}
        onFormChange={setEditForm}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
      />
    </main>
  )
}
