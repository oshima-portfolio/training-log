import Link from 'next/link'

/**
 * 共通の戻るボタン（候補11：戻る導線の統一、2026-12-19／
 * UI刷新第2弾で案Aに変更、2026-12-20 ヨタロウ決定）。
 *
 * 何をしているか:
 * - トップ以外の全画面（記録・グラフ・履歴・体重・マスタ・CSV）から
 *   トップへ戻る導線を、形・位置・戻り先まで全画面で揃える
 * - 見た目は案A「シェブロンの丸ボタン」: 40pxの丸に「‹」だけ。
 *   文字入りのピル型はタイトルより目立ってかっこ悪いという
 *   ヨタロウの指摘（2026-12-20）で置き換えた。文字が無い分、
 *   aria-label「戻る」で読み上げ・テストから判別できるようにする
 *
 * 戻り先を router.back() ではなくトップ（/）に固定する理由:
 * PWAや直接アクセスで履歴が無いときにアプリ外へ戻ってしまうのを防ぎ、
 * どの画面からでも「戻る＝トップ」という予測可能な挙動にするため。
 * 位置は各画面の最上部（タイトルの上、左寄り）に置く。
 * 右上に固定のログアウトボタンと重ならないため。
 */
export function BackButton({ className = '' }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="戻る"
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-night-border bg-night-raised text-xl leading-none text-foreground transition hover:border-accent ${className}`}
    >
      <span aria-hidden="true">‹</span>
    </Link>
  )
}
