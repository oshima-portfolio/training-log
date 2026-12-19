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
 * 記録時刻（HH:mm:ss、JST）を決めます。
 *
 * 記録日が今日（JST）のときだけ現在時刻を返し、過去日付で
 * 登録した記録（登録忘れの後入れ等）は時刻なし（null）にします。
 * セット間のレストを後から読めるようにするための時刻で、
 * 後入れ記録に登録操作の時刻が入って実態とずれるのを防ぎます。
 */
export function resolveRecordedTime(
  recordDate: string,
  now: Date = new Date()
): string | null {
  if (recordDate !== formatInTimeZone(now, JST_TIMEZONE, 'yyyy-MM-dd')) {
    return null;
  }
  return formatInTimeZone(now, JST_TIMEZONE, 'HH:mm:ss');
}

/**
 * 記録時刻の表示用文字列（HH:mm）を返します。時刻なしは '-'。
 */
export function formatRecordedTime(recordedTime: string | null): string {
  return recordedTime ? recordedTime.slice(0, 5) : '-';
}

/**
 * 履歴編集の時刻入力（HH:mm）を保存値に整えます。空欄は時刻なし（null）。
 */
export function normalizeRecordedTimeInput(value: string): string | null {
  return value ? `${value.slice(0, 5)}:00` : null;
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
