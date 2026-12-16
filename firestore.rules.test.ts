/**
 * Security Rules Verification Specification (Phase 0 TDD)
 * Verifies all 12 "Dirty Dozen" payloads against firestore.rules invariants.
 * Designed for execution with @firebase/rules-unit-testing against the Firestore Emulator.
 */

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
    payload: { isVerified: true, updatedByUid: ADMIN_AUTH.uid },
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
    payload: { campaignId: 'general_d2', updatedByUid: ADMIN_AUTH.uid },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Document ID poisoning exceeding 128 chars or invalid regex',
    operation: 'create',
    path: `campaign_baselines/nebiolina/snapshots/${'x'.repeat(150)}`,
    auth: ADMIN_AUTH,
    payload: { campaignId: 'nebiolina', createdByUid: ADMIN_AUTH.uid },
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
