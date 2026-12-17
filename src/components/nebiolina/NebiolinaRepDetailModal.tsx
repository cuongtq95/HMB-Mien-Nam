import React, { useEffect } from 'react';
import { NebiolinaRep } from '../../types';
import { formatVND, formatScore } from '../../utils/scoreCalculator';
import { formatUnmetConditions } from '../../utils/csvExport';
import {
  X,
  Award,
  Store,
  DollarSign,
  Calculator,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Share2,
} from 'lucide-react';
import { NEBIOLINA_MIN_OPEN_NEW, NEBIOLINA_MIN_REVENUE } from '../../data/nebiolinaData';

interface NebiolinaRepDetailModalProps {
  rep: NebiolinaRep | null;
  isOpen: boolean;
  baselineLabel?: string;
  onClose: () => void;
  onPrevRep?: () => void;
  onNextRep?: () => void;
  onShareRep?: (rep: NebiolinaRep) => void;
  isPrivateMode?: boolean;
}

export const NebiolinaRepDetailModal: React.FC<NebiolinaRepDetailModalProps> = ({
  rep,
  isOpen,
  baselineLabel = 'Mốc chốt',
  onClose,
  onPrevRep,
  onNextRep,
  onShareRep,
  isPrivateMode = false,
}) => {
  // Handle ESC / Arrow keys & lock body scroll while open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && onPrevRep) onPrevRep();
      if (e.key === 'ArrowRight' && onNextRep) onNextRep();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, onPrevRep, onNextRep]);

  if (!isOpen || !rep) return null;

  const formatCurrency = (val: number) => formatVND(val, isPrivateMode);

  const openNewDiff = Math.max(0, NEBIOLINA_MIN_OPEN_NEW - rep.openNewCount);
  const revenueDiff = Math.max(0, NEBIOLINA_MIN_REVENUE - rep.newRevenue);

  const getRankBadge = () => {
    if (rep.currentRank === 1) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-black bg-amber-300 text-slate-950 border border-amber-400">
          <span>Hạng 1</span>
        </span>
      );
    }
    if (rep.currentRank === 2) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-black bg-slate-700 text-white border border-slate-800">
          <span>Hạng 2</span>
        </span>
      );
    }
    if (rep.currentRank === 3 || rep.currentRank === 4) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-black bg-orange-900 text-white border border-orange-950">
          <span>Hạng {rep.currentRank}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200">
        Hạng #{rep.currentRank}
      </span>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Chi tiết nhân sự ${rep.name}`}
    >
      <div
        className="bg-white rounded-t-2xl sm:rounded-3xl max-w-2xl w-full shadow-2xl border-t sm:border border-slate-200 overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle */}
        <div className="sm:hidden flex justify-center pt-1.5 pb-0.5 bg-white shrink-0">
          <div className="w-9 h-1 rounded-full bg-slate-300" />
        </div>

        {/* Compact Sticky Modal Header */}
        <div className="bg-white text-slate-900 px-3.5 py-2.5 sm:p-5 relative shrink-0 border-b border-slate-200">
          <div className="flex items-start justify-between gap-2 sm:gap-2.5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {getRankBadge()}
                {rep.hasBaseline && (
                  rep.previousRank === null ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-extrabold bg-blue-50 text-blue-800 border border-blue-200">
                      Mới ({baselineLabel})
                    </span>
                  ) : (rep.rankDelta ?? 0) > 0 ? (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-xs font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200 tabular-nums">
                      <TrendingUp className="w-3 h-3 shrink-0" />+{rep.rankDelta} bậc (từ #{rep.previousRank})
                    </span>
                  ) : (rep.rankDelta ?? 0) < 0 ? (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-xs font-extrabold bg-red-50 text-red-700 border border-red-200 tabular-nums">
                      <TrendingDown className="w-3 h-3 shrink-0" />{rep.rankDelta} bậc (từ #{rep.previousRank})
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                      Giữ hạng ({baselineLabel})
                    </span>
                  )
                )}
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-amber-100 text-amber-950 border border-amber-300">
                  <Sparkles className="w-3 h-3 text-amber-800 shrink-0" />
                  <span>Nebiolina</span>
                </span>
              </div>

              <h2 className="text-[17px] sm:text-2xl font-black tracking-tight text-slate-900 mt-1 sm:mt-1.5 leading-snug break-words">
                {rep.name}
              </h2>

              <p className="text-xs text-slate-600 font-medium mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug break-words">
                <span className="font-bold text-slate-900">{rep.territory}</span>
                <span className="text-slate-600">·</span>
                <span className="font-bold text-amber-900">{rep.region}</span>
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {onShareRep && (
                <button
                  type="button"
                  onClick={() => onShareRep(rep)}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-3 rounded-xl bg-amber-800 hover:bg-amber-900 text-white text-xs font-extrabold transition-colors cursor-pointer active:scale-95 shrink-0"
                  title="Chia sẻ ảnh thẻ thành tích cá nhân gửi nhóm Zalo"
                  aria-label="Chia sẻ thẻ thành tích Zalo"
                >
                  <Share2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Chia sẻ</span>
                </button>
              )}
              {onPrevRep && (
                <button
                  type="button"
                  onClick={onPrevRep}
                  className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                  title="Nhân sự trước (Phím ←)"
                  aria-label="Nhân sự trước"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}
              {onNextRep && (
                <button
                  type="button"
                  onClick={onNextRep}
                  className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                  title="Nhân sự kế tiếp (Phím →)"
                  aria-label="Nhân sự kế tiếp"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer active:scale-95"
                title="Đóng (Phím ESC)"
                aria-label="Đóng"
              >
                <X className="w-5 h-5 sm:w-4 sm:h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Modal Scrollable Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-5 space-y-3 sm:space-y-4 bg-slate-50/70">
          {/* Qualification Status Banner */}
          <div
            className={`rounded-xl px-3.5 py-2.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 ${
              rep.isQualified
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-extrabold">
              {rep.isQualified ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>ĐỦ ĐIỀU KIỆN XÉT GIẢI THƯỞNG</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 text-amber-800 shrink-0" />
                  <span>CHƯA ĐẠT ĐỒNG THỜI 2 ĐIỀU KIỆN</span>
                </>
              )}
            </div>
            <div className="text-xs font-semibold pl-5 sm:pl-0 break-words">
              {rep.isQualified
                ? 'Đạt ≥ 5 điểm mở mới & DS ≥ 20tr'
                : formatUnmetConditions(rep.unmetConditions, isPrivateMode).join(' • ')}
            </div>
          </div>

          {/* Top 4 qualification reminder */}
          {!rep.isQualified && rep.currentRank <= 4 && (
            <div className="bg-amber-100/70 border border-amber-300 rounded-xl p-3 flex items-start gap-2 text-xs text-amber-950 leading-relaxed">
              <Award className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Top 4 dẫn đầu</span> — cần đạt đủ ≥ 5 điểm mở mới và doanh số ≥ 20tr để hoàn thành điều kiện chương trình.
              </div>
            </div>
          )}

          {/* Total Score Spotlight Card */}
          <div className="bg-white rounded-2xl p-4 border border-amber-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900 uppercase tracking-wider">
                <Calculator className="w-4 h-4 text-amber-800 shrink-0" />
                <span>Tổng Điểm Thi Đua</span>
              </div>
              <span className="text-xs font-bold text-amber-900 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200 tabular-nums">
                {(rep.totalScore * 100).toFixed(1)}% tiến độ
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-2 flex-wrap">
              <span className="text-3xl sm:text-4xl font-black font-mono text-amber-950 tabular-nums leading-none">
                {formatScore(rep.totalScore, 3)}
                <span className="text-sm font-sans font-bold text-amber-800 ml-1">điểm</span>
              </span>
              {rep.hasBaseline &&
                ((rep.scoreDelta ?? 0) !== 0 ||
                  (rep.openNewDelta ?? 0) !== 0 ||
                  (rep.revenueDelta ?? 0) !== 0) && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    {(rep.scoreDelta ?? 0) !== 0 && (
                      <span
                        className={`font-mono font-bold px-2 py-0.5 rounded border tabular-nums ${
                          (rep.scoreDelta ?? 0) > 0
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-red-50 text-red-700 border-red-200'
                        }`}
                      >
                        {(rep.scoreDelta ?? 0) > 0 ? '+' : ''}
                        {(rep.scoreDelta ?? 0).toFixed(3)} đ
                      </span>
                    )}
                    {(rep.openNewDelta ?? 0) !== 0 && (
                      <span
                        className={`font-mono font-bold px-2 py-0.5 rounded border tabular-nums ${
                          (rep.openNewDelta ?? 0) > 0
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-red-50 text-red-700 border-red-200'
                        }`}
                      >
                        {(rep.openNewDelta ?? 0) > 0 ? '+' : ''}
                        {rep.openNewDelta} điểm mở mới
                      </span>
                    )}
                  </div>
                )}
            </div>

            {/* 2-Column Score Breakdown */}
            <div className="grid grid-cols-1 min-[340px]:grid-cols-2 gap-2 pt-2 border-t border-amber-100">
              <div className="bg-emerald-50/70 rounded-xl px-3 py-2.5 border border-emerald-200">
                <div className="text-xs font-bold text-emerald-900">Độ phủ (60%)</div>
                <div className="text-base font-black font-mono text-emerald-800 tabular-nums mt-0.5">
                  +{formatScore(rep.openNewScore, 3)}
                </div>
              </div>
              <div className="bg-amber-50/80 rounded-xl px-3 py-2.5 border border-amber-200">
                <div className="text-xs font-bold text-amber-900">Doanh số (40%)</div>
                <div className="text-base font-black font-mono text-amber-900 tabular-nums mt-0.5">
                  +{formatScore(rep.revenueScore, 3)}
                </div>
              </div>
            </div>
          </div>

          {/* Criteria Deep-Dive Grid (60% & 40%) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Condition 1: Mở Mới */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                    <Store className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs uppercase font-bold text-slate-600">Tiêu Chí 1 · 60%</div>
                    <div className="text-sm font-black text-slate-900 whitespace-normal break-words">Điểm Bán Mở Mới</div>
                  </div>
                </div>
                {rep.openNewCount >= NEBIOLINA_MIN_OPEN_NEW ? (
                  <span className="shrink-0 px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-200">
                    ✓ Đạt
                  </span>
                ) : (
                  <span className="shrink-0 px-2 py-0.5 rounded-md text-xs font-bold bg-amber-100 text-amber-950 border border-amber-300">
                    Thiếu {openNewDiff} điểm
                  </span>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs mb-1.5">
                  <span className="text-slate-600 font-medium">Thực hiện:</span>
                  <span className="font-black text-slate-900 font-mono tabular-nums">
                    <span className="text-base">{rep.openNewCount}</span>
                    <span className="text-slate-600 font-normal"> / {NEBIOLINA_MIN_OPEN_NEW} điểm</span>
                    <span className="text-emerald-700 ml-1.5">({(rep.openNewRatio * 100).toFixed(0)}%)</span>
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      rep.openNewCount >= NEBIOLINA_MIN_OPEN_NEW ? 'bg-emerald-700' : 'bg-amber-600'
                    }`}
                    style={{ width: `${Math.min(100, (rep.openNewCount / NEBIOLINA_MIN_OPEN_NEW) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="text-xs text-slate-600 leading-snug pt-1.5 border-t border-slate-100">
                Điểm bán chưa phát sinh DS Nebiolina 9T đầu năm 2026.
              </div>
            </div>

            {/* Condition 2: Doanh Số Mở Mới */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center shrink-0">
                    <DollarSign className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs uppercase font-bold text-slate-600">Tiêu Chí 2 · 40%</div>
                    <div className="text-sm font-black text-slate-900 whitespace-normal break-words">Doanh Số Mở Mới</div>
                  </div>
                </div>
                {rep.newRevenue >= NEBIOLINA_MIN_REVENUE ? (
                  <span className="shrink-0 px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-200">
                    ✓ Đạt
                  </span>
                ) : (
                  <span className="shrink-0 px-2 py-0.5 rounded-md text-xs font-bold bg-amber-100 text-amber-950 border border-amber-300">
                    {isPrivateMode ? 'Chưa đạt ĐK' : `Thiếu ${(revenueDiff / 1000000).toFixed(1)} tr`}
                  </span>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs mb-1.5">
                  <span className="text-slate-600 font-medium shrink-0">Thực hiện:</span>
                  <span className="font-black text-slate-900 font-mono tabular-nums break-words">
                    <span className="text-sm sm:text-base">{formatCurrency(rep.newRevenue)}</span>
                    <span className="text-slate-600 font-normal"> / 20tr</span>
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      rep.newRevenue >= NEBIOLINA_MIN_REVENUE ? 'bg-emerald-700' : 'bg-amber-600'
                    }`}
                    style={{ width: `${Math.min(100, (rep.newRevenue / NEBIOLINA_MIN_REVENUE) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600 pt-1.5 border-t border-slate-100">
                <span>Hoàn thành chỉ tiêu:</span>
                <strong className="text-amber-900 font-mono tabular-nums">{(rep.revenueRatio * 100).toFixed(0)}%</strong>
              </div>
            </div>
          </div>

          {/* Territory & Total Sales Overview From Sheet */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-slate-900">
              <TrendingUp className="w-4 h-4 text-amber-800 shrink-0" />
              <span>Tổng Quan Toàn Địa Bàn</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="text-xs font-bold text-slate-600 uppercase">Tổng Khách Mua</div>
                <div className="text-base sm:text-lg font-black text-slate-900 font-mono tabular-nums mt-0.5">
                  {rep.totalCustomers ?? 'Chưa có dữ liệu'}{' '}
                  {rep.totalCustomers != null && (
                    <span className="text-xs font-sans font-normal text-slate-600">khách</span>
                  )}
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  Mở mới: <strong className="text-slate-900">{rep.openNewCount}</strong> điểm
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="text-xs font-bold text-slate-600 uppercase">Tổng DS Nebiolina</div>
                <div className="text-sm sm:text-base font-black text-slate-900 font-mono tabular-nums mt-1 break-words">
                  {formatCurrency(rep.totalSales || 0)}
                </div>
                <div className="text-xs text-slate-600 mt-0.5 whitespace-normal break-words">
                  {rep.territory}
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex sm:flex-col items-center sm:items-start justify-between">
                <div className="text-xs font-bold text-slate-600 uppercase">Tỷ Trọng DS Mở Mới</div>
                <div className="text-base sm:text-lg font-black text-amber-900 font-mono tabular-nums sm:mt-0.5">
                  {rep.totalSales && rep.totalSales > 0
                    ? `${((rep.newRevenue / rep.totalSales) * 100).toFixed(1)}%`
                    : '100%'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Thumb-Friendly Sticky Footer */}
        <div className="px-3.5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-5 sm:py-3.5 bg-white border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
          {onPrevRep || onNextRep ? (
            <div className="flex items-center gap-1.5 flex-1 sm:flex-none">
              {onPrevRep && (
                <button
                  type="button"
                  onClick={onPrevRep}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-xl text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 active:scale-95 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 shrink-0" />
                  <span>Trước</span>
                </button>
              )}
              {onNextRep && (
                <button
                  type="button"
                  onClick={onNextRep}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-xl text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 active:scale-95 transition-colors cursor-pointer"
                >
                  <span>Tiếp</span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              )}
            </div>
          ) : (
            <div className="hidden sm:block text-xs text-slate-600 font-medium">
              Dữ liệu đồng bộ Google Sheets
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] sm:min-h-[38px] px-5 py-2 rounded-xl text-xs font-extrabold text-white bg-amber-800 hover:bg-amber-900 active:scale-95 transition-colors cursor-pointer shrink-0"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
