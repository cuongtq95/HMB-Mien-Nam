import { NebiolinaRep } from '../types';

export const NEBIOLINA_MIN_OPEN_NEW = 5; // Tối thiểu 5 điểm bán
export const NEBIOLINA_MIN_REVENUE = 20000000; // Tối thiểu 20.000.000 VNĐ

export const NEBIOLINA_PRIZES = {
  first: {
    title: '01 Giải Nhất',
    value: '2.000.000 VNĐ + Bằng khen',
    amount: 2000000,
  },
  second: {
    title: '01 Giải Nhì',
    value: '1.000.000 VNĐ + Bằng khen',
    amount: 1000000,
  },
  third: {
    title: '02 Giải Ba',
    value: '500.000 VNĐ + Bằng khen',
    amount: 500000,
  },
};

/**
 * Tạo bản ghi Nebiolina bám sát 100% số liệu & điểm số lấy trực tiếp từ Google Sheet Tab 'Nebiolina'
 * (không tự tính lại điểm số hay thay đổi thứ hạng của Sheet).
 */
export function buildNebiolinaRepFromSheet(
  raw: Partial<NebiolinaRep> & { id: string; name: string }
): NebiolinaRep {
  const openNewCount = Math.max(0, raw.openNewCount || 0);
  const newRevenue = Math.max(0, raw.newRevenue || 0);

  const openNewRatio = openNewCount / NEBIOLINA_MIN_OPEN_NEW;
  const revenueRatio = newRevenue / NEBIOLINA_MIN_REVENUE;

  // Giữ nguyên tuyệt đối các cột điểm từ Google Sheets
  const openNewScore = raw.openNewScore ?? 0;
  const revenueScore = raw.revenueScore ?? 0;
  const totalScore = raw.totalScore ?? 0;

  const unmetConditions: string[] = [];
  if (openNewCount < NEBIOLINA_MIN_OPEN_NEW) {
    unmetConditions.push(`Thiếu ${NEBIOLINA_MIN_OPEN_NEW - openNewCount} điểm bán`);
  }
  if (newRevenue < NEBIOLINA_MIN_REVENUE) {
    const diff = NEBIOLINA_MIN_REVENUE - newRevenue;
    unmetConditions.push(`Thiếu ${(diff / 1000000).toFixed(1)} tr VNĐ`);
  }

  const isQualified = unmetConditions.length === 0;

  return {
    id: raw.id,
    initialRank: raw.initialRank || 1,
    currentRank: raw.currentRank || raw.initialRank || 1,
    name: raw.name,
    territory: raw.territory || '',
    region: raw.region || 'Miền Tây',
    totalCustomers: raw.totalCustomers,
    totalSales: raw.totalSales,
    openNewCount,
    newRevenue,
    openNewRatio,
    openNewScore,
    revenueRatio,
    revenueScore,
    totalScore,
    isQualified,
    unmetConditions,
    prizeRank: raw.prizeRank || null,
    prizeAward: raw.prizeAward,
    note: raw.note,
    lastUpdated: raw.lastUpdated || new Date().toISOString(),
    previousRank: raw.previousRank,
    rankDelta: raw.rankDelta,
    previousScore: raw.previousScore,
    scoreDelta: raw.scoreDelta,
    previousOpenNew: raw.previousOpenNew,
    openNewDelta: raw.openNewDelta,
    previousRevenue: raw.previousRevenue,
    revenueDelta: raw.revenueDelta,
    hasBaseline: raw.hasBaseline,
  };
}

/**
 * Giữ nguyên thứ tự & thứ hạng (STT) từ Google Sheet (chương trình đang diễn ra nên không gắn giải thưởng).
 */
export function assignNebiolinaSheetPrizes(sheetReps: NebiolinaRep[]): NebiolinaRep[] {
  return sheetReps.map((rep) => ({
    ...rep,
    prizeRank: null,
    prizeAward: undefined,
  }));
}

/**
 * Dữ liệu dự phòng khi chưa tải xong Google Sheet Tab 'Nebiolina'
 */
export const INITIAL_NEBIOLINA_RAW_DATA = [
  { id: 'neb-1', initialRank: 1, currentRank: 1, name: 'Trần Hoàng Bảo', territory: 'Kon Tum', region: 'Miền Trung' as const, totalCustomers: 11, totalSales: 18977779, openNewCount: 11, newRevenue: 18977779, openNewScore: 1.32, revenueScore: 0.38, totalScore: 1.7 },
  { id: 'neb-2', initialRank: 2, currentRank: 2, name: 'Ngô Quốc Trải', territory: 'Đà Nẵng 1', region: 'Miền Trung' as const, totalCustomers: 8, totalSales: 40187036, openNewCount: 7, newRevenue: 37224073, openNewScore: 0.84, revenueScore: 0.744, totalScore: 1.584 },
  { id: 'neb-3', initialRank: 3, currentRank: 3, name: 'Trần Đình Toàn', territory: 'Bà Rịa Vũng Tàu', region: 'Hồ Chí Minh 1' as const, totalCustomers: 6, totalSales: 23203703, openNewCount: 6, newRevenue: 23203703, openNewScore: 0.72, revenueScore: 0.464, totalScore: 1.184 },
  { id: 'neb-4', initialRank: 4, currentRank: 4, name: 'Lê Thị Kim Thanh', territory: 'Khánh Hòa', region: 'Nam Miền Trung Tây Nguyên' as const, totalCustomers: 6, totalSales: 17120370, openNewCount: 6, newRevenue: 17120370, openNewScore: 0.72, revenueScore: 0.342, totalScore: 1.062 },
  { id: 'neb-5', initialRank: 5, currentRank: 5, name: 'Đào Minh Tiên', territory: 'Phú Yên', region: 'Nam Miền Trung Tây Nguyên' as const, totalCustomers: 7, totalSales: 9833333, openNewCount: 7, newRevenue: 9833333, openNewScore: 0.84, revenueScore: 0.197, totalScore: 1.037 },
  { id: 'neb-6', initialRank: 6, currentRank: 6, name: 'Nguyễn Ngọc Phát', territory: 'Bình Định 1', region: 'Miền Trung' as const, totalCustomers: 7, totalSales: 15314815, openNewCount: 6, newRevenue: 14222222, openNewScore: 0.72, revenueScore: 0.284, totalScore: 1.004 },
  { id: 'neb-7', initialRank: 7, currentRank: 7, name: 'Phạm Trường', territory: 'Quảng Nam', region: 'Miền Trung' as const, totalCustomers: 8, totalSales: 20148148, openNewCount: 6, newRevenue: 12148148, openNewScore: 0.72, revenueScore: 0.243, totalScore: 0.963 },
  { id: 'neb-8', initialRank: 8, currentRank: 8, name: 'Nguyễn Văn Nghĩa', territory: 'Quận 12, H. Hóc Môn, H. Củ Chi', region: 'Hồ Chí Minh 1' as const, totalCustomers: 6, totalSales: 11707406, openNewCount: 6, newRevenue: 11707406, openNewScore: 0.72, revenueScore: 0.234, totalScore: 0.954 },
  { id: 'neb-9', initialRank: 9, currentRank: 9, name: 'Trần Thanh Tuyền', territory: 'Kiên Giang', region: 'Miền Tây' as const, totalCustomers: 5, totalSales: 13696297, openNewCount: 5, newRevenue: 13696297, openNewScore: 0.6, revenueScore: 0.274, totalScore: 0.874 },
];

export const INITIAL_NEBIOLINA_DATA: NebiolinaRep[] = assignNebiolinaSheetPrizes(
  INITIAL_NEBIOLINA_RAW_DATA.map((d) => buildNebiolinaRepFromSheet(d))
);
