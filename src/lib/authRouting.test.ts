import { describe, it, expect } from 'vitest'
import {
  isPublicPath,
  resolveAuthRedirect,
  shouldHideContent,
  shouldShowLogoutButton,
} from './authRouting'

const session = { user: { app_metadata: {} } }

describe('authRouting（認証ガードの遷移ルール）', () => {
  it('公開画面は /login と /reset-password だけ', () => {
    expect(isPublicPath('/login')).toBe(true)
    expect(isPublicPath('/reset-password')).toBe(true)
    expect(isPublicPath('/')).toBe(false)
    expect(isPublicPath('/workout')).toBe(false)
  })

  it('確認中（undefined）はリダイレクトしない', () => {
    expect(resolveAuthRedirect(undefined, '/')).toBeNull()
    expect(resolveAuthRedirect(undefined, '/login')).toBeNull()
  })

  it('未ログインで公開画面以外は /login へ', () => {
    expect(resolveAuthRedirect(null, '/')).toBe('/login')
    expect(resolveAuthRedirect(null, '/workout')).toBe('/login')
  })

  it('未ログインでも公開画面はそのまま表示', () => {
    expect(resolveAuthRedirect(null, '/login')).toBeNull()
    expect(resolveAuthRedirect(null, '/reset-password')).toBeNull()
  })

  it('ログイン済みで /login にいる場合はトップへ', () => {
    expect(resolveAuthRedirect(session, '/login')).toBe('/')
  })

  it('ログイン済みは通常画面も /reset-password もそのまま表示', () => {
    expect(resolveAuthRedirect(session, '/')).toBeNull()
    expect(resolveAuthRedirect(session, '/reset-password')).toBeNull()
  })

  it('画面を隠すのは未ログインで公開画面以外にいる間だけ', () => {
    expect(shouldHideContent(null, '/')).toBe(true)
    expect(shouldHideContent(null, '/login')).toBe(false)
    expect(shouldHideContent(null, '/reset-password')).toBe(false)
    expect(shouldHideContent(undefined, '/')).toBe(false)
    expect(shouldHideContent(session, '/')).toBe(false)
  })

  it('ログアウトボタンはログイン済みで公開画面以外だけ', () => {
    expect(shouldShowLogoutButton(session, '/')).toBe(true)
    expect(shouldShowLogoutButton(session, '/login')).toBe(false)
    expect(shouldShowLogoutButton(session, '/reset-password')).toBe(false)
    expect(shouldShowLogoutButton(null, '/')).toBe(false)
    expect(shouldShowLogoutButton(undefined, '/')).toBe(false)
  })
})
