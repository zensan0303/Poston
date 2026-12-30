// チームの予定は日本時間を基準とし、閲覧者のタイムゾーンに依存させない。
const JAPAN_OFFSET_MS = 9 * 60 * 60 * 1000;

const shiftMonthsInJapan = (value: Date, months: number) => {
  const date = new Date(value.getTime() + JAPAN_OFFSET_MS);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return new Date(date.getTime() - JAPAN_OFFSET_MS);
};

// 予定の開始日時から暦上の3か月後を保存期限とする。
export const getEventExpiration = (start: Date) => shiftMonthsInJapan(start, 3);

// 月末は月ごとに日数が異なるため、取得後にも期限を確認する。
export const getEventQueryStart = (now = new Date()) => shiftMonthsInJapan(now, -3);

export const isEventRetained = (start: Date, now = new Date()) =>
  getEventExpiration(start).getTime() > now.getTime();