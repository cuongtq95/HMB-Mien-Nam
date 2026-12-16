import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  serverTimestamp,
} from 'firebase/firestore';
import { db, auth, isAdminUser, OperationType, handleFirestoreError } from '../firebase';
import { CampaignType } from '../types';
import {
  CompactRankEntry,
  CampaignBaselineDoc,
  HistoricalSnapshotItem,
  MAX_HISTORY_ENTRIES,
  getVietnamDateString,
  formatVietnamDateDisplay,
  computeEntriesHash,
} from '../utils/rankingHistoryHelpers';

export {
  type CompactRankEntry,
  type CampaignBaselineDoc,
  type HistoricalSnapshotItem,
  normalizeMatchKey,
  buildRepKey,
  getVietnamDateString,
  formatVietnamDateDisplay,
  buildCompactEntriesFromSalesReps,
  buildCompactEntriesFromNebiolinaReps,
  computeEntriesHash,
  applyCompactBaselineToSalesReps,
  applyCompactBaselineToNebiolinaReps,
} from '../utils/rankingHistoryHelpers';

const MAX_ENTRIES = MAX_HISTORY_ENTRIES;
const MAX_PERIOD_LENGTH = 160;

function sanitizePeriodLabel(label: string | undefined, fallback: string): string {
  const clean = (label || '').trim().replace(/\s+/g, ' ');
  const resolved = clean || fallback;
  return resolved.slice(0, MAX_PERIOD_LENGTH);
}

/**
 * Đọc bản chốt hiện tại từ Firestore (mọi người dùng đều đọc được mà không cần đăng nhập)
 */
export async function fetchCampaignBaseline(
  campaignId: CampaignType
): Promise<CampaignBaselineDoc | null> {
  const path = `campaign_baselines/${campaignId}`;
  try {
    const snap = await getDoc(doc(db, 'campaign_baselines', campaignId));
    if (!snap.exists()) return null;
    const data = snap.data() as CampaignBaselineDoc;
    if (!data || !Array.isArray(data.baselineEntries) || data.baselineEntries.length === 0) {
      return null;
    }
    return data;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Đọc danh sách các mốc lịch sử đã lưu theo ngày cho chiến dịch
 */
export async function fetchCampaignSnapshots(
  campaignId: CampaignType
): Promise<HistoricalSnapshotItem[]> {
  const path = `campaign_baselines/${campaignId}/snapshots`;
  try {
    const q = query(
      collection(db, 'campaign_baselines', campaignId, 'snapshots'),
      where('campaignId', '==', campaignId)
    );
    const snap = await getDocs(q);
    const items: HistoricalSnapshotItem[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data && Array.isArray(data.entries) && data.entries.length > 0) {
        items.push({
          id: docSnap.id,
          campaignId: data.campaignId as CampaignType,
          snapshotDate: String(data.snapshotDate || ''),
          periodLabel: String(data.periodLabel || ''),
          dataHash: String(data.dataHash || ''),
          entries: data.entries as CompactRankEntry[],
        });
      }
    });
    // Sort newest first by snapshotDate then id
    items.sort((a, b) => {
      const dateCmp = b.snapshotDate.localeCompare(a.snapshotDate);
      if (dateCmp !== 0) return dateCmp;
      return b.id.localeCompare(a.id);
    });
    return items.slice(0, 30);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

async function archiveImmutableSnapshot(
  campaignId: CampaignType,
  snapshotDate: string,
  periodLabel: string,
  dataHash: string,
  entries: CompactRankEntry[],
  uid: string
): Promise<void> {
  const safeSuffix = dataHash.replace(/[^a-zA-Z0-9_-]/g, '').slice(-10) || 'snap';
  const snapshotId = `${snapshotDate}_${safeSuffix}`.slice(0, 120);
  const path = `campaign_baselines/${campaignId}/snapshots/${snapshotId}`;
  const snapRef = doc(db, 'campaign_baselines', campaignId, 'snapshots', snapshotId);
  try {
    const existingSnap = await getDoc(snapRef);
    if (existingSnap.exists()) return;
    await setDoc(snapRef, {
      campaignId,
      snapshotDate,
      periodLabel: sanitizePeriodLabel(periodLabel, snapshotDate),
      dataHash,
      entries: entries.slice(0, MAX_ENTRIES),
      createdAt: serverTimestamp(),
      createdByUid: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface AutoSyncResult {
  action: 'skipped' | 'initialized' | 'rotated' | 'unchanged';
  doc: CampaignBaselineDoc | null;
}

/**
 * Tự động đồng bộ & xoay vòng mốc lịch sử khi Admin mở ứng dụng và dữ liệu Excel thay đổi
 */
export async function autoSyncCampaignBaseline(params: {
  campaignId: CampaignType;
  currentEntries: CompactRankEntry[];
  currentPeriod: string;
  fallbackBaselineEntries?: CompactRankEntry[] | null;
  fallbackBaselinePeriod?: string;
}): Promise<AutoSyncResult> {
  const user = auth.currentUser;
  if (!isAdminUser(user) || !user) {
    return { action: 'skipped', doc: null };
  }

  const {
    campaignId,
    currentEntries,
    currentPeriod,
    fallbackBaselineEntries,
    fallbackBaselinePeriod,
  } = params;

  if (currentEntries.length === 0) {
    return { action: 'skipped', doc: null };
  }

  const todayVN = getVietnamDateString();
  const safeCurrentPeriod = sanitizePeriodLabel(currentPeriod, `Ngày ${formatVietnamDateDisplay(todayVN)}`);
  const currentHash = computeEntriesHash(currentEntries);
  const baselineRef = doc(db, 'campaign_baselines', campaignId);
  const path = `campaign_baselines/${campaignId}`;

  let existingDoc: CampaignBaselineDoc | null = null;
  try {
    const snap = await getDoc(baselineRef);
    if (snap.exists()) {
      existingDoc = snap.data() as CampaignBaselineDoc;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!existingDoc) {
    const initialBaselineEntries =
      fallbackBaselineEntries && fallbackBaselineEntries.length > 0
        ? fallbackBaselineEntries.slice(0, MAX_ENTRIES)
        : currentEntries.slice(0, MAX_ENTRIES);
    const initialBaselinePeriod = sanitizePeriodLabel(
      fallbackBaselineEntries && fallbackBaselineEntries.length > 0
        ? fallbackBaselinePeriod
        : safeCurrentPeriod,
      safeCurrentPeriod
    );
    const initialBaselineHash = computeEntriesHash(initialBaselineEntries);

    const payload: CampaignBaselineDoc = {
      campaignId,
      baselinePeriod: initialBaselinePeriod,
      baselineDate: todayVN,
      baselineHash: initialBaselineHash,
      baselineEntries: initialBaselineEntries,
      latestPeriod: safeCurrentPeriod,
      latestDate: todayVN,
      latestHash: currentHash,
      latestEntries: currentEntries.slice(0, MAX_ENTRIES),
      snapshotCount: 1,
      updatedByUid: user.uid,
    };

    try {
      await setDoc(baselineRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }

    await archiveImmutableSnapshot(
      campaignId,
      todayVN,
      safeCurrentPeriod,
      currentHash,
      currentEntries,
      user.uid
    );

    return { action: 'initialized', doc: payload };
  }

  // Detect any change in Excel data or period label
  const dataChanged =
    currentHash !== existingDoc.latestHash ||
    safeCurrentPeriod !== existingDoc.latestPeriod;

  if (!dataChanged) {
    return { action: 'unchanged', doc: existingDoc };
  }

  // Rotate previous latest -> active baseline, store new latest
  const rotatedPayload: CampaignBaselineDoc = {
    campaignId,
    baselinePeriod: sanitizePeriodLabel(existingDoc.latestPeriod, existingDoc.baselinePeriod),
    baselineDate: existingDoc.latestDate || existingDoc.baselineDate || todayVN,
    baselineHash: existingDoc.latestHash || existingDoc.baselineHash,
    baselineEntries: (existingDoc.latestEntries || existingDoc.baselineEntries).slice(0, MAX_ENTRIES),
    latestPeriod: safeCurrentPeriod,
    latestDate: todayVN,
    latestHash: currentHash,
    latestEntries: currentEntries.slice(0, MAX_ENTRIES),
    snapshotCount: Math.min(100000, (existingDoc.snapshotCount || 1) + 1),
    updatedByUid: user.uid,
  };

  try {
    await updateDoc(baselineRef, {
      baselinePeriod: rotatedPayload.baselinePeriod,
      baselineDate: rotatedPayload.baselineDate,
      baselineHash: rotatedPayload.baselineHash,
      baselineEntries: rotatedPayload.baselineEntries,
      latestPeriod: rotatedPayload.latestPeriod,
      latestDate: rotatedPayload.latestDate,
      latestHash: rotatedPayload.latestHash,
      latestEntries: rotatedPayload.latestEntries,
      snapshotCount: rotatedPayload.snapshotCount,
      updatedAt: serverTimestamp(),
      updatedByUid: user.uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  await archiveImmutableSnapshot(
    campaignId,
    todayVN,
    safeCurrentPeriod,
    currentHash,
    currentEntries,
    user.uid
  );

  return { action: 'rotated', doc: rotatedPayload };
}

/**
 * Cho phép Admin bấm "Chốt mốc hiện tại" thủ công bất kỳ lúc nào
 */
export async function lockCurrentBaselineManually(params: {
  campaignId: CampaignType;
  currentEntries: CompactRankEntry[];
  currentPeriod: string;
}): Promise<CampaignBaselineDoc | null> {
  const user = auth.currentUser;
  if (!isAdminUser(user) || !user) return null;

  const { campaignId, currentEntries, currentPeriod } = params;
  if (currentEntries.length === 0) return null;

  const todayVN = getVietnamDateString();
  const safePeriod = sanitizePeriodLabel(currentPeriod, `Mốc ${formatVietnamDateDisplay(todayVN)}`);
  const hash = computeEntriesHash(currentEntries);
  const baselineRef = doc(db, 'campaign_baselines', campaignId);
  const path = `campaign_baselines/${campaignId}`;

  let existingDoc: CampaignBaselineDoc | null = null;
  try {
    const snap = await getDoc(baselineRef);
    if (snap.exists()) existingDoc = snap.data() as CampaignBaselineDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const nextDoc: CampaignBaselineDoc = {
    campaignId,
    baselinePeriod: safePeriod,
    baselineDate: todayVN,
    baselineHash: hash,
    baselineEntries: currentEntries.slice(0, MAX_ENTRIES),
    latestPeriod: safePeriod,
    latestDate: todayVN,
    latestHash: hash,
    latestEntries: currentEntries.slice(0, MAX_ENTRIES),
    snapshotCount: Math.min(100000, (existingDoc?.snapshotCount || 0) + 1),
    updatedByUid: user.uid,
  };

  if (!existingDoc) {
    try {
      await setDoc(baselineRef, {
        ...nextDoc,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    try {
      await updateDoc(baselineRef, {
        baselinePeriod: nextDoc.baselinePeriod,
        baselineDate: nextDoc.baselineDate,
        baselineHash: nextDoc.baselineHash,
        baselineEntries: nextDoc.baselineEntries,
        latestPeriod: nextDoc.latestPeriod,
        latestDate: nextDoc.latestDate,
        latestHash: nextDoc.latestHash,
        latestEntries: nextDoc.latestEntries,
        snapshotCount: nextDoc.snapshotCount,
        updatedAt: serverTimestamp(),
        updatedByUid: user.uid,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  await archiveImmutableSnapshot(campaignId, todayVN, safePeriod, hash, currentEntries, user.uid);
  return nextDoc;
}
