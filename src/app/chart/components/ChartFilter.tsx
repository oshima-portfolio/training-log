import type { ChartMode, ChartType, PeriodFilter, Exercise } from '@/types/types'
import { TargetType } from '../hooks/useChartData'

type Props = {
    exercises: Exercise[]
    categories: string[]
    targetType: TargetType
    setTargetType: (value: TargetType) => void
    exercise: string
    setExercise: (value: string) => void
    bodyPart: string
    setBodyPart: (value: string) => void
    chartType: ChartType
    setChartType: (value: ChartType) => void
    period: PeriodFilter
    setPeriod: (value: PeriodFilter) => void
    mode: ChartMode
    setMode: (value: ChartMode) => void
}

/**
 * グラフ画面の絞り込み（UI刷新 案A＋グラフ改善案1）
 *
 * 何をしているか:
 * - 分析対象・指標・期間・集計単位の切り替えを、すべて同じピル型ボタンに統一する
 * - 選択中はアクセント色（オレンジレッド）、未選択は浮いた面＋補助文字色
 * - 項目・順序・押す回数は従来どおり（表示だけの変更）
 */

/** ピル型ボタンの見た目（選択中／未選択） */
const pillClass = (selected: boolean): string =>
    `px-4 py-2.5 rounded-full font-medium transition border ${selected
        ? 'bg-accent text-white border-accent'
        : 'bg-night-raised text-night-muted border-night-border hover:text-foreground hover:border-accent'
    }`

/** 選択肢グループ（ラベル＋ピル型ボタン列） */
function PillGroup<T extends string>({
    label,
    options,
    value,
    onChange,
}: {
    label: string
    options: { value: T; label: string }[]
    value: T
    onChange: (value: T) => void
}) {
    return (
        <div>
            <p className="block text-base font-semibold mb-2">{label}</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
                {options.map(option => (
                    <button
                        key={option.value}
                        type="button"
                        aria-pressed={value === option.value}
                        onClick={() => onChange(option.value)}
                        className={pillClass(value === option.value)}
                    >
                        {option.label}
                    </button>
                ))}
            </div>
        </div>
    )
}

const selectClass =
    'border border-night-border bg-night-raised text-foreground p-3 rounded-xl w-full text-base focus:ring-2 focus:ring-accent focus:border-accent'

export default function ChartFilter({
    exercises,
    categories,
    targetType,
    setTargetType,
    exercise,
    setExercise,
    bodyPart,
    setBodyPart,
    chartType,
    setChartType,
    period,
    setPeriod,
    mode,
    setMode
}: Props) {
    return (
        <div className="bg-night-surface border border-night-border rounded-2xl shadow p-4 space-y-5">
            {/* 分析対象選択 */}
            <div className="space-y-3">
                <PillGroup
                    label="🎯 分析対象"
                    options={[
                        { value: 'exercise', label: '種目別' },
                        { value: 'bodyPart', label: '部位別' },
                    ]}
                    value={targetType}
                    onChange={setTargetType}
                />
                {targetType === 'exercise' ? (
                    <select
                        value={exercise}
                        onChange={e => setExercise(e.target.value)}
                        className={selectClass}
                        aria-label="種目"
                    >
                        {exercises.map(ex => (
                            <option key={ex.exercises_id} value={ex.name}>
                                {ex.name} ({ex.category})
                            </option>
                        ))}
                    </select>
                ) : (
                    <select
                        value={bodyPart}
                        onChange={e => setBodyPart(e.target.value)}
                        className={selectClass}
                        aria-label="部位"
                    >
                        {categories.map(cat => (
                            <option key={cat} value={cat}>
                                {cat}
                            </option>
                        ))}
                    </select>
                )}
            </div>

            <PillGroup
                label="📊 グラフタイプ"
                options={[
                    { value: 'volume', label: 'ボリューム' },
                    { value: 'maxWeight', label: '最大重量' },
                    { value: 'estimatedMax', label: '推定1RM' },
                    { value: 'setCount', label: 'セット数' },
                ]}
                value={chartType}
                onChange={setChartType}
            />

            <PillGroup
                label="📅 表示期間"
                options={[
                    { value: 'all', label: '全期間' },
                    { value: '3months', label: '直近3ヶ月' },
                    { value: '6months', label: '直近6ヶ月' },
                    { value: '1year', label: '直近1年' },
                ]}
                value={period}
                onChange={setPeriod}
            />

            <PillGroup
                label="🔄 集計単位"
                options={[
                    { value: 'daily', label: '日別' },
                    { value: 'weekly', label: '週別' },
                    { value: 'monthly', label: '月別' },
                ]}
                value={mode}
                onChange={setMode}
            />
        </div>
    )
}
