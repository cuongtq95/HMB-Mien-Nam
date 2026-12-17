/**
 * Pure CSV parsing, response validation, and strict numeric cell parsing
 * for Google Sheets feeds (HMB Miền Nam).
 *
 * Design principles:
 * - Zero DOM/window dependency so unit tests execute natively in Node/Bun.
 * - Strict whole-string validation: never uses permissive `parseFloat` that
 *   silently accepts trailing garbage (e.g. "123xyz" -> 123).
 * - Explicit distinction between valid numbers (including 0), empty/dash cells,
 *   spreadsheet formula errors (#N/A, #REF!, #VALUE!, #DIV/0!, #ERROR!), and
 *   malformed/ambiguous values. Never silently coerces formula/format errors to 0.
 */

export type SheetFieldKind = 'score' | 'currency' | 'integer' | 'target' | 'sku';

export type ParseNumberFailureKind = 'formula_error' | 'invalid_format' | 'ambiguous';

export type ParsedNumberFailure = {
  ok: false;
  kind: ParseNumberFailureKind;
  value: null;
  raw: string;
  reason: string;
};

export type ParsedNumberResult =
  | { ok: true; kind: 'number'; value: number; raw: string }
  | { ok: true; kind: 'empty' | 'dash'; value: null; raw: string }
  | ParsedNumberFailure;

export interface SheetValidationResult {
  valid: boolean;
  reason?: string;
}

export interface SheetCellDiagnostic {
  sheetName: string;
  rowIndex: number;
  column: string;
  rawValue: string;
  kind: ParseNumberFailureKind;
  reason: string;
}

export class SheetValidationError extends Error {
  readonly sheetName: string;
  readonly diagnostics: SheetCellDiagnostic[];

  constructor(message: string, sheetName: string, diagnostics: SheetCellDiagnostic[] = []) {
    super(message);
    this.name = 'SheetValidationError';
    this.sheetName = sheetName;
    this.diagnostics = diagnostics;
  }
}

const FORMULA_ERROR_REGEX =
  /^#(N\/A|REF!|VALUE!|DIV\/0!|NAME\?|NUM!|NULL!|ERROR!|GETTING_DATA|SPILL!|CALC!)$/i;

/**
 * Matches Excel / Google Sheets accounting zero dash representations such as:
 * "-", "–", "—", "  -  ,00 ", "-,00", "-.00", "- 0,00"
 */
const ACCOUNTING_DASH_REGEX = /^[-–—]\s*(?:[.,]0+|0(?:[.,]0+)?)?$/;

/**
 * Removes leading UTF-8 BOM if present.
 */
export function stripUtf8Bom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/**
 * Detects HTML pages, Google login redirects, or empty responses returned
 * instead of CSV (e.g. when sheet permissions change or Google returns an error page).
 */
export function validateRawCsvResponse(
  text: string,
  sheetName: string
): SheetValidationResult {
  const cleaned = stripUtf8Bom(text || '').trim();
  if (!cleaned) {
    return { valid: false, reason: `Phản hồi từ tab "${sheetName}" rỗng.` };
  }

  const head = cleaned.slice(0, 600).toLowerCase();
  if (
    head.startsWith('<!doctype') ||
    head.startsWith('<html') ||
    head.includes('<html') ||
    head.includes('<head>') ||
    head.includes('<body') ||
    head.includes('accounts.google.com/servicelogin') ||
    head.includes('servicelogin')
  ) {
    return {
      valid: false,
      reason: `Tab "${sheetName}" trả về trang HTML/đăng nhập thay vì dữ liệu CSV.`,
    };
  }

  return { valid: true };
}

/**
 * RFC-4180 compliant CSV parser that strips UTF-8 BOM and properly preserves
 * quoted multiline headers (e.g. "TARGET\nTỔNG") without splitting them into fake rows.
 */
export function parseCSV(rawText: string): string[][] {
  const text = stripUtf8Bom(rawText || '');
  const result: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < text.length && text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field.trim());
        field = '';
      } else if (ch === '\r') {
        if (i + 1 < text.length && text[i + 1] === '\n') {
          i++;
        }
        row.push(field.trim());
        if (row.some((cell) => cell.length > 0)) {
          result.push(row);
        }
        row = [];
        field = '';
      } else if (ch === '\n') {
        row.push(field.trim());
        if (row.some((cell) => cell.length > 0)) {
          result.push(row);
        }
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) {
      result.push(row);
    }
  }

  return result;
}

export interface SheetHeaderSpec {
  sheetName: string;
  minColumns: number;
  requiredAnyOf?: string[];
  forbiddenKeywords?: string[];
}

/**
 * Validates sheet header row structure and keywords before parsing rows.
 */
export function validateSheetHeaders(
  headerRow: string[] | undefined,
  spec: SheetHeaderSpec
): SheetValidationResult {
  if (!headerRow || headerRow.length < spec.minColumns) {
    return {
      valid: false,
      reason: `Tab "${spec.sheetName}" thiếu cột tiêu đề (cần tối thiểu ${spec.minColumns}, nhận được ${headerRow?.length ?? 0}).`,
    };
  }

  const normalized = headerRow
    .map((cell) => cell.replace(/\s+/g, ' ').trim().toLowerCase())
    .join(' ');

  if (spec.forbiddenKeywords) {
    for (const kw of spec.forbiddenKeywords) {
      if (normalized.includes(kw.toLowerCase())) {
        return {
          valid: false,
          reason: `Tab "${spec.sheetName}" trả về sai bảng dữ liệu (chứa từ khóa "${kw}").`,
        };
      }
    }
  }

  if (spec.requiredAnyOf && spec.requiredAnyOf.length > 0) {
    const matched = spec.requiredAnyOf.some((kw) => normalized.includes(kw.toLowerCase()));
    if (!matched) {
      return {
        valid: false,
        reason: `Tab "${spec.sheetName}" không chứa cột nhận diện hợp lệ (${spec.requiredAnyOf.join(', ')}).`,
      };
    }
  }

  return { valid: true };
}

/**
 * Parses a numeric cell string strictly according to its domain field kind.
 *
 * Supported formats:
 * - Score ('score'):
 *   "0,7941" -> 0.7941 | "0.7941" -> 0.7941 | "1,21758" -> 1.21758
 *   "1.234,56" -> 1234.56 | "1,234.56" -> 1234.56 | "0" -> 0
 * - Currency / Integer / Target / SKU:
 *   "25,416,666" -> 25416666 | "1.234.567" -> 1234567 | "0123574071" -> 123574071
 *   "(1,234)" -> -1234 | "-1234" -> -1234 | "25,416,666 VNĐ" -> 25416666
 * - Accounting dash / empty:
 *   "" -> { ok: true, kind: 'empty', value: null }
 *   "-" / "  -  ,00 " -> { ok: true, kind: 'dash', value: null }
 * - Errors / malformed strings (NEVER coerced to 0):
 *   "#N/A", "#REF!", "#VALUE!", "#DIV/0!", "#ERROR!" -> { ok: false, kind: 'formula_error' }
 *   "123xyz", "NaN", "Infinity", "1.2.3" -> { ok: false, kind: 'invalid_format' }
 */
export function parseSheetNumber(
  rawInput: string | undefined | null,
  fieldKind: SheetFieldKind = 'integer'
): ParsedNumberResult {
  if (rawInput === undefined || rawInput === null) {
    return { ok: true, kind: 'empty', value: null, raw: '' };
  }

  const raw = String(rawInput);
  let str = stripUtf8Bom(raw)
    .replace(/\u00A0/g, ' ')
    .trim();

  if (!str) {
    return { ok: true, kind: 'empty', value: null, raw };
  }

  if (FORMULA_ERROR_REGEX.test(str)) {
    return {
      ok: false,
      kind: 'formula_error',
      value: null,
      raw,
      reason: `Ô chứa lỗi công thức bảng tính (${str}).`,
    };
  }

  if (ACCOUNTING_DASH_REGEX.test(str)) {
    return { ok: true, kind: 'dash', value: null, raw };
  }

  // Strip currency tokens when present (primarily in currency fields, or trailing VND/₫/đ)
  if (fieldKind === 'currency') {
    str = str
      .replace(/^(?:vnđ|vnd|₫|đ)\s*/i, '')
      .replace(/\s*(?:vnđ|vnd|₫|đ)$/i, '')
      .trim();
  }

  // Handle accounting negative parentheses e.g. "(1,234)" or "(1.234.567)"
  let isNegative = false;
  if (str.startsWith('(') && str.endsWith(')')) {
    isNegative = true;
    str = str.slice(1, -1).trim();
    if (!str || str.startsWith('-') || str.startsWith('+')) {
      return {
        ok: false,
        kind: 'invalid_format',
        value: null,
        raw,
        reason: `Định dạng số âm kế toán không hợp lệ ("${raw}").`,
      };
    }
    if (fieldKind === 'currency') {
      str = str
        .replace(/^(?:vnđ|vnd|₫|đ)\s*/i, '')
        .replace(/\s*(?:vnđ|vnd|₫|đ)$/i, '')
        .trim();
    }
  } else if (str.startsWith('-')) {
    isNegative = true;
    str = str.slice(1).trim();
  } else if (str.startsWith('+')) {
    str = str.slice(1).trim();
  }

  if (!str) {
    return {
      ok: false,
      kind: 'invalid_format',
      value: null,
      raw,
      reason: `Giá trị số không hợp lệ ("${raw}").`,
    };
  }

  // Reject any whitespace inside the number body or non-numeric characters
  if (/[^0-9.,]/.test(str)) {
    return {
      ok: false,
      kind: 'invalid_format',
      value: null,
      raw,
      reason: `Giá trị chứa ký tự không phải số ("${raw}").`,
    };
  }

  let normalizedNumberStr: string | null = null;

  if (fieldKind === 'score') {
    if (/^\d+$/.test(str)) {
      normalizedNumberStr = str;
    } else if (/^\d+,\d+$/.test(str)) {
      // Vietnamese decimal comma: "0,7941" -> "0.7941"
      normalizedNumberStr = str.replace(',', '.');
    } else if (/^\d+\.\d+$/.test(str)) {
      // International decimal dot: "0.7941" -> "0.7941"
      normalizedNumberStr = str;
    } else if (/^\d{1,3}(?:\.\d{3})+,\d+$/.test(str)) {
      // Vietnamese thousands dot + decimal comma: "1.234,56"
      normalizedNumberStr = str.replace(/\./g, '').replace(',', '.');
    } else if (/^\d{1,3}(?:,\d{3})+\.\d+$/.test(str)) {
      // International thousands comma + decimal dot: "1,234.56"
      normalizedNumberStr = str.replace(/,/g, '');
    } else {
      return {
        ok: false,
        kind: 'invalid_format',
        value: null,
        raw,
        reason: `Định dạng điểm số không hợp lệ ("${raw}").`,
      };
    }
  } else {
    // 'currency' | 'integer' | 'target' | 'sku'
    if (/^\d+$/.test(str)) {
      // Pure digits including leading zeros e.g. "0123574071"
      normalizedNumberStr = str;
    } else if (/^\d{1,3}(?:,\d{3})+$/.test(str)) {
      // US/Google Sheets thousands comma: "25,416,666" or "1,234"
      normalizedNumberStr = str.replace(/,/g, '');
    } else if (/^\d{1,3}(?:\.\d{3})+$/.test(str)) {
      // Vietnamese thousands dot: "1.234.567" or "1.234"
      normalizedNumberStr = str.replace(/\./g, '');
    } else if (/^\d{1,3}(?:,\d{3})+\.\d{1,2}$/.test(str)) {
      // US thousands comma + up to 2 decimal places: "25,416,666.00"
      const candidate = str.replace(/,/g, '');
      if (fieldKind === 'currency' || /\.0+$/.test(candidate)) {
        normalizedNumberStr = candidate;
      } else {
        return {
          ok: false,
          kind: 'invalid_format',
          value: null,
          raw,
          reason: `Trường số nguyên không chấp nhận phần thập phân khác 0 ("${raw}").`,
        };
      }
    } else if (/^\d{1,3}(?:\.\d{3})+,\d{1,2}$/.test(str)) {
      // Vietnamese thousands dot + up to 2 decimal places: "1.234.567,00"
      const candidate = str.replace(/\./g, '').replace(',', '.');
      if (fieldKind === 'currency' || /\.0+$/.test(candidate)) {
        normalizedNumberStr = candidate;
      } else {
        return {
          ok: false,
          kind: 'invalid_format',
          value: null,
          raw,
          reason: `Trường số nguyên không chấp nhận phần thập phân khác 0 ("${raw}").`,
        };
      }
    } else if (/^\d+[.,]\d{1,2}$/.test(str)) {
      // Short decimal (1-2 decimal digits): allowed for currency or exact .0/.00 integer
      const candidate = str.replace(',', '.');
      if (fieldKind === 'currency' || /\.0+$/.test(candidate)) {
        normalizedNumberStr = candidate;
      } else {
        return {
          ok: false,
          kind: 'ambiguous',
          value: null,
          raw,
          reason: `Định dạng thập phân không phù hợp với trường "${fieldKind}" ("${raw}").`,
        };
      }
    } else {
      return {
        ok: false,
        kind: 'invalid_format',
        value: null,
        raw,
        reason: `Định dạng số không hợp lệ cho trường "${fieldKind}" ("${raw}").`,
      };
    }
  }

  const parsed = Number(normalizedNumberStr);
  if (!Number.isFinite(parsed)) {
    return {
      ok: false,
      kind: 'invalid_format',
      value: null,
      raw,
      reason: `Giá trị số vượt phạm vi hữu hạn ("${raw}").`,
    };
  }

  const signed = parsed === 0 ? 0 : isNegative ? -Math.abs(parsed) : parsed;
  return { ok: true, kind: 'number', value: signed, raw };
}

/**
 * Strictly parses a positive integer rank / STT cell.
 * Empty cells fall back to `fallbackIndex`; malformed strings record a diagnostic.
 */
export function parseRankCell(
  rawInput: string | undefined,
  fallbackIndex: number,
  diagnostics: SheetCellDiagnostic[],
  meta: { sheetName: string; rowIndex: number; column: string }
): number {
  const res = parseSheetNumber(rawInput, 'integer');
  if (res.ok) {
    if (res.kind === 'number' && Number.isInteger(res.value) && res.value > 0) {
      return res.value;
    }
    return fallbackIndex;
  }
  const fail = res as ParsedNumberFailure;
  diagnostics.push({
    sheetName: meta.sheetName,
    rowIndex: meta.rowIndex,
    column: meta.column,
    rawValue: fail.raw,
    kind: fail.kind,
    reason: fail.reason,
  });
  return fallbackIndex;
}

/**
 * Resolves a validated numeric cell for business calculations.
 * - Valid numbers return their exact numeric value.
 * - Empty or accounting dash cells return 0 (standard Google Sheet zero representation).
 * - Formula errors & invalid formats record a diagnostic entry (never silently ignored).
 */
export function resolveSheetNumberCell(
  rawInput: string | undefined,
  fieldKind: SheetFieldKind,
  diagnostics: SheetCellDiagnostic[],
  meta: { sheetName: string; rowIndex: number; column: string }
): number {
  const res = parseSheetNumber(rawInput, fieldKind);
  if (res.ok) {
    return res.value ?? 0;
  }
  const fail = res as ParsedNumberFailure;
  diagnostics.push({
    sheetName: meta.sheetName,
    rowIndex: meta.rowIndex,
    column: meta.column,
    rawValue: fail.raw,
    kind: fail.kind,
    reason: fail.reason,
  });
  return Number.NaN;
}
