import { CampaignType } from '../types';

export type SheetSyncSourceKey = 'general_d2' | 'general' | 'nebiolina' | 'gifts_d1' | 'gifts_d2';

export type SourceSyncStatus =
  | 'idle'
  | 'loading'
  | 'success'
  | 'unchanged'
  | 'error'
  | 'stale'
  | 'cached';

export type DataSourceOrigin = 'live' | 'cache' | 'fallback';

export interface SourceSyncRecord {
  status: SourceSyncStatus;
  lastAttemptAt: string | null;
  lastSuccessfulSyncAt: string | null;
  dataUpdatedThrough: string | null;
  dataSource: DataSourceOrigin;
  errorMessage: string | null;
  isRefreshing: boolean;
}

export type SyncStateMap = Record<SheetSyncSourceKey, SourceSyncRecord>;

export interface SourceSyncOutcomeInput {
  ok: boolean;
  dataChanged: boolean;
  nowIso: string;
  dataUpdatedThrough?: string | null;
  errorMessage?: string | null;
}

export function createInitialSyncState(
  cachedSources: Record<SheetSyncSourceKey, { hasCache: boolean; cachedCutoff?: string | null }>
): SyncStateMap {
  const keys: SheetSyncSourceKey[] = ['general_d2', 'general', 'nebiolina', 'gifts_d1', 'gifts_d2'];
  const state = {} as SyncStateMap;

  for (const key of keys) {
    const info = cachedSources[key];
    state[key] = {
      status: info.hasCache ? 'cached' : 'idle',
      lastAttemptAt: null,
      lastSuccessfulSyncAt: null,
      dataUpdatedThrough: info.cachedCutoff || null,
      dataSource: info.hasCache ? 'cache' : 'fallback',
      errorMessage: null,
      isRefreshing: false,
    };
  }

  return state;
}

export function markAllSourcesRefreshing(prev: SyncStateMap, attemptIso: string): SyncStateMap {
  const next = { ...prev };
  (Object.keys(prev) as SheetSyncSourceKey[]).forEach((key) => {
    next[key] = {
      ...prev[key],
      status: prev[key].dataSource === 'fallback' ? 'loading' : prev[key].status,
      lastAttemptAt: attemptIso,
      isRefreshing: true,
    };
  });
  return next;
}

export function resolveSourceSyncOutcome(
  prev: SourceSyncRecord,
  outcome: SourceSyncOutcomeInput
): SourceSyncRecord {
  if (outcome.ok) {
    return {
      status: outcome.dataChanged ? 'success' : 'unchanged',
      lastAttemptAt: outcome.nowIso,
      lastSuccessfulSyncAt: outcome.nowIso,
      dataUpdatedThrough: outcome.dataUpdatedThrough ?? prev.dataUpdatedThrough,
      dataSource: 'live',
      errorMessage: null,
      isRefreshing: false,
    };
  }

  const hasSavedValidData = prev.dataSource === 'live' || prev.dataSource === 'cache';
  return {
    status: hasSavedValidData ? 'stale' : 'error',
    lastAttemptAt: outcome.nowIso,
    lastSuccessfulSyncAt: prev.lastSuccessfulSyncAt,
    dataUpdatedThrough: prev.dataUpdatedThrough,
    dataSource: prev.dataSource,
    errorMessage: outcome.errorMessage || 'Dữ liệu trống hoặc không hợp lệ',
    isRefreshing: false,
  };
}

export function getCampaignPrimarySourceKey(campaign: CampaignType): SheetSyncSourceKey {
  if (campaign === 'general_d2') return 'general_d2';
  if (campaign === 'nebiolina') return 'nebiolina';
  return 'general';
}

export interface ActiveCampaignToastParams {
  activeCampaign: CampaignType;
  prevState: SyncStateMap;
  nextState: SyncStateMap;
  isManualTrigger: boolean;
  hasShownInitialToast: boolean;
  autoSavedHistoryCount: number;
}

/**
 * Xác định thông báo đồng bộ trung thực theo đúng chiến dịch đang hiển thị:
 * - Nếu nguồn của chiến dịch đang xem lỗi: luôn báo rõ trạng thái lỗi / dùng dữ liệu gần nhất,
 *   KHÔNG báo "thành công" chỉ vì chiến dịch khác đồng bộ được.
 * - Nếu dữ liệu thực tế không thay đổi: KHÔNG báo sai là "có số liệu mới".
 */
export function buildActiveCampaignSyncToast(params: ActiveCampaignToastParams): string | null {
  const {
    activeCampaign,
    prevState,
    nextState,
    isManualTrigger,
    hasShownInitialToast,
    autoSavedHistoryCount,
  } = params;

  if (autoSavedHistoryCount > 0) {
    return '✅ Đã tự động lưu mốc lịch sử mới lên Firebase!';
  }

  const primaryKey = getCampaignPrimarySourceKey(activeCampaign);
  const prevPrimary = prevState[primaryKey];
  const nextPrimary = nextState[primaryKey];

  const primaryFailed = nextPrimary.status === 'error' || nextPrimary.status === 'stale';
  if (primaryFailed) {
    if (nextPrimary.status === 'stale') {
      return isManualTrigger || !hasShownInitialToast
        ? '⚠️ Không thể cập nhật số liệu mới. Đang hiển thị dữ liệu đã lưu gần nhất.'
        : null;
    }
    return isManualTrigger || !hasShownInitialToast
      ? '⚠️ Chưa thể tải dữ liệu. Vui lòng thử lại.'
      : null;
  }

  if (nextPrimary.status === 'success') {
    if (isManualTrigger || !hasShownInitialToast) {
      return '✅ Đã cập nhật số liệu mới nhất';
    }
    return null;
  }

  if (nextPrimary.status === 'unchanged') {
    if (isManualTrigger) {
      return 'ℹ️ Số liệu hiện tại đã là bản mới nhất (không có thay đổi).';
    }
    if (!hasShownInitialToast && prevPrimary.dataSource === 'fallback') {
      return '✅ Đã đồng bộ số liệu từ Google Sheets';
    }
    return null;
  }

  return null;
}

export const SUCCESS_TOAST_DURATION_MS = 2000;
export const ERROR_TOAST_DURATION_MS = 5000;

/**
 * Thời lượng hiển thị thông báo đồng bộ:
 * - Thành công / thông tin ngắn: 2000ms để hạn chế che nội dung trên mobile.
 * - Cảnh báo / lỗi: 5000ms để người dùng đủ thời gian đọc hướng dẫn.
 */
export function getToastDurationMs(message: string): number {
  const normalized = (message || '').trim().toLowerCase();
  if (
    normalized.startsWith('⚠️') ||
    normalized.includes('không thể') ||
    normalized.includes('chưa thể') ||
    normalized.includes('lỗi') ||
    normalized.includes('thất bại')
  ) {
    return ERROR_TOAST_DURATION_MS;
  }
  return SUCCESS_TOAST_DURATION_MS;
}
