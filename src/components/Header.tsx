import React, { useState, useEffect } from 'react';
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useMotionValueEvent,
} from 'motion/react';
import { Logo } from './Logo';
import {
  Gift,
  Download,
  BookOpen,
  Calendar,
  RefreshCw,
  ChevronUp,
} from 'lucide-react';
import { CampaignType } from '../types';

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
  updatePeriod = 'Từ ngày: 01-01-2026 đến ngày 19-08-2026',
  activeCampaign = 'general',
}) => {
  const [showCompactHeader, setShowCompactHeader] = useState<boolean>(false);
  const { scrollY } = useScroll();

  // Continuous GPU-composited fade & gentle lift on main header content as user scrolls down
  const mainContentOpacity = useTransform(scrollY, [0, 90], [1, 0.2]);
  const mainContentY = useTransform(scrollY, [0, 90], [0, -6]);
  const mainContentScale = useTransform(scrollY, [0, 90], [1, 0.985]);

  // Hysteresis prevents jitter/flicker near the scroll threshold on mobile elastic bounce
  useMotionValueEvent(scrollY, 'change', (latest) => {
    setShowCompactHeader((prev) => {
      if (!prev && latest > 104) return true;
      if (prev && latest < 62) return false;
      return prev;
    });
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setShowCompactHeader(window.scrollY > 104);
    }
  }, []);

  const isNebiolina = activeCampaign === 'nebiolina';
  const isD2 = activeCampaign === 'general_d2';

  const compactPeriod = React.useMemo(() => {
    if (!updatePeriod) return '';
    const match = updatePeriod.match(
      /(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})\s*(?:đến ngày|đến|-|–)\s*(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/i
    );
    if (match) {
      const [, d1, m1, y1, d2, m2, y2] = match;
      return y1 === y2 ? `${d1}/${m1} – ${d2}/${m2}/${y2}` : `${d1}/${m1}/${y1} – ${d2}/${m2}/${y2}`;
    }
    return updatePeriod.replace(/Từ ngày:\s*/i, '').replace(/\s*đến ngày\s*/i, ' – ');
  }, [updatePeriod]);

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {/* Main Top Header */}
      <header
        className={`relative z-20 bg-white border-b-2 transition-colors duration-300 ${
          isNebiolina ? 'border-amber-500' : 'border-red-600'
        } py-2 px-2.5 sm:px-8 shadow-xs w-full max-w-full`}
        id="app-header"
      >
        <motion.div
          style={{
            opacity: mainContentOpacity,
            y: mainContentY,
            scale: mainContentScale,
            willChange: 'transform, opacity',
          }}
          className="max-w-7xl mx-auto flex items-center justify-between gap-2.5 sm:gap-4 w-full min-w-0 origin-top"
        >
          {/* Left: Brand Logo, Concise Single-Line Title & Single-Line Date Period */}
          <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
            <div className="shrink-0 flex items-center">
              <Logo size="sm" variant="imageOnly" className="h-7 sm:h-9" />
            </div>
            <div className="h-8 w-px bg-slate-200 hidden sm:block shrink-0" />

            <div className="flex flex-col justify-center min-w-0 flex-1">
              <h1 className="text-[11px] sm:text-sm md:text-base font-black text-slate-900 uppercase tracking-tight leading-tight whitespace-nowrap truncate">
                {isNebiolina ? (
                  <>
                    <span className="sm:hidden">Thi Đua Nebiolina</span>
                    <span className="hidden sm:inline">Thi Đua Mở Mới Nhóm Hàng Nebiolina</span>
                  </>
                ) : isD2 ? (
                  <>
                    <span className="sm:hidden">Top Mở Mới Đợt 2</span>
                    <span className="hidden sm:inline">Thi Đua &ldquo;Top Mở Mới Miền Nam&rdquo; – Đợt 2</span>
                  </>
                ) : (
                  <>
                    <span className="sm:hidden">Thi Đua Mở Mới T8–T10</span>
                    <span className="hidden sm:inline md:hidden">Xếp Hạng Thi Đua Bán Hàng</span>
                    <span className="hidden md:inline">Hệ Thống Theo Dõi &amp; Xếp Hạng Thi Đua Bán Hàng</span>
                  </>
                )}
              </h1>

              {/* Single-Line Date & Sync Status */}
              <div className="flex items-center gap-2 mt-0.5 text-[10px] sm:text-xs text-slate-600 font-medium min-w-0">
                {compactPeriod && (
                  <span
                    className={`inline-flex items-center gap-1 font-semibold leading-none whitespace-nowrap ${
                      isNebiolina ? 'text-amber-900' : 'text-slate-700'
                    }`}
                  >
                    <Calendar
                      className={`w-3 h-3 shrink-0 ${
                        isNebiolina ? 'text-amber-600' : 'text-red-600'
                      }`}
                    />
                    <span className="whitespace-nowrap">{compactPeriod}</span>
                  </span>
                )}

                {isSyncing && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 shrink-0 whitespace-nowrap">
                    <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                    <span className="hidden xs:inline">Đang nạp...</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: Stacked 2-Row Action Icons (Nằm lên nhau gọn gàng) */}
          <div className="grid grid-cols-2 gap-1 sm:gap-1.5 shrink-0">
            {/* Row 1 Left: Đồng Bộ */}
            {onSync && (
              <button
                id="btn-sync-sheets"
                type="button"
                onClick={onSync}
                disabled={isSyncing}
                className={`inline-flex items-center justify-center gap-1.5 h-7 sm:h-8 px-2 sm:px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer active:scale-95 whitespace-nowrap ${
                  isSyncing
                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs'
                }`}
                title="Đồng bộ nạp dữ liệu mới nhất từ Google Sheets"
                aria-label="Đồng bộ Google Sheets"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isSyncing ? 'animate-spin text-amber-700' : 'text-slate-600'
                  }`}
                />
                <span className="hidden lg:inline">{isSyncing ? 'Đang Nạp...' : 'Đồng Bộ'}</span>
              </button>
            )}

            {/* Row 1 Right: Xuất CSV */}
            <button
              id="btn-export-csv"
              type="button"
              onClick={onExportCSV}
              className="inline-flex items-center justify-center gap-1.5 h-7 sm:h-8 px-2 sm:px-2.5 rounded-lg text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 shadow-2xs transition-colors cursor-pointer active:scale-95 whitespace-nowrap"
              title="Xuất bảng điểm ra file CSV"
              aria-label="Xuất CSV"
            >
              <Download className="w-3.5 h-3.5 shrink-0 text-slate-600" />
              <span className="hidden lg:inline">Xuất CSV</span>
            </button>

            {/* Row 2 Left: Quy Chuẩn & Tính Điểm */}
            {onOpenRules && (
              <button
                id="btn-open-scoring-rules"
                type="button"
                onClick={onOpenRules}
                className={`inline-flex items-center justify-center gap-1.5 h-7 sm:h-8 px-2 sm:px-2.5 rounded-lg text-xs font-bold bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200 transition-colors shadow-2xs cursor-pointer active:scale-95 whitespace-nowrap ${
                  isNebiolina ? 'col-span-2' : ''
                }`}
                title="Quy chuẩn đầu mục và cơ cấu tính điểm"
                aria-label="Quy chuẩn & Tính điểm"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="hidden lg:inline">Quy Chuẩn &amp; Tính Điểm</span>
              </button>
            )}

            {/* Row 2 Right: Danh Sách Quà Tặng (Ẩn khi ở trang Nebiolina) */}
            {!isNebiolina && (
              <button
                id="btn-open-gifts-modal"
                type="button"
                onClick={onOpenGiftModal}
                className="inline-flex items-center justify-center gap-1.5 h-7 sm:h-8 px-2 sm:px-2.5 rounded-lg text-xs font-extrabold bg-red-600 text-white hover:bg-red-700 transition-all shadow-xs active:scale-95 cursor-pointer whitespace-nowrap"
                title="Danh sách tồn kho quà tặng và trạng thái hàng hóa HMB"
                aria-label="Danh sách quà tặng"
              >
                <Gift className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden lg:inline">Danh Sách Quà Tặng</span>
              </button>
            )}
          </div>
        </motion.div>
      </header>

      {/* Compact Floating Mini-Header on Scroll: Smooth GPU-Accelerated Slide & Fade */}
      <AnimatePresence>
        {showCompactHeader && (
          <motion.div
            key="compact-scroll-header"
            id="compact-scroll-header"
            initial={{ y: -52, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -48, opacity: 0 }}
            transition={{ duration: 0.36, ease: SMOOTH_EASE }}
            style={{ willChange: 'transform, opacity' }}
            className={`fixed top-0 left-0 right-0 z-30 bg-white/94 backdrop-blur-md border-b-2 transition-colors duration-300 ${
              isNebiolina ? 'border-amber-500' : 'border-red-600'
            } shadow-[0_6px_20px_-6px_rgba(15,23,42,0.14)]`}
          >
            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-10 sm:h-11 flex items-center justify-between gap-2">
              <motion.button
                type="button"
                onClick={handleScrollTop}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.32, delay: 0.04, ease: SMOOTH_EASE }}
                className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1 text-left cursor-pointer group"
                title="Về đầu trang"
              >
                <Logo size="xs" variant="imageOnly" className="shrink-0" />
                <span className="h-4 w-px bg-slate-200 shrink-0" aria-hidden="true" />
                <span
                  className={`text-xs sm:text-sm font-black uppercase tracking-tight leading-none whitespace-nowrap truncate transition-colors duration-200 ${
                    isNebiolina ? 'text-amber-950' : 'text-slate-900'
                  }`}
                >
                  {isNebiolina ? (
                    <>
                      <span className="sm:hidden">Thi Đua Mở Mới Nebiolina</span>
                      <span className="hidden sm:inline">Thi Đua Mở Mới Nhóm Hàng Nebiolina</span>
                    </>
                  ) : isD2 ? (
                    <>
                      <span className="sm:hidden">Top Mở Mới Đợt 2 (01/11 – 31/12)</span>
                      <span className="hidden sm:inline">Thi Đua &ldquo;Top Mở Mới Miền Nam&rdquo; – Đợt 2 (01/11 – 31/12)</span>
                    </>
                  ) : (
                    <>
                      <span className="sm:hidden">Thi Đua Mở Mới T8–T10</span>
                      <span className="hidden sm:inline">Chương Trình Thi Đua Mở Mới T8–T10</span>
                    </>
                  )}
                </span>
              </motion.button>

              <motion.button
                type="button"
                onClick={handleScrollTop}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                whileTap={{ scale: 0.92 }}
                transition={{ duration: 0.28, delay: 0.06, ease: SMOOTH_EASE }}
                aria-label="Lên đầu trang"
                title="Lên đầu trang"
                className={`shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-lg border transition-colors cursor-pointer ${
                  isNebiolina
                    ? 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600'
                }`}
              >
                <ChevronUp className="w-4 h-4" />
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
