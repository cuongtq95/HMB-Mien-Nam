import { SalesRep, NebiolinaRep } from '../types';
import {
  GiftInventoryItem,
  GAU_CHANH_DRIVE_ID,
  GAU_CHANH_DRIVE_URL,
  GAU_CHANH_IMAGE,
} from '../data/giftInventoryData';
import { buildNebiolinaRepFromSheet, assignNebiolinaSheetPrizes } from '../data/nebiolinaData';
import {
  parseCSV,
  parseRankCell,
  resolveSheetNumberCell,
  validateRawCsvResponse,
  validateSheetHeaders,
  SheetCellDiagnostic,
  SheetValidationError,
} from '../utils/sheetParser';
import { isValidSheetCutoffString } from '../utils/dateUtils';

export const GOOGLE_SHEET_ID = '1hdfNGgckLkdGRah1yGKJ77BIf8w0DyNO';
export const GOOGLE_SHEET_URL = `https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}/edit?gid=0#gid=0`;

function assertNoDiagnostics(sheetName: string, diagnostics: SheetCellDiagnostic[]): void {
  if (diagnostics.length === 0) return;
  const preview = diagnostics
    .slice(0, 3)
    .map((d) => `dòng ${d.rowIndex} (${d.column}): "${d.rawValue}"`)
    .join('; ');
  throw new SheetValidationError(
    `Phát hiện ${diagnostics.length} ô dữ liệu lỗi trong tab "${sheetName}" (${preview}). Giữ nguyên dữ liệu hợp lệ trước đó.`,
    sheetName,
    diagnostics
  );
}

async function fetchSheetCSV(
  sheetName: string,
  retries = 2,
  externalSignal?: AbortSignal
): Promise<string> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (externalSignal?.aborted) {
      throw new DOMException('Yêu cầu đồng bộ đã bị hủy.', 'AbortError');
    }

    const cacheBuster = Date.now();
    const url = `https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}&_cb=${cacheBuster}`;
    const controller = new AbortController();
    const onExternalAbort = () => controller.abort();
    externalSignal?.addEventListener('abort', onExternalAbort, { once: true });
    const timeoutId = globalThis.setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch(url, {
        method: 'GET',
        mode: 'cors',
        credentials: 'omit',
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`Không thể kết nối Google Sheets ${sheetName} (${response.status})`);
      }
      const text = await response.text();
      const rawCheck = validateRawCsvResponse(text, sheetName);
      if (!rawCheck.valid) {
        throw new SheetValidationError(rawCheck.reason, sheetName);
      }
      return text;
    } catch (err) {
      lastError = err;
      if (externalSignal?.aborted || err instanceof SheetValidationError) {
        throw err;
      }
      if (attempt < retries) {
        await new Promise((resolve) => globalThis.setTimeout(resolve, 450 * (attempt + 1)));
      }
    } finally {
      globalThis.clearTimeout(timeoutId);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error(`Không thể kết nối Google Sheets ${sheetName}`);
}

function sanitizeSheetImageUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed.startsWith('#')) return '';

  // Detect Google Drive link and convert to direct image URL (or local asset for Gấu Chanh)
  const driveMatch =
    trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/) || trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch && driveMatch[1]) {
    const fileId = driveMatch[1];
    if (fileId === GAU_CHANH_DRIVE_ID) {
      return GAU_CHANH_IMAGE;
    }
    return `https://lh3.googleusercontent.com/d/${fileId}`;
  }

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('/')) {
    return trimmed;
  }

  return '';
}

/**
 * Lấy dữ liệu tồn kho quà tặng từ Google Sheet (kèm cache-busting để luôn nhận dữ liệu mới nhất)
 */
export function parseGiftInventoryCsv(
  text: string,
  sheetName: string = 'quà tặng',
  idPrefix: string = 'gift'
): GiftInventoryItem[] {
  const rawCheck = validateRawCsvResponse(text, sheetName);
  if (!rawCheck.valid) {
    throw new SheetValidationError(rawCheck.reason, sheetName);
  }
  const rows = parseCSV(text);
  if (rows.length < 2) {
    throw new SheetValidationError(`Dữ liệu bảng ${sheetName} trống`, sheetName);
  }
  const headerCheck = validateSheetHeaders(rows[0], {
    sheetName,
    minColumns: 4,
    requiredAnyOf: ['tên sản phẩm', 'tồn kho', 'stt'],
  });
  if (!headerCheck.valid) {
    throw new SheetValidationError(headerCheck.reason, sheetName);
  }

  type GiftMeta = { driveUrl: string; driveId: string; image: string; description?: string };

  const defaultGiftMeta: Record<number, GiftMeta> = {
    1: {
      driveUrl: 'https://drive.google.com/open?id=1l_pdQBzvO-cGp00_9sykRYuuWY_hVzFy&usp=drive_fs',
      driveId: '1l_pdQBzvO-cGp00_9sykRYuuWY_hVzFy',
      image: 'https://lh3.googleusercontent.com/d/1l_pdQBzvO-cGp00_9sykRYuuWY_hVzFy',
      description:
        'Muối thảo dược cao cấp MENACARE thư giãn, hỗ trợ lưu thông khí huyết và giảm nhức mỏi chân.',
    },
    2: {
      driveUrl: 'https://drive.google.com/open?id=1E2STFHQxeClJtBsxh2rf4NWL_ecszO0T&usp=drive_fs',
      driveId: '1E2STFHQxeClJtBsxh2rf4NWL_ecszO0T',
      image: 'https://lh3.googleusercontent.com/d/1E2STFHQxeClJtBsxh2rf4NWL_ecszO0T',
      description:
        'Bộ hộp bảo quản thực phẩm kín khí cao cấp, chất liệu nhựa nguyên sinh an toàn cho sức khỏe.',
    },
    3: {
      driveUrl: 'https://drive.google.com/open?id=12RwKTJZEL8qx_8uTdwzwMOljl8K2j2g2&usp=drive_fs',
      driveId: '12RwKTJZEL8qx_8uTdwzwMOljl8K2j2g2',
      image: 'https://lh3.googleusercontent.com/d/12RwKTJZEL8qx_8uTdwzwMOljl8K2j2g2',
      description:
        'Túi đeo chéo thời trang thể thao năng động, chống thấm nước, logo HMB dập nổi cao cấp.',
    },
    4: {
      driveUrl: 'https://drive.google.com/open?id=11RmCIQdVJoopYGGOFGinQE4Q-CCjo9xB&usp=drive_fs',
      driveId: '11RmCIQdVJoopYGGOFGinQE4Q-CCjo9xB',
      image: 'https://lh3.googleusercontent.com/d/11RmCIQdVJoopYGGOFGinQE4Q-CCjo9xB',
      description:
        'Quạt mini cầm tay tích điện cổng sạc Type-C, 3 cấp độ gió êm ái, pin dung lượng cao.',
    },
    5: {
      driveUrl: 'https://drive.google.com/open?id=10aTC5j9mExUZoQ3-tv9_mylKNqpCvDJX&usp=drive_fs',
      driveId: '10aTC5j9mExUZoQ3-tv9_mylKNqpCvDJX',
      image: 'https://lh3.googleusercontent.com/d/10aTC5j9mExUZoQ3-tv9_mylKNqpCvDJX',
      description:
        'Chậu gấp gọn đa năng thông minh tiết kiệm diện tích, chất liệu silicon siêu bền chịu nhiệt tốt.',
    },
    6: {
      driveUrl: 'https://drive.google.com/open?id=1rYPxa0wjOFaFfm8HtnZkdrCNyDDTMsGy&usp=drive_fs',
      driveId: '1rYPxa0wjOFaFfm8HtnZkdrCNyDDTMsGy',
      image: 'https://lh3.googleusercontent.com/d/1rYPxa0wjOFaFfm8HtnZkdrCNyDDTMsGy',
      description:
        'Bàn chải đánh răng lông tơ siêu mềm mảnh, bảo vệ nướu và làm sạch mảng bám hiệu quả.',
    },
  };

  const gauChanhMeta: GiftMeta = {
    driveUrl: GAU_CHANH_DRIVE_URL,
    driveId: GAU_CHANH_DRIVE_ID,
    image: GAU_CHANH_IMAGE,
    description:
      'Gấu bông linh vật Gấu Chanh Ferrolip mềm mịn, quà tặng độc quyền nhãn hàng Ferrolip.',
  };

  const diagnostics: SheetCellDiagnostic[] = [];
  const items: GiftInventoryItem[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length < 2) continue;
    const productName = row[1];
    if (!productName) continue;
    const stt = parseRankCell(row[0], i, diagnostics, {
      sheetName,
      rowIndex: i + 1,
      column: 'STT',
    });
    const rawImage = sanitizeSheetImageUrl(row[2] || '');
    const stockQty = resolveSheetNumberCell(row[3], 'integer', diagnostics, {
      sheetName,
      rowIndex: i + 1,
      column: 'TỒN KHO',
    });

    let category = 'Quà Tặng Khuyến Mại';
    let unit = 'Cái';
    let icon = '🎁';
    let minAlertQty = 100;
    let matchedMeta: GiftMeta | null = null;

    const lowerName = productName.toLowerCase();
    if (lowerName.includes('gấu') || lowerName.includes('chanh') || lowerName.includes('ferrolip')) {
      category = 'Quà Tặng Thương Hiệu';
      unit = 'Con';
      icon = '🍋';
      minAlertQty = 50;
      matchedMeta = gauChanhMeta;
    } else if (lowerName.includes('muối') || lowerName.includes('ngâm chân')) {
      category = 'Chăm Sóc Sức Khỏe';
      unit = 'Hộp';
      icon = '🌿';
      minAlertQty = 200;
      matchedMeta = defaultGiftMeta[1];
    } else if (lowerName.includes('hộp') || lowerName.includes('thực phẩm')) {
      category = 'Gia Dụng Tiện Ích';
      unit = 'Bộ';
      icon = '🍱';
      minAlertQty = 1000;
      matchedMeta = defaultGiftMeta[2];
    } else if (lowerName.includes('túi') || lowerName.includes('chéo')) {
      category = 'Thời Trang & Phụ Kiện';
      unit = 'Cái';
      icon = '🎒';
      minAlertQty = 500;
      matchedMeta = defaultGiftMeta[3];
    } else if (lowerName.includes('quạt')) {
      category = 'Thiết Bị Điện Tử';
      unit = 'Cái';
      icon = '🌀';
      minAlertQty = 100;
      matchedMeta = defaultGiftMeta[4];
    } else if (lowerName.includes('chậu')) {
      category = 'Gia Dụng Tiện Ích';
      unit = 'Cái';
      icon = '🪣';
      minAlertQty = 50;
      matchedMeta = defaultGiftMeta[5];
    } else if (lowerName.includes('bàn chải')) {
      category = 'Vệ Sinh Cá Nhân';
      unit = 'Cây';
      icon = '🪥';
      minAlertQty = 300;
      matchedMeta = defaultGiftMeta[6];
    }

    const meta = matchedMeta || defaultGiftMeta[stt] || { driveUrl: '', driveId: '', image: '' };

    items.push({
      id: `${idPrefix}-${stt}`,
      stt,
      productName,
      image: matchedMeta === gauChanhMeta ? gauChanhMeta.image : rawImage || meta.image,
      driveUrl: meta.driveUrl,
      driveId: meta.driveId,
      stockQty,
      category,
      unit,
      minAlertQty,
      icon,
      description: meta.description,
    });
  }

  assertNoDiagnostics(sheetName, diagnostics);
  if (items.length === 0) {
    throw new SheetValidationError(`Không tìm thấy sản phẩm quà tặng hợp lệ trong tab "${sheetName}".`, sheetName);
  }

  return items;
}

export async function fetchLiveGiftInventory(
  sheetName: string = 'quà tặng',
  idPrefix: string = 'gift',
  signal?: AbortSignal
): Promise<GiftInventoryItem[]> {
  const text = await fetchSheetCSV(sheetName, 2, signal);
  return parseGiftInventoryCsv(text, sheetName, idPrefix);
}

export async function fetchLiveGiftInventoryD2(signal?: AbortSignal): Promise<GiftInventoryItem[]> {
  return fetchLiveGiftInventory('Quà tặng (D2)', 'gift-d2', signal);
}

export interface LiveThiDuaResult {
  reps: SalesRep[];
  updatePeriod: string;
}

/**
 * Parse & validate CSV Bảng Thi Đua (Đợt 1)
 */
export function parseThiDuaCsv(
  text: string,
  sheetName: string = 'Thi đua',
  idPrefix: string = 'hmb',
  defaultUpdatePeriod: string = ''
): LiveThiDuaResult {
  const rawCheck = validateRawCsvResponse(text, sheetName);
  if (!rawCheck.valid) {
    throw new SheetValidationError(rawCheck.reason, sheetName);
  }

  const rows = parseCSV(text);
  if (rows.length < 2) {
    throw new SheetValidationError(`Dữ liệu bảng ${sheetName} trống`, sheetName);
  }

  const headerCheck = validateSheetHeaders(rows[0], {
    sheetName,
    minColumns: 18,
    requiredAnyOf: ['nhân viên', 'điểm thi đua', 'mở mới'],
    forbiddenKeywords: ['tồn kho', 'tên sản phẩm'],
  });
  if (!headerCheck.valid) {
    throw new SheetValidationError(headerCheck.reason, sheetName);
  }

  const rawPeriod =
    rows[0]?.[18]?.trim() ||
    rows[0]?.find((c) => c.toLowerCase().includes('từ ngày') || c.toLowerCase().includes('đến ngày'))?.trim() ||
    '';
  const updatePeriod = isValidSheetCutoffString(rawPeriod)
    ? rawPeriod
    : isValidSheetCutoffString(defaultUpdatePeriod)
    ? defaultUpdatePeriod
    : '';

  const diagnostics: SheetCellDiagnostic[] = [];
  const reps: SalesRep[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length < 4) continue;
    const name = row[1];
    const territory = row[2];
    const region = row[3] as any;

    // Bỏ qua dòng trống không có tên và địa bàn
    if (!name && !territory && !region) continue;

    const rowIndex = i + 1;
    const rank = parseRankCell(row[0], i, diagnostics, { sheetName, rowIndex, column: 'THỨ HẠNG' });

    reps.push({
      id: `${idPrefix}-${rank}`,
      initialRank: rank,
      currentRank: rank,
      name: name || '(Trống)',
      territory: territory || '',
      region: region || 'Miền Tây',
      targetTotal: resolveSheetNumberCell(row[4], 'target', diagnostics, { sheetName, rowIndex, column: 'TARGET TỔNG' }),
      targetT8: resolveSheetNumberCell(row[5], 'target', diagnostics, { sheetName, rowIndex, column: 'TARGET THÁNG 8' }),
      targetT9: resolveSheetNumberCell(row[6], 'target', diagnostics, { sheetName, rowIndex, column: 'TARGET THÁNG 9' }),
      targetT10: resolveSheetNumberCell(row[7], 'target', diagnostics, { sheetName, rowIndex, column: 'TARGET THÁNG 10' }),
      openNew: resolveSheetNumberCell(row[8], 'integer', diagnostics, { sheetName, rowIndex, column: 'THỰC HIỆN MỞ MỚI' }),
      reCover: resolveSheetNumberCell(row[9], 'integer', diagnostics, { sheetName, rowIndex, column: 'THỰC HIỆN TÁI PHỦ' }),
      sku1: resolveSheetNumberCell(row[10], 'sku', diagnostics, { sheetName, rowIndex, column: 'THỰC HIỆN 1 SKU' }),
      sku2_4: resolveSheetNumberCell(row[11], 'sku', diagnostics, { sheetName, rowIndex, column: 'THỰC HIỆN 2-4 SKU' }),
      skuGt4: resolveSheetNumberCell(row[12], 'sku', diagnostics, { sheetName, rowIndex, column: 'THỰC HIỆN >4 SKU' }),
      revenue: resolveSheetNumberCell(row[13], 'currency', diagnostics, { sheetName, rowIndex, column: 'DOANH SỐ THỰC HIỆN' }),
      scoreTC1: resolveSheetNumberCell(row[14], 'score', diagnostics, { sheetName, rowIndex, column: 'ĐIỂM TC1' }),
      scoreTC2: resolveSheetNumberCell(row[15], 'score', diagnostics, { sheetName, rowIndex, column: 'ĐIỂM TC2' }),
      scoreTC3: resolveSheetNumberCell(row[16], 'score', diagnostics, { sheetName, rowIndex, column: 'ĐIỂM TC3' }),
      totalScore: resolveSheetNumberCell(row[17], 'score', diagnostics, { sheetName, rowIndex, column: 'ĐIỂM THI ĐUA' }),
      isD2Format: false,
    });
  }

  assertNoDiagnostics(sheetName, diagnostics);
  if (reps.length === 0) {
    throw new SheetValidationError(`Không tìm thấy nhân sự hợp lệ trong tab "${sheetName}".`, sheetName);
  }

  return {
    reps,
    updatePeriod,
  };
}

/**
 * Lấy dữ liệu Bảng Thi Đua (Đợt 1) từ Google Sheet
 * Cột S1 (row 0, col 18) chứa thông tin khoảng thời gian cập nhật số liệu
 */
export async function fetchLiveThiDuaData(
  sheetName: string = 'Thi đua',
  idPrefix: string = 'hmb',
  defaultUpdatePeriod: string = '',
  signal?: AbortSignal
): Promise<LiveThiDuaResult> {
  const text = await fetchSheetCSV(sheetName, 2, signal);
  return parseThiDuaCsv(text, sheetName, idPrefix, defaultUpdatePeriod);
}

/**
 * Parse & validate CSV Bảng Thi Đua Đợt 2 ("Thi đua (D2)") theo cấu trúc cột mới:
 * 0: THỨ HẠNG | 1: NHÂN VIÊN BÁN HÀNG | 2: ĐỊA BÀN | 3: KHU VỰC
 * 4: TARGET TỔNG | 5: TARGET THÁNG 11 | 6: TARGET THÁNG 12
 * 7: KH MỞ MỚI | 8: KH TÁI PHỦ | 9: SKU MỞ MỚI | 10: SKU TÁI PHỦ
 * 11: DS MỞ MỚI | 12: DS TÁI PHỦ
 * 13: ĐIỂM TC1 (Điểm Doanh số) | 14: ĐIỂM TC2 (Điểm Độ phủ) | 15: ĐIỂM TC3 (Điểm SKU) | 16: TỔNG
 * 17: Thời gian cập nhật (VD: "Từ ngày: 01-11-2026 đến ngày 30-11-2026")
 */
export function parseThiDuaD2Csv(
  text: string,
  sheetName: string = 'Thi đua (D2)',
  idPrefix: string = 'hmb-d2',
  defaultUpdatePeriod: string = ''
): LiveThiDuaResult {
  const rawCheck = validateRawCsvResponse(text, sheetName);
  if (!rawCheck.valid) {
    throw new SheetValidationError(rawCheck.reason, sheetName);
  }

  const rows = parseCSV(text);
  if (rows.length < 2) {
    throw new SheetValidationError(`Dữ liệu bảng ${sheetName} trống`, sheetName);
  }

  const headerRow = rows[0] || [];
  const headerCheck = validateSheetHeaders(headerRow, {
    sheetName,
    minColumns: 17,
    requiredAnyOf: ['nhân viên'],
    forbiddenKeywords: ['tồn kho', 'tên sản phẩm'],
  });
  if (!headerCheck.valid) {
    throw new SheetValidationError(headerCheck.reason, sheetName);
  }

  const rawPeriod =
    headerRow[17]?.trim() ||
    headerRow.find((c) => c.toLowerCase().includes('từ ngày') || c.toLowerCase().includes('đến ngày'))?.trim() ||
    '';
  const updatePeriod = isValidSheetCutoffString(rawPeriod)
    ? rawPeriod
    : isValidSheetCutoffString(defaultUpdatePeriod)
    ? defaultUpdatePeriod
    : '';

  const diagnostics: SheetCellDiagnostic[] = [];
  const reps: SalesRep[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length < 4) continue;
    const name = row[1]?.trim() || '';
    const territory = row[2]?.trim() || '';
    const region = (row[3]?.trim() as any) || '';

    // Bỏ qua dòng trống không có tên, địa bàn, khu vực
    if (!name && !territory && !region) continue;

    const rowIndex = i + 1;
    const rank = parseRankCell(row[0], i, diagnostics, { sheetName, rowIndex, column: 'THỨ HẠNG' });

    const targetTotal = resolveSheetNumberCell(row[4], 'target', diagnostics, { sheetName, rowIndex, column: 'TARGET TỔNG' });
    const targetT11 = resolveSheetNumberCell(row[5], 'target', diagnostics, { sheetName, rowIndex, column: 'TARGET THÁNG 11' });
    const targetT12 = resolveSheetNumberCell(row[6], 'target', diagnostics, { sheetName, rowIndex, column: 'TARGET THÁNG 12' });
    const openNew = resolveSheetNumberCell(row[7], 'integer', diagnostics, { sheetName, rowIndex, column: 'KH MỞ MỚI' });
    const reCover = resolveSheetNumberCell(row[8], 'integer', diagnostics, { sheetName, rowIndex, column: 'KH TÁI PHỦ' });
    const skuOpenNew = resolveSheetNumberCell(row[9], 'sku', diagnostics, { sheetName, rowIndex, column: 'SKU MỞ MỚI' });
    const skuReCover = resolveSheetNumberCell(row[10], 'sku', diagnostics, { sheetName, rowIndex, column: 'SKU TÁI PHỦ' });
    const revenueOpenNew = resolveSheetNumberCell(row[11], 'currency', diagnostics, { sheetName, rowIndex, column: 'DS MỞ MỚI' });
    const revenueReCover = resolveSheetNumberCell(row[12], 'currency', diagnostics, { sheetName, rowIndex, column: 'DS TÁI PHỦ' });

    const scoreTC1 = resolveSheetNumberCell(row[13], 'score', diagnostics, { sheetName, rowIndex, column: 'ĐIỂM TC1' });
    const scoreTC2 = resolveSheetNumberCell(row[14], 'score', diagnostics, { sheetName, rowIndex, column: 'ĐIỂM TC2' });
    const scoreTC3 = resolveSheetNumberCell(row[15], 'score', diagnostics, { sheetName, rowIndex, column: 'ĐIỂM TC3' });
    const totalScore = resolveSheetNumberCell(row[16], 'score', diagnostics, { sheetName, rowIndex, column: 'TỔNG' });

    reps.push({
      id: `${idPrefix}-${rank}`,
      initialRank: rank,
      currentRank: rank,
      name: name || '(Trống)',
      territory,
      region: region || 'Miền Tây',
      targetTotal,
      targetT8: targetT11,
      targetT9: targetT12,
      targetT10: 0,
      targetT11,
      targetT12,
      openNew,
      reCover,
      sku1: skuOpenNew,
      sku2_4: skuReCover,
      skuGt4: 0,
      skuOpenNew,
      skuReCover,
      revenueOpenNew,
      revenueReCover,
      revenue: revenueOpenNew + revenueReCover,
      scoreTC1,
      scoreTC2,
      scoreTC3,
      totalScore,
      isD2Format: true,
    });
  }

  assertNoDiagnostics(sheetName, diagnostics);
  if (reps.length === 0) {
    throw new SheetValidationError(`Không tìm thấy nhân sự hợp lệ trong tab "${sheetName}".`, sheetName);
  }

  return {
    reps,
    updatePeriod,
  };
}

export async function fetchLiveThiDuaD2Data(
  sheetName: string = 'Thi đua (D2)',
  idPrefix: string = 'hmb-d2',
  defaultUpdatePeriod: string = '',
  signal?: AbortSignal
): Promise<LiveThiDuaResult> {
  const text = await fetchSheetCSV(sheetName, 2, signal);
  return parseThiDuaD2Csv(text, sheetName, idPrefix, defaultUpdatePeriod);
}

export interface LiveNebiolinaResult {
  reps: NebiolinaRep[];
  period: string;
  l1DateRange: string;
}

/**
 * Parse & validate CSV Bảng Thi Đua Mở Mới Nebiolina
 */
export function parseNebiolinaCsv(
  text: string,
  sheetName: string = 'Nebiolina',
  idPrefix: string = 'neb'
): LiveNebiolinaResult {
  const rawCheck = validateRawCsvResponse(text, sheetName);
  if (!rawCheck.valid) {
    throw new SheetValidationError(rawCheck.reason, sheetName);
  }

  const rows = parseCSV(text);
  if (rows.length < 2) {
    throw new SheetValidationError(`Dữ liệu bảng ${sheetName} trống`, sheetName);
  }

  const headerCheck = validateSheetHeaders(rows[0], {
    sheetName,
    minColumns: 11,
    requiredAnyOf: ['nebiolina', 'mở mới'],
    forbiddenKeywords: ['quà tặng', 'tồn kho'],
  });
  if (!headerCheck.valid) {
    throw new SheetValidationError(headerCheck.reason, sheetName);
  }

  // Lấy dữ liệu ô L1 (cột thứ 12, index 11 của dòng tiêu đề 0)
  // VD: "Từ ngày: 01-10-2026 đến ngày 30-11-2026"
  let l1DateRange = rows[0]?.[11]?.trim() || '';
  if (!isValidSheetCutoffString(l1DateRange)) {
    const found = rows[0]?.find((cell) => isValidSheetCutoffString(cell));
    l1DateRange = found ? found.trim() : '';
  }

  // Extract title / period
  const rawTitle = rows[0]?.[0] || '';
  const periodMatch = rawTitle.match(/\(([^)]+)\)/);
  const period = periodMatch
    ? `Giai đoạn: ${periodMatch[1]}`
    : 'Chương trình thi đua mở mới Nebiolina (T10-T11/2026)';

  const diagnostics: SheetCellDiagnostic[] = [];
  const reps: NebiolinaRep[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length < 3) continue;
    const name = row[1]?.trim();

    // Filter out blank rows or placeholders
    if (!name || name === '(Trống)' || name.toLowerCase().includes('tổng cộng') || name.toLowerCase() === 'tổng') {
      continue;
    }

    const rowIndex = i + 1;
    const rank = parseRankCell(row[0], i, diagnostics, { sheetName, rowIndex, column: 'STT' });
    const territory = row[2]?.trim() || '';
    const region = (row[3]?.trim() as any) || 'Miền Tây';
    const totalCustomers = resolveSheetNumberCell(row[4], 'integer', diagnostics, { sheetName, rowIndex, column: 'KHÁCH MUA HÀNG' });
    const totalSales = resolveSheetNumberCell(row[5], 'currency', diagnostics, { sheetName, rowIndex, column: 'DOANH SỐ' });
    const openNewCount = resolveSheetNumberCell(row[6], 'integer', diagnostics, { sheetName, rowIndex, column: 'KHÁCH MỞ MỚI' });
    const newRevenue = resolveSheetNumberCell(row[7], 'currency', diagnostics, { sheetName, rowIndex, column: 'DOANH SỐ MỞ MỚI' });
    const openNewScore = resolveSheetNumberCell(row[8], 'score', diagnostics, { sheetName, rowIndex, column: 'ĐIỂM ĐỘ PHỦ' });
    const revenueScore = resolveSheetNumberCell(row[9], 'score', diagnostics, { sheetName, rowIndex, column: 'ĐIỂM DOANH SỐ' });
    const totalScore = resolveSheetNumberCell(row[10], 'score', diagnostics, { sheetName, rowIndex, column: 'TỔNG ĐIỂM' });

    const sheetRep = buildNebiolinaRepFromSheet({
      id: `${idPrefix}-${rank}`,
      initialRank: rank,
      currentRank: rank,
      name,
      territory,
      region,
      totalCustomers,
      totalSales,
      openNewCount,
      newRevenue,
      openNewScore,
      revenueScore,
      totalScore,
    });

    reps.push(sheetRep);
  }

  assertNoDiagnostics(sheetName, diagnostics);
  if (reps.length === 0) {
    throw new SheetValidationError(`Không tìm thấy nhân sự hợp lệ trong tab "${sheetName}".`, sheetName);
  }

  const repsWithPrizes = assignNebiolinaSheetPrizes(reps);
  return {
    reps: repsWithPrizes,
    period,
    l1DateRange,
  };
}

/**
 * Lấy dữ liệu Bảng Thi Đua Mở Mới Nebiolina từ Google Sheet (mặc định tab 'Nebiolina')
 */
export async function fetchLiveNebiolinaData(
  sheetName: string = 'Nebiolina',
  idPrefix: string = 'neb',
  signal?: AbortSignal
): Promise<LiveNebiolinaResult> {
  const text = await fetchSheetCSV(sheetName, 2, signal);
  return parseNebiolinaCsv(text, sheetName, idPrefix);
}


