import { CampaignType, SalesRep, NebiolinaRep } from '../types';
import { isUnassignedRep } from './validateSalesData';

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

export const MAX_HISTORY_ENTRIES = 150;
const MAX_KEY_LENGTH = 160;

export function normalizeMatchKey(value: string): string {
  return value.normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function buildRepKey(name: string, territory: string): string {
  const raw = `${normalizeMatchKey(name)}::${normalizeMatchKey(territory)}`;
  return raw.slice(0, MAX_KEY_LENGTH) || 'unknown';
}

const VIETNAM_UTC_OFFSET_MS = 7 * 60 * 60 * 1000;

function computeVietnamDateUtcOffset(date: Date): string {
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const shifted = new Date(safeDate.getTime() + VIETNAM_UTC_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getVietnamDateString(date: Date = new Date()): string {
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const formatted = formatter.format(safeDate);
    if (/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(formatted)) {
      return formatted;
    }
  } catch {
    // Fallback to deterministic fixed UTC+07:00 offset (Vietnam observes no DST)
  }
  return computeVietnamDateUtcOffset(safeDate);
}

export function formatVietnamDateDisplay(isoDate: string): string {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

export function buildCompactEntriesFromSalesReps(reps: SalesRep[]): CompactRankEntry[] {
  return reps
    .filter((r) => !isUnassignedRep(r))
    .slice(0, MAX_HISTORY_ENTRIES)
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
    .filter((r) => !isUnassignedRep(r))
    .slice(0, MAX_HISTORY_ENTRIES)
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
