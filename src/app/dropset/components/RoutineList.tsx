import React from 'react'
import { DropsetRoutine } from '@/types/types'
import { ExerciseItem } from './ExerciseItem'

interface RoutineListProps {
  routines: DropsetRoutine[]
  // clientRequestId は冪等キー。ExerciseItem が生成し、RPC までそのまま渡す（捨てると再送で二重記録になる）
  onSave: (routine: DropsetRoutine, reps: number, note: string, clientRequestId: string) => Promise<{ success: boolean; message: string | null; error?: string }>
}

export const RoutineList: React.FC<RoutineListProps> = ({ routines, onSave }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {routines.map((routine) => (
        <ExerciseItem key={routine.id} routine={routine} onSave={onSave} />
      ))}
    </div>
  )
}
