import Link from 'next/link'

/**
 * 共通の戻るボタン（候補11：戻る導線の統一、2026-12-19）。
 *
 * 何をしているか:
 * - トップ以外の全画面（記録・グラフ・履歴・体重・マスタ・CSV）から
 *   トップへ戻る導線を、形・色・文言・位置・戻り先まで全画面で揃える
 *   （2026-12-20 ヨタロウ決定：下部ナビのある画面にも付けて統一）
 * - 見た目は案Aダーク・スポーティのダークピル型（グラフ画面の旧戻るボタンが基準）
 *
 * 戻り先を router.back() ではなくトップ（/）に固定する理由:
 * PWAや直接アクセスで履歴が無いときにアプリ外へ戻ってしまうのを防ぎ、
 * どの画面からでも「戻る＝トップ」という予測可能な挙動にするため。
 * 位置は各画面の最上部（タイトルの上）に置く。
 * 右上に固定のログアウトボタンと重ならないため。
 * shrink-0／whitespace-nowrap は、タイトルが長い画面で
 * flex に押し縮められて「←戻／る」と折り返すのを防ぐため。
 */
export function BackButton({ className = '' }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`inline-flex shrink-0 items-center whitespace-nowrap bg-night-raised border border-night-border text-foreground px-4 py-2 rounded-full hover:border-accent transition font-medium ${className}`}
    >
      ← 戻る
    </Link>
  )
}
