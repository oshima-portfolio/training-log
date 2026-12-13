/**
 * パスワードリセット導線の共通ルール
 *
 * 何をしているか:
 * - リセットメールのリンク先（本番URLの新パスワード設定ページ）を一箇所で決める
 * - ゲスト用アカウントへのリセットメール送信・パスワード変更を止める判定を持つ
 *
 * なぜゲストを止めるか:
 * ゲストは公開ログイン用の読み取り専用アカウントなので、パスワードが
 * 変わると「ゲストで見る」が壊れる。また、ゲスト用メール宛にリセット
 * メールを連打されるのも防ぐ。
 */

/** リセットメールのリンク先。本番URL固定（Supabase側の許可リストにもこのURLを登録する） */
export const PASSWORD_RESET_REDIRECT_TO =
  'https://training-log-one.vercel.app/reset-password'

/**
 * リセットメール送信後に表示する文言。
 * アカウントの有無やゲスト用メールかどうかを漏らさないよう、
 * 送信した場合も送信しなかった場合も必ずこの同じ文言を表示する。
 */
export const PASSWORD_RESET_SENT_MESSAGE =
  'パスワード再設定用のメールを送信しました。メールボックスを確認してください'

/** 入力メールがゲスト用メールと一致するか（前後の空白と大文字小文字は無視する） */
export function isGuestEmail(
  email: string,
  guestEmail: string | undefined
): boolean {
  if (!guestEmail) return false
  return email.trim().toLowerCase() === guestEmail.trim().toLowerCase()
}

/** セッションのユーザーがゲスト（app_metadata.role === 'guest'）かどうか */
export function isGuestUser(
  appMetadata: Record<string, unknown> | undefined
): boolean {
  return appMetadata?.role === 'guest'
}
