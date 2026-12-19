/**
 * インターバルタイマー表示（UI刷新 案A 第3段階）
 *
 * 何をしているか:
 * - variant="strip": 入力画面の上部に置く圧縮表示（残り時間＋プリセット）
 * - variant="full": 記録直後に大きく出す表示（離れて置いても残り時間が読める）
 *
 * タイマーの開始は記録ボタンの1タップに統合したため、
 * ここにスタートボタンは置かない（停止・リセット・プリセット変更だけ）。
 * 計測ロジックは useIntervalTimer の既存仕組みのまま。
 */

type IntervalTimerProps = {
    /** 残り時間（秒） */
    remaining: number
    /** 表示の大きさ */
    variant?: 'strip' | 'full'
    onStop: () => void
    onReset: () => void
    onSetPreset: (seconds: number) => void
}

const PRESETS = [
    { seconds: 120, label: '2分' },
    { seconds: 180, label: '3分' },
    { seconds: 300, label: '5分' },
] as const

export default function IntervalTimer({
    remaining,
    variant = 'strip',
    onStop,
    onReset,
    onSetPreset
}: IntervalTimerProps) {
    const minutes = Math.floor(remaining / 60)
    const seconds = remaining % 60
    const timeText = `${minutes}:${String(seconds).padStart(2, '0')}`

    const presetButtons = (
        <div className="flex justify-center gap-2">
            {PRESETS.map(preset => (
                <button
                    key={preset.seconds}
                    type="button"
                    onClick={() => onSetPreset(preset.seconds)}
                    className="rounded-full border border-night-border bg-night-raised px-4 py-1.5 font-bold text-foreground"
                >
                    {preset.label}
                </button>
            ))}
        </div>
    )

    if (variant === 'full') {
        return (
            <div className="space-y-4 rounded-2xl border border-night-border bg-night-surface p-6 text-center">
                <p className="text-sm font-bold tracking-widest text-night-muted">INTERVAL</p>
                <p className="text-7xl font-extrabold tabular-nums text-foreground" aria-live="polite">
                    {timeText}
                </p>
                {presetButtons}
                <div className="flex justify-center gap-2">
                    <button
                        type="button"
                        onClick={onStop}
                        className="rounded-full border border-night-border px-5 py-2 font-bold text-night-muted"
                    >
                        ストップ
                    </button>
                    <button
                        type="button"
                        onClick={onReset}
                        className="rounded-full border border-night-border px-5 py-2 font-bold text-night-muted"
                    >
                        リセット
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-night-border bg-night-surface px-4 py-3">
            <span className="font-bold text-night-muted">⏱️ インターバル</span>
            <span className="text-2xl font-extrabold tabular-nums text-foreground">{timeText}</span>
            {presetButtons}
        </div>
    )
}
