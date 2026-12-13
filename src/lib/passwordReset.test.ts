import { describe, it, expect } from 'vitest'
import {
  PASSWORD_RESET_REDIRECT_TO,
  isGuestEmail,
  isGuestUser,
} from './passwordReset'

describe('passwordReset', () => {
  it('リセットメールのリンク先は本番URLの新パスワード設定ページであるべき', () => {
    expect(PASSWORD_RESET_REDIRECT_TO).toBe(
      'https://training-log-one.vercel.app/reset-password'
    )
  })

  describe('isGuestEmail', () => {
    it('ゲスト用メールと一致したら true になるべき', () => {
      expect(isGuestEmail('guest@example.com', 'guest@example.com')).toBe(true)
    })

    it('前後の空白と大文字小文字の違いは無視すべき', () => {
      expect(isGuestEmail('  Guest@Example.com ', 'guest@example.com')).toBe(true)
    })

    it('別のメールなら false になるべき', () => {
      expect(isGuestEmail('owner@example.com', 'guest@example.com')).toBe(false)
    })

    it('ゲスト用メールが未設定なら false になるべき', () => {
      expect(isGuestEmail('guest@example.com', undefined)).toBe(false)
    })
  })

  describe('isGuestUser', () => {
    it("app_metadata.role が 'guest' なら true になるべき", () => {
      expect(isGuestUser({ role: 'guest' })).toBe(true)
    })

    it('role が無ければ false になるべき', () => {
      expect(isGuestUser({})).toBe(false)
      expect(isGuestUser(undefined)).toBe(false)
    })
  })
})
