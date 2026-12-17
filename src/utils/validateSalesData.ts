import { SalesRep } from '../types';

/**
 * Non-mutating validation, classification, and derived ranking helpers.
 *
 * CRITICAL INVARIANT:
 * - Never modifies raw scores, official totals, or official Google Sheets `currentRank`.
 * - Classifies unassigned territories (`(Trống)`), missing territories (`0`, empty), and
 *   zero-target rows (`targetTotal === 0`) so UI modals and tables handle them safely.
 */

export type SalesRecordStatus =
  | 'valid_rep'
  | 'unassigned_territory'
  | 'zero_target'
  | 'missing_territory';

export interface SalesRecordClassification {
  status: SalesRecordStatus;
  isUnassigned: boolean;
  hasZeroTarget: boolean;
  hasMissingTerritory: boolean;
  isSelectableForPersonalView: boolean;
}

export const UNASSIGNED_REP_DISPLAY_NAME = 'Chưa phân công';
export const MISSING_TERRITORY_DISPLAY_NAME = 'Chưa cập nhật địa bàn';

export function isUnassignedRepName(name: string | null | undefined): boolean {
  if (!name) return true;
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[()[\]]/g, '')
    .replace(/\s+/g, ' ');
  return (
    cleaned === '' ||
    cleaned === 'trống' ||
    cleaned === 'trong' ||
    cleaned === 'chưa phân công' ||
    cleaned === 'chua phan cong' ||
    cleaned === 'vacant' ||
    cleaned === '-' ||
    cleaned === '0'
  );
}

export function isMissingTerritory(territory: string | null | undefined): boolean {
  if (!territory) return true;
  const cleaned = territory.trim().toLowerCase();
  return cleaned === '' || cleaned === '0' || cleaned === '-' || cleaned === 'n/a' || cleaned === '(trống)';
}

export function isUnassignedRep(rep: { name?: string | null } | null | undefined): boolean {
  if (!rep) return true;
  return isUnassignedRepName(rep.name);
}

export function getDisplayRepName(name: string | null | undefined): string {
  return isUnassignedRepName(name) ? UNASSIGNED_REP_DISPLAY_NAME : (name || '').trim();
}

export function getDisplayTerritory(territory: string | null | undefined): string {
  return isMissingTerritory(territory) ? MISSING_TERRITORY_DISPLAY_NAME : (territory || '').trim();
}

export function classifySalesRep(rep: SalesRep): SalesRecordClassification {
  const unassigned = isUnassignedRepName(rep.name);
  const missingTerritory = isMissingTerritory(rep.territory);
  const zeroTarget = !Number.isFinite(rep.targetTotal) || rep.targetTotal <= 0;

  let status: SalesRecordStatus = 'valid_rep';
  if (unassigned) {
    status = 'unassigned_territory';
  } else if (zeroTarget) {
    status = 'zero_target';
  } else if (missingTerritory) {
    status = 'missing_territory';
  }

  return {
    status,
    isUnassigned: unassigned,
    hasZeroTarget: zeroTarget,
    hasMissingTerritory: missingTerritory,
    isSelectableForPersonalView: !unassigned,
  };
}

export interface D2EligibilityEvaluation {
  hasTarget: boolean;
  personalTargetMet: boolean;
  completionRate: number | null;
  personalStatusLabel: string;
  regionalConditionNote: string;
}

/**
 * Đánh giá điều kiện xét thưởng Đợt 2 theo đúng quy chế ban hành:
 * - Điều kiện cá nhân: >= 100% chỉ tiêu mở mới (khi targetTotal > 0).
 * - Điều kiện khu vực: >= 85% DS Quý IV (chưa có trong Google Sheets hiện tại -> luôn hiển thị chờ xác nhận).
 * Không bao giờ khẳng định "Đủ điều kiện nhận thưởng" khi chưa có dữ liệu DS Quý IV của khu vực.
 */
export function evaluateD2Eligibility(rep: SalesRep): D2EligibilityEvaluation {
  const hasTarget = Number.isFinite(rep.targetTotal) && rep.targetTotal > 0;
  if (!hasTarget) {
    return {
      hasTarget: false,
      personalTargetMet: false,
      completionRate: null,
      personalStatusLabel: 'Chưa giao chỉ tiêu mở mới',
      regionalConditionNote: 'Chờ xác nhận điều kiện khu vực (≥ 85% DS Quý IV)',
    };
  }

  const completionRate = Math.round((rep.openNew / rep.targetTotal) * 100);
  const personalTargetMet = rep.openNew >= rep.targetTotal;

  return {
    hasTarget: true,
    personalTargetMet,
    completionRate,
    personalStatusLabel: personalTargetMet
      ? 'Đã đạt chỉ tiêu cá nhân (≥ 100% CT mở mới)'
      : 'Chưa đạt chỉ tiêu cá nhân (< 100% CT mở mới)',
    regionalConditionNote: 'Chờ xác nhận điều kiện khu vực (≥ 85% DS Quý IV)',
  };
}

/**
 * Tính thứ hạng nội bộ theo khu vực đang chọn dựa trên thứ hạng chính thức (`currentRank`),
 * KHÔNG ghi đè `currentRank` và KHÔNG bị ảnh hưởng bởi sắp xếp cột trên bảng.
 */
export function computeRegionalRankMap<
  T extends { id: string; region: string; currentRank: number }
>(reps: T[], selectedRegion: string): Map<string, number> {
  const rankMap = new Map<string, number>();
  if (selectedRegion === 'ALL') {
    for (const rep of reps) {
      rankMap.set(rep.id, rep.currentRank);
    }
    return rankMap;
  }

  const regionalOrdered = reps
    .map((rep, idx) => ({ rep, idx }))
    .filter(({ rep }) => rep.region === selectedRegion)
    .sort((a, b) => {
      if (a.rep.currentRank !== b.rep.currentRank) {
        return a.rep.currentRank - b.rep.currentRank;
      }
      return a.idx - b.idx;
    });

  regionalOrdered.forEach(({ rep }, position) => {
    rankMap.set(rep.id, position + 1);
  });

  return rankMap;
}

export interface SalesDatasetSummary {
  totalRecords: number;
  validRepCount: number;
  unassignedCount: number;
  zeroTargetCount: number;
  missingTerritoryCount: number;
  totalRevenue: number;
  totalScore: number;
}

export function summarizeSalesDataset(reps: SalesRep[]): SalesDatasetSummary {
  let validRepCount = 0;
  let unassignedCount = 0;
  let zeroTargetCount = 0;
  let missingTerritoryCount = 0;
  let totalRevenue = 0;
  let totalScore = 0;

  for (const rep of reps) {
    const info = classifySalesRep(rep);
    if (info.isUnassigned) {
      unassignedCount++;
    } else {
      validRepCount++;
    }
    if (info.hasZeroTarget) zeroTargetCount++;
    if (info.hasMissingTerritory) missingTerritoryCount++;
    totalRevenue += Number.isFinite(rep.revenue) ? rep.revenue : 0;
    totalScore += Number.isFinite(rep.totalScore) ? rep.totalScore : 0;
  }

  return {
    totalRecords: reps.length,
    validRepCount,
    unassignedCount,
    zeroTargetCount,
    missingTerritoryCount,
    totalRevenue,
    totalScore: Number(totalScore.toFixed(4)),
  };
}
