import React, { useState, useEffect, useCallback, useMemo, useRef, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Eye, EyeOff } from 'lucide-react';
import type { User } from 'firebase/auth';
import { SalesRep, NebiolinaRep, CampaignType } from './types';
import { CAMPAIGN_CONFIG } from './config/campaigns';
import { INITIAL_SALES_DATA } from './data/initialData';
import {
  GiftInventoryItem,
  INITIAL_GIFT_INVENTORY,
  INITIAL_GIFT_INVENTORY_D2,
} from './data/giftInventoryData';
import {
  fetchLiveGiftInventory,
  fetchLiveGiftInventoryD2,
  fetchLiveThiDuaData,
  fetchLiveThiDuaD2Data,
  fetchLiveNebiolinaData,
} from './services/googleSheetSync';
import {
  CampaignBaselineDoc,
  HistoricalSnapshotItem,
  buildCompactEntriesFromSalesReps,
  buildCompactEntriesFromNebiolinaReps,
  applyCompactBaselineToSalesReps,
  applyCompactBaselineToNebiolinaReps,
  formatVietnamDateDisplay,
} from './utils/rankingHistoryHelpers';
import { INITIAL_NEBIOLINA_DATA } from './data/nebiolinaData';
import { Header } from './components/Header';
import { CampaignSwitcher, MobileCampaignBottomBar } from './components/CampaignSwitcher';
import { StatsOverview } from './components/StatsOverview';
import { LeaderboardTable } from './components/LeaderboardTable';
import { Logo } from './components/Logo';
import { NebiolinaRulesBanner } from './components/nebiolina/NebiolinaRulesBanner';
import { NebiolinaStats } from './components/nebiolina/NebiolinaStats';
import { NebiolinaPodium } from './components/nebiolina/NebiolinaPodium';
import { NebiolinaLeaderboard } from './components/nebiolina/NebiolinaLeaderboard';
import { SkeletonLoading } from './components/SkeletonLoading';
import { D2RulesBanner } from './components/D2RulesBanner';
import { D2Podium } from './components/D2Podium';
import { ShareCardTarget } from './utils/achievementCard';
import { buildSafeCsvContent, formatUnmetConditions } from './utils/csvExport';
import {
  safeGetStorage,
  safeSetStorage,
  safeRemoveStorage,
  readValidatedArrayCache,
  readValidatedStringCache,
} from './services/storage';
import { isValidSheetCutoffString, parseSheetDataCutoff } from './utils/dateUtils';
import { isUnassignedRep } from './utils/validateSalesData';
import {
  SyncStateMap,
  createInitialSyncState,
  markAllSourcesRefreshing,
  resolveSourceSyncOutcome,
  buildActiveCampaignSyncToast,
  getToastDurationMs,
} from './utils/syncState';

// Lazy-loaded heavy charts, podiums & modals (code-split out of initial bundle)
const Podium = lazy(() =>
  import('./components/Podium').then((m) => ({ default: m.Podium }))
);
const VisualCharts = lazy(() =>
  import('./components/VisualCharts').then((m) => ({ default: m.VisualCharts }))
);
const RankingHistoryPanel = lazy(() =>
  import('./components/RankingHistoryPanel').then((m) => ({ default: m.RankingHistoryPanel }))
);
const GiftListModal = lazy(() =>
  import('./components/GiftListModal').then((m) => ({ default: m.GiftListModal }))
);
const CompareModal = lazy(() =>
  import('./components/CompareModal').then((m) => ({ default: m.CompareModal }))
);
const PersonalLookupModal = lazy(() =>
  import('./components/PersonalLookupModal').then((m) => ({ default: m.PersonalLookupModal }))
);
const ScoringRulesModal = lazy(() =>
  import('./components/ScoringRulesModal').then((m) => ({ default: m.ScoringRulesModal }))
);
const NebiolinaRulesModal = lazy(() =>
  import('./components/nebiolina/NebiolinaRulesModal').then((m) => ({
    default: m.NebiolinaRulesModal,
  }))
);
const NebiolinaRepDetailModal = lazy(() =>
  import('./components/nebiolina/NebiolinaRepDetailModal').then((m) => ({
    default: m.NebiolinaRepDetailModal,
  }))
);
const AchievementShareModal = lazy(() =>
  import('./components/AchievementShareModal').then((m) => ({
    default: m.AchievementShareModal,
  }))
);
const TopShareModal = lazy(() =>
  import('./components/TopShareModal').then((m) => ({
    default: m.TopShareModal,
  }))
);

const LOCAL_STORAGE_KEY = 'hmb_sales_competition_data_v2';
const LOCAL_STORAGE_D2_KEY = 'hmb_sales_d2_competition_data_v4';
const PRIVACY_STORAGE_KEY = 'hmb_privacy_mode_state';
const INVENTORY_STORAGE_KEY = 'hmb_gift_inventory_data_v1';
const INVENTORY_D2_STORAGE_KEY = 'hmb_gift_inventory_d2_data_v2';
const NEBIOLINA_STORAGE_KEY = 'hmb_nebiolina_competition_data_v2';
const LAST_SYNC_TIME_KEY = 'hmb_last_sync_time_v1';

// Resilient storage & per-source sync state imported from ./services/storage and ./utils/syncState

const isValidSalesRepRecord = (item: unknown): item is SalesRep => {
  if (!item || typeof item !== 'object') return false;
  const r = item as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.name === 'string' &&
    typeof r.currentRank === 'number' &&
    Number.isFinite(r.currentRank) &&
    typeof r.totalScore === 'number' &&
    Number.isFinite(r.totalScore) &&
    typeof r.revenue === 'number' &&
    Number.isFinite(r.revenue)
  );
};

const isValidNebiolinaRepRecord = (item: unknown): item is NebiolinaRep => {
  if (!item || typeof item !== 'object') return false;
  const r = item as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.name === 'string' &&
    typeof r.currentRank === 'number' &&
    Number.isFinite(r.currentRank) &&
    typeof r.totalScore === 'number' &&
    Number.isFinite(r.totalScore) &&
    typeof r.newRevenue === 'number' &&
    Number.isFinite(r.newRevenue)
  );
};

const isValidGiftItemRecord = (item: unknown): item is GiftInventoryItem => {
  if (!item || typeof item !== 'object') return false;
  const g = item as Record<string, unknown>;
  return (
    typeof g.id === 'string' &&
    typeof g.productName === 'string' &&
    typeof g.stockQty === 'number' &&
    Number.isFinite(g.stockQty)
  );
};

const checkIsAdminUser = (user: User | null): boolean => {
  if (!user || !user.emailVerified || !user.email) return false;
  return user.email.trim().toLowerCase() === 'cuongtq.ds@gmail.com';
};

let firebaseBundlePromise: Promise<{
  firebaseAuth: typeof import('firebase/auth');
  firebaseApp: typeof import('./firebase');
  historyService: typeof import('./services/rankingHistoryService');
}> | null = null;

const loadFirebaseBundle = () => {
  if (!firebaseBundlePromise) {
    firebaseBundlePromise = Promise.all([
      import('firebase/auth'),
      import('./firebase'),
      import('./services/rankingHistoryService'),
    ]).then(([firebaseAuth, firebaseApp, historyService]) => ({
      firebaseAuth,
      firebaseApp,
      historyService,
    }));
  }
  return firebaseBundlePromise;
};

const hasCachedDataForCampaign = (campaign: CampaignType): boolean => {
  try {
    const key =
      campaign === 'nebiolina'
        ? NEBIOLINA_STORAGE_KEY
        : campaign === 'general_d2'
        ? LOCAL_STORAGE_D2_KEY
        : LOCAL_STORAGE_KEY;
    const raw = safeGetStorage(key);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0;
  } catch {
    return false;
  }
};

const useIsDesktop = (): boolean => {
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia('(min-width: 768px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
};

const SectionLoadingFallback: React.FC<{ label?: string }> = ({
  label = 'Đang tải phân tích...',
}) => (
  <div className="bg-white rounded-2xl border border-slate-200 p-6 flex items-center justify-center gap-2.5 min-h-[220px]">
    <div className="w-5 h-5 rounded-full border-2 border-red-700 border-t-transparent animate-spin" />
    <span className="text-xs font-semibold text-slate-600">{label}</span>
  </div>
);

const ModalLoadingFallback: React.FC = () => (
  <div
    className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-2xs flex items-center justify-center p-4"
    aria-busy="true"
  >
    <div className="bg-white rounded-2xl px-5 py-3.5 shadow-xl border border-slate-200 flex items-center gap-2.5 text-xs font-bold text-slate-700">
      <div className="w-4 h-4 rounded-full border-2 border-red-600 border-t-transparent animate-spin" />
      <span>Đang mở...</span>
    </div>
  </div>
);

const getInitialD2Fallback = (): SalesRep[] => {
  return INITIAL_SALES_DATA.map((rep, idx) => ({
    ...rep,
    id: `hmb-d2-${idx + 1}`,
    initialRank: idx + 1,
    currentRank: idx + 1,
    targetTotal: 0,
    targetT8: 0,
    targetT9: 0,
    targetT10: 0,
    targetT11: 0,
    targetT12: 0,
    openNew: 0,
    reCover: 0,
    sku1: 0,
    sku2_4: 0,
    skuGt4: 0,
    skuOpenNew: 0,
    skuReCover: 0,
    revenueOpenNew: 0,
    revenueReCover: 0,
    revenue: 0,
    scoreTC1: 0,
    scoreTC2: 0,
    scoreTC3: 0,
    totalScore: 0,
    isD2Format: true,
  }));
};

const getInitialCampaign = (): CampaignType => {
  if (typeof window === 'undefined') return 'general_d2';
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  const search = window.location.search.toLowerCase();
  if (
    path.includes('momoid2') ||
    hash.includes('momoid2') ||
    search.includes('momoid2') ||
    path.includes('dot2') ||
    hash.includes('dot2') ||
    search.includes('dot2')
  ) {
    return 'general_d2';
  }
  if (path.includes('momoid1') || hash.includes('momoid1') || search.includes('momoid1')) {
    return 'general';
  }
  if (path.includes('nebiolina') || hash.includes('nebiolina') || search.includes('nebiolina')) {
    return 'nebiolina';
  }
  // Default landing page when opening web is Mở mới Đợt 2
  return 'general_d2';
};

export default function App() {
  const [activeCampaign, setActiveCampaign] = useState<CampaignType>(getInitialCampaign);

  const [salesReps, setSalesReps] = useState<SalesRep[]>(() => {
    const cached = readValidatedArrayCache(LOCAL_STORAGE_KEY, isValidSalesRepRecord);
    return cached || INITIAL_SALES_DATA;
  });

  const [salesRepsD2, setSalesRepsD2] = useState<SalesRep[]>(() => {
    const cached = readValidatedArrayCache(LOCAL_STORAGE_D2_KEY, isValidSalesRepRecord);
    return cached || getInitialD2Fallback();
  });

  const [nebiolinaReps, setNebiolinaReps] = useState<NebiolinaRep[]>(() => {
    const cached = readValidatedArrayCache(NEBIOLINA_STORAGE_KEY, isValidNebiolinaRepRecord);
    return cached || INITIAL_NEBIOLINA_DATA;
  });

  const [giftInventory, setGiftInventory] = useState<GiftInventoryItem[]>(() => {
    const cached = readValidatedArrayCache(INVENTORY_STORAGE_KEY, isValidGiftItemRecord);
    if (cached) {
      // Merge with INITIAL_GIFT_INVENTORY to ensure latest Drive URLs and image links are present
      return cached.map((item) => {
        const initial = INITIAL_GIFT_INVENTORY.find((g) => g.stt === item.stt || g.id === item.id);
        return {
          ...item,
          driveUrl: item.driveUrl || initial?.driveUrl,
          driveId: item.driveId || initial?.driveId,
          image: item.image || initial?.image,
          description: item.description || initial?.description,
        };
      });
    }
    return INITIAL_GIFT_INVENTORY;
  });

  const [giftInventoryD2, setGiftInventoryD2] = useState<GiftInventoryItem[]>(() => {
    const cached = readValidatedArrayCache(INVENTORY_D2_STORAGE_KEY, isValidGiftItemRecord);
    if (cached) {
      return cached.map((item) => {
        const initial = INITIAL_GIFT_INVENTORY_D2.find((g) => g.stt === item.stt);
        const cleanImage =
          item.image && !item.image.startsWith('#') ? item.image : initial?.image;
        return {
          ...item,
          driveUrl: item.driveUrl || initial?.driveUrl,
          driveId: item.driveId || initial?.driveId,
          image: cleanImage,
          description: item.description || initial?.description,
        };
      });
    }
    return INITIAL_GIFT_INVENTORY_D2;
  });

  const [isPrivateMode, setIsPrivateMode] = useState<boolean>(() => {
    return safeGetStorage(PRIVACY_STORAGE_KEY) === 'true';
  });

  const [isRulesOpen, setIsRulesOpen] = useState<boolean>(false);
  const [isNebiolinaRulesOpen, setIsNebiolinaRulesOpen] = useState<boolean>(false);
  const [selectedNebRepDetail, setSelectedNebRepDetail] = useState<NebiolinaRep | null>(null);
  const [isNebDetailModalOpen, setIsNebDetailModalOpen] = useState<boolean>(false);

  const [isGiftModalOpen, setIsGiftModalOpen] = useState<boolean>(false);
  const [giftSelectedRepId, setGiftSelectedRepId] = useState<string>('');
  const [lookupRep, setLookupRep] = useState<SalesRep | null>(null);
  const [isLookupOpen, setIsLookupOpen] = useState<boolean>(false);
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);
  const [compareRepAId, setCompareRepAId] = useState<string>('');
  const [compareRepBId, setCompareRepBId] = useState<string>('');

  const [updatePeriod, setUpdatePeriod] = useState<string>(() => {
    return readValidatedStringCache('hmb_update_period', isValidSheetCutoffString) || '';
  });

  const [d2UpdatePeriod, setD2UpdatePeriod] = useState<string>(() => {
    return readValidatedStringCache('hmb_d2_update_period', isValidSheetCutoffString) || '';
  });

  const [nebiolinaPeriod, setNebiolinaPeriod] = useState<string>(() => {
    return safeGetStorage('hmb_nebiolina_period') || 'Chương trình thi đua mở mới Nebiolina (T10-T11/2026)';
  });

  const [nebiolinaL1DateRange, setNebiolinaL1DateRange] = useState<string>(() => {
    return readValidatedStringCache('hmb_nebiolina_l1', isValidSheetCutoffString) || '';
  });

  const isDesktop = useIsDesktop();
  const [shareCardTarget, setShareCardTarget] = useState<ShareCardTarget | null>(null);
  const [topShareModal, setTopShareModal] = useState<{
    isOpen: boolean;
    initialRegion: string;
    honoreesMode?: boolean;
  }>({ isOpen: false, initialRegion: 'ALL', honoreesMode: false });

  // Per-campaign Stale-While-Revalidate readiness:
  // - Returning visit with valid cache renders immediately (0ms wait, never shows full-page skeleton again)
  // - First visit without cache exits skeleton as soon as the active campaign's own Google Sheet responds
  type CampaignLoadStatus = 'ready' | 'loading' | 'error';
  const [campaignLoadState, setCampaignLoadState] = useState<
    Record<CampaignType, CampaignLoadStatus>
  >(() => ({
    general_d2: hasCachedDataForCampaign('general_d2') ? 'ready' : 'loading',
    nebiolina: hasCachedDataForCampaign('nebiolina') ? 'ready' : 'loading',
    general: hasCachedDataForCampaign('general') ? 'ready' : 'loading',
  }));
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(() => {
    try {
      const saved = safeGetStorage(LAST_SYNC_TIME_KEY);
      if (saved) {
        const d = new Date(saved);
        if (!Number.isNaN(d.getTime())) return d;
      }
    } catch {
      // ignore
    }
    return null;
  });
  const [syncToastMessage, setSyncToastMessage] = useState<string | null>(null);

  // Track initial load sync & one-time toast so background refresh runs once per page load
  const dataSignatureRef = useRef({
    thiDua: safeGetStorage(LOCAL_STORAGE_KEY) || '',
    thiDuaD2: safeGetStorage(LOCAL_STORAGE_D2_KEY) || '',
    nebiolina: safeGetStorage(NEBIOLINA_STORAGE_KEY) || '',
    gifts: safeGetStorage(INVENTORY_STORAGE_KEY) || '',
    giftsD2: safeGetStorage(INVENTORY_D2_STORAGE_KEY) || '',
  });
  const hasShownInitialSwrToastRef = useRef<boolean>(false);
  const syncRequestIdRef = useRef<number>(0);
  const syncAbortControllerRef = useRef<AbortController | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const activeCampaignRef = useRef<CampaignType>(activeCampaign);
  const hasAnyModalOpenRef = useRef<boolean>(false);
  const sourceSyncStateRef = useRef<SyncStateMap>(
    createInitialSyncState({
      general_d2: {
        hasCache: hasCachedDataForCampaign('general_d2'),
        cachedCutoff: parseSheetDataCutoff(d2UpdatePeriod).endDate,
      },
      general: {
        hasCache: hasCachedDataForCampaign('general'),
        cachedCutoff: parseSheetDataCutoff(updatePeriod).endDate,
      },
      nebiolina: {
        hasCache: hasCachedDataForCampaign('nebiolina'),
        cachedCutoff: parseSheetDataCutoff(nebiolinaL1DateRange).endDate,
      },
      gifts_d1: {
        hasCache: Boolean(safeGetStorage(INVENTORY_STORAGE_KEY)),
      },
      gifts_d2: {
        hasCache: Boolean(safeGetStorage(INVENTORY_D2_STORAGE_KEY)),
      },
    })
  );
  const d2UpdatePeriodRef = useRef<string>(d2UpdatePeriod);
  const nebiolinaL1DateRangeRef = useRef<string>(nebiolinaL1DateRange);

  useEffect(() => {
    activeCampaignRef.current = activeCampaign;
  }, [activeCampaign]);

  useEffect(() => {
    d2UpdatePeriodRef.current = d2UpdatePeriod;
  }, [d2UpdatePeriod]);

  useEffect(() => {
    nebiolinaL1DateRangeRef.current = nebiolinaL1DateRange;
  }, [nebiolinaL1DateRange]);

  const hasAnyModalOpen =
    isRulesOpen ||
    isNebiolinaRulesOpen ||
    isNebDetailModalOpen ||
    isGiftModalOpen ||
    isLookupOpen ||
    isCompareOpen ||
    Boolean(shareCardTarget) ||
    topShareModal.isOpen;

  useEffect(() => {
    hasAnyModalOpenRef.current = hasAnyModalOpen;
  }, [hasAnyModalOpen]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Firebase Auth & Firestore Ranking History state (lazy-loaded after initial paint)
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const isAdmin = checkIsAdminUser(firebaseUser);
  const [nebBaselineDoc, setNebBaselineDoc] = useState<CampaignBaselineDoc | null>(null);
  const [d2BaselineDoc, setD2BaselineDoc] = useState<CampaignBaselineDoc | null>(null);
  const [nebSnapshots, setNebSnapshots] = useState<HistoricalSnapshotItem[]>([]);
  const [d2Snapshots, setD2Snapshots] = useState<HistoricalSnapshotItem[]>([]);
  const [selectedNebSnapshotId, setSelectedNebSnapshotId] = useState<string>('auto');
  const [selectedD2SnapshotId, setSelectedD2SnapshotId] = useState<string>('auto');
  const [isLockingBaseline, setIsLockingBaseline] = useState<boolean>(false);
  const [isHistoryPanelOpen, setIsHistoryPanelOpen] = useState<boolean>(false);
  const [onlyMoversNeb, setOnlyMoversNeb] = useState<boolean>(false);
  const [onlyMoversD2, setOnlyMoversD2] = useState<boolean>(false);

  // Listen for Firebase Auth state (deferred dynamic import to keep initial JS lightweight)
  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | null = null;
    const timer = window.setTimeout(() => {
      loadFirebaseBundle()
        .then(({ firebaseAuth, firebaseApp }) => {
          if (!active) return;
          unsubscribe = firebaseAuth.onAuthStateChanged(firebaseApp.auth, (user) => {
            if (active) setFirebaseUser(user);
          });
        })
        .catch((err) => {
          console.warn('Could not initialize lazy Firebase auth:', err);
        });
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Sync with browser history and URL navigation
  useEffect(() => {
    // If user accesses the root '/', update the browser URL to '/momoid2/'
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.toLowerCase();
      if (path === '/' || path === '') {
        try {
          window.history.replaceState(null, '', '/momoid2/');
        } catch (e) {
          console.warn('Could not update url:', e);
        }
      }
    }

    const handlePopState = () => {
      setActiveCampaign(getInitialCampaign());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleChangeCampaign = (newCampaign: CampaignType) => {
    setActiveCampaign(newCampaign);
    if (typeof window !== 'undefined' && window.scrollY > 120) {
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
    try {
      if (newCampaign === 'nebiolina') {
        window.history.pushState(null, '', '/nebiolina/');
      } else if (newCampaign === 'general_d2') {
        window.history.pushState(null, '', '/momoid2/');
      } else {
        window.history.pushState(null, '', '/momoid1/');
      }
    } catch (e) {
      console.warn('Could not update history state:', e);
    }
  };

  // Show temporary toast message (2s for success/info, 5s for errors/warnings, no stacking, safe timer cleanup)
  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setSyncToastMessage(null);
  }, []);

  const showToast = useCallback((msg: string, durationOverrideMs?: number) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    const durationMs = durationOverrideMs ?? getToastDurationMs(msg);
    setSyncToastMessage(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setSyncToastMessage((curr) => (curr === msg ? null : curr));
      toastTimerRef.current = null;
    }, durationMs);
  }, []);

  // Non-blocking background Firebase baseline/snapshot loader (NEVER delays main leaderboard rendering)
  const loadFirebaseHistoryInBackground = useCallback(
    async (
      requestId: number,
      signal: AbortSignal,
      d2LivePromise: Promise<{ reps: SalesRep[]; updatePeriod: string } | null>,
      nebLivePromise: Promise<{ reps: NebiolinaRep[]; period: string; l1DateRange: string } | null>
    ) => {
      try {
        const { firebaseApp, historyService } = await loadFirebaseBundle();
        if (signal.aborted || requestId !== syncRequestIdRef.current) return;

        const [fbNebBaseline, fbD2Baseline, fbNebSnapshots, fbD2Snapshots] = await Promise.all([
          historyService.fetchCampaignBaseline('nebiolina').catch((err) => {
            console.warn('Could not load Firestore Nebiolina baseline:', err);
            return null;
          }),
          historyService.fetchCampaignBaseline('general_d2').catch((err) => {
            console.warn('Could not load Firestore D2 baseline:', err);
            return null;
          }),
          historyService.fetchCampaignSnapshots('nebiolina').catch((err) => {
            console.warn('Could not load Firestore Nebiolina snapshots:', err);
            return [];
          }),
          historyService.fetchCampaignSnapshots('general_d2').catch((err) => {
            console.warn('Could not load Firestore D2 snapshots:', err);
            return [];
          }),
        ]);

        if (signal.aborted || requestId !== syncRequestIdRef.current) return;

        if (fbNebBaseline) setNebBaselineDoc(fbNebBaseline);
        if (fbD2Baseline) setD2BaselineDoc(fbD2Baseline);
        if (fbNebSnapshots) setNebSnapshots(fbNebSnapshots);
        if (fbD2Snapshots) setD2Snapshots(fbD2Snapshots);

        if (firebaseApp.isAdminUser(firebaseApp.auth.currentUser)) {
          const [liveThiDuaD2, liveNebiolina] = await Promise.all([d2LivePromise, nebLivePromise]);
          if (signal.aborted || requestId !== syncRequestIdRef.current) return;

          let autoSavedHistoryCount = 0;

          if (liveThiDuaD2 && liveThiDuaD2.reps.length > 0) {
            try {
              const syncRes = await historyService.autoSyncCampaignBaseline({
                campaignId: 'general_d2',
                currentEntries: buildCompactEntriesFromSalesReps(liveThiDuaD2.reps),
                currentPeriod: liveThiDuaD2.updatePeriod || d2UpdatePeriodRef.current,
              });
              if (syncRes.doc) setD2BaselineDoc(syncRes.doc);
              if (syncRes.action === 'initialized' || syncRes.action === 'rotated') {
                autoSavedHistoryCount++;
                const refreshed = await historyService
                  .fetchCampaignSnapshots('general_d2')
                  .catch(() => []);
                if (refreshed.length > 0) setD2Snapshots(refreshed);
              }
            } catch (err) {
              console.warn('Could not auto-sync D2 history to Firestore:', err);
            }
          }

          if (liveNebiolina && liveNebiolina.reps.length > 0) {
            try {
              const syncRes = await historyService.autoSyncCampaignBaseline({
                campaignId: 'nebiolina',
                currentEntries: buildCompactEntriesFromNebiolinaReps(liveNebiolina.reps),
                currentPeriod: liveNebiolina.l1DateRange || nebiolinaL1DateRangeRef.current,
              });
              if (syncRes.doc) setNebBaselineDoc(syncRes.doc);
              if (syncRes.action === 'initialized' || syncRes.action === 'rotated') {
                autoSavedHistoryCount++;
                const refreshed = await historyService
                  .fetchCampaignSnapshots('nebiolina')
                  .catch(() => []);
                if (refreshed.length > 0) setNebSnapshots(refreshed);
              }
            } catch (err) {
              console.warn('Could not auto-sync Nebiolina history to Firestore:', err);
            }
          }

          if (autoSavedHistoryCount > 0 && !signal.aborted && requestId === syncRequestIdRef.current) {
            showToast('✅ Đã tự động lưu mốc lịch sử mới lên Firebase!');
          }
        }
      } catch (fbErr) {
        console.warn('Could not load lazy Firebase history module:', fbErr);
      }
    },
    [showToast]
  );

  // Sync with Google Sheets:
  // - Active campaign is prioritized first and unlocks the UI the instant its own sheet responds
  // - Other campaigns, gifts, and Firebase history resolve independently without blocking the active view
  const handleSyncWithGoogleSheets = useCallback(
    async (isManualTrigger = false) => {
      const requestId = ++syncRequestIdRef.current;
      syncAbortControllerRef.current?.abort();
      const controller = new AbortController();
      syncAbortControllerRef.current = controller;
      const { signal } = controller;

      const prevSyncSnapshot = sourceSyncStateRef.current;
      sourceSyncStateRef.current = markAllSourcesRefreshing(
        prevSyncSnapshot,
        new Date().toISOString()
      );
      setIsSyncing(true);

      // Only transition campaigns currently in error state back to loading (never wipe a ready cache/view)
      setCampaignLoadState((prev) => ({
        general_d2: prev.general_d2 === 'error' ? 'loading' : prev.general_d2,
        nebiolina: prev.nebiolina === 'error' ? 'loading' : prev.nebiolina,
        general: prev.general === 'error' ? 'loading' : prev.general,
      }));

      const extractErrorMessage = (err: unknown): string =>
        err instanceof Error ? err.message : String(err || 'Dữ liệu trống hoặc không hợp lệ');

      const notifyActiveCampaignOutcome = (
        campaign: CampaignType,
        succeeded: boolean,
        now: Date,
        nowIso: string
      ) => {
        if (campaign !== activeCampaignRef.current) return;

        if (succeeded) {
          setLastSyncTime(now);
          safeSetStorage(LAST_SYNC_TIME_KEY, nowIso);
        }

        const toastMsg = buildActiveCampaignSyncToast({
          activeCampaign: campaign,
          prevState: prevSyncSnapshot,
          nextState: sourceSyncStateRef.current,
          isManualTrigger,
          hasShownInitialToast: hasShownInitialSwrToastRef.current,
          autoSavedHistoryCount: 0,
        });

        if (toastMsg && (isManualTrigger || !hasAnyModalOpenRef.current)) {
          hasShownInitialSwrToastRef.current = true;
          showToast(toastMsg);
        }
      };

      const runD2Sync = async (): Promise<{ reps: SalesRep[]; updatePeriod: string } | null> => {
        try {
          const live = await fetchLiveThiDuaD2Data('Thi đua (D2)', 'hmb-d2', '', signal);
          if (signal.aborted || requestId !== syncRequestIdRef.current) return null;

          const now = new Date();
          const nowIso = now.toISOString();
          if (live && live.reps.length > 0) {
            const serialized = JSON.stringify(live.reps);
            const changed = serialized !== dataSignatureRef.current.thiDuaD2;
            if (changed) {
              dataSignatureRef.current.thiDuaD2 = serialized;
              setSalesRepsD2(live.reps);
              safeSetStorage(LOCAL_STORAGE_D2_KEY, serialized);
            }
            if (live.updatePeriod && isValidSheetCutoffString(live.updatePeriod)) {
              setD2UpdatePeriod(live.updatePeriod);
              safeSetStorage('hmb_d2_update_period', live.updatePeriod);
            }
            sourceSyncStateRef.current = {
              ...sourceSyncStateRef.current,
              general_d2: resolveSourceSyncOutcome(prevSyncSnapshot.general_d2, {
                ok: true,
                dataChanged: changed,
                nowIso,
                dataUpdatedThrough: parseSheetDataCutoff(live.updatePeriod).endDate,
              }),
            };
            setCampaignLoadState((prev) =>
              prev.general_d2 === 'ready' ? prev : { ...prev, general_d2: 'ready' }
            );
            notifyActiveCampaignOutcome('general_d2', true, now, nowIso);
            return live;
          }
          throw new Error('Dữ liệu trống hoặc không hợp lệ');
        } catch (err) {
          if (signal.aborted || requestId !== syncRequestIdRef.current) return null;
          const now = new Date();
          const nowIso = now.toISOString();
          const errMsg = extractErrorMessage(err);
          console.warn('Sync failed for source "general_d2" (keeping last valid data):', errMsg);
          const nextRec = resolveSourceSyncOutcome(prevSyncSnapshot.general_d2, {
            ok: false,
            dataChanged: false,
            nowIso,
            errorMessage: errMsg,
          });
          sourceSyncStateRef.current = { ...sourceSyncStateRef.current, general_d2: nextRec };
          setCampaignLoadState((prev) => ({
            ...prev,
            general_d2: nextRec.status === 'stale' ? 'ready' : 'error',
          }));
          notifyActiveCampaignOutcome('general_d2', false, now, nowIso);
          return null;
        }
      };

      const runNebiolinaSync = async (): Promise<{
        reps: NebiolinaRep[];
        period: string;
        l1DateRange: string;
      } | null> => {
        try {
          const live = await fetchLiveNebiolinaData('Nebiolina', 'neb', signal);
          if (signal.aborted || requestId !== syncRequestIdRef.current) return null;

          const now = new Date();
          const nowIso = now.toISOString();
          if (live && live.reps.length > 0) {
            const serialized = JSON.stringify(live.reps);
            const changed = serialized !== dataSignatureRef.current.nebiolina;
            if (changed) {
              dataSignatureRef.current.nebiolina = serialized;
              setNebiolinaReps(live.reps);
              safeSetStorage(NEBIOLINA_STORAGE_KEY, serialized);
            }
            if (live.period) {
              setNebiolinaPeriod(live.period);
              safeSetStorage('hmb_nebiolina_period', live.period);
            }
            if (live.l1DateRange && isValidSheetCutoffString(live.l1DateRange)) {
              setNebiolinaL1DateRange(live.l1DateRange);
              safeSetStorage('hmb_nebiolina_l1', live.l1DateRange);
            }
            sourceSyncStateRef.current = {
              ...sourceSyncStateRef.current,
              nebiolina: resolveSourceSyncOutcome(prevSyncSnapshot.nebiolina, {
                ok: true,
                dataChanged: changed,
                nowIso,
                dataUpdatedThrough: parseSheetDataCutoff(live.l1DateRange).endDate,
              }),
            };
            setCampaignLoadState((prev) =>
              prev.nebiolina === 'ready' ? prev : { ...prev, nebiolina: 'ready' }
            );
            notifyActiveCampaignOutcome('nebiolina', true, now, nowIso);
            return live;
          }
          throw new Error('Dữ liệu trống hoặc không hợp lệ');
        } catch (err) {
          if (signal.aborted || requestId !== syncRequestIdRef.current) return null;
          const now = new Date();
          const nowIso = now.toISOString();
          const errMsg = extractErrorMessage(err);
          console.warn('Sync failed for source "nebiolina" (keeping last valid data):', errMsg);
          const nextRec = resolveSourceSyncOutcome(prevSyncSnapshot.nebiolina, {
            ok: false,
            dataChanged: false,
            nowIso,
            errorMessage: errMsg,
          });
          sourceSyncStateRef.current = { ...sourceSyncStateRef.current, nebiolina: nextRec };
          setCampaignLoadState((prev) => ({
            ...prev,
            nebiolina: nextRec.status === 'stale' ? 'ready' : 'error',
          }));
          notifyActiveCampaignOutcome('nebiolina', false, now, nowIso);
          return null;
        }
      };

      const runGeneralSync = async (): Promise<void> => {
        try {
          const live = await fetchLiveThiDuaData('Thi đua', 'hmb', '', signal);
          if (signal.aborted || requestId !== syncRequestIdRef.current) return;

          const now = new Date();
          const nowIso = now.toISOString();
          if (live && live.reps.length > 0) {
            const serialized = JSON.stringify(live.reps);
            const changed = serialized !== dataSignatureRef.current.thiDua;
            if (changed) {
              dataSignatureRef.current.thiDua = serialized;
              setSalesReps(live.reps);
              safeSetStorage(LOCAL_STORAGE_KEY, serialized);
            }
            if (live.updatePeriod && isValidSheetCutoffString(live.updatePeriod)) {
              setUpdatePeriod(live.updatePeriod);
              safeSetStorage('hmb_update_period', live.updatePeriod);
            }
            sourceSyncStateRef.current = {
              ...sourceSyncStateRef.current,
              general: resolveSourceSyncOutcome(prevSyncSnapshot.general, {
                ok: true,
                dataChanged: changed,
                nowIso,
                dataUpdatedThrough: parseSheetDataCutoff(live.updatePeriod).endDate,
              }),
            };
            setCampaignLoadState((prev) =>
              prev.general === 'ready' ? prev : { ...prev, general: 'ready' }
            );
            notifyActiveCampaignOutcome('general', true, now, nowIso);
            return;
          }
          throw new Error('Dữ liệu trống hoặc không hợp lệ');
        } catch (err) {
          if (signal.aborted || requestId !== syncRequestIdRef.current) return;
          const now = new Date();
          const nowIso = now.toISOString();
          const errMsg = extractErrorMessage(err);
          console.warn('Sync failed for source "general" (keeping last valid data):', errMsg);
          const nextRec = resolveSourceSyncOutcome(prevSyncSnapshot.general, {
            ok: false,
            dataChanged: false,
            nowIso,
            errorMessage: errMsg,
          });
          sourceSyncStateRef.current = { ...sourceSyncStateRef.current, general: nextRec };
          setCampaignLoadState((prev) => ({
            ...prev,
            general: nextRec.status === 'stale' ? 'ready' : 'error',
          }));
          notifyActiveCampaignOutcome('general', false, now, nowIso);
        }
      };

      const runGiftsD1Sync = async (): Promise<void> => {
        try {
          const live = await fetchLiveGiftInventory('quà tặng', 'gift', signal);
          if (signal.aborted || requestId !== syncRequestIdRef.current) return;
          const nowIso = new Date().toISOString();
          if (live && live.length > 0) {
            const serialized = JSON.stringify(live);
            const changed = serialized !== dataSignatureRef.current.gifts;
            if (changed) {
              dataSignatureRef.current.gifts = serialized;
              setGiftInventory(live);
              safeSetStorage(INVENTORY_STORAGE_KEY, serialized);
            }
            sourceSyncStateRef.current = {
              ...sourceSyncStateRef.current,
              gifts_d1: resolveSourceSyncOutcome(prevSyncSnapshot.gifts_d1, {
                ok: true,
                dataChanged: changed,
                nowIso,
              }),
            };
            return;
          }
          throw new Error('Dữ liệu trống hoặc không hợp lệ');
        } catch (err) {
          if (signal.aborted || requestId !== syncRequestIdRef.current) return;
          const errMsg = extractErrorMessage(err);
          console.warn('Sync failed for source "gifts_d1" (keeping last valid data):', errMsg);
          sourceSyncStateRef.current = {
            ...sourceSyncStateRef.current,
            gifts_d1: resolveSourceSyncOutcome(prevSyncSnapshot.gifts_d1, {
              ok: false,
              dataChanged: false,
              nowIso: new Date().toISOString(),
              errorMessage: errMsg,
            }),
          };
        }
      };

      const runGiftsD2Sync = async (): Promise<void> => {
        try {
          const live = await fetchLiveGiftInventoryD2(signal);
          if (signal.aborted || requestId !== syncRequestIdRef.current) return;
          const nowIso = new Date().toISOString();
          if (live && live.length > 0) {
            const serialized = JSON.stringify(live);
            const changed = serialized !== dataSignatureRef.current.giftsD2;
            if (changed) {
              dataSignatureRef.current.giftsD2 = serialized;
              setGiftInventoryD2(live);
              safeSetStorage(INVENTORY_D2_STORAGE_KEY, serialized);
            }
            sourceSyncStateRef.current = {
              ...sourceSyncStateRef.current,
              gifts_d2: resolveSourceSyncOutcome(prevSyncSnapshot.gifts_d2, {
                ok: true,
                dataChanged: changed,
                nowIso,
              }),
            };
            return;
          }
          throw new Error('Dữ liệu trống hoặc không hợp lệ');
        } catch (err) {
          if (signal.aborted || requestId !== syncRequestIdRef.current) return;
          const errMsg = extractErrorMessage(err);
          console.warn('Sync failed for source "gifts_d2" (keeping last valid data):', errMsg);
          sourceSyncStateRef.current = {
            ...sourceSyncStateRef.current,
            gifts_d2: resolveSourceSyncOutcome(prevSyncSnapshot.gifts_d2, {
              ok: false,
              dataChanged: false,
              nowIso: new Date().toISOString(),
              errorMessage: errMsg,
            }),
          };
        }
      };

      try {
        // Dispatch the active campaign's Google Sheet request FIRST, then launch remaining sources in parallel
        const currentCampaign = activeCampaignRef.current;
        let d2Promise: Promise<{ reps: SalesRep[]; updatePeriod: string } | null>;
        let nebPromise: Promise<{
          reps: NebiolinaRep[];
          period: string;
          l1DateRange: string;
        } | null>;
        let generalPromise: Promise<void>;

        if (currentCampaign === 'nebiolina') {
          nebPromise = runNebiolinaSync();
          d2Promise = runD2Sync();
          generalPromise = runGeneralSync();
        } else if (currentCampaign === 'general') {
          generalPromise = runGeneralSync();
          d2Promise = runD2Sync();
          nebPromise = runNebiolinaSync();
        } else {
          d2Promise = runD2Sync();
          nebPromise = runNebiolinaSync();
          generalPromise = runGeneralSync();
        }

        const giftsD2Promise = runGiftsD2Sync();
        const giftsD1Promise = runGiftsD1Sync();

        // Start Firebase history loading completely non-blocking (never delays dashboard or Google Sheets)
        void loadFirebaseHistoryInBackground(requestId, signal, d2Promise, nebPromise);

        await Promise.allSettled([
          d2Promise,
          nebPromise,
          generalPromise,
          giftsD2Promise,
          giftsD1Promise,
        ]);
      } finally {
        if (requestId === syncRequestIdRef.current) {
          setIsSyncing(false);
        }
      }
    },
    [showToast, loadFirebaseHistoryInBackground]
  );

  const handleAdminSignIn = useCallback(async () => {
    try {
      const { firebaseAuth, firebaseApp } = await loadFirebaseBundle();
      const result = await firebaseAuth.signInWithPopup(firebaseApp.auth, firebaseApp.googleProvider);
      if (firebaseApp.isAdminUser(result.user)) {
        showToast('✅ Đã bật chế độ tự động lưu lịch sử (Firebase)!');
        handleSyncWithGoogleSheets(false);
      } else {
        await firebaseAuth.signOut(firebaseApp.auth);
        showToast('⚠️ Chỉ tài khoản quản trị (cuongtq.ds@gmail.com) mới có quyền lưu mốc lịch sử.');
      }
    } catch (err) {
      console.warn('Admin sign-in cancelled or failed:', err);
    }
  }, [showToast, handleSyncWithGoogleSheets]);

  const handleAdminSignOut = useCallback(async () => {
    try {
      const { firebaseAuth, firebaseApp } = await loadFirebaseBundle();
      await firebaseAuth.signOut(firebaseApp.auth);
      showToast('Đã đăng xuất chế độ quản trị lịch sử.');
    } catch (err) {
      console.warn('Admin sign-out failed:', err);
    }
  }, [showToast]);

  const handleLockBaseline = useCallback(
    async (campaignId: 'nebiolina' | 'general_d2') => {
      setIsLockingBaseline(true);
      try {
        const { firebaseApp, historyService } = await loadFirebaseBundle();
        if (!firebaseApp.isAdminUser(firebaseApp.auth.currentUser)) {
          showToast('⚠️ Vui lòng đăng nhập tài khoản quản trị để chốt mốc.');
          return;
        }
        if (campaignId === 'nebiolina') {
          const updated = await historyService.lockCurrentBaselineManually({
            campaignId: 'nebiolina',
            currentEntries: buildCompactEntriesFromNebiolinaReps(nebiolinaReps),
            currentPeriod: nebiolinaL1DateRange,
          });
          if (updated) {
            setNebBaselineDoc(updated);
            setSelectedNebSnapshotId('auto');
            const refreshed = await historyService.fetchCampaignSnapshots('nebiolina').catch(() => []);
            setNebSnapshots(refreshed);
            showToast('✅ Đã chốt mốc so sánh Nebiolina mới trên Firebase!');
          }
        } else {
          const updated = await historyService.lockCurrentBaselineManually({
            campaignId: 'general_d2',
            currentEntries: buildCompactEntriesFromSalesReps(salesRepsD2),
            currentPeriod: d2UpdatePeriod,
          });
          if (updated) {
            setD2BaselineDoc(updated);
            setSelectedD2SnapshotId('auto');
            const refreshed = await historyService.fetchCampaignSnapshots('general_d2').catch(() => []);
            setD2Snapshots(refreshed);
            showToast('✅ Đã chốt mốc so sánh Mở Mới Đợt 2 trên Firebase!');
          }
        }
      } catch (err) {
        console.error('Error locking baseline:', err);
        showToast('⚠️ Không thể chốt mốc lịch sử. Vui lòng thử lại.');
      } finally {
        setIsLockingBaseline(false);
      }
    },
    [nebiolinaReps, nebiolinaL1DateRange, salesRepsD2, d2UpdatePeriod, showToast]
  );

  // Compute effective comparison datasets (Selected Snapshot > Firestore Baseline)
  const {
    effectiveNebiolinaReps,
    effectiveNebBaselineLabel,
    effectiveNebBaselinePeriod,
  } = useMemo(() => {
    if (selectedNebSnapshotId !== 'auto') {
      const snap = nebSnapshots.find((s) => s.id === selectedNebSnapshotId);
      if (snap) {
        return {
          effectiveNebiolinaReps: applyCompactBaselineToNebiolinaReps(nebiolinaReps, snap.entries),
          effectiveNebBaselineLabel: `Mốc ${formatVietnamDateDisplay(snap.snapshotDate)}`,
          effectiveNebBaselinePeriod: snap.periodLabel,
        };
      }
    }
    if (nebBaselineDoc && nebBaselineDoc.baselineEntries.length > 0) {
      return {
        effectiveNebiolinaReps: applyCompactBaselineToNebiolinaReps(
          nebiolinaReps,
          nebBaselineDoc.baselineEntries
        ),
        effectiveNebBaselineLabel: `Chốt ${formatVietnamDateDisplay(nebBaselineDoc.baselineDate)}`,
        effectiveNebBaselinePeriod: nebBaselineDoc.baselinePeriod,
      };
    }
    return {
      effectiveNebiolinaReps: nebiolinaReps,
      effectiveNebBaselineLabel: 'Mốc chốt',
      effectiveNebBaselinePeriod: '',
    };
  }, [nebiolinaReps, nebBaselineDoc, nebSnapshots, selectedNebSnapshotId]);

  const {
    effectiveSalesRepsD2,
    effectiveD2BaselineLabel,
    effectiveD2BaselinePeriod,
  } = useMemo(() => {
    if (selectedD2SnapshotId !== 'auto') {
      const snap = d2Snapshots.find((s) => s.id === selectedD2SnapshotId);
      if (snap) {
        return {
          effectiveSalesRepsD2: applyCompactBaselineToSalesReps(salesRepsD2, snap.entries),
          effectiveD2BaselineLabel: `Mốc ${formatVietnamDateDisplay(snap.snapshotDate)}`,
          effectiveD2BaselinePeriod: snap.periodLabel,
        };
      }
    }
    if (d2BaselineDoc && d2BaselineDoc.baselineEntries.length > 0) {
      return {
        effectiveSalesRepsD2: applyCompactBaselineToSalesReps(
          salesRepsD2,
          d2BaselineDoc.baselineEntries
        ),
        effectiveD2BaselineLabel: `Chốt ${formatVietnamDateDisplay(d2BaselineDoc.baselineDate)}`,
        effectiveD2BaselinePeriod: d2BaselineDoc.baselinePeriod,
      };
    }
    return {
      effectiveSalesRepsD2: salesRepsD2,
      effectiveD2BaselineLabel: 'Mốc chốt',
      effectiveD2BaselinePeriod: '',
    };
  }, [salesRepsD2, d2BaselineDoc, d2Snapshots, selectedD2SnapshotId]);

  // Sync once on initial page load (StrictMode-safe: aborts on unmount, re-runs cleanly on remount)
  useEffect(() => {
    handleSyncWithGoogleSheets(false);
    return () => {
      syncAbortControllerRef.current?.abort();
    };
  }, [handleSyncWithGoogleSheets]);

  // Save privacy state
  const handleTogglePrivateMode = () => {
    setIsPrivateMode((prev) => {
      const next = !prev;
      safeSetStorage(PRIVACY_STORAGE_KEY, String(next));
      return next;
    });
  };

  const isD2 = activeCampaign === 'general_d2';
  const activeGeneralReps = isD2 ? effectiveSalesRepsD2 : salesReps;
  const activeGiftInventory = isD2 ? giftInventoryD2 : giftInventory;

  const selectableGeneralReps = useMemo(
    () => activeGeneralReps.filter((r) => !isUnassignedRep(r)),
    [activeGeneralReps]
  );

  const resolvedSelectedNebRep = selectedNebRepDetail
    ? effectiveNebiolinaReps.find((r) => r.id === selectedNebRepDetail.id) || selectedNebRepDetail
    : null;

  const handleOpenLookup = (rep?: SalesRep) => {
    if (rep && isUnassignedRep(rep)) return;
    const targetRep = rep || selectableGeneralReps[0] || null;
    if (!targetRep) return;
    setLookupRep(targetRep);
    setIsLookupOpen(true);
  };

  const handleOpenGiftModal = (rep?: SalesRep | string) => {
    if (typeof rep === 'object' && rep?.id) {
      setGiftSelectedRepId(rep.id);
    } else if (typeof rep === 'string' && rep) {
      setGiftSelectedRepId(rep);
    } else {
      setGiftSelectedRepId(selectableGeneralReps[0]?.id || activeGeneralReps[0]?.id || '');
    }
    setIsGiftModalOpen(true);
  };

  const handleOpenCompare = (repA?: SalesRep | string, repB?: SalesRep | string) => {
    const sorted = [...selectableGeneralReps].sort((a, b) => a.currentRank - b.currentRank);
    const requestedA =
      typeof repA === 'object' && repA && !isUnassignedRep(repA)
        ? repA.id
        : typeof repA === 'string' && sorted.some((r) => r.id === repA)
        ? repA
        : sorted[0]?.id || '';
    const requestedB =
      typeof repB === 'object' && repB && !isUnassignedRep(repB)
        ? repB.id
        : typeof repB === 'string' && sorted.some((r) => r.id === repB)
        ? repB
        : sorted.find((r) => r.id !== requestedA)?.id || sorted[1]?.id || '';

    setCompareRepAId(requestedA);
    setCompareRepBId(requestedB);
    setIsCompareOpen(true);
  };

  const handleOpenNebRepDetail = (rep: NebiolinaRep) => {
    setSelectedNebRepDetail(rep);
    setIsNebDetailModalOpen(true);
  };

  const handleOpenShareGeneralRep = (rep: SalesRep) => {
    setShareCardTarget({
      kind: 'general',
      rep,
      isD2,
      periodLabel: isD2 ? d2UpdatePeriod : updatePeriod,
      isPrivateMode,
    });
  };

  const handleOpenShareNebRep = (rep: NebiolinaRep) => {
    setShareCardTarget({
      kind: 'nebiolina',
      rep,
      periodLabel: nebiolinaL1DateRange || nebiolinaPeriod,
      isPrivateMode,
    });
  };

  const handleOpenTopShare = (initialRegion = 'ALL', honoreesMode = false) => {
    setTopShareModal({ isOpen: true, initialRegion, honoreesMode });
  };

  const handlePrevNebRep = () => {
    if (!selectedNebRepDetail || effectiveNebiolinaReps.length === 0) return;
    const currentIndex = effectiveNebiolinaReps.findIndex((r) => r.id === selectedNebRepDetail.id);
    if (currentIndex > 0) {
      setSelectedNebRepDetail(effectiveNebiolinaReps[currentIndex - 1]);
    } else {
      setSelectedNebRepDetail(effectiveNebiolinaReps[effectiveNebiolinaReps.length - 1]);
    }
  };

  const handleNextNebRep = () => {
    if (!selectedNebRepDetail || effectiveNebiolinaReps.length === 0) return;
    const currentIndex = effectiveNebiolinaReps.findIndex((r) => r.id === selectedNebRepDetail.id);
    if (currentIndex < effectiveNebiolinaReps.length - 1) {
      setSelectedNebRepDetail(effectiveNebiolinaReps[currentIndex + 1]);
    } else {
      setSelectedNebRepDetail(effectiveNebiolinaReps[0]);
    }
  };

  const handleResetNebiolinaData = () => {
    safeRemoveStorage(NEBIOLINA_STORAGE_KEY);
    setNebiolinaReps(INITIAL_NEBIOLINA_DATA);
    handleSyncWithGoogleSheets(true);
    showToast('✅ Đã đồng bộ lại dữ liệu gốc thi đua Nebiolina từ Google Sheet');
  };

  const handleResetData = () => {
    if (activeCampaign === 'nebiolina') {
      if (window.confirm('Bạn có chắc muốn khôi phục lại toàn bộ dữ liệu ban đầu của chương trình thi đua mở mới Nebiolina?')) {
        handleResetNebiolinaData();
      }
    } else {
      if (window.confirm('Bạn có chắc chắn muốn khôi phục lại toàn bộ dữ liệu gốc của HMB Miền Nam từ Google Sheets không?')) {
        setSalesReps(INITIAL_SALES_DATA);
        setGiftInventory(INITIAL_GIFT_INVENTORY);
        setGiftInventoryD2(INITIAL_GIFT_INVENTORY_D2);
        handleSyncWithGoogleSheets(true);
      }
    }
  };

  const handleExportCSV = () => {
    const triggerCsvDownload = (csvContent: string, filename: string) => {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    if (activeCampaign === 'nebiolina') {
      const headers = [
        'THỨ HẠNG',
        'NHÂN VIÊN BÁN HÀNG',
        'ĐỊA BÀN',
        'KHU VỰC',
        'KHÁCH MUA HÀNG',
        'TỔNG DOANH SỐ NEBIOLINA',
        'ĐIỂM BÁN MỞ MỚI',
        'TỈ LỆ MỞ MỚI (%)',
        'ĐIỂM MỞ MỚI (60%)',
        'DOANH SỐ MỞ MỚI (VNĐ)',
        'TỈ LỆ DOANH SỐ (%)',
        'ĐIỂM DOANH SỐ (40%)',
        'TỔNG ĐIỂM THI ĐUA',
        'ĐIỀU KIỆN CHƯƠNG TRÌNH',
        'GHI CHÚ',
      ];

      const rows = nebiolinaReps.map((r) => [
        r.currentRank,
        r.name,
        r.territory,
        r.region,
        r.totalCustomers ?? '',
        isPrivateMode ? '***' : (r.totalSales ?? ''),
        r.openNewCount,
        `${(r.openNewRatio * 100).toFixed(1)}%`,
        r.openNewScore.toFixed(4),
        isPrivateMode ? '***' : r.newRevenue,
        `${(r.revenueRatio * 100).toFixed(1)}%`,
        r.revenueScore.toFixed(4),
        r.totalScore.toFixed(4),
        r.isQualified
          ? 'Đạt đủ 2 điều kiện'
          : `Chưa đạt (${formatUnmetConditions(r.unmetConditions, isPrivateMode).join('; ')})`,
        r.note || '',
      ]);

      const csvContent = buildSafeCsvContent(headers, rows);
      triggerCsvDownload(
        csvContent,
        `Thi_Dua_Mo_Moi_Nebiolina_${new Date().toISOString().slice(0, 10)}.csv`
      );
      return;
    }

    const headers = isD2
      ? [
          'THỨ HẠNG',
          'NHÂN VIÊN BÁN HÀNG',
          'ĐỊA BÀN',
          'KHU VỰC',
          'TARGET TỔNG',
          'TARGET THÁNG 11',
          'TARGET THÁNG 12',
          'KH MỞ MỚI',
          'KH TÁI PHỦ',
          'SKU MỞ MỚI',
          'SKU TÁI PHỦ',
          'DS MỞ MỚI',
          'DS TÁI PHỦ',
          'ĐIỂM DOANH SỐ (TC1)',
          'ĐIỂM ĐỘ PHỦ (TC2)',
          'ĐIỂM SKU (TC3)',
          'TỔNG ĐIỂM',
        ]
      : [
          'THỨ HẠNG',
          'NHÂN VIÊN BÁN HÀNG',
          'ĐỊA BÀN',
          'KHU VỰC',
          'TARGET TỔNG',
          'TARGET THÁNG 8',
          'THỰC HIỆN MỞ MỚI',
          'THỰC HIỆN TÁI PHỦ',
          'THỰC HIỆN 1 SKU',
          'THỰC HIỆN 2-4 SKU',
          'THỰC HIỆN >4 SKU',
          'DOANH SỐ THỰC HIỆN',
          'ĐIỂM TC1 (60%)',
          'ĐIỂM TC2 (30%)',
          'ĐIỂM TC3 (10%)',
          'ĐIỂM THI ĐUA',
        ];

    const rows = activeGeneralReps.map((r) =>
      isD2
        ? [
            r.currentRank,
            r.name,
            r.territory,
            r.region,
            r.targetTotal,
            r.targetT11 ?? r.targetT8,
            r.targetT12 ?? r.targetT9,
            r.openNew,
            r.reCover,
            r.skuOpenNew ?? 0,
            r.skuReCover ?? 0,
            isPrivateMode ? '***' : (r.revenueOpenNew ?? 0),
            isPrivateMode ? '***' : (r.revenueReCover ?? 0),
            r.scoreTC1.toFixed(4),
            r.scoreTC2.toFixed(4),
            r.scoreTC3.toFixed(4),
            r.totalScore.toFixed(4),
          ]
        : [
            r.currentRank,
            r.name,
            r.territory,
            r.region,
            r.targetTotal,
            r.targetT8,
            r.openNew,
            r.reCover,
            r.sku1,
            r.sku2_4,
            r.skuGt4,
            isPrivateMode ? '***' : r.revenue,
            r.scoreTC1.toFixed(4),
            r.scoreTC2.toFixed(4),
            r.scoreTC3.toFixed(4),
            r.totalScore.toFixed(4),
          ]
    );

    const csvContent = buildSafeCsvContent(headers, rows);
    triggerCsvDownload(
      csvContent,
      `${isD2 ? 'HMB_Mo_Moi_Dot_2' : 'HMB_Tien_Do_Thi_Dua'}_${new Date().toISOString().slice(0, 10)}.csv`
    );
  };

  const isNebiolina = activeCampaign === 'nebiolina';
  const activeCampaignLoadStatus = campaignLoadState[activeCampaign];
  const isActiveCampaignLoading = activeCampaignLoadStatus === 'loading';
  const isActiveCampaignError = activeCampaignLoadStatus === 'error';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-red-100 selection:text-red-900">
      {/* Top Header Bar */}
      <Header
        activeCampaign={activeCampaign}
        onOpenRules={() => isNebiolina ? setIsNebiolinaRulesOpen(true) : setIsRulesOpen(true)}
        onOpenGiftModal={() => handleOpenGiftModal()}
        onExportCSV={handleExportCSV}
        onSync={() => handleSyncWithGoogleSheets(true)}
        isSyncing={isSyncing}
        updatePeriod={
          isNebiolina
            ? nebiolinaL1DateRange
            : isD2
            ? d2UpdatePeriod
            : updatePeriod
        }
      />

      {/* Campaign Switcher Navigation */}
      <CampaignSwitcher
        activeCampaign={activeCampaign}
        onChangeCampaign={handleChangeCampaign}
        nebiolinaQualifiedCount={nebiolinaReps.filter((r) => r.isQualified).length}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-8">
        <AnimatePresence mode="wait">
          {isActiveCampaignLoading ? (
            /* SKELETON LOADING VIEW WHILE FETCHING ACTIVE CAMPAIGN GOOGLE SHEET */
            <SkeletonLoading
              key={`skeleton-loading-${activeCampaign}`}
              campaign={activeCampaign}
              message={
                isNebiolina
                  ? 'Đang đồng bộ dữ liệu thi đua Nebiolina mới nhất từ Google Sheets...'
                  : isD2
                  ? `Đang đồng bộ dữ liệu Mở Mới Đợt 2 (${CAMPAIGN_CONFIG.general_d2.officialShortRange}) từ Google Sheets...`
                  : 'Đang đồng bộ dữ liệu thi đua HMB T8–T10 từ Google Sheets...'
              }
            />
          ) : isActiveCampaignError ? (
            <motion.div
              key={`load-error-${activeCampaign}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 text-center max-w-lg mx-auto my-6 sm:my-10 space-y-3"
              role="alert"
            >
              <p className="text-base font-extrabold text-slate-900">
                Chưa thể tải dữ liệu từ Google Sheets
              </p>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Kết nối tạm thời bị gián đoạn và chưa có bản lưu gần nhất cho chiến dịch này. Vui lòng thử tải lại.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => handleSyncWithGoogleSheets(true)}
                  disabled={isSyncing}
                  className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer"
                >
                  {isSyncing ? 'Đang tải lại...' : 'Thử tải lại'}
                </button>
              </div>
            </motion.div>
          ) : isNebiolina ? (
            /* NEBIOLINA CAMPAIGN VIEW */
            <motion.div
              key="nebiolina-campaign"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4 sm:space-y-8"
            >
              {/* Rule Banner & Team Trade Highlights */}
              <NebiolinaRulesBanner
                onOpenRulesModal={() => setIsNebiolinaRulesOpen(true)}
                qualifiedCount={nebiolinaReps.filter((r) => r.isQualified).length}
                totalParticipants={nebiolinaReps.length}
                period={nebiolinaPeriod}
                l1DateRange={nebiolinaL1DateRange}
              />

              {/* Nebiolina KPI Stats */}
              <NebiolinaStats
                reps={nebiolinaReps}
                isPrivateMode={isPrivateMode}
              />

              {/* Nebiolina Top Performers Podium (Top 4 Leaders) */}
              <NebiolinaPodium
                reps={effectiveNebiolinaReps}
                isPrivateMode={isPrivateMode}
                onSelectRep={(rep) => handleOpenNebRepDetail(rep)}
                onShareTop={() => handleOpenTopShare('ALL', true)}
              />

              {/* Nebiolina Full Leaderboard Table */}
              <NebiolinaLeaderboard
                reps={effectiveNebiolinaReps}
                isPrivateMode={isPrivateMode}
                selectedRepId={selectedNebRepDetail?.id ?? null}
                baselineLabel={effectiveNebBaselineLabel}
                onlyMovers={onlyMoversNeb}
                onClearOnlyMovers={() => setOnlyMoversNeb(false)}
                onSelectRep={(rep) => handleOpenNebRepDetail(rep)}
                onShareRep={handleOpenShareNebRep}
                onShareTop={(region) => handleOpenTopShare(region || 'ALL', !region || region === 'ALL')}
                onOpenRules={() => setIsNebiolinaRulesOpen(true)}
                onExportCSV={handleExportCSV}
              />
            </motion.div>
          ) : isD2 ? (
            /* PHASE 2 (01/11 - 31/12) CAMPAIGN VIEW */
            <motion.div
              key="general-d2-campaign"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4 sm:space-y-8"
            >
              {/* Official Program Banner for Top Mở Mới Miền Nam - Đợt 2 */}
              <D2RulesBanner
                onOpenRulesModal={() => setIsRulesOpen(true)}
                qualifiedCount={
                  effectiveSalesRepsD2.filter(
                    (r) => r.targetTotal > 0 && r.openNew >= r.targetTotal
                  ).length
                }
                totalParticipants={effectiveSalesRepsD2.length}
                updatePeriod={d2UpdatePeriod}
              />

              {/* Key Metrics Stats Grid */}
              <StatsOverview
                salesReps={effectiveSalesRepsD2}
                isPrivateMode={isPrivateMode}
                periodBadge={CAMPAIGN_CONFIG.general_d2.officialMonthBadge}
                isD2={true}
              />

              {/* Top 3 TDV Đang Dẫn Đầu + 2 Giải Khuyến Khích */}
              <D2Podium
                salesReps={effectiveSalesRepsD2}
                isPrivateMode={isPrivateMode}
                onSelectRep={(rep) => handleOpenLookup(rep)}
                onCompareTop={(repA, repB) => handleOpenCompare(repA, repB)}
                onShareTop={() => handleOpenTopShare('ALL')}
              />

              {/* Visual Analytics Charts - Lazy-loaded ONLY on Desktop (>= md) */}
              {isDesktop && (
                <Suspense fallback={<SectionLoadingFallback label="Đang tải biểu đồ phân tích Đợt 2..." />}>
                  <VisualCharts
                    key="visual-charts-d2"
                    salesReps={effectiveSalesRepsD2}
                    isPrivateMode={isPrivateMode}
                    isD2={true}
                    onOpenCompareModal={(idA, idB) => handleOpenCompare(idA, idB)}
                  />
                </Suspense>
              )}

              {/* Interactive Full Leaderboard Table */}
              <LeaderboardTable
                salesReps={effectiveSalesRepsD2}
                isPrivateMode={isPrivateMode}
                isD2={true}
                selectedRepId={lookupRep?.id ?? null}
                baselineLabel={effectiveD2BaselineLabel}
                onlyMovers={onlyMoversD2}
                onClearOnlyMovers={() => setOnlyMoversD2(false)}
                onViewRep={(rep) => handleOpenLookup(rep)}
                onCheckGifts={(rep) => handleOpenGiftModal(rep)}
                onOpenRules={() => setIsRulesOpen(true)}
                onCompareRep={(rep) => handleOpenCompare(rep)}
                onShareRep={handleOpenShareGeneralRep}
                onShareTop={(region) => handleOpenTopShare(region || 'ALL')}
              />
            </motion.div>
          ) : (
            /* GENERAL HMB COMPETITION VIEW (T8-T10) */
            <motion.div
              key="general-campaign"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4 sm:space-y-8"
            >
              {/* Key Metrics Stats Grid */}
              <StatsOverview
                salesReps={salesReps}
                isPrivateMode={isPrivateMode}
                periodBadge={CAMPAIGN_CONFIG.general.officialMonthBadge}
              />

              {/* Top 5 Vinh Danh Card (Lazy-loaded with confetti) */}
              <Suspense fallback={<SectionLoadingFallback label="Đang tải bảng vinh danh Top 5..." />}>
                <Podium
                  salesReps={salesReps}
                  isPrivateMode={isPrivateMode}
                  onSelectRep={(rep) => handleOpenLookup(rep)}
                  onCompareTop={(repA, repB) => handleOpenCompare(repA, repB)}
                  onShareTop={() => handleOpenTopShare('ALL')}
                />
              </Suspense>

              {/* Visual Analytics Charts - Lazy-loaded ONLY on Desktop (>= md) */}
              {isDesktop && (
                <Suspense fallback={<SectionLoadingFallback label="Đang tải biểu đồ phân tích..." />}>
                  <VisualCharts
                    key="visual-charts-d1"
                    salesReps={salesReps}
                    isPrivateMode={isPrivateMode}
                    onOpenCompareModal={(idA, idB) => handleOpenCompare(idA, idB)}
                  />
                </Suspense>
              )}

              {/* Interactive Full Leaderboard Table */}
              <LeaderboardTable
                salesReps={salesReps}
                isPrivateMode={isPrivateMode}
                selectedRepId={lookupRep?.id ?? null}
                onViewRep={(rep) => handleOpenLookup(rep)}
                onCheckGifts={(rep) => handleOpenGiftModal(rep)}
                onOpenRules={() => setIsRulesOpen(true)}
                onCompareRep={(rep) => handleOpenCompare(rep)}
                onShareRep={handleOpenShareGeneralRep}
                onShareTop={(region) => handleOpenTopShare(region || 'ALL')}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 pt-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:py-5 mt-6 sm:mt-8 text-xs text-slate-600">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <Logo size="sm" variant="imageOnly" />
            <span className="font-bold text-slate-900">HMB Miền Nam</span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span>Chỉ lưu hành nội bộ</span>
          </div>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 text-xs text-slate-600">
            <button
              id="btn-toggle-private"
              type="button"
              onClick={handleTogglePrivateMode}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold border transition-colors cursor-pointer active:scale-95 ${
                isPrivateMode
                  ? 'bg-amber-100 text-amber-950 border-amber-300'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-300'
              }`}
              title={
                isPrivateMode
                  ? 'Bảo mật: Đang ẩn doanh số (Bấm để hiển thị)'
                  : 'Bảo mật: Đang hiện đầy đủ (Bấm để ẩn doanh số)'
              }
              aria-label="Bật/Tắt chế độ ẩn doanh số"
            >
              {isPrivateMode ? (
                <>
                  <EyeOff className="w-3.5 h-3.5 text-amber-800 shrink-0" />
                  <span>Đang ẩn doanh số</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                  <span>Bảo mật (Ẩn doanh số)</span>
                </>
              )}
            </button>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="font-semibold text-slate-700">
              Thực hiện:{' '}
              <button
                type="button"
                onClick={() => setIsHistoryPanelOpen((prev) => !prev)}
                className="font-bold text-slate-900 hover:underline underline-offset-2 transition-colors cursor-pointer"
                title="Mở bảng theo dõi biến động & quản trị mốc lịch sử"
              >
                Trịnh Quang Cường
              </button>
            </span>
          </div>
        </div>
      </footer>

      {/* Lazy-Loaded Modals & Secondary Panels (mounted & downloaded ONLY when opened) */}
      <Suspense fallback={<ModalLoadingFallback />}>
        {isGiftModalOpen && (
          <GiftListModal
            isOpen={isGiftModalOpen}
            onClose={() => setIsGiftModalOpen(false)}
            salesReps={activeGeneralReps}
            initialSelectedRepId={giftSelectedRepId}
            isPrivateMode={isPrivateMode}
            giftInventory={activeGiftInventory}
            lastSyncTime={lastSyncTime}
            campaignLabel={
              isD2
                ? CAMPAIGN_CONFIG.general_d2.giftModalLabel
                : CAMPAIGN_CONFIG.general.giftModalLabel
            }
          />
        )}

        {isLookupOpen && (
          <PersonalLookupModal
            salesReps={activeGeneralReps}
            initialRep={lookupRep}
            isPrivateMode={isPrivateMode}
            isOpen={isLookupOpen}
            isD2={isD2}
            baselineLabel={isD2 ? effectiveD2BaselineLabel : undefined}
            onClose={() => setIsLookupOpen(false)}
            onSelectRep={(rep) => setLookupRep(rep)}
            onCheckGifts={(rep) => {
              setIsLookupOpen(false);
              handleOpenGiftModal(rep);
            }}
            onCompareRep={(rep) => {
              setIsLookupOpen(false);
              handleOpenCompare(rep);
            }}
            onShareRep={(rep) => handleOpenShareGeneralRep(rep)}
          />
        )}

        {isCompareOpen && (
          <CompareModal
            salesReps={activeGeneralReps}
            initialRepAId={compareRepAId}
            initialRepBId={compareRepBId}
            isOpen={isCompareOpen}
            onClose={() => setIsCompareOpen(false)}
            isPrivateMode={isPrivateMode}
            isD2={isD2}
          />
        )}

        {isRulesOpen && (
          <ScoringRulesModal
            isOpen={isRulesOpen}
            onClose={() => setIsRulesOpen(false)}
            isD2={isD2}
          />
        )}

        {isNebiolinaRulesOpen && (
          <NebiolinaRulesModal
            isOpen={isNebiolinaRulesOpen}
            onClose={() => setIsNebiolinaRulesOpen(false)}
          />
        )}

        {isNebDetailModalOpen && (
          <NebiolinaRepDetailModal
            rep={resolvedSelectedNebRep}
            isOpen={isNebDetailModalOpen}
            baselineLabel={effectiveNebBaselineLabel}
            onClose={() => setIsNebDetailModalOpen(false)}
            onPrevRep={handlePrevNebRep}
            onNextRep={handleNextNebRep}
            onShareRep={(rep) => handleOpenShareNebRep(rep)}
            isPrivateMode={isPrivateMode}
          />
        )}

        {isHistoryPanelOpen && (
          <RankingHistoryPanel
            isOpen={isHistoryPanelOpen}
            onClose={() => setIsHistoryPanelOpen(false)}
            activeCampaign={activeCampaign}
            onSwitchCampaign={handleChangeCampaign}
            nebiolinaReps={effectiveNebiolinaReps}
            nebBaselineLabel={effectiveNebBaselineLabel}
            nebBaselinePeriod={effectiveNebBaselinePeriod}
            nebSnapshots={nebSnapshots}
            selectedNebSnapshotId={selectedNebSnapshotId}
            onSelectNebSnapshot={setSelectedNebSnapshotId}
            onlyMoversNeb={onlyMoversNeb}
            onToggleOnlyMoversNeb={() => setOnlyMoversNeb((prev) => !prev)}
            salesRepsD2={effectiveSalesRepsD2}
            d2BaselineLabel={effectiveD2BaselineLabel}
            d2BaselinePeriod={effectiveD2BaselinePeriod}
            d2Snapshots={d2Snapshots}
            selectedD2SnapshotId={selectedD2SnapshotId}
            onSelectD2Snapshot={setSelectedD2SnapshotId}
            onlyMoversD2={onlyMoversD2}
            onToggleOnlyMoversD2={() => setOnlyMoversD2((prev) => !prev)}
            isAdmin={isAdmin}
            isLockingBaseline={isLockingBaseline}
            onAdminSignIn={handleAdminSignIn}
            onAdminSignOut={handleAdminSignOut}
            onLockBaseline={handleLockBaseline}
          />
        )}

        {shareCardTarget && (
          <AchievementShareModal
            target={shareCardTarget}
            isOpen={Boolean(shareCardTarget)}
            onClose={() => setShareCardTarget(null)}
            onNotify={showToast}
          />
        )}

        {topShareModal.isOpen && (
          <TopShareModal
            isOpen={topShareModal.isOpen}
            campaign={activeCampaign}
            initialRegion={topShareModal.initialRegion}
            initialHonoreesMode={Boolean(topShareModal.honoreesMode)}
            periodLabel={
              isNebiolina
                ? nebiolinaL1DateRange || nebiolinaPeriod
                : isD2
                ? d2UpdatePeriod
                : updatePeriod
            }
            isPrivateMode={isPrivateMode}
            salesReps={activeGeneralReps}
            nebiolinaReps={effectiveNebiolinaReps}
            onClose={() => setTopShareModal({ isOpen: false, initialRegion: 'ALL' })}
            onNotify={showToast}
          />
        )}
      </Suspense>

      {/* Mobile Bottom Sheet Switcher */}
      <MobileCampaignBottomBar
        activeCampaign={activeCampaign}
        onChangeCampaign={handleChangeCampaign}
      />

      {/* Floating Sync Notification Toast */}
      {syncToastMessage && (
        <div
          className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-5 right-3 left-3 sm:left-auto sm:right-5 z-50 bg-slate-900/95 backdrop-blur-sm text-white px-4 py-2.5 sm:py-3 rounded-xl shadow-2xl border border-slate-700/60 flex items-center justify-between gap-3 text-xs font-semibold animate-in fade-in slide-in-from-bottom-3 duration-300"
          role="status"
          aria-live="polite"
        >
          <span className="break-words">{syncToastMessage}</span>
          <button
            type="button"
            onClick={dismissToast}
            className="text-slate-200 hover:text-white transition-colors cursor-pointer text-sm min-w-[36px] min-h-[36px] flex items-center justify-center shrink-0"
            aria-label="Đóng thông báo"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
