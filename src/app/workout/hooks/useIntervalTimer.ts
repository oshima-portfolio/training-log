import { useState, useEffect, useRef } from 'react'

/**
 * インターバルタイマーの状態管理フック
 *
 * トレーニングのセット間インターバルを計測するためのカスタムフック。
 * タイマーの基本時間設定、残り時間、開始/停止/リセット機能を提供します。
 * タイマーが0になった際にバイブレーションと音声通知を実行します。
 *
 * 残り時間は終了時刻（Date.now基準）から算出するため、
 * タブが裏に回ってsetIntervalが遅れても表示がずれません。
 *
 * @returns {Object} タイマー関連の状態と操作関数
 * @property {number} timer - タイマーの基本設定時間（秒）
 * @property {number} remaining - タイマーの残り時間（秒）
 * @property {boolean} isRunning - タイマーが動作中かどうか
 * @property {Function} startTimer - タイマーを開始する関数
 * @property {Function} stopTimer - タイマーを停止する関数
 * @property {Function} resetTimer - タイマーをリセットする関数
 * @property {Function} restartTimer - 基本設定時間に戻して開始し直す関数
 * @property {Function} setPreset - プリセット時間を設定する関数
 */
export const useIntervalTimer = () => {
    // タイマーの基本設定時間（デフォルト120秒 = 2分）
    const [timer, setTimer] = useState(120)
    // タイマーの残り時間
    const [remaining, setRemaining] = useState(120)
    // タイマーが動作中かどうか
    const [isRunning, setIsRunning] = useState(false)
    // setIntervalのIDを保持（クリーンアップ用）
    const intervalIdRef = useRef<NodeJS.Timeout | null>(null)
    // タイマーの終了時刻（ミリ秒）。残り時間はここから算出する
    const endTimeRef = useRef<number | null>(null)

    /**
     * バイブレーションと音声通知を発火する
     * タイマーが0になった際に呼び出されます
     */
    const triggerVibration = () => {
        // クライアントサイドでのみ実行
        if (typeof window !== 'undefined') {
            // バイブレーション（対応デバイスのみ）
            // パターン: 500ms振動 → 300ms休止 → 500ms振動
            if ('vibrate' in navigator) {
                navigator.vibrate([500, 300, 500])
            }

            // 音声通知を再生
            const audio = new Audio('/sound/Cell_Phone.mp3')
            audio.play().catch(err => {
                console.error('音声再生エラー:', err)
            })
        }
    }

    // 動作中のintervalを止める（状態は変えない）
    const clearTick = () => {
        if (intervalIdRef.current) {
            clearInterval(intervalIdRef.current)
            intervalIdRef.current = null
        }
        endTimeRef.current = null
    }

    /**
     * 指定した秒数でタイマーを開始する内部処理
     * 動作中でも現在のintervalを破棄して開始し直す
     */
    const begin = (seconds: number) => {
        clearTick()
        endTimeRef.current = Date.now() + seconds * 1000
        setRemaining(seconds)
        setIsRunning(true)

        intervalIdRef.current = setInterval(() => {
            const endTime = endTimeRef.current
            if (endTime === null) return

            const rest = Math.ceil((endTime - Date.now()) / 1000)
            if (rest <= 0) {
                clearTick()
                setRemaining(0)
                setIsRunning(false)
                triggerVibration() // 通知を発火
                return
            }
            setRemaining(rest)
        }, 250)
    }

    /**
     * タイマーを開始する
     * 既に動作中の場合は何もしません
     */
    const startTimer = () => {
        // 既に動作中の場合は何もしない
        if (isRunning) return

        begin(remaining > 0 ? remaining : timer)
    }

    /**
     * タイマーを停止する
     */
    const stopTimer = () => {
        // 停止時点の残り時間を終了時刻から算出して確定させる
        if (endTimeRef.current !== null) {
            setRemaining(Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000)))
        }
        clearTick()
        setIsRunning(false)
    }

    /**
     * タイマーをリセットする
     * 停止してから、残り時間を基本設定時間に戻します
     */
    const resetTimer = () => {
        clearTick()
        setIsRunning(false)
        setRemaining(timer)
    }

    /**
     * タイマーを基本設定時間に戻して開始し直す
     * 動作中かどうかに関わらず1つの操作で再開します
     */
    const restartTimer = () => {
        begin(timer)
    }

    /**
     * プリセット時間を設定する
     * タイマーを停止し、新しい基本時間と残り時間を設定します
     *
     * @param {number} seconds - 設定する時間（秒）
     */
    const setPreset = (seconds: number) => {
        clearTick()
        setIsRunning(false)
        setTimer(seconds)
        setRemaining(seconds)
    }

    // コンポーネントのアンマウント時にタイマーをクリーンアップ
    useEffect(() => {
        return () => {
            if (intervalIdRef.current) clearInterval(intervalIdRef.current)
        }
    }, [])

    return {
        timer,
        remaining,
        isRunning,
        startTimer,
        stopTimer,
        resetTimer,
        restartTimer,
        setPreset
    }
}
