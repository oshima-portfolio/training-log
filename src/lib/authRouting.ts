/**
 * 認証ガードの画面遷移ルール（純粋関数）
 *
 * 何をしているか:
 * - 未ログインでも表示してよい画面の一覧を持つ
 * - セッション状態と現在のパスから、リダイレクト先を決める
 *
 * なぜ分けるか:
 * 全画面に影響する判定をReactやSupabaseから切り離し、単体テストで
 * 固定できるようにするため。判定の意味は従来のAuthGuardと同じ。
 */

/** 未ログインでも表示してよい画面 */
export const PUBLIC_PATHS = ['/login', '/reset-password']

/**
 * そのパスが未ログインでも表示してよい画面かどうか。
 * /reset-password はリセットメールのリンク先で、セッションが
 * 作られる前（または期限切れ）でも画面自体は表示する必要がある。
 */
export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.includes(pathname)
}

/**
 * セッション状態と現在のパスからリダイレクト先を決める。
 * - 確認中（undefined）はまだ何もしない（null）
 * - 未ログインで公開画面以外にいる場合はログイン画面へ
 * - ログイン済みでログイン画面にいる場合はトップへ
 * - それ以外はそのまま表示する（null）
 */
export function resolveAuthRedirect(
  session: unknown,
  pathname: string
): '/login' | '/' | null {
  if (session === undefined) return null
  if (!session && !isPublicPath(pathname)) return '/login'
  if (session && pathname === '/login') return '/'
  return null
}

/**
 * リダイレクト待ちの間、画面を出さずに隠すべきかどうか。
 * 未ログインで公開画面以外にいる場合だけ true（確認中はスケルトン表示）。
 */
export function shouldHideContent(
  session: unknown,
  pathname: string
): boolean {
  return !session && session !== undefined && !isPublicPath(pathname)
}

/** ログアウトボタンを出すかどうか（ログイン済みで公開画面以外） */
export function shouldShowLogoutButton(
  session: unknown,
  pathname: string
): boolean {
  return Boolean(session) && !isPublicPath(pathname)
}
