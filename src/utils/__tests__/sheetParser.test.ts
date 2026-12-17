import { describe, expect, test } from 'bun:test';
import {
  parseCSV,
  parseSheetNumber,
  validateRawCsvResponse,
  validateSheetHeaders,
  SheetValidationError,
} from '../sheetParser';
import {
  parseThiDuaCsv,
  parseThiDuaD2Csv,
  parseNebiolinaCsv,
  parseGiftInventoryCsv,
} from '../../services/googleSheetSync';
import { sanitizeCsvCell, buildSafeCsvContent, formatUnmetConditions } from '../csvExport';

describe('sheetParser — strict Vietnamese & international numeric parsing', () => {
  test('parses US comma-grouped thousands currency & integers', () => {
    const res = parseSheetNumber('25,416,666', 'currency');
    expect(res).toEqual({ ok: true, kind: 'number', value: 25416666, raw: '25,416,666' });

    const withUnit = parseSheetNumber('25,416,666 VNĐ', 'currency');
    expect(withUnit.ok).toBe(true);
    expect(withUnit.value).toBe(25416666);
  });

  test('parses Vietnamese dot-grouped thousands currency & integers (fixes parseFloat truncation bug)', () => {
    const res = parseSheetNumber('1.234.567', 'currency');
    expect(res).toEqual({ ok: true, kind: 'number', value: 1234567, raw: '1.234.567' });

    const intRes = parseSheetNumber('1.234.567', 'integer');
    expect(intRes.ok).toBe(true);
    expect(intRes.value).toBe(1234567);
  });

  test('parses leading-zero numeric strings from Google Sheets without octal bug', () => {
    const res = parseSheetNumber('0002046296', 'currency');
    expect(res.ok).toBe(true);
    expect(res.value).toBe(2046296);
  });

  test('parses scores with Vietnamese decimal comma and international decimal dot', () => {
    const vnScore = parseSheetNumber('  0,7941 ', 'score');
    expect(vnScore).toEqual({ ok: true, kind: 'number', value: 0.7941, raw: '  0,7941 ' });

    const intlScore = parseSheetNumber('0.7941', 'score');
    expect(intlScore).toEqual({ ok: true, kind: 'number', value: 0.7941, raw: '0.7941' });

    const multiDigit = parseSheetNumber('1,6179', 'score');
    expect(multiDigit.ok).toBe(true);
    expect(multiDigit.value).toBe(1.6179);
  });

  test('parses valid zero and accounting negative numbers cleanly', () => {
    expect(parseSheetNumber('0', 'integer')).toEqual({ ok: true, kind: 'number', value: 0, raw: '0' });
    expect(parseSheetNumber('0,0000', 'score')).toEqual({ ok: true, kind: 'number', value: 0, raw: '0,0000' });
    expect(parseSheetNumber('(1,234)', 'currency')).toEqual({ ok: true, kind: 'number', value: -1234, raw: '(1,234)' });
    expect(parseSheetNumber('-1234', 'integer')).toEqual({ ok: true, kind: 'number', value: -1234, raw: '-1234' });
  });

  test('distinguishes empty and accounting dash cells from errors', () => {
    expect(parseSheetNumber('', 'integer')).toEqual({ ok: true, kind: 'empty', value: null, raw: '' });
    expect(parseSheetNumber('   ', 'score')).toEqual({ ok: true, kind: 'empty', value: null, raw: '   ' });
    expect(parseSheetNumber('-', 'currency')).toEqual({ ok: true, kind: 'dash', value: null, raw: '-' });
    expect(parseSheetNumber('  -  ,00 ', 'score')).toEqual({ ok: true, kind: 'dash', value: null, raw: '  -  ,00 ' });
  });

  test('rejects spreadsheet formula errors instead of silently returning 0', () => {
    for (const errCell of ['#N/A', '#REF!', '#VALUE!', '#DIV/0!', '#NAME?', '#NUM!', '#ERROR!']) {
      const res = parseSheetNumber(errCell, 'score');
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.kind).toBe('formula_error');
        expect(res.value).toBeNull();
      }
    }
  });

  test('rejects trailing garbage, NaN, Infinity, and malformed separators', () => {
    for (const bad of ['123xyz', 'NaN', 'Infinity', 'abc', '1.2.3', '1,2,3', '12 34', '(--123)', '(-123)']) {
      const res = parseSheetNumber(bad, 'integer');
      expect(res.ok).toBe(false);
      expect(res.value).toBeNull();
    }
  });

  test('strips UTF-8 BOM in both CSV and cell parsing', () => {
    const bomCell = parseSheetNumber('\uFEFF25,416,666', 'currency');
    expect(bomCell.ok).toBe(true);
    expect(bomCell.value).toBe(25416666);

    const rows = parseCSV('\uFEFF"STT","TÊN"\n"1","Nguyễn A"');
    expect(rows[0][0]).toBe('STT');
    expect(rows[1][1]).toBe('Nguyễn A');
  });

  test('rejects HTML/Google login responses instead of parsing them as CSV', () => {
    const html = '<!DOCTYPE html><html><head><title>Google Accounts</title></head><body>Sign in</body></html>';
    const check = validateRawCsvResponse(html, 'Thi đua (D2)');
    expect(check.valid).toBe(false);

    expect(() => parseThiDuaD2Csv(html)).toThrow(SheetValidationError);
    expect(() => parseNebiolinaCsv(html)).toThrow(SheetValidationError);
  });

  test('validates sheet headers and rejects wrong/fallback tab payloads', () => {
    const wrongTab = '"STT","TÊN SẢN PHẨM","HÌNH ẢNH","TỒN KHO"\n"1","Muối ngâm chân","","471"';
    expect(() => parseThiDuaCsv(wrongTab)).toThrow(SheetValidationError);
    expect(() => parseThiDuaD2Csv(wrongTab)).toThrow(SheetValidationError);
    expect(() => parseNebiolinaCsv(wrongTab)).toThrow(SheetValidationError);

    const missingCols = validateSheetHeaders(['A', 'B'], { sheetName: 'Thi đua (D2)', minColumns: 17 });
    expect(missingCols.valid).toBe(false);
  });

  test('rejects corrupted sheet rows containing #N/A or 123xyz so valid cached data is preserved', () => {
    const corruptedD2 = [
      '"THỨ HẠNG","NHÂN VIÊN BÁN HÀNG","ĐỊA BÀN","KHU VỰC","TARGET TỔNG","TARGET T11","TARGET T12","KH MỞ MỚI","KH TÁI PHỦ","SKU MỞ MỚI","SKU TÁI PHỦ","DS MỞ MỚI","DS TÁI PHỦ","ĐIỂM TC1","ĐIỂM TC2","ĐIỂM TC3","TỔNG","Từ ngày: 01-11-2026 đến ngày 30-11-2026"',
      '"1","Nguyễn Văn A","HCM","Hồ Chí Minh 1","8","4","4","8","2","31","0","123xyz","2000000","#N/A","0,3005","0,1200","0,7941",""',
    ].join('\n');

    let caught: unknown;
    try {
      parseThiDuaD2Csv(corruptedD2);
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(SheetValidationError);
    const validationErr = caught as SheetValidationError;
    expect(validationErr.diagnostics.length).toBe(2);
    expect(validationErr.diagnostics[0].rawValue).toBe('123xyz');
    expect(validationErr.diagnostics[1].rawValue).toBe('#N/A');
  });

  test('parses valid gift inventory CSV and rejects formula errors in stock column', () => {
    const validGifts = '"STT","TÊN SẢN PHẨM","HÌNH ẢNH","TỒN KHO"\n"1","Muối ngâm chân","","471"';
    const items = parseGiftInventoryCsv(validGifts);
    expect(items.length).toBe(1);
    expect(items[0].stockQty).toBe(471);

    const badGifts = '"STT","TÊN SẢN PHẨM","HÌNH ẢNH","TỒN KHO"\n"1","Muối ngâm chân","","#REF!"';
    expect(() => parseGiftInventoryCsv(badGifts)).toThrow(SheetValidationError);
  });
});

describe('csvExport — formula injection protection & Privacy Mode masking', () => {
  test('neutralizes CSV formula injection prefixes (=, +, -, @, TAB, CR)', () => {
    expect(sanitizeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    expect(sanitizeCsvCell('+1+1')).toBe("'+1+1");
    expect(sanitizeCsvCell('-2+3')).toBe("'-2+3");
    expect(sanitizeCsvCell('@SUM(A1:A10)')).toBe("'@SUM(A1:A10)");
    expect(sanitizeCsvCell('  =HYPERLINK("http://evil")')).toBe('"\'  =HYPERLINK(""http://evil"")"');
    expect(sanitizeCsvCell('Nguyễn Văn A')).toBe('Nguyễn Văn A');
    expect(sanitizeCsvCell('Quận 12, Hóc Môn')).toBe('"Quận 12, Hóc Môn"');
    expect(sanitizeCsvCell(12345)).toBe('12345');
  });

  test('builds UTF-8 BOM CSV content safely', () => {
    const csv = buildSafeCsvContent(['TÊN', 'GHI CHÚ'], [['=1+1', 'Bình thường, ổn']]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain("'=1+1");
    expect(csv).toContain('"Bình thường, ổn"');
  });

  test('masks revenue shortfall in Nebiolina unmetConditions only when Privacy Mode is enabled', () => {
    const raw = ['Thiếu 2 điểm bán', 'Thiếu 6.1 tr VNĐ'];
    expect(formatUnmetConditions(raw, false)).toEqual(raw);
    expect(formatUnmetConditions(raw, true)).toEqual(['Thiếu 2 điểm bán', 'Chưa đạt ĐK doanh số']);
  });
});
