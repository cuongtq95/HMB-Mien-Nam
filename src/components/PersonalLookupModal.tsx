import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { SalesRep } from '../types';
import { formatVND, formatScore } from '../utils/scoreCalculator';
import {
  evaluateD2Eligibility,
  getDisplayTerritory,
  isUnassignedRep,
} from '../utils/validateSalesData';
import {
  X,
  Gift,
  ArrowRightLeft,
  Lightbulb,
  CheckCircle2,
  Target,
  Layers,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Share2,
} from 'lucide-react';

interface PersonalLookupModalProps {
  salesReps: SalesRep[];
  initialRep?: SalesRep | null;
  isPrivateMode: boolean;
  isOpen: boolean;
  isD2?: boolean;
  baselineLabel?: string;
  onClose: () => void;
  onSelectRep?: (rep: SalesRep) => void;
  onCheckGifts?: (rep: SalesRep) => void;
  onCompareRep?: (rep: SalesRep) => void;
  onShareRep?: (rep: SalesRep) => void;
}

export const PersonalLookupModal: React.FC<PersonalLookupModalProps> = ({
  salesReps,
  initialRep,
  isPrivateMode,
  isOpen,
  isD2 = false,
  baselineLabel,
  onClose,
  onSelectRep,
  onCheckGifts,
  onCompareRep,
  onShareRep,
}) => {
  const selectableReps = useMemo(
    () => salesReps.filter((r) => !isUnassignedRep(r)),
    [salesReps]
  );

  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialRep && !isUnassignedRep(initialRep)) return initialRep.id;
    return selectableReps[0]?.id || '';
  });

  // Synchronize selectedId whenever initialRep changes
  useEffect(() => {
    if (initialRep?.id && !isUnassignedRep(initialRep)) {
      setSelectedId(initialRep.id);
    }
  }, [initialRep]);

  const currentIndex = selectableReps.findIndex((r) => r.id === selectedId);
  const resolvedIndex = currentIndex >= 0 ? currentIndex : 0;
  const currentRep =
    selectableReps[resolvedIndex] ||
    (initialRep && !isUnassignedRep(initialRep) ? initialRep : selectableReps[0]);

  const handlePrevRep = useCallback(() => {
    if (selectableReps.length <= 1) return;
    const prevIdx = (resolvedIndex - 1 + selectableReps.length) % selectableReps.length;
    const prevRep = selectableReps[prevIdx];
    if (prevRep) {
      setSelectedId(prevRep.id);
      onSelectRep?.(prevRep);
    }
  }, [resolvedIndex, selectableReps, onSelectRep]);

  const handleNextRep = useCallback(() => {
    if (selectableReps.length <= 1) return;
    const nextIdx = (resolvedIndex + 1) % selectableReps.length;
    const nextRep = selectableReps[nextIdx];
    if (nextRep) {
      setSelectedId(nextRep.id);
      onSelectRep?.(nextRep);
    }
  }, [resolvedIndex, selectableReps, onSelectRep]);

  // Lock body scroll & handle ESC / ArrowLeft / ArrowRight while modal is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') handlePrevRep();
      if (e.key === 'ArrowRight') handleNextRep();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, handlePrevRep, handleNextRep]);

  if (!isOpen || !currentRep) return null;

  const target = currentRep.targetTotal;
  const completionRate = target > 0 ? Math.round((currentRep.openNew / target) * 100) : 0;
  const d2Eligibility = isD2 ? evaluateD2Eligibility(currentRep) : null;
  const d2TotalCustomers = currentRep.openNew + currentRep.reCover;
  const d2TotalSku = (currentRep.skuOpenNew ?? 0) + (currentRep.skuReCover ?? 0);
  const d2AvgSku = d2TotalCustomers > 0 ? d2TotalSku / d2TotalCustomers : 0;

  // Rank difference with top 1
  const top1Rep = selectableReps.find((r) => r.currentRank === 1) || salesReps.find((r) => r.currentRank === 1);
  const gapToTop1 = top1Rep ? Number((top1Rep.totalScore - currentRep.totalScore).toFixed(4)) : 0;

  const adviceItems: React.ReactNode[] = [];
  if (isD2) {
    if (target > 0 && currentRep.openNew < target) {
      adviceItems.push(
        <li key="d2-open-new">
          Mở mới thêm <strong>{target - currentRep.openNew} KH</strong> để hoàn thành <strong>≥ 100% chỉ tiêu mở mới</strong> (điều kiện bắt buộc xét thưởng &amp; tăng Điểm Độ phủ 50%).
        </li>
      );
    }
    if (currentRep.reCover === 0) {
      adviceItems.push(
        <li key="d2-recover">
          Chăm sóc thêm <strong>KH Tái phủ</strong> (chiếm 40% cơ cấu Điểm Độ phủ, tức +20% tổng điểm khi đạt 100% chỉ tiêu).
        </li>
      );
    }
    if (d2AvgSku < 2.4) {
      adviceItems.push(
        <li key="d2-sku">
          Nâng thực hiện SKU lên <strong>≥ 2.4 SKU/điểm</strong> (hiện tại {d2AvgSku.toFixed(2)}) để đạt tối đa 120% Điểm SKU (0.1200 đ).
        </li>
      );
    }
    if (target > 0 && currentRep.revenue < target * 2500000) {
      adviceItems.push(
        <li key="d2-rev">
          Đẩy mạnh cả <strong>DS Mở mới &amp; DS Tái phủ</strong> (tỷ trọng 40%) để bứt tốc Tổng điểm.
        </li>
      );
    }
  } else {
    if (target > 0 && currentRep.openNew < target) {
      adviceItems.push(
        <li key="open-new">
          Mở mới thêm <strong>{target - currentRep.openNew} điểm bán</strong> để tối đa điểm TC1 (0.60 đ).
        </li>
      );
    }
    if (currentRep.skuGt4 === 0) {
      adviceItems.push(
        <li key="sku-gt4">
          Đẩy mạnh nhóm <strong>&gt;4 SKU</strong> để hưởng hệ số điểm TC2 cao nhất (0.36 đ/điểm bán).
        </li>
      );
    }
    if (currentRep.reCover === 0) {
      adviceItems.push(
        <li key="re-cover">
          Tăng cường <strong>Tái phủ</strong> điểm bán cũ để cải thiện doanh số (TC3).
        </li>
      );
    }
    if (currentRep.totalScore === 0) {
      adviceItems.push(
        <li key="first-order">
          Hoàn thành 1 đơn mở mới nhóm 2-4 SKU để vươn nhanh lên nhóm dẫn đầu.
        </li>
      );
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
      id="personal-lookup-modal"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Hồ sơ nhân sự ${currentRep.name}`}
    >
      <div
        className="bg-white rounded-t-2xl sm:rounded-2xl max-w-2xl w-full border-t sm:border border-slate-200 shadow-2xl overflow-hidden max-h-[92dvh] sm:max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle */}
        <div className="sm:hidden flex justify-center pt-1.5 pb-0.5 bg-white shrink-0">
          <div className="w-9 h-1 rounded-full bg-slate-300" />
        </div>

        {/* Compact Employee Header */}
        <div className="bg-white border-b border-slate-200 text-slate-900 px-3.5 py-2.5 sm:p-5 flex items-start justify-between gap-2 sm:gap-2.5 shrink-0">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-md text-xs font-black bg-red-700 text-white">
                Hạng #{currentRep.currentRank}
              </span>
              {currentRep.hasBaseline && (
                currentRep.previousRank === null ? (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-extrabold bg-blue-50 text-blue-800 border border-blue-200">
                    Mới ({baselineLabel || 'Mốc chốt'})
                  </span>
                ) : (currentRep.rankDelta ?? 0) > 0 ? (
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-xs font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200 tabular-nums">
                    <TrendingUp className="w-3 h-3 shrink-0" />+{currentRep.rankDelta} bậc (từ #{currentRep.previousRank})
                  </span>
                ) : (currentRep.rankDelta ?? 0) < 0 ? (
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-xs font-extrabold bg-red-50 text-red-700 border border-red-200 tabular-nums">
                    <TrendingDown className="w-3 h-3 shrink-0" />{currentRep.rankDelta} bậc (từ #{currentRep.previousRank})
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                    Giữ hạng ({baselineLabel || 'Mốc chốt'})
                  </span>
                )
              )}
              <span className="hidden sm:inline text-xs font-bold text-slate-600">
                Hồ Sơ Điểm Thi Đua
              </span>
            </div>
            <h2 className="font-black text-[17px] sm:text-xl text-slate-900 mt-1 leading-snug break-words">
              {currentRep.name}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug break-words">
              <span className="font-bold text-slate-800">{getDisplayTerritory(currentRep.territory)}</span>
              <span className="text-slate-600">·</span>
              <span className="font-semibold text-red-700">{currentRep.region}</span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onShareRep && (
              <button
                type="button"
                onClick={() => onShareRep(currentRep)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-3 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-extrabold transition-colors cursor-pointer active:scale-95 shrink-0"
                title="Chia sẻ ảnh thẻ thành tích cá nhân gửi nhóm Zalo"
                aria-label="Chia sẻ thẻ thành tích Zalo"
              >
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span>Chia sẻ</span>
              </button>
            )}
            {selectableReps.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevRep}
                  className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                  title="Nhân sự trước (Phím ←)"
                  aria-label="Nhân sự trước"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextRep}
                  className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                  title="Nhân sự kế tiếp (Phím →)"
                  aria-label="Nhân sự kế tiếp"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer active:scale-95 shrink-0"
              title="Đóng hồ sơ cá nhân (Phím ESC)"
              aria-label="Đóng"
            >
              <X className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body (Scrollable) */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-5 space-y-3 sm:space-y-4 bg-slate-50">
          {/* Total Score Highlight Card */}
          <div className="rounded-2xl bg-white p-4 border border-red-200 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-xs font-extrabold text-slate-600 uppercase tracking-wider block">
                  Tổng Điểm Thi Đua
                </span>
                {isD2 && (
                  <span className="text-xs text-slate-600 font-medium block mt-0.5">
                    Điểm Doanh số + Điểm Độ phủ + Điểm SKU
                  </span>
                )}
              </div>
              <span className="text-2xl sm:text-3xl font-black font-mono text-red-700 tabular-nums leading-none">
                {formatScore(currentRep.totalScore, 4)}
                <span className="text-xs font-sans font-bold text-red-700 ml-1">đ</span>
              </span>
            </div>

            {currentRep.hasBaseline &&
              ((currentRep.scoreDelta ?? 0) !== 0 ||
                (currentRep.openNewDelta ?? 0) !== 0 ||
                (currentRep.revenueDelta ?? 0) !== 0) && (
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-bold text-slate-600">
                    Biến động so với {baselineLabel || 'Mốc chốt'}:
                  </span>
                  {(currentRep.scoreDelta ?? 0) !== 0 && (
                    <span
                      className={`font-mono font-bold px-2 py-0.5 rounded border tabular-nums ${
                        (currentRep.scoreDelta ?? 0) > 0
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-red-50 text-red-700 border-red-200'
                      }`}
                    >
                      {(currentRep.scoreDelta ?? 0) > 0 ? '+' : ''}
                      {(currentRep.scoreDelta ?? 0).toFixed(4)} đ
                    </span>
                  )}
                  {(currentRep.openNewDelta ?? 0) !== 0 && (
                    <span
                      className={`font-mono font-bold px-2 py-0.5 rounded border tabular-nums ${
                        (currentRep.openNewDelta ?? 0) > 0
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-red-50 text-red-700 border-red-200'
                      }`}
                    >
                      {(currentRep.openNewDelta ?? 0) > 0 ? '+' : ''}
                      {currentRep.openNewDelta} mở mới
                    </span>
                  )}
                </div>
              )}

            {currentRep.currentRank > 1 && (
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
                <span className="whitespace-normal break-words">
                  Cách Top 1 (<strong className="text-slate-900">{top1Rep?.name}</strong>):
                </span>
                <span className="font-mono font-extrabold text-red-700 bg-red-50 px-2 py-0.5 rounded-md border border-red-200 shrink-0 tabular-nums">
                  -{gapToTop1} đ
                </span>
              </div>
            )}
          </div>

          {/* 3 Criteria Breakdown Cards */}
          {isD2 ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* D2 TC1: Điểm Doanh số */}
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between gap-2.5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span>Điểm Doanh số</span>
                    </span>
                    <span className="font-mono font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 tabular-nums shrink-0">
                      {formatScore(currentRep.scoreTC1, 4)} đ
                    </span>
                  </div>
                  <div className="mt-2.5 space-y-1.5 text-xs">
                    <div className="flex flex-wrap items-baseline justify-between gap-1">
                      <span className="text-slate-600">DS Mở mới:</span>
                      <strong className="font-mono text-slate-900 tabular-nums break-words">
                        {formatVND(currentRep.revenueOpenNew ?? 0, isPrivateMode)}
                      </strong>
                    </div>
                    <div className="flex flex-wrap items-baseline justify-between gap-1">
                      <span className="text-slate-600">DS Tái phủ:</span>
                      <strong className="font-mono text-slate-900 tabular-nums break-words">
                        {formatVND(currentRep.revenueReCover ?? 0, isPrivateMode)}
                      </strong>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-slate-600 pt-1.5 border-t border-slate-100">
                  <span>TC1 (40%)</span>
                  <strong className="font-mono text-emerald-800 tabular-nums break-words">
                    {formatVND(currentRep.revenue, isPrivateMode)}
                  </strong>
                </div>
              </div>

              {/* D2 TC2: Điểm Độ phủ */}
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between gap-2.5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-red-700 shrink-0" />
                      <span>Điểm Độ phủ</span>
                    </span>
                    <span className="font-mono font-black text-red-800 bg-red-50 px-2 py-0.5 rounded-md border border-red-200 tabular-nums shrink-0">
                      {formatScore(currentRep.scoreTC2, 4)} đ
                    </span>
                  </div>
                  <div className="mt-2.5 space-y-1.5 text-xs text-slate-700">
                    <div className="flex items-baseline justify-between">
                      <span>KH Mở mới:</span>
                      <span className="font-mono tabular-nums">
                        <strong className="text-sm text-slate-900">{currentRep.openNew}</strong> / {target}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span>KH Tái phủ:</span>
                      <strong className="font-mono text-slate-900 tabular-nums">{currentRep.reCover} KH</strong>
                    </div>
                  </div>
                </div>
                <div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-red-700 h-full rounded-full transition-all"
                      style={{ width: `${Math.min(completionRate, 100)}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-slate-600 mt-1.5">
                    <span>TC2 (50%)</span>
                    <strong className="text-red-800 tabular-nums">{completionRate}% CT MM</strong>
                  </div>
                </div>
              </div>

              {/* D2 TC3: Điểm SKU */}
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between gap-2.5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                      <span>Điểm SKU</span>
                    </span>
                    <span className="font-mono font-black text-blue-800 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200 tabular-nums shrink-0">
                      {formatScore(currentRep.scoreTC3, 4)} đ
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 mt-2.5 text-center">
                    <div className="bg-slate-50 rounded-lg py-2 px-1.5 border border-slate-200">
                      <div className="text-xs text-slate-600 font-semibold">SKU MM</div>
                      <div className="text-sm font-black font-mono text-slate-900 tabular-nums">{currentRep.skuOpenNew ?? 0}</div>
                    </div>
                    <div className="bg-blue-50/70 rounded-lg py-2 px-1.5 border border-blue-200">
                      <div className="text-xs text-blue-800 font-bold">SKU TP</div>
                      <div className="text-sm font-black font-mono text-blue-900 tabular-nums">{currentRep.skuReCover ?? 0}</div>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-slate-600 pt-1.5 border-t border-slate-100">
                  <span>BQ: <strong className="text-blue-800">{d2AvgSku.toFixed(2)}</strong> SKU/điểm</span>
                  <span>Max 0.12đ</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* TC1 */}
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between gap-2.5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span>TC1: Mở Mới</span>
                    </span>
                    <span className="font-mono font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 tabular-nums shrink-0">
                      {formatScore(currentRep.scoreTC1, 3)} đ
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between text-xs text-slate-700 mt-2.5">
                    <span>Thực hiện:</span>
                    <span className="font-mono tabular-nums">
                      <strong className="text-sm text-slate-900">{currentRep.openNew}</strong> / {target} điểm
                    </span>
                  </div>
                </div>
                <div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-700 h-full rounded-full transition-all"
                      style={{ width: `${Math.min(completionRate, 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-600 mt-1.5">
                    <span>Tỷ trọng 60%</span>
                    <strong className="text-emerald-800 tabular-nums">{completionRate}% Target</strong>
                  </div>
                </div>
              </div>

              {/* TC2 */}
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between gap-2.5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                      <span>TC2: Cơ Cấu SKU</span>
                    </span>
                    <span className="font-mono font-black text-blue-800 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200 tabular-nums shrink-0">
                      {formatScore(currentRep.scoreTC2, 3)} đ
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 mt-2.5 text-center">
                    <div className="bg-slate-50 rounded-lg py-2 px-1 border border-slate-200">
                      <div className="text-xs text-slate-600 font-semibold">1 SKU</div>
                      <div className="text-sm font-black font-mono text-slate-900 tabular-nums">{currentRep.sku1}</div>
                    </div>
                    <div className="bg-slate-50 rounded-lg py-2 px-1 border border-slate-200">
                      <div className="text-xs text-slate-600 font-semibold">2-4</div>
                      <div className="text-sm font-black font-mono text-slate-900 tabular-nums">{currentRep.sku2_4}</div>
                    </div>
                    <div className="bg-blue-50/70 rounded-lg py-2 px-1 border border-blue-200">
                      <div className="text-xs text-blue-800 font-bold">&gt;4</div>
                      <div className="text-sm font-black font-mono text-blue-900 tabular-nums">{currentRep.skuGt4}</div>
                    </div>
                  </div>
                </div>
                <div className="text-xs text-slate-600 text-right">
                  Tỷ trọng 30%
                </div>
              </div>

              {/* TC3 */}
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between gap-2.5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-red-700 shrink-0" />
                      <span>TC3: Doanh Số</span>
                    </span>
                    <span className="font-mono font-black text-red-800 bg-red-50 px-2 py-0.5 rounded-md border border-red-200 tabular-nums shrink-0">
                      {formatScore(currentRep.scoreTC3, 3)} đ
                    </span>
                  </div>
                  <div className="mt-2.5 space-y-1.5 text-xs">
                    <div className="flex flex-wrap items-baseline justify-between gap-1">
                      <span className="text-slate-600">Doanh số:</span>
                      <strong className="font-mono text-slate-900 tabular-nums break-words">
                        {formatVND(currentRep.revenue, isPrivateMode)}
                      </strong>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-slate-600">Tái phủ:</span>
                      <strong className="font-mono text-slate-900 tabular-nums">
                        {currentRep.reCover} điểm
                      </strong>
                    </div>
                  </div>
                </div>
                <div className="text-xs text-slate-600 text-right">
                  Tỷ trọng 10%
                </div>
              </div>
            </div>
          )}

          {/* Actionable Strategic Advice */}
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-xs space-y-1.5">
            {d2Eligibility && (
              <div className="pb-2 mb-1 border-b border-amber-200/80 space-y-0.5">
                <div className="font-bold text-slate-900">
                  Trạng thái điều kiện Đợt 2:{' '}
                  <span className={d2Eligibility.personalTargetMet ? 'text-emerald-800' : 'text-amber-950'}>
                    {d2Eligibility.personalStatusLabel}
                  </span>
                </div>
                <div className="text-slate-700">
                  {d2Eligibility.regionalConditionNote}
                </div>
              </div>
            )}
            <div className="font-extrabold text-amber-950 flex items-center gap-1.5">
              {adviceItems.length > 0 ? (
                <>
                  <Lightbulb className="w-4 h-4 text-amber-800 shrink-0" />
                  <span>Gợi Ý Cải Thiện Thứ Hạng</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="text-emerald-900">Hiệu Suất Xuất Sắc</span>
                </>
              )}
            </div>
            {adviceItems.length > 0 ? (
              <ul className="list-disc pl-4 space-y-1 text-slate-800 text-xs leading-relaxed">
                {adviceItems}
              </ul>
            ) : (
              <p className="text-xs text-emerald-900 leading-relaxed">
                Đã hoàn thành tốt cả 3 tiêu chí Mở mới, cơ cấu &gt;4 SKU và Tái phủ. Tiếp tục duy trì phong độ dẫn đầu!
              </p>
            )}
          </div>

          {/* Quick Actions */}
          {(onCheckGifts || onCompareRep) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {onCheckGifts && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onCheckGifts(currentRep);
                  }}
                  className="min-h-[44px] px-3 py-2 bg-red-50 text-red-900 border border-red-200 rounded-xl hover:bg-red-100 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer active:scale-95"
                >
                  <Gift className="w-3.5 h-3.5 shrink-0" />
                  <span>Danh Sách Quà Tặng</span>
                </button>
              )}

              {onCompareRep && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onCompareRep(currentRep);
                  }}
                  className="min-h-[44px] px-3 py-2 text-xs font-bold text-blue-900 bg-blue-50 border border-blue-200 rounded-xl hover:bg-blue-100 flex items-center justify-center gap-1.5 transition-colors cursor-pointer active:scale-95"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
                  <span>So Sánh Nhân Sự</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Thumb-Friendly Sticky Modal Footer: Trước / Tiếp + Đóng */}
        <div className="bg-white px-3.5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-5 sm:py-3.5 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
          {selectableReps.length > 1 ? (
            <div className="flex items-center gap-1.5 flex-1 sm:flex-none">
              <button
                type="button"
                onClick={handlePrevRep}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-xl text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 active:scale-95 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 shrink-0" />
                <span>Trước</span>
              </button>
              <button
                type="button"
                onClick={handleNextRep}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-xl text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 active:scale-95 transition-colors cursor-pointer"
              >
                <span>Tiếp</span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] sm:min-h-[38px] px-5 py-2 text-xs font-extrabold text-white bg-red-700 hover:bg-red-800 rounded-xl transition-colors cursor-pointer active:scale-95 text-center shrink-0"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
