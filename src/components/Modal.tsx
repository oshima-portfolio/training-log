import React, { useEffect, useId, useRef } from 'react'

type ModalProps = {
  isOpen: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
}

/**
 * 共通モーダル（候補7：アクセシビリティ底上げ）。
 *
 * 何をしているか:
 * - role="dialog" / aria-modal / aria-labelledby で、スクリーンリーダーに
 *   「タイトル付きのダイアログ」として伝える
 * - 開いたらダイアログ本体へフォーカスを移し、Tab / Shift+Tab は
 *   モーダル内を循環させる（背景へ抜けないようにする）
 * - Escape キーで閉じ、閉じたら開く前にフォーカスがあった要素へ戻す
 *
 * 注意: onClose は親の再描画のたびに新しい関数になることがあるため、
 * ref 経由で最新を呼び、フォーカス管理の effect は isOpen の変化だけで
 * 動かす（入力中の再描画でフォーカスを奪わないため）。
 */
export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!isOpen) return
    const dialog = dialogRef.current
    if (!dialog) return

    // 開く前にフォーカスがあった要素を覚え、閉じたらそこへ戻す
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      // モーダル内のフォーカス可能要素だけを循環させる
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
        )
      )
      if (focusable.length === 0) {
        event.preventDefault()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement
      if (event.shiftKey && (active === first || active === dialog)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      previouslyFocused?.focus()
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="w-full max-w-md mx-4 overflow-hidden rounded-2xl border border-night-border bg-night-surface shadow-xl focus:outline-none"
      >
        <div className="flex items-center justify-between border-b border-night-border px-6 py-4">
          <h3 id={titleId} className="text-lg font-semibold">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="text-night-muted transition hover:text-foreground focus:outline-none focus:ring-2 focus:ring-accent rounded-full"
          >
            <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="px-6 py-4">
          {children}
        </div>
      </div>
    </div>
  )
}
