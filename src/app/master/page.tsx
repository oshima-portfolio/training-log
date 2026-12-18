'use client'
import { useRouter } from 'next/navigation'
import { GuestNotice, useIsGuest } from '@/components/AuthGuard'
import { useMasterData } from './hooks/useMasterData'
import { ExerciseSection } from './components/ExerciseSection'
import { StatusSection } from './components/StatusSection'
import { ExerciseModal } from './components/ExerciseModal'
import { StatusModal } from './components/StatusModal'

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
  const router = useRouter()
  const isGuest = useIsGuest()
  const {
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

  return (
    <main className="max-w-4xl mx-auto p-6 space-y-8 bg-white min-h-screen">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-800">🛠️ マスタ管理</h1>
        <button
          onClick={() => router.back()}
          className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 transition"
        >
          戻る
        </button>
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
