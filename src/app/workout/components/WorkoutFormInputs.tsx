import type { Exercise, Status} from '@/types/types'

/**
* ワークアウトフォーム入力コンポーネント（UI刷新 案A 第3段階）
*
* 何をしているか:
* - 種目は大きなプルダウン、ステータスはチップで選ぶ
* - 重量（2.5kg刻み）と回数（1回刻み）は大きな±ステッパーで調整する
* （プルダウンを開く手間をなくし、片手の親指で完結させるため）
* - 備考・セット番号の手修正・種目順序は「詳細」に畳む
* （毎セット触るものではないため。セット番号と種目順序は自動設定が正）
*
* 前回重量の自動設定（上書き仕様）やセット番号の自動設定は
* useWorkoutForm 側の既存仕組みのままで、ここは表示と値の受け渡しだけ。
*/

type WorkoutFormInputsProps = {
exercises: Exercise[]
statuses: Status[]
exercise: string
onExerciseChange: (value: string) => void
status: string
onStatusChange: (value: string) => void
weight: string
onWeightChange: (value: string) => void
reps: string
onRepsChange: (value: string) => void
setNumber: string
onSetNumberChange: (value: string) => void
note: string
onNoteChange: (value: string) => void
exerciseOrder: string
onSelectedExerciseChange: (value: string) => void
}

type StepperProps = {
/** 見出し（例: 重量） */
label: string
/** 刻みの説明（例: 2.5kg刻み） */
hint: string
/** 現在値（空文字は未入力） */
value: string
/** 単位（kg / 回） */
unit: string
/** 1回押したときの増減量 */
step: number
min: number
max: number
onChange: (value: string) => void
}

/**
* 大きな±ステッパー。
* 未入力から＋を押したら最小値から、−を押したら最小値になる
* （空のまま記録ボタンで必須エラーになる現行仕様は維持）。
*/
function Stepper({ label, hint, value, unit, step, min, max, onChange}: StepperProps) {
const current = value === ''? null: Number(value)
const move = (direction: 1 | -1) => {
const base = current?? (direction === 1? min - step: min)
const next = Math.min(max, Math.max(min, base + direction * step))
// 2.5刻みの浮動小数誤差を避けるため小数1桁に丸める
onChange(String(Math.round(next * 10) / 10))
}
const buttonClass =
'flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-night-border bg-night-raised text-3xl font-bold text-foreground active:bg-night-border disabled:opacity-40'
return (
<div className="rounded-2xl border border-night-border bg-night-surface p-4">
<div className="mb-2 flex items-baseline justify-between">
<span className="font-bold text-foreground">{label}</span>
<span className="text-xs text-night-muted">{hint}</span>
</div>
<div className="flex items-center justify-between gap-3">
<button
type="button"
aria-label={`${label}を${step}${unit}減らす`}
onClick={() => move(-1)}
disabled={current!== null && current <= min}
className={buttonClass}
>
−
</button>
<div className="text-center" aria-live="polite">
<span className="text-4xl font-extrabold tabular-nums text-foreground">
{current?? '—'}
</span>
<span className="ml-1 text-sm text-night-muted">{unit}</span>
</div>
<button
type="button"
aria-label={`${label}を${step}${unit}増やす`}
onClick={() => move(1)}
disabled={current!== null && current >= max}
className={buttonClass}
>
＋
</button>
</div>
</div>
)
}

export default function WorkoutFormInputs({
exercises,
statuses,
exercise,
onExerciseChange,
status,
onStatusChange,
weight,
onWeightChange,
reps,
onRepsChange,
setNumber,
onSetNumberChange,
note,
onNoteChange,
exerciseOrder,
onSelectedExerciseChange
}: WorkoutFormInputsProps) {
return (
<div className="space-y-4">
{/* 種目選択 */}
<div>
<label htmlFor="workout-exercise" className="mb-1 block font-bold text-foreground">
種目 <span className="text-accent-strong">*</span>
</label>
<select
id="workout-exercise"
value={exercise}
onChange={e => {
const value = e.target.value
onExerciseChange(value)
onSelectedExerciseChange(value)
}}
className="w-full rounded-2xl border border-night-border p-3 text-base"
>
<option value="">選択してください</option>
{exercises.map(e => (
<option key={e.exercises_id} value={e.name}>
{e.name}
</option>
))}
</select>
</div>

{/* ステータス選択（チップ。メイン以外はセット番号が進まずタイマーも自動開始しない） */}
<div>
<span className="mb-1 block font-bold text-foreground">
ステータス <span className="text-accent-strong">*</span>
{status === 'メイン' && setNumber && (
<span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">
セット {setNumber}
</span>
)}
</span>
<div className="flex flex-wrap gap-2" role="group" aria-label="ステータス">
{statuses.map(s => (
<button
key={s.id}
type="button"
aria-pressed={status === s.name}
onClick={() => onStatusChange(s.name)}
className={`rounded-full border px-4 py-2 font-bold ${
status === s.name
? 'border-accent bg-accent text-white'
: 'border-night-border bg-night-surface text-night-muted'
}`}
>
{s.name}
</button>
))}
</div>
</div>

{/* 重量・回数ステッパー（案Aの主操作） */}
<Stepper
label="重量"
hint="2.5kg刻み"
value={weight}
unit="kg"
step={2.5}
min={0}
max={300}
onChange={onWeightChange}
/>
<Stepper
label="回数"
hint="1回刻み"
value={reps}
unit="回"
step={1}
min={1}
max={30}
onChange={onRepsChange}
/>

{/* 詳細（備考・セット番号の手修正・種目順序）。毎セットは開かない */}
<details className="rounded-2xl border border-night-border bg-night-surface p-4">
<summary className="cursor-pointer font-bold text-night-muted">
詳細（備考・セット番号）
</summary>
<div className="mt-4 space-y-4">
{status === 'メイン' && (
<div>
<label htmlFor="workout-set-number" className="mb-1 block font-medium text-foreground">
セット番号 <span className="text-accent-strong">*</span>
</label>
<input
id="workout-set-number"
type="number"
value={setNumber}
onChange={e => onSetNumberChange(e.target.value)}
className="w-full rounded-xl border border-night-border p-2"
/>
</div>
)}
<div>
<label htmlFor="workout-note" className="mb-1 block font-medium text-foreground">
備考（任意）
</label>
<textarea
id="workout-note"
value={note}
onChange={e => onNoteChange(e.target.value)}
className="w-full rounded-xl border border-night-border p-2"
/>
</div>
<div>
<label htmlFor="workout-exercise-order" className="mb-1 block font-medium text-foreground">
種目順序 <span className="text-accent-strong">*</span>
</label>
<input
id="workout-exercise-order"
type="number"
value={exerciseOrder}
readOnly
className="w-full rounded-xl border border-night-border p-2 opacity-70"
/>
</div>
</div>
</details>
</div>
)
}
