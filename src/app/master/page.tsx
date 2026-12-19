'use client'
import { BackButton } from '@/components/BackButton'
import { GuestNotice, useIsGuest } from '@/components/AuthGuard'
import { useMasterData } from './hooks/useMasterData'
import { ExerciseSection } from './components/ExerciseSection'
import { StatusSection } from './components/StatusSection'
import { ExerciseModal } from './components/ExerciseModal'
import { StatusModal } from './components/StatusModal'
import { PageSkeleton } from '@/components/Skeleton'

/**
 * マスタ管理ページ（種目・ステータスの一覧と追加・編集・削除）。
 *
 * このファイルは画面全体の組み立てだけを持つ。
 * データ取得・CRUD・モーダルの状態は useMasterData（./hooks/useMasterData.ts）、
 * 一覧とモーダルの表示は ./components/ 配下の各コンポーネントに分離してある。
 * 保存や削除の挙動を変えるときはフックを、見た目を変えるときは
 * 対象のコンポーネントを読むこと。
 */
export default function MasterPage() {
  const isGuest = useIsGuest()
  const {
    isLoading,
    exercises,
    statuses,
    showInactiveExercises,
    setShowInactiveExercises,
    isExerciseModalOpen,
    setIsExerciseModalOpen,
    editingExercise,
    exerciseForm,
    setExerciseForm,
    openAddExerciseModal,
    openEditExerciseModal,
    handleExerciseSubmit,
    handleToggleExerciseActive,
    isStatusModalOpen,
    setIsStatusModalOpen,
    editingStatus,
    statusForm,
    setStatusForm,
    openAddStatusModal,
    openEditStatusModal,
    handleStatusSubmit,
    handleDeleteStatus,
  } = useMasterData()

  if (isLoading) return <PageSkeleton />

  return (
    <main className="max-w-4xl mx-auto p-6 space-y-8 bg-white min-h-screen">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-800">🛠️ マスタ管理</h1>
        <BackButton />
      </div>

      {isGuest && <GuestNotice />}

      <ExerciseSection
        exercises={exercises}
        showInactiveExercises={showInactiveExercises}
        onShowInactiveExercisesChange={setShowInactiveExercises}
        onAddExercise={openAddExerciseModal}
        onEditExercise={openEditExerciseModal}
        onToggleExerciseActive={handleToggleExerciseActive}
      />

      <StatusSection
        statuses={statuses}
        onAddStatus={openAddStatusModal}
        onEditStatus={openEditStatusModal}
        onDeleteStatus={handleDeleteStatus}
      />

      <ExerciseModal
        isOpen={isExerciseModalOpen}
        isEditing={editingExercise !== null}
        form={exerciseForm}
        onFormChange={setExerciseForm}
        onClose={() => setIsExerciseModalOpen(false)}
        onSubmit={handleExerciseSubmit}
      />

      <StatusModal
        isOpen={isStatusModalOpen}
        isEditing={editingStatus !== null}
        form={statusForm}
        onFormChange={setStatusForm}
        onClose={() => setIsStatusModalOpen(false)}
        onSubmit={handleStatusSubmit}
      />
    </main>
  )
}
