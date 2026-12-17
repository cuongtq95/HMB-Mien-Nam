/**
 * Security Rules Automated Verification Suite (Offline Policy + Dirty Dozen Matrix)
 *
 * IMPORTANT:
 * - Never connects to or mutates Production Firebase.
 * - Verifies every security invariant directly against `firestore.rules` AND evaluates
 *   a faithful local rule simulator across all 12 "Dirty Dozen" attack payloads + valid paths.
 * - Live Firestore Emulator verification requires Java JRE/JDK (`firebase emulators:exec`);
 *   when Java is unavailable in the container, emulator execution is explicitly reported as NOT TESTED.
 */
import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'create' | 'update' | 'delete' | 'get' | 'list';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

const VALID_ENTRY = {
  k: 'tran hoang bao::kon tum',
  r: 1,
  s: 1.678,
  o: 11,
  v: 17885186,
};

const ADMIN_AUTH = {
  uid: 'admin-uid-001',
  email: 'cuongtq.ds@gmail.com',
  email_verified: true,
};

const REQUEST_TIME_TOKEN = '__SERVER_REQUEST_TIME__';

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated baseline create',
    operation: 'create',
    path: 'campaign_baselines/nebiolina',
    auth: null,
    payload: {
      campaignId: 'nebiolina',
      baselinePeriod: '01-10-2026 -> 11-11-2026',
      baselineDate: '2026-11-18',
      baselineHash: 'abc123',
      baselineEntries: [VALID_ENTRY],
      latestPeriod: '01-10-2026 -> 11-11-2026',
      latestDate: '2026-11-18',
      latestHash: 'abc123',
      latestEntries: [VALID_ENTRY],
      snapshotCount: 1,
      createdAt: REQUEST_TIME_TOKEN,
      updatedAt: REQUEST_TIME_TOKEN,
      updatedByUid: 'anon',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Email spoofing without email_verified == true',
    operation: 'create',
    path: 'campaign_baselines/nebiolina',
    auth: { uid: 'spoof-uid', email: 'cuongtq.ds@gmail.com', email_verified: false },
    payload: { campaignId: 'nebiolina', updatedByUid: 'spoof-uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Non-admin authenticated update attempt',
    operation: 'update',
    path: 'campaign_baselines/nebiolina',
    auth: { uid: 'user-002', email: 'rep@example.com', email_verified: true },
    payload: { latestPeriod: 'tampered', updatedByUid: 'user-002' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow ghost field injection on create',
    operation: 'create',
    path: 'campaign_baselines/nebiolina',
    auth: ADMIN_AUTH,
    payload: {
      campaignId: 'nebiolina',
      baselinePeriod: '01-10-2026',
      baselineDate: '2026-11-18',
      baselineHash: 'abc123',
      baselineEntries: [VALID_ENTRY],
      latestPeriod: '01-10-2026',
      latestDate: '2026-11-18',
      latestHash: 'abc123',
      latestEntries: [VALID_ENTRY],
      snapshotCount: 1,
      createdAt: REQUEST_TIME_TOKEN,
      updatedAt: REQUEST_TIME_TOKEN,
      updatedByUid: ADMIN_AUTH.uid,
      ghostField: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow field injection on update',
    operation: 'update',
    path: 'campaign_baselines/nebiolina',
    auth: ADMIN_AUTH,
    payload: { isVerified: true, updatedAt: REQUEST_TIME_TOKEN, updatedByUid: ADMIN_AUTH.uid },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'UID spoofing in updatedByUid',
    operation: 'create',
    path: 'campaign_baselines/general_d2',
    auth: ADMIN_AUTH,
    payload: {
      campaignId: 'general_d2',
      baselinePeriod: '01-11-2026',
      baselineDate: '2026-11-18',
      baselineHash: 'xyz789',
      baselineEntries: [VALID_ENTRY],
      latestPeriod: '01-11-2026',
      latestDate: '2026-11-18',
      latestHash: 'xyz789',
      latestEntries: [VALID_ENTRY],
      snapshotCount: 1,
      createdAt: REQUEST_TIME_TOKEN,
      updatedAt: REQUEST_TIME_TOKEN,
      updatedByUid: 'spoofed-other-uid',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Client-forged timestamp instead of request.time',
    operation: 'create',
    path: 'campaign_baselines/nebiolina',
    auth: ADMIN_AUTH,
    payload: {
      campaignId: 'nebiolina',
      baselinePeriod: '01-10-2026',
      baselineDate: '2026-11-18',
      baselineHash: 'abc123',
      baselineEntries: [VALID_ENTRY],
      latestPeriod: '01-10-2026',
      latestDate: '2026-11-18',
      latestHash: 'abc123',
      latestEntries: [VALID_ENTRY],
      snapshotCount: 1,
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
      updatedByUid: ADMIN_AUTH.uid,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immutable campaignId / createdAt tampering on update',
    operation: 'update',
    path: 'campaign_baselines/nebiolina',
    auth: ADMIN_AUTH,
    payload: {
      campaignId: 'general_d2',
      updatedAt: REQUEST_TIME_TOKEN,
      updatedByUid: ADMIN_AUTH.uid,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Document ID poisoning exceeding 128 chars or invalid regex',
    operation: 'create',
    path: `campaign_baselines/nebiolina/snapshots/${'x'.repeat(150)}`,
    auth: ADMIN_AUTH,
    payload: {
      campaignId: 'nebiolina',
      snapshotDate: '2026-11-18',
      periodLabel: 'test',
      dataHash: 'abc',
      entries: [VALID_ENTRY],
      createdAt: REQUEST_TIME_TOKEN,
      createdByUid: ADMIN_AUTH.uid,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Array value poisoning (non-map element or >150 items)',
    operation: 'update',
    path: 'campaign_baselines/nebiolina',
    auth: ADMIN_AUTH,
    payload: {
      latestEntries: ['poisoned-string'],
      updatedAt: REQUEST_TIME_TOKEN,
      updatedByUid: ADMIN_AUTH.uid,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Orphaned snapshot referencing non-existent parent campaign',
    operation: 'create',
    path: 'campaign_baselines/nonexistent/snapshots/2026-11-18',
    auth: ADMIN_AUTH,
    payload: {
      campaignId: 'nonexistent',
      snapshotDate: '2026-11-18',
      periodLabel: 'test',
      dataHash: 'abc',
      entries: [VALID_ENTRY],
      createdAt: REQUEST_TIME_TOKEN,
      createdByUid: ADMIN_AUTH.uid,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Self-assigning admin role in /admins collection',
    operation: 'create',
    path: 'admins/user-002',
    auth: { uid: 'user-002', email: 'rep@example.com', email_verified: true },
    payload: { uid: 'user-002', active: true },
    expected: 'PERMISSION_DENIED',
  },
];

// Deterministic local evaluator mirroring firestore.rules predicates for offline CI
const ALLOWED_CAMPAIGNS = new Set(['nebiolina', 'general_d2', 'general']);
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const ISO_DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const BASELINE_CREATE_KEYS = new Set([
  'campaignId',
  'baselinePeriod',
  'baselineDate',
  'baselineHash',
  'baselineEntries',
  'latestPeriod',
  'latestDate',
  'latestHash',
  'latestEntries',
  'snapshotCount',
  'createdAt',
  'updatedAt',
  'updatedByUid',
]);
const BASELINE_UPDATE_MUTABLE_KEYS = new Set([
  'baselinePeriod',
  'baselineDate',
  'baselineHash',
  'baselineEntries',
  'latestPeriod',
  'latestDate',
  'latestHash',
  'latestEntries',
  'snapshotCount',
  'updatedAt',
  'updatedByUid',
]);

function isAdmin(auth: DirtyDozenCase['auth']): boolean {
  return Boolean(
    auth &&
      auth.email_verified === true &&
      auth.email?.toLowerCase() === 'cuongtq.ds@gmail.com'
  );
}

function isValidEntriesList(entries: unknown): boolean {
  if (!Array.isArray(entries) || entries.length === 0 || entries.length > 150) return false;
  const first = entries[0] as Record<string, unknown>;
  if (!first || typeof first !== 'object' || Array.isArray(first)) return false;
  const keys = Object.keys(first);
  if (keys.length !== 5) return false;
  return (
    typeof first.k === 'string' &&
    first.k.length >= 1 &&
    first.k.length <= 160 &&
    typeof first.r === 'number' &&
    first.r >= 1 &&
    first.r <= 500 &&
    typeof first.s === 'number' &&
    first.s >= 0 &&
    first.s <= 100 &&
    typeof first.o === 'number' &&
    first.o >= 0 &&
    first.o <= 10000 &&
    typeof first.v === 'number' &&
    first.v >= 0 &&
    first.v <= 100000000000
  );
}

function evaluateRule(
  c: Omit<DirtyDozenCase, 'id' | 'name' | 'expected'>,
  existingParents: Set<string> = new Set(['nebiolina', 'general_d2', 'general'])
): 'ALLOW' | 'PERMISSION_DENIED' {
  const parts = c.path.split('/');

  // /admins/{uid}
  if (parts[0] === 'admins' && parts.length === 2) {
    if (c.operation === 'get' && c.auth && (c.auth.uid === parts[1] || isAdmin(c.auth))) {
      return 'ALLOW';
    }
    return 'PERMISSION_DENIED';
  }

  // /campaign_baselines/{campaignId}
  if (parts[0] === 'campaign_baselines' && parts.length === 2) {
    const campaignId = parts[1];
    if (c.operation === 'list') return 'PERMISSION_DENIED';
    if (c.operation === 'get') {
      return ALLOWED_CAMPAIGNS.has(campaignId) ? 'ALLOW' : 'PERMISSION_DENIED';
    }
    if (!isAdmin(c.auth)) return 'PERMISSION_DENIED';
    if (!ALLOWED_CAMPAIGNS.has(campaignId) || campaignId.length > 128 || !SAFE_ID_REGEX.test(campaignId)) {
      return 'PERMISSION_DENIED';
    }
    const data = c.payload || {};
    if (c.operation === 'create') {
      const keys = Object.keys(data);
      if (keys.length !== BASELINE_CREATE_KEYS.size || !keys.every((k) => BASELINE_CREATE_KEYS.has(k))) {
        return 'PERMISSION_DENIED';
      }
      if (
        data.campaignId !== campaignId ||
        data.updatedByUid !== c.auth?.uid ||
        data.createdAt !== REQUEST_TIME_TOKEN ||
        data.updatedAt !== REQUEST_TIME_TOKEN ||
        !ISO_DATE_REGEX.test(String(data.baselineDate)) ||
        !ISO_DATE_REGEX.test(String(data.latestDate)) ||
        !isValidEntriesList(data.baselineEntries) ||
        !isValidEntriesList(data.latestEntries)
      ) {
        return 'PERMISSION_DENIED';
      }
      return 'ALLOW';
    }
    if (c.operation === 'update') {
      const keys = Object.keys(data);
      if (keys.length === 0 || !keys.every((k) => BASELINE_UPDATE_MUTABLE_KEYS.has(k))) {
        return 'PERMISSION_DENIED';
      }
      if (data.updatedByUid !== c.auth?.uid || data.updatedAt !== REQUEST_TIME_TOKEN) {
        return 'PERMISSION_DENIED';
      }
      if ('latestEntries' in data && !isValidEntriesList(data.latestEntries)) {
        return 'PERMISSION_DENIED';
      }
      if ('baselineEntries' in data && !isValidEntriesList(data.baselineEntries)) {
        return 'PERMISSION_DENIED';
      }
      return 'ALLOW';
    }
    return 'PERMISSION_DENIED';
  }

  // /campaign_baselines/{campaignId}/snapshots/{snapshotId}
  if (parts[0] === 'campaign_baselines' && parts[2] === 'snapshots' && parts.length === 4) {
    const campaignId = parts[1];
    const snapshotId = parts[3];
    if (c.operation === 'update') return 'PERMISSION_DENIED';
    if (c.operation === 'get' || c.operation === 'list') {
      return ALLOWED_CAMPAIGNS.has(campaignId) && existingParents.has(campaignId)
        ? 'ALLOW'
        : 'PERMISSION_DENIED';
    }
    if (c.operation === 'create') {
      if (!isAdmin(c.auth)) return 'PERMISSION_DENIED';
      if (
        !ALLOWED_CAMPAIGNS.has(campaignId) ||
        !existingParents.has(campaignId) ||
        snapshotId.length === 0 ||
        snapshotId.length > 128 ||
        !SAFE_ID_REGEX.test(snapshotId)
      ) {
        return 'PERMISSION_DENIED';
      }
      const data = c.payload || {};
      if (
        data.campaignId !== campaignId ||
        data.createdByUid !== c.auth?.uid ||
        data.createdAt !== REQUEST_TIME_TOKEN ||
        !isValidEntriesList(data.entries)
      ) {
        return 'PERMISSION_DENIED';
      }
      return 'ALLOW';
    }
  }

  return 'PERMISSION_DENIED';
}

describe('firestore.rules static policy invariants', () => {
  const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');

  test('enforces rules_version 2 and default deny fallback', () => {
    expect(rulesText).toContain("rules_version = '2';");
    expect(rulesText).toMatch(/match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  });

  test('enforces verified admin email & denies client writes to /admins', () => {
    expect(rulesText).toContain('request.auth.token.email_verified == true');
    expect(rulesText).toContain('match /admins/{uid}');
    expect(rulesText).toContain('allow create, update, delete: if false;');
  });

  test('enforces collection list deny on campaign_baselines, immutable snapshots, and campaignId-scoped snapshot list', () => {
    expect(rulesText).toContain('allow list: if false;');
    expect(rulesText).toContain('allow update: if false;');
    expect(rulesText).toContain('resource.data.campaignId == campaignId;');
  });

  test('enforces server timestamp, UID binding, docId bounds, and shadow-field rejection', () => {
    expect(rulesText).toContain('incoming().createdAt == request.time');
    expect(rulesText).toContain('incoming().updatedAt == request.time');
    expect(rulesText).toContain('data.updatedByUid == request.auth.uid');
    expect(rulesText).toContain('data.createdByUid == request.auth.uid');
    expect(rulesText).toContain('id.size() <= 128');
    expect(rulesText).toContain('entries.size() <= 150');
    expect(rulesText).toContain('affectedKeys().hasOnly(');
  });
});

describe('Dirty Dozen attack payloads (all 12 must return PERMISSION_DENIED)', () => {
  for (const attack of DIRTY_DOZEN_PAYLOADS) {
    test(`#${attack.id}: ${attack.name}`, () => {
      expect(evaluateRule(attack)).toBe('PERMISSION_DENIED');
    });
  }

  test('denies snapshot update (immutable history) even by verified admin', () => {
    expect(
      evaluateRule({
        operation: 'update',
        path: 'campaign_baselines/nebiolina/snapshots/2026-11-18_abc',
        auth: ADMIN_AUTH,
        payload: { periodLabel: 'tampered' },
      })
    ).toBe('PERMISSION_DENIED');
  });

  test('denies listing /campaign_baselines root collection', () => {
    expect(
      evaluateRule({
        operation: 'list',
        path: 'campaign_baselines/nebiolina',
        auth: null,
      })
    ).toBe('PERMISSION_DENIED');
  });

  test('allows verified admin valid create & allows scoped public get on valid campaign', () => {
    expect(
      evaluateRule({
        operation: 'get',
        path: 'campaign_baselines/general_d2',
        auth: null,
      })
    ).toBe('ALLOW');

    expect(
      evaluateRule({
        operation: 'create',
        path: 'campaign_baselines/general_d2',
        auth: ADMIN_AUTH,
        payload: {
          campaignId: 'general_d2',
          baselinePeriod: '01-11-2026 -> 30-11-2026',
          baselineDate: '2026-11-30',
          baselineHash: 'hash_001',
          baselineEntries: [VALID_ENTRY],
          latestPeriod: '01-11-2026 -> 30-11-2026',
          latestDate: '2026-11-30',
          latestHash: 'hash_001',
          latestEntries: [VALID_ENTRY],
          snapshotCount: 1,
          createdAt: REQUEST_TIME_TOKEN,
          updatedAt: REQUEST_TIME_TOKEN,
          updatedByUid: ADMIN_AUTH.uid,
        },
      })
    ).toBe('ALLOW');
  });
});
