export type Region = 
  | 'Hồ Chí Minh 1'
  | 'Hồ Chí Minh 2'
  | 'Miền Trung'
  | 'Miền Tây'
  | 'Nam Miền Trung Tây Nguyên';

export type CampaignType = 'general' | 'general_d2' | 'nebiolina';

export interface SalesRep {
  id: string;
  initialRank: number;
  currentRank: number;
  name: string;
  territory: string;
  region: Region;
  targetTotal: number;
  targetT8: number;
  targetT9: number;
  targetT10: number;
  openNew: number; // Thực hiện Mở mới
  reCover: number; // Thực hiện Tái phủ
  sku1: number; // Thực hiện 1 SKU
  sku2_4: number; // Thực hiện 2-4 SKU
  skuGt4: number; // Thực hiện >4 SKU
  revenue: number; // Doanh số thực hiện (VNĐ)
  scoreTC1: number; // Điểm TC1 (Đợt 1: Mở mới 60% | Đợt 2: Điểm Doanh số)
  scoreTC2: number; // Điểm TC2 (Đợt 1: SKU 30% | Đợt 2: Điểm Độ phủ)
  scoreTC3: number; // Điểm TC3 (Đợt 1: Doanh số 10% | Đợt 2: Điểm SKU)
  totalScore: number; // Tổng điểm thi đua
  // D2-specific breakdown fields (Sheet "Thi đua (D2)")
  isD2Format?: boolean;
  targetT11?: number; // Target Tháng 11
  targetT12?: number; // Target Tháng 12
  skuOpenNew?: number; // SKU Mở mới
  skuReCover?: number; // SKU Tái phủ
  revenueOpenNew?: number; // DS Mở mới (VNĐ)
  revenueReCover?: number; // DS Tái phủ (VNĐ)
  lastUpdated?: string;
  note?: string;
  previousRank?: number | null;
  rankDelta?: number | null;
  previousScore?: number | null;
  scoreDelta?: number | null;
  previousOpenNew?: number | null;
  openNewDelta?: number | null;
  previousRevenue?: number | null;
  revenueDelta?: number | null;
  hasBaseline?: boolean;
}

export interface NebiolinaRep {
  id: string;
  initialRank: number;
  currentRank: number;
  name: string;
  territory: string;
  region: Region;
  totalCustomers?: number; // Khách mua hàng
  totalSales?: number;     // Doanh số tổng Nebiolina (VNĐ)
  openNewCount: number; // Số điểm bán mở mới Nebiolina (tối thiểu 5)
  newRevenue: number;   // Doanh số mở mới Nebiolina VNĐ (tối thiểu 20.000.000)
  openNewRatio: number; // openNewCount / 5
  openNewScore: number; // (openNewCount / 5) * 60%
  revenueRatio: number; // newRevenue / 20.000.000
  revenueScore: number; // (newRevenue / 20.000.000) * 40%
  totalScore: number;   // Tổng điểm thi đua
  isQualified: boolean; // Đạt đồng thời cả 2 điều kiện (>=5 điểm và >=20tr)
  unmetConditions: string[]; // Danh sách các điều kiện chưa đạt
  prizeRank?: 'first' | 'second' | 'third' | null;
  prizeAward?: string;
  note?: string;
  lastUpdated?: string;
  previousRank?: number | null;
  rankDelta?: number | null;
  previousScore?: number | null;
  scoreDelta?: number | null;
  previousOpenNew?: number | null;
  openNewDelta?: number | null;
  previousRevenue?: number | null;
  revenueDelta?: number | null;
  hasBaseline?: boolean;
}

export interface RegionSummary {
  region: Region;
  repCount: number;
  totalRevenue: number;
  totalTarget: number;
  totalOpenNew: number;
  totalReCover: number;
  avgScore: number;
  topPerformer: string;
  topScore: number;
}

export interface SecuritySettings {
  isPrivateMode: boolean; // Hide/Mask exact revenues on shared screens
  isKioskMode: boolean; // Auto-cycling presentation mode
  requirePinForEdit: boolean; // Pin protection for data changes
}

