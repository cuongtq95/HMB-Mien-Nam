import { SalesRep, NebiolinaRep } from '../types';
import {
  GiftInventoryItem,
  GAU_CHANH_DRIVE_ID,
  GAU_CHANH_DRIVE_URL,
  GAU_CHANH_IMAGE,
} from '../data/giftInventoryData';
import { buildNebiolinaRepFromSheet, assignNebiolinaSheetPrizes } from '../data/nebiolinaData';

export const GOOGLE_SHEET_ID = '1hdfNGgckLkdGRah1yGKJ77BIf8w0DyNO';
export const GOOGLE_SHEET_URL = `https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}/edit?gid=0#gid=0`;

/**
 * RFC-4180 compliant CSV parser that properly preserves quoted multiline headers
 * (e.g. "TARGET\nTỔNG", "TARGET\nTHÁNG 11") without splitting them into fake rows.
 */
function parseCSV(text: string): string[][] {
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

/**
 * Xử lý chính xác định dạng số tiếng Việt/quốc tế trong Google Sheets:
 * - Đối với điểm số (isScore=true): dấu phẩy ',' là dấu thập phân (VD: "0,6" -> 0.6, "1,21758" -> 1.21758)
 * - Đối với doanh số & số lượng: dấu phẩy ',' là dấu phân tách hàng nghìn (VD: "25,416,666" -> 25416666)
 */
function parseVietnameseNumber(val: string | undefined, isScore = false): number {
  if (!val) return 0;
  let str = val.trim();
  if (!str || str === '-' || (/^[\s\-,0.]+$/.test(str) && str.includes('-'))) return 0;

  let isNegative = false;
  if (str.startsWith('(') && str.endsWith(')')) {
    isNegative = true;
    str = str.slice(1, -1).trim();
  }

  if (isScore) {
    str = str.replace(/\s+/g, '').replace(',', '.');
    const n = parseFloat(str);
    if (isNaN(n) || n === 0) return 0;
    return isNegative ? -Math.abs(n) : n;
  }

  str = str.replace(/,/g, '').replace(/\s+/g, '');
  const n = parseFloat(str);
  if (isNaN(n) || n === 0) return 0;
  return isNegative ? -Math.abs(n) : n;
}

async function fetchSheetCSV(sheetName: string, retries = 2): Promise<string> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const cacheBuster = Date.now();
    const url = `https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}&_cb=${cacheBuster}`;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);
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
      return await response.text();
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((resolve) => window.setTimeout(resolve, 450 * (attempt + 1)));
      }
    } finally {
      window.clearTimeout(timeoutId);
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
export async function fetchLiveGiftInventory(
  sheetName: string = 'quà tặng',
  idPrefix: string = 'gift'
): Promise<GiftInventoryItem[]> {
  const text = await fetchSheetCSV(sheetName);
  const rows = parseCSV(text);
  if (rows.length < 2) {
    throw new Error(`Dữ liệu bảng ${sheetName} trống`);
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

  const items: GiftInventoryItem[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length < 2) continue;
    const stt = parseInt(row[0]) || i;
    const productName = row[1];
    if (!productName) continue;
    const rawImage = sanitizeSheetImageUrl(row[2] || '');
    const stockQty = parseVietnameseNumber(row[3]);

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

  return items;
}

export async function fetchLiveGiftInventoryD2(): Promise<GiftInventoryItem[]> {
  return fetchLiveGiftInventory('Quà tặng (D2)', 'gift-d2');
}

export interface LiveThiDuaResult {
  reps: SalesRep[];
  updatePeriod: string;
}

/**
 * Lấy dữ liệu Bảng Thi Đua (Đợt 1) từ Google Sheet
 * Cột S1 (row 0, col 18) chứa thông tin khoảng thời gian cập nhật số liệu
 */
export async function fetchLiveThiDuaData(
  sheetName: string = 'Thi đua',
  idPrefix: string = 'hmb',
  defaultUpdatePeriod: string = 'Từ ngày: 01-01-2026 đến ngày 19-08-2026'
): Promise<LiveThiDuaResult> {
  const text = await fetchSheetCSV(sheetName);
  const rows = parseCSV(text);
  if (rows.length < 2) {
    throw new Error(`Dữ liệu bảng ${sheetName} trống`);
  }

  const headerStr = (rows[0] || []).join(' ').toLowerCase();
  if (headerStr.includes('tồn kho') || headerStr.includes('tên sản phẩm')) {
    throw new Error(`Tab ${sheetName} không tồn tại hoặc không đúng định dạng thi đua`);
  }

  // Lấy thông tin thời gian cập nhật từ cột S1 hoặc ô có chữ "Từ ngày"
  const rawPeriod =
    rows[0]?.[18]?.trim() ||
    rows[0]?.find((c) => c.toLowerCase().includes('từ ngày') || c.toLowerCase().includes('đến ngày'))?.trim() ||
    '';
  const updatePeriod = rawPeriod || defaultUpdatePeriod;

  const reps: SalesRep[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length < 4) continue;
    const rank = parseInt(row[0]) || i;
    const name = row[1];
    const territory = row[2];
    const region = row[3] as any;

    // Bỏ qua dòng trống không có tên và địa bàn
    if (!name && !territory && !region) continue;

    reps.push({
      id: `${idPrefix}-${rank}`,
      initialRank: rank,
      currentRank: rank,
      name: name || '(Trống)',
      territory: territory || '',
      region: region || 'Miền Tây',
      targetTotal: parseVietnameseNumber(row[4]),
      targetT8: parseVietnameseNumber(row[5]),
      targetT9: parseVietnameseNumber(row[6]),
      targetT10: parseVietnameseNumber(row[7]),
      openNew: parseVietnameseNumber(row[8]),
      reCover: parseVietnameseNumber(row[9]),
      sku1: parseVietnameseNumber(row[10]),
      sku2_4: parseVietnameseNumber(row[11]),
      skuGt4: parseVietnameseNumber(row[12]),
      revenue: parseVietnameseNumber(row[13]),
      scoreTC1: parseVietnameseNumber(row[14], true),
      scoreTC2: parseVietnameseNumber(row[15], true),
      scoreTC3: parseVietnameseNumber(row[16], true),
      totalScore: parseVietnameseNumber(row[17], true),
      isD2Format: false,
    });
  }

  return {
    reps,
    updatePeriod,
  };
}

/**
 * Lấy dữ liệu Bảng Thi Đua Đợt 2 ("Thi đua (D2)") theo cấu trúc cột mới:
 * 0: THỨ HẠNG | 1: NHÂN VIÊN BÁN HÀNG | 2: ĐỊA BÀN | 3: KHU VỰC
 * 4: TARGET TỔNG | 5: TARGET THÁNG 11 | 6: TARGET THÁNG 12
 * 7: KH MỞ MỚI | 8: KH TÁI PHỦ | 9: SKU MỞ MỚI | 10: SKU TÁI PHỦ
 * 11: DS MỞ MỚI | 12: DS TÁI PHỦ
 * 13: ĐIỂM TC1 (Điểm Doanh số) | 14: ĐIỂM TC2 (Điểm Độ phủ) | 15: ĐIỂM TC3 (Điểm SKU) | 16: TỔNG
 * 17: Thời gian cập nhật (VD: "Từ ngày: 01-11-2026 đến ngày 31-12-2026")
 */
export async function fetchLiveThiDuaD2Data(
  sheetName: string = 'Thi đua (D2)',
  idPrefix: string = 'hmb-d2',
  defaultUpdatePeriod: string = 'Từ ngày: 01-11-2026 đến ngày 31-12-2026'
): Promise<LiveThiDuaResult> {
  const text = await fetchSheetCSV(sheetName);
  const rows = parseCSV(text);
  if (rows.length < 2) {
    throw new Error(`Dữ liệu bảng ${sheetName} trống`);
  }

  const headerRow = rows[0] || [];
  const headerStr = headerRow.join(' ').toLowerCase();
  if (headerStr.includes('tồn kho') || headerStr.includes('tên sản phẩm') || !headerStr.includes('nhân viên')) {
    throw new Error(`Tab ${sheetName} không tồn tại hoặc không đúng định dạng Thi đua (D2)`);
  }

  const rawPeriod =
    headerRow[17]?.trim() ||
    headerRow.find((c) => c.toLowerCase().includes('từ ngày') || c.toLowerCase().includes('đến ngày'))?.trim() ||
    '';
  const updatePeriod = rawPeriod || defaultUpdatePeriod;

  const reps: SalesRep[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length < 4) continue;
    const rank = parseInt(row[0]) || i;
    const name = row[1]?.trim() || '';
    const territory = row[2]?.trim() || '';
    const region = (row[3]?.trim() as any) || '';

    // Bỏ qua dòng trống không có tên, địa bàn, khu vực
    if (!name && !territory && !region) continue;

    const targetTotal = parseVietnameseNumber(row[4]);
    const targetT11 = parseVietnameseNumber(row[5]);
    const targetT12 = parseVietnameseNumber(row[6]);
    const openNew = parseVietnameseNumber(row[7]);
    const reCover = parseVietnameseNumber(row[8]);
    const skuOpenNew = parseVietnameseNumber(row[9]);
    const skuReCover = parseVietnameseNumber(row[10]);
    const revenueOpenNew = parseVietnameseNumber(row[11]);
    const revenueReCover = parseVietnameseNumber(row[12]);

    const scoreTC1 = parseVietnameseNumber(row[13], true);
    const scoreTC2 = parseVietnameseNumber(row[14], true);
    const scoreTC3 = parseVietnameseNumber(row[15], true);
    const totalScore = parseVietnameseNumber(row[16], true);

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

  return {
    reps,
    updatePeriod,
  };
}

export interface LiveNebiolinaResult {
  reps: NebiolinaRep[];
  period: string;
  l1DateRange: string;
}

/**
 * Lấy dữ liệu Bảng Thi Đua Mở Mới Nebiolina từ Google Sheet (mặc định tab 'Nebiolina')
 */
export async function fetchLiveNebiolinaData(
  sheetName: string = 'Nebiolina',
  idPrefix: string = 'neb'
): Promise<LiveNebiolinaResult | null> {
  try {
    const text = await fetchSheetCSV(sheetName);
    const rows = parseCSV(text);
    if (rows.length < 2) return null;
    
    // Check if the first row actually corresponds to Nebiolina (not defaulting back to quà tặng)
    const headerStr = (rows[0] || []).join(' ').toLowerCase();
    if (headerStr.includes('quà tặng') || headerStr.includes('tồn kho') || (!headerStr.includes('nebiolina') && !headerStr.includes('mở mới'))) {
      return null; // Tab doesn't exist or wrong tab returned
    }

    // Lấy dữ liệu ô L1 (cột thứ 12, index 11 của dòng tiêu đề 0)
    // VD: "Từ ngày: 01-10-2026 đến ngày 26-10-2026"
    let l1DateRange = rows[0]?.[11]?.trim() || '';
    if (!l1DateRange || !l1DateRange.toLowerCase().includes('ngày')) {
      const found = rows[0]?.find((cell) => cell.toLowerCase().includes('từ ngày') || cell.toLowerCase().includes('đến ngày'));
      if (found) l1DateRange = found.trim();
    }
    if (!l1DateRange) {
      l1DateRange = 'Từ ngày: 01-10-2026 đến ngày 26-10-2026';
    }

    // Extract title / period
    const rawTitle = rows[0]?.[0] || '';
    const periodMatch = rawTitle.match(/\(([^)]+)\)/);
    const period = periodMatch 
      ? `Giai đoạn: ${periodMatch[1]}` 
      : 'Chương trình thi đua mở mới Nebiolina (T10-T11/2026)';

    const reps: NebiolinaRep[] = [];
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row || row.length < 3) continue;
      const rank = parseInt(row[0]) || i;
      const name = row[1]?.trim();
      
      // Filter out blank rows or placeholders
      if (!name || name === '(Trống)' || name.toLowerCase().includes('tổng cộng') || name.toLowerCase() === 'tổng') {
        continue;
      }

      const territory = row[2]?.trim() || '';
      const region = (row[3]?.trim() as any) || 'Miền Tây';
      const totalCustomers = parseVietnameseNumber(row[4]);
      const totalSales = parseVietnameseNumber(row[5]);
      const openNewCount = parseVietnameseNumber(row[6]);
      const newRevenue = parseVietnameseNumber(row[7]);
      const openNewScore = parseVietnameseNumber(row[8], true);
      const revenueScore = parseVietnameseNumber(row[9], true);
      const totalScore = parseVietnameseNumber(row[10], true);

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

    if (reps.length === 0) return null;

    const repsWithPrizes = assignNebiolinaSheetPrizes(reps);
    return {
      reps: repsWithPrizes,
      period,
      l1DateRange,
    };
  } catch (e) {
    console.warn(`Could not sync live ${sheetName} data (using cached data):`, e);
    return null;
  }
}


