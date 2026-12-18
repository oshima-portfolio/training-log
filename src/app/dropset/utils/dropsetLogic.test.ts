import { describe, it, expect } from 'vitest'
import { calculateNextRoutine } from './dropsetLogic'
import type { DropsetRoutine } from '@/types/types'

// 昇格しきい値10回・降格しきい値5回のルーチンを基準にする
const baseRoutine: DropsetRoutine = {
  id: 1,
  routine_name: 'テストルーチン',
  exercise: 'ダンベルプレス',
  weight: 17.5,
  threshold_reps: 10,
  demotion_threshold: 5,
  consecutive_success: 0,
  consecutive_failure: 0,
  sequence_number: 1,
  is_completed: null,
}

describe('calculateNextRoutine（ドロップセットの昇格・降格判定）', () => {
  it('しきい値以上のレップ数で成功カウントが増え、失敗カウントがリセットされること', () => {
    const routine = { ...baseRoutine, consecutive_failure: 1 }
    const { updatedRoutine, message } = calculateNextRoutine(routine, 10)

    expect(updatedRoutine.consecutive_success).toBe(1)
    expect(updatedRoutine.consecutive_failure).toBe(0)
    expect(updatedRoutine.weight).toBe(17.5)
    expect(message).toBeNull()
  })

  it('成功が2回続くと重量が2.5kg上がり、カウンタが戻って通知が出ること', () => {
    const routine = { ...baseRoutine, consecutive_success: 1 }
    const { updatedRoutine, message } = calculateNextRoutine(routine, 12)

    expect(updatedRoutine.weight).toBe(20)
    expect(updatedRoutine.consecutive_success).toBe(0)
    expect(message).toContain('重量アップ')
    expect(message).toContain('17.5kg -> 20kg')
  })

  it('降格しきい値未満で失敗カウントが増え、成功カウントがリセットされること', () => {
    const routine = { ...baseRoutine, consecutive_success: 1 }
    const { updatedRoutine, message } = calculateNextRoutine(routine, 4)

    expect(updatedRoutine.consecutive_failure).toBe(1)
    expect(updatedRoutine.consecutive_success).toBe(0)
    expect(updatedRoutine.weight).toBe(17.5)
    expect(message).toBeNull()
  })

  it('失敗が2回続くと重量が2.5kg下がり、カウンタが戻って通知が出ること', () => {
    const routine = { ...baseRoutine, consecutive_failure: 1 }
    const { updatedRoutine, message } = calculateNextRoutine(routine, 3)

    expect(updatedRoutine.weight).toBe(15)
    expect(updatedRoutine.consecutive_failure).toBe(0)
    expect(message).toContain('重量ダウン')
    expect(message).toContain('17.5kg -> 15kg')
  })

  it('降格しきい値ちょうどは失敗ではなく維持になり、両カウンタがリセットされること', () => {
    const routine = { ...baseRoutine, consecutive_success: 1, consecutive_failure: 1 }
    const { updatedRoutine, message } = calculateNextRoutine(routine, 5)

    expect(updatedRoutine.consecutive_success).toBe(0)
    expect(updatedRoutine.consecutive_failure).toBe(0)
    expect(updatedRoutine.weight).toBe(17.5)
    expect(message).toBeNull()
  })

  it('維持範囲（降格しきい値以上・昇格しきい値未満）では重量が変わらないこと', () => {
    const { updatedRoutine, message } = calculateNextRoutine(baseRoutine, 9)

    expect(updatedRoutine.weight).toBe(17.5)
    expect(message).toBeNull()
  })

  it('重量が下限0のときは降格しても0未満にならず、通知も出ないこと', () => {
    const routine = { ...baseRoutine, weight: 0, consecutive_failure: 1 }
    const { updatedRoutine, message } = calculateNextRoutine(routine, 2)

    expect(updatedRoutine.weight).toBe(0)
    expect(updatedRoutine.consecutive_failure).toBe(0)
    expect(message).toBeNull()
  })

  it('元のルーチンオブジェクトを変更しないこと', () => {
    const routine = { ...baseRoutine, consecutive_success: 1 }
    calculateNextRoutine(routine, 12)

    expect(routine.weight).toBe(17.5)
    expect(routine.consecutive_success).toBe(1)
  })
})
