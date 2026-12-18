import { describe, expect, test, beforeEach } from 'bun:test';
import fs from 'fs';
import path from 'path';
import {
  createInitialSyncState,
  markAllSourcesRefreshing,
  resolveSourceSyncOutcome,
  buildActiveCampaignSyncToast,
  getToastDurationMs,
  SUCCESS_TOAST_DURATION_MS,
  ERROR_TOAST_DURATION_MS,
} from '../syncState';
import {
  safeGetStorage,
  safeSetStorage,
  safeRemoveStorage,
  readValidatedArrayCache,
  readValidatedStringCache,
  resetMemoryStorageForTests,
} from '../../services/storage';
import { GOOGLE_SHEET_ID } from '../../services/googleSheetSync';

describe('Independent per-source sync state & active-campaign toast accuracy', () => {
  const baseCache = {
    general_d2: { hasCache: true, cachedCutoff: '30/11/2026' },
    general: { hasCache: true, cachedCutoff: '31/10/2026' },
    nebiolina: { hasCache: false, cachedCutoff: null },
    gifts_d1: { hasCache: true },
    gifts_d2: { hasCache: true },
  };

  test('isolates source failure: failing general_d2 does NOT report success just because other tabs succeeded', () => {
    const initial = createInitialSyncState(baseCache);
    const refreshing = markAllSourcesRefreshing(initial, '2026-12-17T07:00:00.000Z');
    const next = {
      ...refreshing,
      general_d2: resolveSourceSyncOutcome(initial.general_d2, {
        ok: false,
        dataChanged: false,
        nowIso: '2026-12-17T07:00:01.000Z',
        errorMessage: 'Network timeout',
      }),
      general: resolveSourceSyncOutcome(initial.general, {
        ok: true,
        dataChanged: true,
        nowIso: '2026-12-17T07:00:01.000Z',
        dataUpdatedThrough: '31/10/2026',
      }),
      gifts_d1: resolveSourceSyncOutcome(initial.gifts_d1, {
        ok: true,
        dataChanged: false,
        nowIso: '2026-12-17T07:00:01.000Z',
      }),
    };

    // Cached general_d2 degrades to 'stale' while preserving last known cutoff & dataSource='cache'
    expect(next.general_d2.status).toBe('stale');
    expect(next.general_d2.dataSource).toBe('cache');
    expect(next.general_d2.dataUpdatedThrough).toBe('30/11/2026');
    expect(next.general_d2.lastSuccessfulSyncAt).toBeNull();

    // Active campaign is general_d2 -> toast MUST warn about fallback/stale data, NEVER "Đã cập nhật số liệu mới nhất"
    const toast = buildActiveCampaignSyncToast({
      activeCampaign: 'general_d2',
      prevState: initial,
      nextState: next,
      isManualTrigger: true,
      hasShownInitialToast: false,
      autoSavedHistoryCount: 0,
    });
    expect(toast).toBe('⚠️ Không thể cập nhật số liệu mới. Đang hiển thị dữ liệu đã lưu gần nhất.');
  });

  test('reports explicit retry message when active campaign fails with NO prior cached/live data', () => {
    const initial = createInitialSyncState(baseCache);
    const next = {
      ...initial,
      nebiolina: resolveSourceSyncOutcome(initial.nebiolina, {
        ok: false,
        dataChanged: false,
        nowIso: '2026-12-17T07:00:01.000Z',
        errorMessage: 'HTTP 503',
      }),
    };

    expect(next.nebiolina.status).toBe('error');
    expect(next.nebiolina.dataSource).toBe('fallback');

    const toast = buildActiveCampaignSyncToast({
      activeCampaign: 'nebiolina',
      prevState: initial,
      nextState: next,
      isManualTrigger: true,
      hasShownInitialToast: false,
      autoSavedHistoryCount: 0,
    });
    expect(toast).toBe('⚠️ Chưa thể tải dữ liệu. Vui lòng thử lại.');
  });

  test('never falsely reports "có số liệu mới" when live data is unchanged', () => {
    const initial = createInitialSyncState(baseCache);
    const next = {
      ...initial,
      general_d2: resolveSourceSyncOutcome(initial.general_d2, {
        ok: true,
        dataChanged: false,
        nowIso: '2026-12-17T07:05:00.000Z',
        dataUpdatedThrough: '30/11/2026',
      }),
    };

    expect(next.general_d2.status).toBe('unchanged');
    expect(next.general_d2.dataSource).toBe('live');

    // Background SWR with unchanged cache -> silent (no misleading "new data" toast)
    const bgToast = buildActiveCampaignSyncToast({
      activeCampaign: 'general_d2',
      prevState: initial,
      nextState: next,
      isManualTrigger: false,
      hasShownInitialToast: false,
      autoSavedHistoryCount: 0,
    });
    expect(bgToast).toBeNull();

    // Manual trigger with unchanged data -> honest "no change" notice
    const manualToast = buildActiveCampaignSyncToast({
      activeCampaign: 'general_d2',
      prevState: initial,
      nextState: next,
      isManualTrigger: true,
      hasShownInitialToast: true,
      autoSavedHistoryCount: 0,
    });
    expect(manualToast).toContain('không có thay đổi');
  });

  test('preserves previous lastSuccessfulSyncAt when a subsequent refresh fails', () => {
    const initial = createInitialSyncState(baseCache);
    const synced = resolveSourceSyncOutcome(initial.general_d2, {
      ok: true,
      dataChanged: true,
      nowIso: '2026-12-17T07:00:00.000Z',
      dataUpdatedThrough: '30/11/2026',
    });
    const failedLater = resolveSourceSyncOutcome(synced, {
      ok: false,
      dataChanged: false,
      nowIso: '2026-12-17T07:10:00.000Z',
      errorMessage: 'Offline',
    });

    expect(failedLater.status).toBe('stale');
    expect(failedLater.lastSuccessfulSyncAt).toBe('2026-12-17T07:00:00.000Z');
    expect(failedLater.dataUpdatedThrough).toBe('30/11/2026');
    expect(failedLater.dataSource).toBe('live');
  });

  test('P2-03: auto-dismisses success/info sync toasts in 2s while preserving 5s duration for errors/warnings', () => {
    expect(getToastDurationMs('✅ Đã cập nhật số liệu mới nhất')).toBe(SUCCESS_TOAST_DURATION_MS);
    expect(SUCCESS_TOAST_DURATION_MS).toBe(2000);
    expect(getToastDurationMs('ℹ️ Số liệu hiện tại đã là bản mới nhất (không có thay đổi).')).toBe(2000);
    expect(getToastDurationMs('⚠️ Không thể cập nhật số liệu mới. Đang hiển thị dữ liệu đã lưu gần nhất.')).toBe(
      ERROR_TOAST_DURATION_MS
    );
    expect(getToastDurationMs('⚠️ Chưa thể tải dữ liệu. Vui lòng thử lại.')).toBe(5000);
  });
});

describe('Resilient storage service (localStorage disabled / quota exceeded / corrupt cache)', () => {
  beforeEach(() => {
    resetMemoryStorageForTests();
  });

  test('falls back seamlessly to in-memory storage when window.localStorage is absent or throws', () => {
    // In Bun test environment without DOM window, safeSetStorage/safeGetStorage uses memory Map cleanly
    expect(safeSetStorage('hmb_test_key', 'value-1')).toBe(false);
    expect(safeGetStorage('hmb_test_key')).toBe('value-1');
    safeRemoveStorage('hmb_test_key');
    expect(safeGetStorage('hmb_test_key')).toBeNull();
  });

  test('rejects corrupted JSON and malformed schema arrays in readValidatedArrayCache', () => {
    safeSetStorage('corrupt_json', '{not valid json');
    expect(readValidatedArrayCache('corrupt_json', (x): x is { id: string } => Boolean(x))).toBeNull();

    safeSetStorage('empty_array', '[]');
    expect(readValidatedArrayCache('empty_array', (x): x is { id: string } => Boolean(x))).toBeNull();

    safeSetStorage('bad_schema', JSON.stringify([{ id: 123 }]));
    expect(
      readValidatedArrayCache(
        'bad_schema',
        (x): x is { id: string } => typeof (x as { id?: unknown })?.id === 'string'
      )
    ).toBeNull();

    safeSetStorage('good_schema', JSON.stringify([{ id: 'hmb-1' }]));
    expect(
      readValidatedArrayCache(
        'good_schema',
        (x): x is { id: string } => typeof (x as { id?: unknown })?.id === 'string'
      )
    ).toEqual([{ id: 'hmb-1' }]);
  });

  test('validates string cache with custom predicate', () => {
    safeSetStorage('cutoff_bad', '32/13/2026');
    expect(readValidatedStringCache('cutoff_bad', (v) => v.includes('2026') && !v.includes('32/'))).toBeNull();

    safeSetStorage('cutoff_ok', 'Từ ngày: 01-11-2026 đến ngày 30-11-2026');
    expect(readValidatedStringCache('cutoff_ok', (v) => v.includes('30-11-2026'))).toBe(
      'Từ ngày: 01-11-2026 đến ngày 30-11-2026'
    );
  });
});

describe('Open Access, Security & Strict Design Freeze Invariants', () => {
  const rootDir = process.cwd();

  test('preserves official Google Sheets ID and robots noindex metadata', () => {
    expect(GOOGLE_SHEET_ID).toBe('1hdfNGgckLkdGRah1yGKJ77BIf8w0DyNO');
    const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
    expect(html).toContain('<meta name="robots" content="noindex, nofollow" />');
  });

  test('guarantees Open Access: no login gate and default revenue visibility (isPrivateMode defaults false)', () => {
    const appSource = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');
    // Privacy mode MUST default to false unless user explicitly saved 'true'
    expect(appSource).toContain("safeGetStorage(PRIVACY_STORAGE_KEY) === 'true'");
    // No mandatory signIn redirect / auth gate blocking main render
    expect(appSource).not.toContain('signInWithRedirect');
    expect(appSource).not.toContain('requireAuth');
    // Firestore rules preserve scoped public read (no auth required for valid campaign baselines/snapshots) and admin-only write
    const rules = fs.readFileSync(path.join(rootDir, 'firestore.rules'), 'utf8');
    expect(rules).toContain('allow get: if isValidId(campaignId) && isValidCampaignId(campaignId);');
    expect(rules).toContain('isAdmin()');
  });

  test('enforces STRICT DESIGN FREEZE & P2-04: zero decorative border-l-4 / border-t-4 / inset side-tab stripes in components', () => {
    const componentsDir = path.join(rootDir, 'src/components');
    const walk = (dir: string): string[] => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      const files: string[] = [];
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) files.push(...walk(full));
        else if (entry.name.endsWith('.tsx')) files.push(full);
      }
      return files;
    };

    const tsxFiles = walk(componentsDir);
    for (const file of tsxFiles) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content).not.toContain('border-l-4');
      expect(content).not.toContain('border-t-4');
      expect(content).not.toContain('shadow-[inset_');
    }
  });
});
