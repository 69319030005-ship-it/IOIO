const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

export function formatCurrency(value: number, opts?: { compact?: boolean; signed?: boolean }): string {
  const safe = Number.isFinite(value) ? value : 0;
  const abs = Math.abs(safe);

  if (opts?.compact && abs >= 1000000) {
    const num = (abs / 1000000).toFixed(1).replace(/\.0$/, '');
    const sign = safe < 0 ? '-' : opts?.signed && safe > 0 ? '+' : '';
    return `${sign}฿${num}M`;
  }
  if (opts?.compact && abs >= 10000) {
    const num = (abs / 1000).toFixed(1).replace(/\.0$/, '');
    const sign = safe < 0 ? '-' : opts?.signed && safe > 0 ? '+' : '';
    return `${sign}฿${num}k`;
  }

  const formatted = new Intl.NumberFormat('th-TH', {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(abs);

  const sign = safe < 0 ? '-' : opts?.signed && safe > 0 ? '+' : '';
  return `${sign}฿${formatted}`;
}

export function formatMonthLabel(monthKey: string, short = false): string {
  const parts = monthKey.split('-');
  if (parts.length !== 2) return monthKey;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  if (!Number.isFinite(year) || monthIdx < 0 || monthIdx > 11) return monthKey;
  const buddhistYear = year + 543;
  const names = short ? THAI_MONTHS_SHORT : THAI_MONTHS;
  return `${names[monthIdx]} ${buddhistYear}`;
}

export function formatDateThai(dateStr: string, short = true): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (!Number.isFinite(year) || monthIdx < 0 || monthIdx > 11 || !Number.isFinite(day)) {
    return dateStr;
  }
  const buddhistYear = year + 543;
  const names = short ? THAI_MONTHS_SHORT : THAI_MONTHS;
  return `${day} ${names[monthIdx]} ${short ? String(buddhistYear).slice(-2) : buddhistYear}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(): string {
  return getTodayISO().slice(0, 7);
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const date = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getRecentMonthKeys(anchorMonth: string, count: number): string[] {
  const list: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    list.push(shiftMonth(anchorMonth, -i));
  }
  return list;
}

export function generateSafeId(prefix = 'tx'): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}
