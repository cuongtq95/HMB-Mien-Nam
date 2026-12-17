import React, { useState, useEffect } from 'react';
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useMotionValueEvent,
  useReducedMotion,
} from 'motion/react';
import { Logo } from './Logo';
import {
  Gift,
  Download,
  BookOpen,
  Calendar,
  RefreshCw,
  ChevronUp,
  Activity,
  CheckCircle2,
} from 'lucide-react';
import { CampaignType } from '../types';
import {
  CAMPAIGN_CONFIG,
  parseSheetDataCutoff,
  resolveCampaignLifecycle,
  UNKNOWN_CUTOFF_LABEL,
} from '../config/campaigns';

interface HeaderProps {
  onOpenRules?: () => void;
  onOpenGiftModal: () => void;
  onExportCSV: () => void;
  onSync?: () => void;
  isSyncing?: boolean;
  updatePeriod?: string;
  activeCampaign?: CampaignType;
}

const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const Header: React.FC<HeaderProps> = ({
  onOpenRules,
  onOpenGiftModal,
  onExportCSV,
  onSync,
  isSyncing = false,
  updatePeriod = '',
  activeCampaign = 'general' as CampaignType,
}) => {
  const [showCompactHeader, setShowCompactHeader] = useState<boolean>(false);
  const prefersReducedMotion = useReducedMotion();
  const { scrollY } = useScroll();

  const mainContentOpacity = useTransform(scrollY, [0, 110], [1, 0.3]);
  const mainContentY = useTransform(scrollY, [0, 110], [0, -4]);

  useMotionValueEvent(scrollY, 'change', (latest) => {
    setShowCompactHeader((prev) => {
      if (!prev && latest > 120) return true;
      if (prev && latest < 64) return false;
      return prev;
    });
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setShowCompactHeader(window.scrollY > 120);
    }
  }, []);

  const campaignCfg = CAMPAIGN_CONFIG[activeCampaign];
  const lifecycle = resolveCampaignLifecycle(activeCampaign);
  const isNebiolina = activeCampaign === 'nebiolina';
  const isD2 = activeCampaign === 'general_d2';

  const dataCutoff = React.useMemo(
    () => parseSheetDataCutoff(updatePeriod),
    [updatePeriod]
  );

  // Mobile concise cutoff ("Cập nhật 30/11/2026"); never substitutes official campaign end date
  const mobileCutoffLabel = dataCutoff.isValid
    ? dataCutoff.endDate
      ? `Cập nhật ${dataCutoff.endDate}`
      : dataCutoff.compactRange
    : UNKNOWN_CUTOFF_LABEL;

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  return (
    <>
      {/* Main Top Header — Compact Adaptive on Mobile (~100px), Full Executive on Desktop */}
      <header
        className={`relative z-20 bg-white border-b-2 transition-colors duration-200 ${
          isNebiolina ? 'border-amber-700' : 'border-red-700'
        } pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2 sm:pt-[calc(0.75rem+env(safe-area-inset-top))] sm:pb-3 px-3 sm:px-6 lg:px-8 w-full max-w-full`}
        id="app-header"
      >
        <motion.div
          style={
            prefersReducedMotion
              ? undefined
              : {
                  opacity: mainContentOpacity,
                  y: mainContentY,
                  willChange: 'transform, opacity',
                }
          }
          className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 w-full min-w-0 origin-top"
        >
          {/* Left: Brand Logo, Concise Title & Status/Period inline */}
          <div className="flex items-center gap-2 sm:gap-3.5 flex-1 min-w-0">
            <div className="shrink-0 flex items-center">
              <Logo size="sm" variant="imageOnly" className="h-8 sm:h-9" />
            </div>
            <div className="h-8 w-px bg-slate-200 hidden sm:block shrink-0" aria-hidden="true" />

            <div className="flex flex-col justify-center min-w-0 flex-1">
              <h1 className="text-[18px] sm:text-base md:text-lg font-bold sm:font-extrabold text-slate-900 tracking-tight leading-[1.25] whitespace-normal break-words">
                <span className="sm:hidden">Thi đua HMB Miền Nam</span>
                {isNebiolina ? (
                  <span className="hidden sm:inline">{campaignCfg.desktopHeaderTitle}</span>
                ) : isD2 ? (
                  <span className="hidden sm:inline">{campaignCfg.desktopHeaderTitle}</span>
                ) : (
                  <>
                    <span className="hidden sm:inline md:hidden">Xếp Hạng Thi Đua Bán Hàng</span>
                    <span className="hidden md:inline">{campaignCfg.desktopHeaderTitle}</span>
                  </>
                )}
              </h1>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-xs leading-[1.3] text-slate-600 font-medium min-w-0">
                {/* Inline Program Status on Mobile */}
                <span
                  className={`sm:hidden inline-flex items-center gap-1 font-bold shrink-0 ${
                    lifecycle.isActive ? 'text-emerald-700' : 'text-emerald-800'
                  }`}
                >
                  {lifecycle.isActive ? (
                    <>
                      <Activity className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{lifecycle.statusLabel}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{lifecycle.statusLabel}</span>
                    </>
                  )}
                </span>

                {/* Mobile: concise data cutoff label (clearly distinguished from official 01/11–31/12 period) */}
                {mobileCutoffLabel && (
                  <>
                    <span className="sm:hidden text-slate-500" aria-hidden="true">·</span>
                    <span
                      className={`sm:hidden inline-flex items-center gap-1 font-semibold tabular-nums whitespace-normal break-words ${
                        isNebiolina ? 'text-amber-900' : 'text-slate-700'
                      }`}
                    >
                      <Calendar
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isNebiolina ? 'text-amber-800' : 'text-red-700'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="break-words">{mobileCutoffLabel}</span>
                    </span>
                  </>
                )}

                {/* Desktop: Official program duration + live Google Sheets data cutoff */}
                <span
                  className={`hidden sm:inline-flex items-center gap-1.5 font-semibold tabular-nums whitespace-normal break-words ${
                    isNebiolina ? 'text-amber-900' : 'text-slate-700'
                  }`}
                >
                  <Calendar
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isNebiolina ? 'text-amber-800' : 'text-red-700'
                    }`}
                    aria-hidden="true"
                  />
                  <span>CT: {campaignCfg.officialFullRange}</span>
                  {dataCutoff.isValid &&
                    dataCutoff.endDate &&
                    dataCutoff.endDate !== campaignCfg.officialEndDate && (
                      <span className="text-slate-600 font-medium">
                        · Số liệu đến {dataCutoff.endDate}
                      </span>
                    )}
                  {!dataCutoff.isValid && (
                    <span className="text-slate-600 font-medium">
                      · {UNKNOWN_CUTOFF_LABEL}
                    </span>
                  )}
                </span>

                {isSyncing && (
                  <span className="hidden sm:inline-flex items-center gap-1 text-xs font-bold text-amber-800 shrink-0">
                    <RefreshCw className="w-3 h-3 animate-spin shrink-0" aria-hidden="true" />
                    <span>Đang đồng bộ...</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: Single-Row Compact Action Strip on Mobile (>= 44px touch targets); Fixed labels prevent layout bounce */}
          <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto shrink-0">
            {onSync && (
              <button
                id="btn-sync-sheets"
                type="button"
                onClick={onSync}
                disabled={isSyncing}
                aria-busy={isSyncing}
                className={`inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-[40px] px-2 sm:px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer active:scale-95 shrink-0 ${
                  isSyncing
                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300'
                }`}
                title={isSyncing ? 'Đang đồng bộ dữ liệu từ Google Sheets...' : 'Đồng bộ nạp dữ liệu mới nhất từ Google Sheets'}
                aria-label={isSyncing ? 'Đang đồng bộ Google Sheets' : 'Đồng bộ Google Sheets'}
              >
                <RefreshCw
                  className={`w-4 h-4 shrink-0 ${
                    isSyncing ? 'animate-spin text-amber-800' : 'text-slate-700'
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={
                    isNebiolina
                      ? 'hidden min-[350px]:inline sm:hidden lg:inline'
                      : 'hidden min-[420px]:inline sm:hidden lg:inline'
                  }
                >
                  Đồng bộ
                </span>
              </button>
            )}

            <button
              id="btn-export-csv"
              type="button"
              onClick={onExportCSV}
              className="inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-[40px] px-2 sm:px-3 rounded-lg text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 transition-colors cursor-pointer active:scale-95 shrink-0"
              title="Xuất bảng điểm ra file CSV"
              aria-label="Xuất CSV"
            >
              <Download className="w-4 h-4 shrink-0 text-slate-700" aria-hidden="true" />
              <span
                className={
                  isNebiolina
                    ? 'hidden min-[350px]:inline sm:hidden'
                    : 'hidden min-[380px]:inline sm:hidden'
                }
              >
                CSV
              </span>
              <span className="hidden lg:inline">Xuất CSV</span>
            </button>

            {onOpenRules && (
              <button
                id="btn-open-scoring-rules"
                type="button"
                onClick={onOpenRules}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-2 sm:px-3 rounded-lg text-xs font-bold bg-amber-50 text-amber-950 hover:bg-amber-100 border border-amber-300 transition-colors cursor-pointer active:scale-95 whitespace-normal text-center"
                title="Quy chuẩn đầu mục và cơ cấu tính điểm"
                aria-label="Thể lệ & Tính điểm"
              >
                <BookOpen className="w-4 h-4 text-amber-800 shrink-0" aria-hidden="true" />
                <span className="sm:hidden">Thể lệ</span>
                <span className="hidden lg:inline">Thể lệ &amp; Tính điểm</span>
              </button>
            )}

            {!isNebiolina && (
              <button
                id="btn-open-gifts-modal"
                type="button"
                onClick={onOpenGiftModal}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-2 sm:px-3 rounded-lg text-xs font-bold bg-red-700 text-white hover:bg-red-800 transition-colors active:scale-95 cursor-pointer whitespace-normal text-center"
                title="Danh sách tồn kho quà tặng và trạng thái hàng hóa HMB"
                aria-label="Danh sách quà tặng"
              >
                <Gift className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="sm:hidden lg:inline">Quà tặng</span>
              </button>
            )}
          </div>
        </motion.div>
      </header>

      {/* Compact Floating Mini-Header on Scroll (~58px excluding safe-area, 150-180ms transition) */}
      <AnimatePresence>
        {showCompactHeader && (
          <motion.div
            key="compact-scroll-header"
            id="compact-scroll-header"
            initial={prefersReducedMotion ? { opacity: 0 } : { y: -44, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { y: -40, opacity: 0 }}
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.18,
              ease: SMOOTH_EASE,
            }}
            style={{ willChange: 'transform, opacity' }}
            className={`fixed top-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-b-2 transition-colors duration-150 pt-[env(safe-area-inset-top)] ${
              isNebiolina ? 'border-amber-700' : 'border-red-700'
            } shadow-sm`}
          >
            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-[56px] py-1.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleScrollTop}
                className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer group min-h-[44px]"
                title="Về đầu trang"
              >
                <Logo size="xs" variant="imageOnly" className="shrink-0" />
                <span className="h-4 w-px bg-slate-200 shrink-0" aria-hidden="true" />
                <span
                  className={`text-xs sm:text-sm font-bold tracking-tight leading-[1.3] whitespace-normal break-words ${
                    isNebiolina ? 'text-amber-950' : 'text-slate-900'
                  }`}
                >
                  <span className="sm:hidden">{campaignCfg.compactMobileTitle}</span>
                  <span className="hidden sm:inline">{campaignCfg.compactDesktopTitle}</span>
                </span>
              </button>

              <button
                type="button"
                onClick={handleScrollTop}
                aria-label="Lên đầu trang"
                title="Lên đầu trang"
                className={`shrink-0 inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg border transition-colors cursor-pointer ${
                  isNebiolina
                    ? 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-900'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-300 text-slate-700'
                }`}
              >
                <ChevronUp className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
