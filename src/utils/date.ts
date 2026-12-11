import { formatInTimeZone } from 'date-fns-tz';

const JST_TIMEZONE = 'Asia/Tokyo';

/**
 * 現在の日本時間（JST）における日付文字列（YYYY-MM-DD）を取得します。
 */
export function getTodayJST(): string {
  return formatInTimeZone(new Date(), JST_TIMEZONE, 'yyyy-MM-dd');
}

/**
 * 任意の日付（Dateオブジェクトまたは文字列）を日本時間（JST）における日付文字列（YYYY-MM-DD）に変換します。
 */
export function toJSTString(date: Date | string | number): string {
  return formatInTimeZone(new Date(date), JST_TIMEZONE, 'yyyy-MM-dd');
}

/**
 * 日付文字列（YYYY-MM-DD）に日数を加算します。
 * UTC基準で演算するため、端末のタイムゾーンに影響されません。
 */
export function addDaysToDateString(dateStr: string, days: number): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

/**
 * 日付文字列（YYYY-MM-DD）に月数を加算します。
 * 加算先の月に同じ日が存在しない場合は、その月の末日に丸めます。
 * UTC基準で演算するため、端末のタイムゾーンに影響されません。
 */
export function addMonthsToDateString(dateStr: string, months: number): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)
  ).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return target.toISOString().slice(0, 10);
}
