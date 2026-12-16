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
import { CampaignType, SalesRep, NebiolinaRep } from '../types';

export interface CompactRankEntry {
  k: string; // normalized key: "name::territory"
  r: number; // integer rank (1..500)
  s: number; // totalScore
  o: number; // openNew / openNewCount
  v: number; // revenue / newRevenue
}

export interface CampaignBaselineDoc {
  campaignId: CampaignType;
  baselinePeriod: string;
  baselineDate: string;
  baselineHash: string;
  baselineEntries: CompactRankEntry[];
  latestPeriod: string;
  latestDate: string;
  latestHash: string;
  latestEntries: CompactRankEntry[];
  snapshotCount: number;
  updatedByUid: string;
}

export interface HistoricalSnapshotItem {
  id: string;
  campaignId: CampaignType;
  snapshotDate: string;
  periodLabel: string;
  dataHash: string;
  entries: CompactRankEntry[];
}

const MAX_ENTRIES = 150;
const MAX_KEY_LENGTH = 160;
const MAX_PERIOD_LENGTH = 160;

export function normalizeMatchKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function buildRepKey(name: string, territory: string): string {
  const raw = `${normalizeMatchKey(name)}::${normalizeMatchKey(territory)}`;
  return raw.slice(0, MAX_KEY_LENGTH) || 'unknown';
}

export function getVietnamDateString(date: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const formatted = formatter.format(date);
  return /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(formatted) ? formatted : '2026-11-18';
}

export function formatVietnamDateDisplay(isoDate: string): string {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

function sanitizePeriodLabel(label: string | undefined, fallback: string): string {
  const clean = (label || '').trim().replace(/\s+/g, ' ');
  const resolved = clean || fallback;
  return resolved.slice(0, MAX_PERIOD_LENGTH);
}

export function buildCompactEntriesFromSalesReps(reps: SalesRep[]): CompactRankEntry[] {
  return reps
    .filter((r) => r.name && r.name.trim() !== '' && r.name !== '(Trống)')
    .slice(0, MAX_ENTRIES)
    .map((r, idx) => ({
      k: buildRepKey(r.name, r.territory || ''),
      r: Math.max(1, Math.min(500, Math.round(r.currentRank || idx + 1))),
      s: Number((r.totalScore || 0).toFixed(4)),
      o: Number(r.openNew || 0),
      v: Number(r.revenue || 0),
    }));
}

export function buildCompactEntriesFromNebiolinaReps(reps: NebiolinaRep[]): CompactRankEntry[] {
  return reps
    .filter((r) => r.name && r.name.trim() !== '' && r.name !== '(Trống)')
    .slice(0, MAX_ENTRIES)
    .map((r, idx) => ({
      k: buildRepKey(r.name, r.territory || ''),
      r: Math.max(1, Math.min(500, Math.round(r.currentRank || idx + 1))),
      s: Number((r.totalScore || 0).toFixed(4)),
      o: Number(r.openNewCount || 0),
      v: Number(r.newRevenue || 0),
    }));
}

/**
 * Deterministic alphanumeric fingerprint (matches ^[a-zA-Z0-9_\-]+$, <= 64 chars)
 */
export function computeEntriesHash(entries: CompactRankEntry[]): string {
  const payload = entries
    .map((e) => `${e.k}|${e.r}|${e.s.toFixed(4)}|${e.o}|${Math.round(e.v)}`)
    .join(';');
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + ((h2 << 5) + (h2 >>> 2));
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `h_${entries.length}_${hex1}_${hex2}`.slice(0, 64);
}

function createEntryLookup(baselineEntries: CompactRankEntry[]) {
  const exactMap = new Map<string, CompactRankEntry>();
  const nameCounts = new Map<string, number>();
  const byNameOnly = new Map<string, CompactRankEntry>();

  for (const entry of baselineEntries) {
    exactMap.set(entry.k, entry);
    const namePart = entry.k.split('::')[0] || '';
    if (namePart) {
      nameCounts.set(namePart, (nameCounts.get(namePart) || 0) + 1);
      byNameOnly.set(namePart, entry);
    }
  }

  return (name: string, territory: string): CompactRankEntry | undefined => {
    const fullKey = buildRepKey(name, territory);
    const exact = exactMap.get(fullKey);
    if (exact) return exact;
    const namePart = normalizeMatchKey(name);
    if (namePart && nameCounts.get(namePart) === 1) {
      return byNameOnly.get(namePart);
    }
    return undefined;
  };
}

export function applyCompactBaselineToSalesReps(
  currentRanked: SalesRep[],
  baselineEntries: CompactRankEntry[] | null
): SalesRep[] {
  if (!baselineEntries || baselineEntries.length === 0) return currentRanked;
  const findPrev = createEntryLookup(baselineEntries);

  return currentRanked.map((rep) => {
    const prev = findPrev(rep.name, rep.territory);
    if (!prev) {
      return {
        ...rep,
        hasBaseline: true,
        previousRank: null,
        rankDelta: null,
        previousScore: null,
        scoreDelta: null,
        previousOpenNew: null,
        openNewDelta: null,
        previousRevenue: null,
        revenueDelta: null,
      };
    }

    return {
      ...rep,
      initialRank: prev.r,
      hasBaseline: true,
      previousRank: prev.r,
      rankDelta: prev.r - rep.currentRank,
      previousScore: prev.s,
      scoreDelta: Number((rep.totalScore - prev.s).toFixed(4)),
      previousOpenNew: prev.o,
      openNewDelta: rep.openNew - prev.o,
      previousRevenue: prev.v,
      revenueDelta: rep.revenue - prev.v,
    };
  });
}

export function applyCompactBaselineToNebiolinaReps(
  currentRanked: NebiolinaRep[],
  baselineEntries: CompactRankEntry[] | null
): NebiolinaRep[] {
  if (!baselineEntries || baselineEntries.length === 0) return currentRanked;
  const findPrev = createEntryLookup(baselineEntries);

  return currentRanked.map((rep) => {
    const prev = findPrev(rep.name, rep.territory);
    if (!prev) {
      return {
        ...rep,
        hasBaseline: true,
        previousRank: null,
        rankDelta: null,
        previousScore: null,
        scoreDelta: null,
        previousOpenNew: null,
        openNewDelta: null,
        previousRevenue: null,
        revenueDelta: null,
      };
    }

    return {
      ...rep,
      initialRank: prev.r,
      hasBaseline: true,
      previousRank: prev.r,
      rankDelta: prev.r - rep.currentRank,
      previousScore: prev.s,
      scoreDelta: Number((rep.totalScore - prev.s).toFixed(4)),
      previousOpenNew: prev.o,
      openNewDelta: rep.openNewCount - prev.o,
      previousRevenue: prev.v,
      revenueDelta: rep.newRevenue - prev.v,
    };
  });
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
