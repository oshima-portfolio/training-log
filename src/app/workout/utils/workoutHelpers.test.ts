import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { supabase } from '@/lib/supabase'
import { validateWorkoutForm, submitWorkoutData } from './workoutHelpers'

// Supabaseクライアントをモックし、insertに渡る値を記録する
vi.mock('@/lib/supabase', () => ({
  supabase: { from: vi.fn() },
}))

describe('validateWorkoutForm（記録フォームの必須チェック）', () => {
  it('メインセットで全項目が入力されていれば true になること', () => {
    expect(
      validateWorkoutForm('ダンベルプレス', 'メイン', '17.5', '10', '1', '1')
    ).toBe(true)
  })

  it('メインセットでセット番号が空なら false になること', () => {
    expect(
      validateWorkoutForm('ダンベルプレス', 'メイン', '17.5', '10', '1', '')
    ).toBe(false)
  })

  it('メイン以外はセット番号が空でも true になること', () => {
    expect(
      validateWorkoutForm('ダンベルプレス', 'ウォームアップ', '10', '10', '1', '')
    ).toBe(true)
  })

  it.each([
    ['種目', ['', 'メイン', '17.5', '10', '1', '1']],
    ['ステータス', ['ダンベルプレス', '', '17.5', '10', '1', '1']],
    ['重量', ['ダンベルプレス', 'メイン', '', '10', '1', '1']],
    ['回数', ['ダンベルプレス', 'メイン', '17.5', '', '1', '1']],
    ['種目順序', ['ダンベルプレス', 'メイン', '17.5', '10', '', '1']],
  ])('%s が空なら false になること', (_label, args) => {
    expect(
      validateWorkoutForm(args[0], args[1], args[2], args[3], args[4], args[5])
    ).toBe(false)
  })
})

describe('submitWorkoutData（記録のDB登録）', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('メインセットは数値に変換して sets へ insert し、成功を返すこと', async () => {
    const insert = vi.fn().mockResolvedValue({ error: null })
    vi.mocked(supabase.from).mockReturnValue({ insert } as never)

    const result = await submitWorkoutData(
      '2026-12-17',
      'ワンハンドロウ',
      'メイン',
      '22.5',
      '8',
      'メモ',
      '2',
      '1',
      'req-0001'
    )

    expect(supabase.from).toHaveBeenCalledWith('sets')
    expect(insert).toHaveBeenCalledWith([
      {
        date: '2026-12-17',
        exercise: 'ワンハンドロウ',
        status: 'メイン',
        weight: 22.5,
        reps: 8,
        note: 'メモ',
        set_number: 2,
        exercise_order: 1,
        // 記録日が今日でない（後入れ）ため時刻なし
        recorded_time: null,
        client_request_id: 'req-0001',
      },
    ])
    expect(result).toEqual({ success: true, duplicate: false })
  })

  it('メイン以外は set_number を null にして insert すること', async () => {
    const insert = vi.fn().mockResolvedValue({ error: null })
    vi.mocked(supabase.from).mockReturnValue({ insert } as never)

    await submitWorkoutData(
      '2026-12-17',
      'ワンハンドロウ',
      'ウォームアップ',
      '10',
      '10',
      '',
      '3',
      '1',
      'req-0002'
    )

    expect(insert.mock.calls[0][0][0].set_number).toBeNull()
  })

  it('insert がエラーの場合は失敗とエラーメッセージを返すこと', async () => {
    const insert = vi
      .fn()
      .mockResolvedValue({ error: { code: '42501', message: 'insert failed' } })
    vi.mocked(supabase.from).mockReturnValue({ insert } as never)

    const result = await submitWorkoutData(
      '2026-12-17',
      'ワンハンドロウ',
      'メイン',
      '22.5',
      '8',
      '',
      '1',
      '1',
      'req-0003'
    )

    expect(result).toEqual({ success: false, error: 'insert failed' })
  })
  it('記録日が今日なら現在時刻（JST）が recorded_time に入ること', async () => {
    // 2026-12-19T11:56:23Z = 2026-12-19 20:56:23 JST
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-19T11:56:23Z'))
    const insert = vi.fn().mockResolvedValue({ error: null })
    vi.mocked(supabase.from).mockReturnValue({ insert } as never)

    await submitWorkoutData(
      '2026-12-19',
      'ダンベルプレス',
      'メイン',
      '17.5',
      '10',
      '',
      '1',
      '1',
      'req-0003'
    )

    expect(insert.mock.calls[0][0][0].recorded_time).toBe('20:56:23')
  })

  it('ユニーク違反（23505）は既に記録済みとして duplicate 付き成功を返すこと', async () => {
    const insert = vi.fn().mockResolvedValue({
      error: {
        code: '23505',
        message:
          'duplicate key value violates unique constraint "sets_client_request_id_key"',
      },
    })
    vi.mocked(supabase.from).mockReturnValue({ insert } as never)

    const result = await submitWorkoutData(
      '2026-12-17',
      'ワンハンドロウ',
      'メイン',
      '22.5',
      '8',
      '',
      '1',
      '1',
      'req-0001'
    )

    expect(insert.mock.calls[0][0][0].client_request_id).toBe('req-0001')
    expect(result).toEqual({ success: true, duplicate: true })
  })
})
