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

const safeGetStorage = (key: string): string | null => {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
};

const safeSetStorage = (key: string, value: string): void => {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(key, value);
    }
  } catch (err) {
    console.warn(`Unable to write localStorage key "${key}":`, err);
  }
};

const safeRemoveStorage = (key: string): void => {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(key);
    }
  } catch (err) {
    console.warn(`Unable to remove localStorage key "${key}":`, err);
  }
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
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load local storage data', e);
    }
    return INITIAL_SALES_DATA;
  });

  const [salesRepsD2, setSalesRepsD2] = useState<SalesRep[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_D2_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load local storage D2 data', e);
    }
    return getInitialD2Fallback();
  });

  const [nebiolinaReps, setNebiolinaReps] = useState<NebiolinaRep[]>(() => {
    try {
      const saved = localStorage.getItem(NEBIOLINA_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load local storage nebiolina data', e);
    }
    return INITIAL_NEBIOLINA_DATA;
  });

  const [giftInventory, setGiftInventory] = useState<GiftInventoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(INVENTORY_STORAGE_KEY);
      if (saved) {
        const parsed: GiftInventoryItem[] = JSON.parse(saved);
        // Merge with INITIAL_GIFT_INVENTORY to ensure latest Drive URLs and image links are present
        return parsed.map((item) => {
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
    } catch (e) {
      console.error('Failed to load gift inventory from local storage', e);
    }
    return INITIAL_GIFT_INVENTORY;
  });

  const [giftInventoryD2, setGiftInventoryD2] = useState<GiftInventoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(INVENTORY_D2_STORAGE_KEY);
      if (saved) {
        const parsed: GiftInventoryItem[] = JSON.parse(saved);
        return parsed.map((item) => {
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
    } catch (e) {
      console.error('Failed to load D2 gift inventory from local storage', e);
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
    return safeGetStorage('hmb_update_period') || 'Từ ngày: 01-01-2026 đến ngày 19-08-2026';
  });

  const [d2UpdatePeriod, setD2UpdatePeriod] = useState<string>(() => {
    return safeGetStorage('hmb_d2_update_period') || CAMPAIGN_CONFIG.general_d2.officialDefaultPeriodText;
  });

  const [nebiolinaPeriod, setNebiolinaPeriod] = useState<string>(() => {
    return safeGetStorage('hmb_nebiolina_period') || 'Chương trình thi đua mở mới Nebiolina (T10-T11/2026)';
  });

  const [nebiolinaL1DateRange, setNebiolinaL1DateRange] = useState<string>(() => {
    return safeGetStorage('hmb_nebiolina_l1') || 'Từ ngày: 01-10-2026 đến ngày 26-10-2026';
  });

  const isDesktop = useIsDesktop();
  const [shareCardTarget, setShareCardTarget] = useState<ShareCardTarget | null>(null);
  const [topShareModal, setTopShareModal] = useState<{
    isOpen: boolean;
    initialRegion: string;
    honoreesMode?: boolean;
  }>({ isOpen: false, initialRegion: 'ALL', honoreesMode: false });

  // Stale-While-Revalidate: render immediately (0s wait) if localStorage already has cached data
  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(() => {
    const initial = getInitialCampaign();
    return !hasCachedDataForCampaign(initial);
  });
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
  const hasRunInitialSyncRef = useRef<boolean>(false);
  const d2UpdatePeriodRef = useRef<string>(d2UpdatePeriod);
  const nebiolinaL1DateRangeRef = useRef<string>(nebiolinaL1DateRange);

  useEffect(() => {
    d2UpdatePeriodRef.current = d2UpdatePeriod;
  }, [d2UpdatePeriod]);

  useEffect(() => {
    nebiolinaL1DateRangeRef.current = nebiolinaL1DateRange;
  }, [nebiolinaL1DateRange]);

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

  // Show temporary toast message
  const showToast = useCallback((msg: string) => {
    setSyncToastMessage(msg);
    setTimeout(() => {
      setSyncToastMessage((curr) => (curr === msg ? null : curr));
    }, 3500);
  }, []);

  // Sync with Google Sheets (Stale-While-Revalidate: background refresh without blocking UI)
  const handleSyncWithGoogleSheets = useCallback(async (isManualTrigger = false) => {
    setIsSyncing(true);
    try {
      const [
        liveGifts,
        liveThiDua,
        liveNebiolina,
        liveThiDuaD2,
        liveGiftsD2,
      ] = await Promise.all([
        fetchLiveGiftInventory().catch((err) => {
          console.warn('Could not sync gifts:', err);
          return null;
        }),
        fetchLiveThiDuaData().catch((err) => {
          console.warn('Could not sync thi dua:', err);
          return null;
        }),
        fetchLiveNebiolinaData().catch((err) => {
          console.warn('Could not sync nebiolina:', err);
          return null;
        }),
        fetchLiveThiDuaD2Data().catch((err) => {
          console.warn('Could not sync thi dua D2:', err);
          return null;
        }),
        fetchLiveGiftInventoryD2().catch((err) => {
          console.warn('Could not sync gifts D2:', err);
          return null;
        }),
      ]);

      let hasNewData = false;
      let autoSavedHistoryCount = 0;

      if (liveGifts && liveGifts.length > 0) {
        const serialized = JSON.stringify(liveGifts);
        if (serialized !== dataSignatureRef.current.gifts) {
          dataSignatureRef.current.gifts = serialized;
        }
        setGiftInventory(liveGifts);
        safeSetStorage(INVENTORY_STORAGE_KEY, serialized);
        hasNewData = true;
      }

      if (liveGiftsD2 && liveGiftsD2.length > 0) {
        const serialized = JSON.stringify(liveGiftsD2);
        if (serialized !== dataSignatureRef.current.giftsD2) {
          dataSignatureRef.current.giftsD2 = serialized;
        }
        setGiftInventoryD2(liveGiftsD2);
        safeSetStorage(INVENTORY_D2_STORAGE_KEY, serialized);
        hasNewData = true;
      }

      if (liveThiDua && liveThiDua.reps.length > 0) {
        const serialized = JSON.stringify(liveThiDua.reps);
        if (serialized !== dataSignatureRef.current.thiDua) {
          dataSignatureRef.current.thiDua = serialized;
        }
        setSalesReps(liveThiDua.reps);
        safeSetStorage(LOCAL_STORAGE_KEY, serialized);
        if (liveThiDua.updatePeriod) {
          setUpdatePeriod(liveThiDua.updatePeriod);
          safeSetStorage('hmb_update_period', liveThiDua.updatePeriod);
        }
        hasNewData = true;
      }

      if (liveThiDuaD2 && liveThiDuaD2.reps.length > 0) {
        const serialized = JSON.stringify(liveThiDuaD2.reps);
        if (serialized !== dataSignatureRef.current.thiDuaD2) {
          dataSignatureRef.current.thiDuaD2 = serialized;
        }
        setSalesRepsD2(liveThiDuaD2.reps);
        safeSetStorage(LOCAL_STORAGE_D2_KEY, serialized);
        if (liveThiDuaD2.updatePeriod) {
          setD2UpdatePeriod(liveThiDuaD2.updatePeriod);
          safeSetStorage('hmb_d2_update_period', liveThiDuaD2.updatePeriod);
        }
        hasNewData = true;
      }

      if (liveNebiolina && liveNebiolina.reps.length > 0) {
        const serialized = JSON.stringify(liveNebiolina.reps);
        if (serialized !== dataSignatureRef.current.nebiolina) {
          dataSignatureRef.current.nebiolina = serialized;
        }
        setNebiolinaReps(liveNebiolina.reps);
        safeSetStorage(NEBIOLINA_STORAGE_KEY, serialized);
        if (liveNebiolina.period) {
          setNebiolinaPeriod(liveNebiolina.period);
          safeSetStorage('hmb_nebiolina_period', liveNebiolina.period);
        }
        if (liveNebiolina.l1DateRange) {
          setNebiolinaL1DateRange(liveNebiolina.l1DateRange);
          safeSetStorage('hmb_nebiolina_l1', liveNebiolina.l1DateRange);
        }
        hasNewData = true;
      }

      // Lazy-load Firestore baselines/snapshots & optional Admin auto-sync without blocking main sheet rendering
      try {
        const { firebaseApp, historyService } = await loadFirebaseBundle();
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

        if (fbNebBaseline) setNebBaselineDoc(fbNebBaseline);
        if (fbD2Baseline) setD2BaselineDoc(fbD2Baseline);
        if (fbNebSnapshots) setNebSnapshots(fbNebSnapshots);
        if (fbD2Snapshots) setD2Snapshots(fbD2Snapshots);

        if (firebaseApp.isAdminUser(firebaseApp.auth.currentUser)) {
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
                const refreshed = await historyService.fetchCampaignSnapshots('general_d2').catch(() => []);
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
                const refreshed = await historyService.fetchCampaignSnapshots('nebiolina').catch(() => []);
                if (refreshed.length > 0) setNebSnapshots(refreshed);
              }
            } catch (err) {
              console.warn('Could not auto-sync Nebiolina history to Firestore:', err);
            }
          }
        }
      } catch (fbErr) {
        console.warn('Could not load lazy Firebase history module:', fbErr);
      }

      if (hasNewData) {
        const now = new Date();
        setLastSyncTime(now);
        safeSetStorage(LAST_SYNC_TIME_KEY, now.toISOString());
      }

      if (autoSavedHistoryCount > 0) {
        hasShownInitialSwrToastRef.current = true;
        showToast('✅ Đã tự động lưu mốc lịch sử mới lên Firebase!');
      } else if (isManualTrigger) {
        hasShownInitialSwrToastRef.current = true;
        showToast(
          hasNewData
            ? '✅ Đã cập nhật số liệu mới nhất'
            : '⚠️ Không thể kết nối Google Sheets. Đang hiển thị dữ liệu đã lưu trên máy.'
        );
      } else if (hasNewData && !hasShownInitialSwrToastRef.current) {
        hasShownInitialSwrToastRef.current = true;
        showToast('✅ Đã cập nhật số liệu mới nhất');
      }
    } catch (error) {
      console.error('Error syncing Google Sheets:', error);
      if (isManualTrigger) {
        showToast('⚠️ Không thể kết nối Google Sheets. Đang sử dụng dữ liệu offline.');
      }
    } finally {
      setIsSyncing(false);
      setIsInitialLoading(false);
    }
  }, [showToast]);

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

  // Sync once on initial page load (lightweight SWR: no background polling loop)
  useEffect(() => {
    if (hasRunInitialSyncRef.current) return;
    hasRunInitialSyncRef.current = true;
    handleSyncWithGoogleSheets(false);
  }, [handleSyncWithGoogleSheets]);

  // Save salesReps to local storage
  useEffect(() => {
    safeSetStorage(LOCAL_STORAGE_KEY, JSON.stringify(salesReps));
  }, [salesReps]);

  // Save salesRepsD2 to local storage
  useEffect(() => {
    safeSetStorage(LOCAL_STORAGE_D2_KEY, JSON.stringify(salesRepsD2));
  }, [salesRepsD2]);

  // Save nebiolinaReps to local storage
  useEffect(() => {
    safeSetStorage(NEBIOLINA_STORAGE_KEY, JSON.stringify(nebiolinaReps));
  }, [nebiolinaReps]);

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

  const resolvedSelectedNebRep = selectedNebRepDetail
    ? effectiveNebiolinaReps.find((r) => r.id === selectedNebRepDetail.id) || selectedNebRepDetail
    : null;

  const handleOpenLookup = (rep?: SalesRep) => {
    setLookupRep(rep || activeGeneralReps[0] || null);
    setIsLookupOpen(true);
  };

  const handleOpenGiftModal = (rep?: SalesRep | string) => {
    if (typeof rep === 'object' && rep?.id) {
      setGiftSelectedRepId(rep.id);
    } else if (typeof rep === 'string' && rep) {
      setGiftSelectedRepId(rep);
    } else {
      setGiftSelectedRepId(activeGeneralReps[0]?.id || '');
    }
    setIsGiftModalOpen(true);
  };

  const handleOpenCompare = (repA?: SalesRep | string, repB?: SalesRep | string) => {
    const sorted = [...activeGeneralReps].sort((a, b) => a.currentRank - b.currentRank);
    const idA = typeof repA === 'object' && repA ? repA.id : typeof repA === 'string' && repA ? repA : sorted[0]?.id || '';
    const idB = typeof repB === 'object' && repB ? repB.id : typeof repB === 'string' && repB ? repB : sorted.find(r => r.id !== idA)?.id || sorted[1]?.id || '';
    
    setCompareRepAId(idA);
    setCompareRepBId(idB);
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
        `"${r.name.replace(/"/g, '""')}"`,
        `"${r.territory.replace(/"/g, '""')}"`,
        `"${r.region}"`,
        r.totalCustomers ?? '',
        isPrivateMode ? '***' : (r.totalSales ?? ''),
        r.openNewCount,
        `${(r.openNewRatio * 100).toFixed(1)}%`,
        r.openNewScore.toFixed(4),
        isPrivateMode ? '***' : r.newRevenue,
        `${(r.revenueRatio * 100).toFixed(1)}%`,
        r.revenueScore.toFixed(4),
        r.totalScore.toFixed(4),
        r.isQualified ? 'Đạt đủ 2 điều kiện' : `Chưa đạt (${r.unmetConditions.join('; ')})`,
        `"${(r.note || '').replace(/"/g, '""')}"`,
      ]);

      const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `Thi_Dua_Mo_Moi_Nebiolina_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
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
            `"${r.name.replace(/"/g, '""')}"`,
            `"${r.territory.replace(/"/g, '""')}"`,
            `"${r.region}"`,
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
            `"${r.name.replace(/"/g, '""')}"`,
            `"${r.territory.replace(/"/g, '""')}"`,
            `"${r.region}"`,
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

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `${isD2 ? 'HMB_Mo_Moi_Dot_2' : 'HMB_Tien_Do_Thi_Dua'}_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const isNebiolina = activeCampaign === 'nebiolina';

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
          {isInitialLoading ? (
            /* SKELETON LOADING VIEW WHILE FETCHING GOOGLE SHEETS DATA */
            <SkeletonLoading
              key="skeleton-loading"
              campaign={activeCampaign}
              message={
                isNebiolina
                  ? 'Đang đồng bộ dữ liệu thi đua Nebiolina mới nhất từ Google Sheets...'
                  : isD2
                  ? `Đang đồng bộ dữ liệu Mở Mới Đợt 2 (${CAMPAIGN_CONFIG.general_d2.officialShortRange}) từ Google Sheets...`
                  : 'Đang đồng bộ dữ liệu thi đua HMB T8–T10 từ Google Sheets...'
              }
            />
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
          className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-5 right-3 left-3 sm:left-auto sm:right-5 z-50 bg-slate-900/95 backdrop-blur-sm text-white px-4 py-3 rounded-xl shadow-2xl border border-slate-700/60 flex items-center justify-between gap-3 text-xs font-semibold animate-in fade-in slide-in-from-bottom-3 duration-300"
          role="status"
          aria-live="polite"
        >
          <span className="break-words">{syncToastMessage}</span>
          <button
            type="button"
            onClick={() => setSyncToastMessage(null)}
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
