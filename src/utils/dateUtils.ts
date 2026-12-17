/**
 * Strict calendar date validation & Google Sheets data cutoff parser.
 *
 * Design principles:
 * - Never substitute a campaign's official end date (e.g., 31/12/2026) as the data cutoff date.
 * - Validate real calendar dates (leap years, days per month) and start <= end ordering.
 * - Reject corrupted/impossible dates (e.g., 32/13/2026, 30/02/2026, reversed ranges).
 */

export const UNKNOWN_CUTOFF_LABEL = 'Chưa xác định ngày chốt số liệu';

export interface ParsedCalendarDate {
  day: number;
  month: number;
  year: number;
  display: string; // DD/MM/YYYY
  iso: string; // YYYY-MM-DD
}

export interface ParsedDataCutoff {
  isValid: boolean;
  compactRange: string;
  startDate: string | null;
  endDate: string | null;
  startIso: string | null;
  endIso: string | null;
}

export function isValidCalendarDate(day: number, month: number, year: number): boolean {
  if (
    !Number.isInteger(day) ||
    !Number.isInteger(month) ||
    !Number.isInteger(year) ||
    year < 2000 ||
    year > 2100 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return false;
  }

  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

function buildCalendarDate(dStr: string, mStr: string, yStr: string): ParsedCalendarDate | null {
  const day = Number(dStr);
  const month = Number(mStr);
  const rawYear = Number(yStr);
  const year = yStr.length === 2 ? 2000 + rawYear : rawYear;

  if (!isValidCalendarDate(day, month, year)) {
    return null;
  }

  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  const yyyy = String(year);
  return {
    day,
    month,
    year,
    display: `${dd}/${mm}/${yyyy}`,
    iso: `${yyyy}-${mm}-${dd}`,
  };
}

/**
 * Chuẩn hóa & kiểm chứng chuỗi ngày chốt số liệu từ Google Sheets.
 * Hỗ trợ:
 * - "Từ ngày: 01-11-2026 đến ngày 30-11-2026"
 * - "01/11/2026 - 30/11/2026" / "1/11/2026 đến 30/11/2026"
 * - Ngày đơn hợp lệ: "30/11/2026", "Chốt số liệu 30-11-2026"
 * Trả về `isValid: false, compactRange: '', endDate: null` nếu chuỗi trống hoặc ngày không hợp lệ.
 */
export function parseSheetDataCutoff(rawPeriod?: string | null): ParsedDataCutoff {
  const empty: ParsedDataCutoff = {
    isValid: false,
    compactRange: '',
    startDate: null,
    endDate: null,
    startIso: null,
    endIso: null,
  };

  if (!rawPeriod || typeof rawPeriod !== 'string') {
    return empty;
  }

  const trimmed = rawPeriod.trim();
  if (!trimmed) {
    return empty;
  }

  // Case 1: Range with two dates ("Từ ngày: 01-11-2026 đến ngày 30-11-2026" or "01/11/2026 - 30/11/2026")
  const rangeMatch = trimmed.match(
    /(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})\s*(?:đến ngày|đến|to|-|–|—)\s*(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/i
  );

  if (rangeMatch) {
    const [, d1, m1, y1, d2, m2, y2] = rangeMatch;
    const start = buildCalendarDate(d1, m1, y1);
    const end = buildCalendarDate(d2, m2, y2);
    if (!start || !end) {
      return empty;
    }
    if (start.iso > end.iso) {
      return empty;
    }

    const compactRange =
      start.year === end.year
        ? `${String(start.day).padStart(2, '0')}/${String(start.month).padStart(2, '0')} – ${end.display}`
        : `${start.display} – ${end.display}`;

    return {
      isValid: true,
      compactRange,
      startDate: start.display,
      endDate: end.display,
      startIso: start.iso,
      endIso: end.iso,
    };
  }

  // Case 2: Single valid date token (e.g. "30/11/2026" or "Số liệu đến 30-11-2026")
  const singleMatch = trimmed.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/);
  if (singleMatch) {
    const [, d, m, y] = singleMatch;
    const single = buildCalendarDate(d, m, y);
    if (!single) {
      return empty;
    }
    return {
      isValid: true,
      compactRange: single.display,
      startDate: single.display,
      endDate: single.display,
      startIso: single.iso,
      endIso: single.iso,
    };
  }

  return empty;
}

export function isValidSheetCutoffString(rawPeriod?: string | null): boolean {
  return parseSheetDataCutoff(rawPeriod).isValid;
}

/**
 * Ưu tiên xác định ngày chốt số liệu theo đúng quy tắc:
 * 1. Ngày hợp lệ parse từ Google Sheets (primaryRaw)
 * 2. Ngày hợp lệ gần nhất của cùng bộ cache (cachedRaw)
 * 3. Không có -> trả về trạng thái chưa xác định (tuyệt đối KHÔNG lấy ngày kết thúc chương trình).
 */
export function resolveDataCutoff(
  primaryRaw?: string | null,
  cachedRaw?: string | null
): ParsedDataCutoff & { displayLabel: string } {
  const primary = parseSheetDataCutoff(primaryRaw);
  if (primary.isValid) {
    return {
      ...primary,
      displayLabel: primary.endDate ? `Cập nhật ${primary.endDate}` : primary.compactRange,
    };
  }

  const cached = parseSheetDataCutoff(cachedRaw);
  if (cached.isValid) {
    return {
      ...cached,
      displayLabel: cached.endDate ? `Cập nhật ${cached.endDate}` : cached.compactRange,
    };
  }

  return {
    isValid: false,
    compactRange: '',
    startDate: null,
    endDate: null,
    startIso: null,
    endIso: null,
    displayLabel: UNKNOWN_CUTOFF_LABEL,
  };
}
