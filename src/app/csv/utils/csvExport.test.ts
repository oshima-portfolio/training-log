import { describe, it, expect, vi, afterEach } from 'vitest'
import { generateTrainingCSV, formatDate, downloadCSV } from './csvExport'
import type { WorkoutSet } from '@/types/types'

const baseSet: WorkoutSet = {
  id: 'set-1',
  date: '2026-12-17',
  exercise: 'ワンハンドロウ',
  weight: 22.5,
  reps: 8,
  set_number: 1,
  status: 'メイン',
  note: '',
  exercise_order: 1,
  recorded_time: '20:56:23',
}

describe('generateTrainingCSV（CSV生成）', () => {
  it('ヘッダーとデータ行を全セル引用符付きで出力し、体重マップを結合すること', () => {
    const csv = generateTrainingCSV([baseSet], { '2026-12-17': 58.5 })

    expect(csv).toBe(
      [
        '"date","recorded_time","body_weight","exercise","set_number","weight","reps","status","note","exercise_order"',
        '"2026-12-17","20:56","58.5","ワンハンドロウ","1","22.5","8","メイン","","1"',
      ].join('\n')
    )
  })

  it('体重記録が無い日は body_weight が "-" になること', () => {
    const csv = generateTrainingCSV([baseSet], {})

    expect(csv.split('\n')[1]).toContain('"2026-12-17","20:56","-"')
  })

  it('備考のダブルクォート・カンマ・改行がCSVとして壊れないようエスケープされること', () => {
    const set = { ...baseSet, note: '彼は"重い, と言った"\n次回も同じ' }
    const csv = generateTrainingCSV([set], {})

    expect(csv).toContain('"彼は""重い, と言った""\n次回も同じ"')
  })

  it('set_number・note・exercise_order が null の場合は空セルになること', () => {
    const set: WorkoutSet = {
      ...baseSet,
      set_number: null,
      note: null,
      exercise_order: null,
      recorded_time: null,
      status: 'ウォームアップ',
    }
    const csv = generateTrainingCSV([set], { '2026-12-17': 58.5 })

    expect(csv.split('\n')[1]).toBe(
      '"2026-12-17","","58.5","ワンハンドロウ","","22.5","8","ウォームアップ","",""'
    )
  })

  it('記録が0件の場合はヘッダーのみになること', () => {
    const csv = generateTrainingCSV([], {})

    expect(csv).toBe(
      '"date","recorded_time","body_weight","exercise","set_number","weight","reps","status","note","exercise_order"'
    )
  })
})

describe('formatDate', () => {
  it('日付文字列をYYYY-MM-DD形式にすること', () => {
    expect(formatDate('2026-12-17')).toBe('2026-12-17')
  })
})

describe('downloadCSV', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('BOM付きBlobを生成し、日付入りファイル名でダウンロードしてURLを解放すること', async () => {
    const createObjectURL = vi.fn<(blob: Blob) => string>(() => 'blob:mock-url')
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL })
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})

    downloadCSV('"a","b"', 'training_log')

    expect(createObjectURL).toHaveBeenCalledTimes(1)
    const blob = createObjectURL.mock.calls[0][0] as Blob
    expect(blob.type).toBe('text/csv;charset=utf-8;')
    // Excelで文字化けしないよう先頭にBOM（EF BB BF）が付くこと
    // （Blob.text() はBOMを取り除くため、バイト列で確認する）
    const bytes = new Uint8Array(await blob.arrayBuffer())
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
    expect(await blob.text()).toBe('"a","b"')
    expect(click).toHaveBeenCalledTimes(1)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
    // ダウンロード用リンクがDOMに残らないこと
    expect(document.querySelector('a[download]')).toBeNull()
  })
})
