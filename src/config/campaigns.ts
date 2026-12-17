import { CampaignType } from '../types';
import { getVietnamDateString } from '../utils/rankingHistoryHelpers';
import {
  parseSheetDataCutoff,
  resolveDataCutoff,
  UNKNOWN_CUTOFF_LABEL,
  type ParsedDataCutoff,
} from '../utils/dateUtils';

export { parseSheetDataCutoff, resolveDataCutoff, UNKNOWN_CUTOFF_LABEL, type ParsedDataCutoff };

export type CampaignLifecycleState = 'upcoming' | 'active' | 'ended' | 'finalized';

export interface CampaignScheduleConfig {
  id: CampaignType;
  shortName: string;
  mobileTabLabel: string;
  desktopTabLabel: string;
  desktopHeaderTitle: string;
  compactMobileTitle: string;
  compactDesktopTitle: string;
  shareProgramName: string;
  officialStartDate: string;
  officialEndDate: string;
  /** ISO calendar date (YYYY-MM-DD) in Asia/Ho_Chi_Minh timezone */
  officialStartDateIso: string;
  /** ISO calendar date (YYYY-MM-DD) in Asia/Ho_Chi_Minh timezone */
  officialEndDateIso: string;
  /**
   * Optional administrative override for finalized campaigns so historical
   * records stay explicitly marked as completed without locking sheet sync.
   */
  statusOverride?: CampaignLifecycleState;
  officialShortRange: string;
  officialFullRange: string;
  officialMonthBadge: string;
  officialDefaultPeriodText: string;
  statusLabel: string;
  statusLongLabel: string;
  isActive: boolean;
  giftModalLabel: string;
  skeletonBadge: string;
}

/**
 * Nguồn cấu hình duy nhất (Single Source of Truth) cho thông tin & thời gian chính thức
 * của 3 chiến dịch thi đua HMB Miền Nam.
 *
 * Lưu ý nghiệp vụ:
 * - Thời gian chương trình chính thức Đợt 2 theo thông báo ban hành ngày 01/11/2026:
 *   01/11/2026 – 31/12/2026 (gồm Target T11 & Target T12).
 * - Ngày chốt số liệu từ Google Sheets (VD: "Từ ngày: 01-11-2026 đến ngày 30-11-2026")
 *   là mốc dữ liệu cập nhật thực tế, được hiển thị tách biệt rõ ràng với thời gian chương trình.
 */
export const CAMPAIGN_CONFIG: Record<CampaignType, CampaignScheduleConfig> = {
  general_d2: {
    id: 'general_d2',
    shortName: 'Top Mở Mới Miền Nam – Đợt 2',
    mobileTabLabel: 'Mở Mới Đợt 2',
    desktopTabLabel: 'Mở Mới Đợt 2 (01/11–31/12)',
    desktopHeaderTitle: 'Thi Đua "Top Mở Mới Miền Nam" – Đợt 2',
    compactMobileTitle: 'Mở mới Đợt 2 (01/11 – 31/12)',
    compactDesktopTitle: 'Thi Đua "Top Mở Mới Miền Nam" – Đợt 2 (01/11 – 31/12)',
    shareProgramName: 'Chương Trình Thi Đua "Top Mở Mới Miền Nam" – Đợt 2',
    officialStartDate: '01/11/2026',
    officialEndDate: '31/12/2026',
    officialStartDateIso: '2026-11-01',
    officialEndDateIso: '2026-12-31',
    officialShortRange: '01/11 – 31/12',
    officialFullRange: '01/11/2026 – 31/12/2026',
    officialMonthBadge: 'Đợt 2 · T11–T12',
    officialDefaultPeriodText: 'Từ ngày: 01-11-2026 đến ngày 31-12-2026',
    statusLabel: 'Đang diễn ra',
    statusLongLabel: 'Đang diễn ra',
    isActive: true,
    giftModalLabel: 'Đợt 2: 01/11 – 31/12',
    skeletonBadge: 'Chiến dịch: Đợt 2 (01/11–31/12)',
  },
  nebiolina: {
    id: 'nebiolina',
    shortName: 'Thi Đua Mở Mới Nebiolina',
    mobileTabLabel: 'Nebiolina',
    desktopTabLabel: 'Thi Đua Mở Mới Nebiolina',
    desktopHeaderTitle: 'Thi Đua Mở Mới Nhóm Hàng Nebiolina',
    compactMobileTitle: 'Thi đua Mở mới Nebiolina',
    compactDesktopTitle: 'Thi Đua Mở Mới Nhóm Hàng Nebiolina (01/10 – 30/11)',
    shareProgramName: 'Chương Trình Thi Đua Mở Mới Nhóm Hàng Nebiolina',
    officialStartDate: '01/10/2026',
    officialEndDate: '30/11/2026',
    officialStartDateIso: '2026-10-01',
    officialEndDateIso: '2026-11-30',
    statusOverride: 'finalized',
    officialShortRange: '01/10 – 30/11/2026',
    officialFullRange: '01/10/2026 – 30/11/2026',
    officialMonthBadge: 'T10–T11/2026',
    officialDefaultPeriodText: 'Từ ngày: 01-10-2026 đến ngày 30-11-2026',
    statusLabel: 'Hoàn thành',
    statusLongLabel: 'Đã hoàn thành',
    isActive: false,
    giftModalLabel: 'Nebiolina (01/10 – 30/11)',
    skeletonBadge: 'Nhóm hàng: Nebiolina',
  },
  general: {
    id: 'general',
    shortName: 'Thi Đua Mở Mới T8–T10',
    mobileTabLabel: 'Mở Mới T8–T10',
    desktopTabLabel: 'Thi Đua Mở Mới T8–T10',
    desktopHeaderTitle: 'Hệ Thống Theo Dõi & Xếp Hạng Thi Đua Bán Hàng',
    compactMobileTitle: 'Mở mới Miền Nam T8–T10',
    compactDesktopTitle: 'Chương Trình Thi Đua Mở Mới T8–T10',
    shareProgramName: 'Chương Trình Thi Đua Mở Mới HMB Miền Nam – Đợt 1',
    officialStartDate: '01/08/2026',
    officialEndDate: '31/10/2026',
    officialStartDateIso: '2026-08-01',
    officialEndDateIso: '2026-10-31',
    statusOverride: 'finalized',
    officialShortRange: 'T8 – T10/2026',
    officialFullRange: '01/08/2026 – 31/10/2026',
    officialMonthBadge: 'T8–T10',
    officialDefaultPeriodText: 'Từ ngày: 01-08-2026 đến ngày 31-10-2026',
    statusLabel: 'Hoàn thành',
    statusLongLabel: 'Đã hoàn thành',
    isActive: false,
    giftModalLabel: 'T8 – T10',
    skeletonBadge: 'Chiến dịch: T8 – T10',
  },
};

export interface ResolvedCampaignLifecycle {
  campaignId: CampaignType;
  state: CampaignLifecycleState;
  isActive: boolean;
  statusLabel: string;
  statusLongLabel: string;
  vnDate: string;
  isOverridden: boolean;
}

const LIFECYCLE_LABELS: Record<
  CampaignLifecycleState,
  { statusLabel: string; statusLongLabel: string }
> = {
  upcoming: { statusLabel: 'Sắp diễn ra', statusLongLabel: 'Sắp diễn ra' },
  active: { statusLabel: 'Đang diễn ra', statusLongLabel: 'Đang diễn ra' },
  ended: { statusLabel: 'Đã kết thúc', statusLongLabel: 'Đã kết thúc' },
  finalized: { statusLabel: 'Hoàn thành', statusLongLabel: 'Đã hoàn thành' },
};

/**
 * Xác định trạng thái vòng đời chiến dịch theo múi giờ Việt Nam (Asia/Ho_Chi_Minh).
 * - Tôn trọng `statusOverride` cho các chiến dịch đã chốt kết quả / đã phê duyệt.
 * - Khi không có override, so sánh ngày lịch YYYY-MM-DD tại Việt Nam với
 *   [officialStartDateIso, officialEndDateIso] (bao gồm ngày kết thúc).
 * - Không khóa đồng bộ dữ liệu Google Sheets khi chiến dịch chuyển sang `ended` hoặc `finalized`.
 */
export function resolveCampaignLifecycle(
  campaignId: CampaignType,
  now: Date = new Date()
): ResolvedCampaignLifecycle {
  const cfg = CAMPAIGN_CONFIG[campaignId];
  const vnDate = getVietnamDateString(now);

  let state: CampaignLifecycleState;
  let isOverridden = false;

  if (cfg.statusOverride) {
    state = cfg.statusOverride;
    isOverridden = true;
  } else if (vnDate < cfg.officialStartDateIso) {
    state = 'upcoming';
  } else if (vnDate > cfg.officialEndDateIso) {
    state = 'ended';
  } else {
    state = 'active';
  }

  const labels = LIFECYCLE_LABELS[state];
  return {
    campaignId,
    state,
    isActive: state === 'active',
    statusLabel: labels.statusLabel,
    statusLongLabel: labels.statusLongLabel,
    vnDate,
    isOverridden,
  };
}
