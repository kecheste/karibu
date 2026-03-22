/**
 * Ethiopian Calendar Utility
 * Converts between Gregorian and Ethiopian calendar dates.
 * Ethiopia uses the Ge'ez calendar (7-8 years behind Gregorian).
 */

export const ETH_MONTHS = [
  "Meskerem", "Tikimt", "Hidar", "Tahsas",
  "Tir", "Yekatit", "Megabit", "Miyazya",
  "Ginbot", "Sene", "Hamle", "Nehase", "Pagume"
];

export interface EthiopianDate {
  year: number;
  month: number;
  day: number;
  monthName: string;
}

/**
 * Convert a Gregorian date string (YYYY-MM-DD) to Ethiopian date
 */
export function toEthiopianDate(gregorianDateStr: string): EthiopianDate {
  const [gYear, gMonth, gDay] = gregorianDateStr.split('-').map(Number);
  
  // Ethiopian New Year is September 11 (or 12 in leap year) in Gregorian
  const ethYear = gMonth > 9 || (gMonth === 9 && gDay >= 11)
    ? gYear - 7
    : gYear - 8;

  // Julian Day Number calculation
  const jdn = gregorianToJDN(gYear, gMonth, gDay);
  const ethJDNBase = ethiopianToJDN(ethYear, 1, 1);
  const dayOfYear = jdn - ethJDNBase;

  const ethMonth = Math.floor(dayOfYear / 30) + 1;
  const ethDay = (dayOfYear % 30) + 1;

  const safeMonth = Math.min(ethMonth, 13);

  return {
    year: ethYear,
    month: safeMonth,
    day: ethDay,
    monthName: ETH_MONTHS[safeMonth - 1] || "Pagume",
  };
}

/**
 * Get the Gregorian date range for a given Ethiopian month/year
 */
export function ethiopianMonthToGregorianRange(ethYear: number, ethMonth: number): { start: string; end: string } {
  const startJDN = ethiopianToJDN(ethYear, ethMonth, 1);
  const daysInMonth = ethMonth === 13 ? 5 : 30; // Pagume has 5 or 6 days
  const endJDN = startJDN + daysInMonth - 1;

  return {
    start: jdnToGregorian(startJDN),
    end: jdnToGregorian(endJDN),
  };
}

/**
 * Get current Ethiopian date
 */
export function getCurrentEthiopianDate(): EthiopianDate {
  return toEthiopianDate(new Date().toISOString().split('T')[0]);
}

/**
 * Format an Ethiopian fiscal year label (Ethiopian fiscal year starts Meskerem)
 */
export function ethiopianFiscalYearLabel(ethYear: number): string {
  return `EFY ${ethYear}/${ethYear + 1}`;
}

// ---- Internal helpers ----

function gregorianToJDN(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return day + Math.floor((153 * m + 2) / 5) + 365 * y +
    Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
}

function ethiopianToJDN(year: number, month: number, day: number): number {
  // Ethiopian epoch: JDN 1724221 corresponds to 1 Meskerem 1 AM (Aug 29, 8 AD)
  return 1724221 + 365 * (year - 1) + Math.floor(year / 4) + 30 * (month - 1) + (day - 1);
}

function jdnToGregorian(jdn: number): string {
  const l = jdn + 68569;
  const n = Math.floor((4 * l) / 146097);
  const lAdj = l - Math.floor((146097 * n + 3) / 4);
  const i = Math.floor((4000 * (lAdj + 1)) / 1461001);
  const lAdj2 = lAdj - Math.floor((1461 * i) / 4) + 31;
  const j = Math.floor((80 * lAdj2) / 2447);
  const day = lAdj2 - Math.floor((2447 * j) / 80);
  const lAdj3 = Math.floor(j / 11);
  const month = j + 2 - 12 * lAdj3;
  const year = 100 * (n - 49) + i + lAdj3;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
