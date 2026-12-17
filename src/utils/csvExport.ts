/**
 * Safe CSV serialization with RFC-4180 quoting and CSV Formula Injection protection,
 * plus Privacy Mode text masking helpers.
 */

const FORMULA_INJECTION_PREFIX_REGEX = /^[\s\u00A0]*[=+\-@\t\r]/;

/**
 * Neutralizes CSV/Excel formula injection payloads (cells starting with =, +, -, @, TAB, CR)
 * and applies RFC-4180 quoting whenever necessary.
 */
export function sanitizeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';

  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }

  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }

  let text = String(value);
  if (FORMULA_INJECTION_PREFIX_REGEX.test(text)) {
    text = `'${text}`;
  }

  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

/**
 * Builds a UTF-8 BOM CSV string from headers and rows with formula-injection protection.
 */
export function buildSafeCsvContent(
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): string {
  const headerLine = headers.map((h) => sanitizeCsvCell(h)).join(',');
  const bodyLines = rows.map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(','));
  return '\uFEFF' + [headerLine, ...bodyLines].join('\n');
}

/**
 * Masks revenue-shortfall text inside Nebiolina unmetConditions when Presentation Privacy Mode
 * is active, while keeping output 100% identical when Privacy Mode is off.
 */
export function formatUnmetConditions(
  unmetConditions: string[],
  isPrivateMode: boolean
): string[] {
  if (!isPrivateMode) return unmetConditions;
  return unmetConditions.map((cond) =>
    /tr\s*vnđ|vnđ|doanh\s*số/i.test(cond) ? 'Chưa đạt ĐK doanh số' : cond
  );
}
