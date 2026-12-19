import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getTodayJST, toJSTString, addDaysToDateString, addMonthsToDateString, resolveRecordedTime, formatRecordedTime, normalizeRecordedTimeInput } from './date';

describe('date utils', () => {
  describe('getTodayJST', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('JSTの本日日付を yyyy-MM-dd 形式で返すべき（UTCで深夜0時の場合、JSTは午前9時で同日）', () => {
      // 2026-05-22T00:00:00Z (UTC) -> 2026-05-22T09:00:00+09:00 (JST)
      const mockDate = new Date('2026-05-22T00:00:00Z');
      vi.setSystemTime(mockDate);
      expect(getTodayJST()).toBe('2026-05-22');
    });

    it('JSTの本日日付を yyyy-MM-dd 形式で返すべき（UTCで23時＝翌日JST）', () => {
      // 2026-05-22T23:00:00Z (UTC) -> 2026-05-23T08:00:00+09:00 (JST)
      const mockDate = new Date('2026-05-22T23:00:00Z');
      vi.setSystemTime(mockDate);
      expect(getTodayJST()).toBe('2026-05-23');
    });
  });

  describe('toJSTString', () => {
    it('DateオブジェクトをJSTの日付文字列に正しく変換すべき', () => {
      // 2026-05-22T15:00:00Z (UTC) -> 2026-05-23T00:00:00+09:00 (JST)
      const date = new Date('2026-05-22T15:00:00Z');
      expect(toJSTString(date)).toBe('2026-05-23');
    });

    it('ISO日付文字列をJSTの日付文字列に正しく変換すべき', () => {
      expect(toJSTString('2026-05-22T12:00:00Z')).toBe('2026-05-22'); // 21:00 JST
      expect(toJSTString('2026-05-22T16:00:00Z')).toBe('2026-05-23'); // 01:00 JST
    });

    it('タイムスタンプ数値（ミリ秒）をJSTの日付文字列に正しく変換すべき', () => {
      const timestamp = new Date('2026-05-22T10:00:00Z').getTime();
      expect(toJSTString(timestamp)).toBe('2026-05-22');
    });
  });

  describe('addDaysToDateString', () => {
    it('日数を加算・減算できる（0日はそのまま）', () => {
      expect(addDaysToDateString('2026-12-18', 0)).toBe('2026-12-18');
      expect(addDaysToDateString('2026-12-18', -7)).toBe('2026-12-11');
      expect(addDaysToDateString('2026-12-18', 7)).toBe('2026-12-25');
    });

    it('月末・年末を跨いでも正しく繰り上がる／繰り下がる', () => {
      expect(addDaysToDateString('2026-12-31', 1)).toBe('2027-01-01');
      expect(addDaysToDateString('2026-01-01', -1)).toBe('2025-12-31');
      expect(addDaysToDateString('2026-04-30', 1)).toBe('2026-05-01');
    });

    it('うるう年の2月29日を正しく扱う', () => {
      expect(addDaysToDateString('2024-02-28', 1)).toBe('2024-02-29');
      expect(addDaysToDateString('2024-02-29', 1)).toBe('2024-03-01');
      expect(addDaysToDateString('2026-02-28', 1)).toBe('2026-03-01');
    });
  });

  describe('addMonthsToDateString', () => {
    it('月数を加算・減算できる（0ヶ月はそのまま、年も跨げる）', () => {
      expect(addMonthsToDateString('2026-12-18', 0)).toBe('2026-12-18');
      expect(addMonthsToDateString('2026-12-15', 1)).toBe('2027-01-15');
      expect(addMonthsToDateString('2026-01-15', -1)).toBe('2025-12-15');
      expect(addMonthsToDateString('2026-12-18', 12)).toBe('2027-12-18');
    });

    it('加算先に同じ日がなければその月の末日に丸める', () => {
      expect(addMonthsToDateString('2026-01-31', 1)).toBe('2026-02-28');
      expect(addMonthsToDateString('2026-03-31', -1)).toBe('2026-02-28');
      expect(addMonthsToDateString('2026-10-31', 1)).toBe('2026-11-30');
    });

    it('うるう年は2月29日に丸める', () => {
      expect(addMonthsToDateString('2024-01-31', 1)).toBe('2024-02-29');
      expect(addMonthsToDateString('2024-02-29', 12)).toBe('2025-02-28');
    });
  });
  describe('resolveRecordedTime（記録時刻の自動保存）', () => {
    // 2026-12-19T11:56:23Z = 2026-12-19 20:56:23 JST
    const now = new Date('2026-12-19T11:56:23Z');

    it('記録日が今日（JST）なら現在時刻を HH:mm:ss で返す', () => {
      expect(resolveRecordedTime('2026-12-19', now)).toBe('20:56:23');
    });

    it('過去日付の後入れ登録は時刻なし（null）になる', () => {
      expect(resolveRecordedTime('2026-12-18', now)).toBeNull();
    });

    it('未来日付も時刻なし（null）になる', () => {
      expect(resolveRecordedTime('2026-12-20', now)).toBeNull();
    });
  });

  describe('formatRecordedTime / normalizeRecordedTimeInput', () => {
    it('表示は HH:mm、時刻なしは - になる', () => {
      expect(formatRecordedTime('20:56:23')).toBe('20:56');
      expect(formatRecordedTime(null)).toBe('-');
    });

    it('履歴編集の時刻入力は HH:mm:ss に整え、空欄は null になる', () => {
      expect(normalizeRecordedTimeInput('20:56')).toBe('20:56:00');
      expect(normalizeRecordedTimeInput('')).toBeNull();
    });
  });
});
