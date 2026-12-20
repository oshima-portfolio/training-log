'use client'
import { createContext, useCallback, useContext, useRef, useState } from 'react'
import type { ReactNode } from 'react'

type ToastType = 'success' | 'error'

interface ToastItem {
  id: number
  message: string
  type: ToastType
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

/**
 * トースト表示用フック
 * showToast('記録しました', 'success') のように呼ぶと
 * 画面下部（記録ボタン・下部ナビの上）に約2秒表示されて自動で消えます。
 * 見た目は案Aダークトーンのカードで、成功はアンバー、失敗は
 * オレンジレッドのラインとアイコンで区別します（2026-12-20）。
 */
export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider')
  }
  return ctx
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(0)

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = nextId.current++
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, 2000)
  }, [])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {/*
        記録ボタン（下部ナビの上に固定）と下部ナビに重ならないよう、
        その上に出す。操作は止めない（pointer-events-none）。
      */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-[calc(9.75rem+env(safe-area-inset-bottom))] left-1/2 z-[100] flex w-full max-w-md -translate-x-1/2 flex-col items-center gap-2 px-4"
      >
        {toasts.map(toast => {
          const isError = toast.type === 'error'
          return (
            <div
              key={toast.id}
              role={isError ? 'alert' : 'status'}
              style={{
                borderLeftColor: isError ? 'var(--accent)' : 'var(--amber)',
              }}
              className="flex max-w-full items-center gap-2.5 rounded-2xl border border-night-border border-l-4 bg-night-raised px-4 py-3 text-sm font-medium text-foreground shadow-lg"
            >
              <span
                aria-hidden="true"
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                  isError
                    ? 'bg-accent text-white'
                    : 'bg-amber-gym text-night'
                }`}
              >
                {isError ? '!' : '✓'}
              </span>
              <span>{toast.message}</span>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
