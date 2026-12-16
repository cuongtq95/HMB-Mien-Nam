import React, { useState, useEffect, useCallback } from 'react';
import { SalesRep } from '../types';
import { formatVND } from '../utils/scoreCalculator';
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
  const [selectedId, setSelectedId] = useState<string>(
    initialRep ? initialRep.id : salesReps[0]?.id || ''
  );

  // Synchronize selectedId whenever initialRep changes
  useEffect(() => {
    if (initialRep?.id) {
      setSelectedId(initialRep.id);
    }
  }, [initialRep]);

  const currentIndex = salesReps.findIndex((r) => r.id === selectedId);
  const resolvedIndex = currentIndex >= 0 ? currentIndex : 0;
  const currentRep = salesReps[resolvedIndex] || initialRep || salesReps[0];

  const handlePrevRep = useCallback(() => {
    if (salesReps.length <= 1) return;
    const prevIdx = (resolvedIndex - 1 + salesReps.length) % salesReps.length;
    const prevRep = salesReps[prevIdx];
    if (prevRep) {
      setSelectedId(prevRep.id);
      onSelectRep?.(prevRep);
    }
  }, [resolvedIndex, salesReps, onSelectRep]);

  const handleNextRep = useCallback(() => {
    if (salesReps.length <= 1) return;
    const nextIdx = (resolvedIndex + 1) % salesReps.length;
    const nextRep = salesReps[nextIdx];
    if (nextRep) {
      setSelectedId(nextRep.id);
      onSelectRep?.(nextRep);
    }
  }, [resolvedIndex, salesReps, onSelectRep]);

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

  const target = currentRep.targetTotal || currentRep.targetT8 || 6;
  const completionRate = target > 0 ? Math.round((currentRep.openNew / target) * 100) : 0;
  const d2TotalCustomers = currentRep.openNew + currentRep.reCover;
  const d2TotalSku = (currentRep.skuOpenNew ?? 0) + (currentRep.skuReCover ?? 0);
  const d2AvgSku = d2TotalCustomers > 0 ? d2TotalSku / d2TotalCustomers : 0;

  // Rank difference with top 1
  const top1Rep = salesReps.find((r) => r.currentRank === 1);
  const gapToTop1 = top1Rep ? Number((top1Rep.totalScore - currentRep.totalScore).toFixed(4)) : 0;

  const adviceItems: React.ReactNode[] = [];
  if (isD2) {
    if (currentRep.openNew < target) {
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
    if (currentRep.revenue < target * 2500000) {
      adviceItems.push(
        <li key="d2-rev">
          Đẩy mạnh cả <strong>DS Mở mới &amp; DS Tái phủ</strong> (tỷ trọng 40%) để bứt tốc Tổng điểm.
        </li>
      );
    }
  } else {
    if (currentRep.openNew < target) {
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
        <div className="sm:hidden flex justify-center pt-2 pb-1 bg-white shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>

        {/* Compact Employee Header */}
        <div className="bg-white border-b-2 border-red-600 text-slate-900 px-4 py-3 sm:p-5 flex items-start justify-between gap-2.5 shrink-0">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-red-600 text-white shadow-2xs whitespace-nowrap">
                Hạng #{currentRep.currentRank}
              </span>
              {currentRep.hasBaseline && (
                currentRep.previousRank === null ? (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
                    Mới ({baselineLabel || 'Mốc chốt'})
                  </span>
                ) : (currentRep.rankDelta ?? 0) > 0 ? (
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap tabular-nums">
                    <TrendingUp className="w-3 h-3" />+{currentRep.rankDelta} bậc (từ #{currentRep.previousRank})
                  </span>
                ) : (currentRep.rankDelta ?? 0) < 0 ? (
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-50 text-red-600 border border-red-200 whitespace-nowrap tabular-nums">
                    <TrendingDown className="w-3 h-3" />{currentRep.rankDelta} bậc (từ #{currentRep.previousRank})
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200 whitespace-nowrap">
                    Giữ hạng ({baselineLabel || 'Mốc chốt'})
                  </span>
                )
              )}
              <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap">
                Hồ Sơ Điểm Thi Đua
              </span>
            </div>
            <h3 className="font-black text-lg sm:text-xl text-slate-900 mt-1 leading-snug break-words">
              {currentRep.name}
            </h3>
            <p className="text-xs text-slate-600 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug">
              <span className="font-bold text-slate-800">{currentRep.territory}</span>
              <span className="text-slate-300">•</span>
              <span className="font-semibold text-red-700">{currentRep.region}</span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onShareRep && (
              <button
                type="button"
                onClick={() => onShareRep(currentRep)}
                className="inline-flex items-center justify-center gap-1.5 h-9 sm:h-8 px-2.5 sm:px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
                title="Chia sẻ ảnh thẻ thành tích cá nhân gửi nhóm Zalo"
                aria-label="Chia sẻ thẻ thành tích Zalo"
              >
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span>Chia sẻ</span>
              </button>
            )}
            {salesReps.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevRep}
                  className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                  title="Nhân sự trước (Phím ←)"
                  aria-label="Nhân sự trước"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextRep}
                  className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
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
              className="inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer active:scale-95 shrink-0"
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
          <div className="rounded-2xl bg-white p-3.5 sm:p-4 border border-red-200/80 shadow-2xs space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider block">
                  Tổng Điểm Thi Đua
                </span>
                {isD2 && (
                  <span className="text-[10px] text-slate-500 font-medium">
                    Điểm Doanh số + Điểm Độ phủ + Điểm SKU
                  </span>
                )}
              </div>
              <span className="text-2xl sm:text-3xl font-black font-mono text-red-600 tabular-nums leading-none">
                {currentRep.totalScore.toFixed(4)}
                <span className="text-xs font-sans font-bold text-red-500 ml-1">đ</span>
              </span>
            </div>

            {currentRep.hasBaseline &&
              ((currentRep.scoreDelta ?? 0) !== 0 ||
                (currentRep.openNewDelta ?? 0) !== 0 ||
                (currentRep.revenueDelta ?? 0) !== 0) && (
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="font-bold text-slate-500">
                    Biến động so với {baselineLabel || 'Mốc chốt'}:
                  </span>
                  {(currentRep.scoreDelta ?? 0) !== 0 && (
                    <span
                      className={`font-mono font-bold px-1.5 py-0.5 rounded border tabular-nums ${
                        (currentRep.scoreDelta ?? 0) > 0
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-red-50 text-red-600 border-red-200'
                      }`}
                    >
                      {(currentRep.scoreDelta ?? 0) > 0 ? '+' : ''}
                      {(currentRep.scoreDelta ?? 0).toFixed(4)} đ
                    </span>
                  )}
                  {(currentRep.openNewDelta ?? 0) !== 0 && (
                    <span
                      className={`font-mono font-bold px-1.5 py-0.5 rounded border tabular-nums ${
                        (currentRep.openNewDelta ?? 0) > 0
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-red-50 text-red-600 border-red-200'
                      }`}
                    >
                      {(currentRep.openNewDelta ?? 0) > 0 ? '+' : ''}
                      {currentRep.openNewDelta} mở mới
                    </span>
                  )}
                </div>
              )}

            {currentRep.currentRank > 1 && (
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-600">
                <span className="truncate">
                  Cách Top 1 (<strong className="text-slate-800">{top1Rep?.name}</strong>):
                </span>
                <span className="font-mono font-extrabold text-red-600 bg-red-50 px-2 py-0.5 rounded-md border border-red-100 shrink-0 tabular-nums">
                  -{gapToTop1} đ
                </span>
              </div>
            )}
          </div>

          {/* 3 Criteria Breakdown Cards */}
          {isD2 ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
              {/* D2 TC1: Điểm Doanh số */}
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-white shadow-2xs flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Điểm Doanh số</span>
                    </span>
                    <span className="font-mono font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 tabular-nums shrink-0">
                      {currentRep.scoreTC1.toFixed(4)} đ
                    </span>
                  </div>
                  <div className="mt-2 space-y-1 text-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-slate-500">DS Mở mới:</span>
                      <strong className="font-mono text-slate-900 tabular-nums text-right">
                        {formatVND(currentRep.revenueOpenNew ?? 0, isPrivateMode)}
                      </strong>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-slate-500">DS Tái phủ:</span>
                      <strong className="font-mono text-slate-900 tabular-nums text-right">
                        {formatVND(currentRep.revenueReCover ?? 0, isPrivateMode)}
                      </strong>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                  <span>TC1 (40%)</span>
                  <strong className="font-mono text-emerald-700">
                    {formatVND(currentRep.revenue, isPrivateMode)}
                  </strong>
                </div>
              </div>

              {/* D2 TC2: Điểm Độ phủ */}
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-white shadow-2xs flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-red-600 shrink-0" />
                      <span>Điểm Độ phủ</span>
                    </span>
                    <span className="font-mono font-black text-red-700 bg-red-50 px-2 py-0.5 rounded-md border border-red-200 tabular-nums shrink-0">
                      {currentRep.scoreTC2.toFixed(4)} đ
                    </span>
                  </div>
                  <div className="mt-2 space-y-1 text-xs text-slate-600">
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
                      className="bg-red-500 h-full rounded-full transition-all"
                      style={{ width: `${Math.min(completionRate, 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                    <span>TC2 (50% · MM 60% / TP 40%)</span>
                    <strong className="text-red-700">{completionRate}% CT MM</strong>
                  </div>
                </div>
              </div>

              {/* D2 TC3: Điểm SKU */}
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-white shadow-2xs flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span>Điểm SKU</span>
                    </span>
                    <span className="font-mono font-black text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200 tabular-nums shrink-0">
                      {currentRep.scoreTC3.toFixed(4)} đ
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 mt-2.5 text-center">
                    <div className="bg-slate-50 rounded-lg py-1.5 px-1 border border-slate-200/70">
                      <div className="text-[10px] text-slate-500 font-semibold">SKU Mở mới</div>
                      <div className="text-sm font-black font-mono text-slate-900 tabular-nums">{currentRep.skuOpenNew ?? 0}</div>
                    </div>
                    <div className="bg-blue-50/70 rounded-lg py-1.5 px-1 border border-blue-200/70">
                      <div className="text-[10px] text-blue-700 font-bold">SKU Tái phủ</div>
                      <div className="text-sm font-black font-mono text-blue-800 tabular-nums">{currentRep.skuReCover ?? 0}</div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                  <span>BQ: <strong className="text-blue-700">{d2AvgSku.toFixed(2)}</strong> SKU/điểm</span>
                  <span>10% · Max 0.12đ</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
              {/* TC1 */}
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-white shadow-2xs flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>TC1: Mở Mới</span>
                    </span>
                    <span className="font-mono font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 tabular-nums shrink-0">
                      {currentRep.scoreTC1.toFixed(3)} đ
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between text-xs text-slate-600 mt-2">
                    <span>Thực hiện:</span>
                    <span className="font-mono tabular-nums">
                      <strong className="text-sm text-slate-900">{currentRep.openNew}</strong> / {target} điểm
                    </span>
                  </div>
                </div>
                <div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all"
                      style={{ width: `${Math.min(completionRate, 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                    <span>Tỷ trọng 60%</span>
                    <strong className="text-emerald-700">{completionRate}% Target</strong>
                  </div>
                </div>
              </div>

              {/* TC2 */}
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-white shadow-2xs flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span>TC2: Cơ Cấu SKU</span>
                    </span>
                    <span className="font-mono font-black text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200 tabular-nums shrink-0">
                      {currentRep.scoreTC2.toFixed(3)} đ
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 mt-2.5 text-center">
                    <div className="bg-slate-50 rounded-lg py-1.5 px-1 border border-slate-200/70">
                      <div className="text-[10px] text-slate-500 font-semibold">1 SKU</div>
                      <div className="text-sm font-black font-mono text-slate-900 tabular-nums">{currentRep.sku1}</div>
                    </div>
                    <div className="bg-slate-50 rounded-lg py-1.5 px-1 border border-slate-200/70">
                      <div className="text-[10px] text-slate-500 font-semibold">2-4 SKU</div>
                      <div className="text-sm font-black font-mono text-slate-900 tabular-nums">{currentRep.sku2_4}</div>
                    </div>
                    <div className="bg-blue-50/70 rounded-lg py-1.5 px-1 border border-blue-200/70">
                      <div className="text-[10px] text-blue-700 font-bold">&gt;4 SKU</div>
                      <div className="text-sm font-black font-mono text-blue-800 tabular-nums">{currentRep.skuGt4}</div>
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-slate-500 text-right">
                  Tỷ trọng 30%
                </div>
              </div>

              {/* TC3 */}
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-white shadow-2xs flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-red-600 shrink-0" />
                      <span>TC3: Doanh Số</span>
                    </span>
                    <span className="font-mono font-black text-red-700 bg-red-50 px-2 py-0.5 rounded-md border border-red-200 tabular-nums shrink-0">
                      {currentRep.scoreTC3.toFixed(3)} đ
                    </span>
                  </div>
                  <div className="mt-2 space-y-1 text-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-slate-500">Doanh số:</span>
                      <strong className="font-mono text-slate-900 tabular-nums text-right">
                        {formatVND(currentRep.revenue, isPrivateMode)}
                      </strong>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-slate-500">Tái phủ:</span>
                      <strong className="font-mono text-slate-900 tabular-nums">
                        {currentRep.reCover} điểm
                      </strong>
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-slate-500 text-right">
                  Tỷ trọng 10%
                </div>
              </div>
            </div>
          )}

          {/* Actionable Strategic Advice */}
          <div className="p-3.5 rounded-2xl bg-amber-50/85 border border-amber-200 text-xs space-y-1.5">
            <div className="font-extrabold text-amber-900 flex items-center gap-1.5">
              {adviceItems.length > 0 ? (
                <>
                  <Lightbulb className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Gợi Ý Cải Thiện Thứ Hạng</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-emerald-900">Hiệu Suất Xuất Sắc</span>
                </>
              )}
            </div>
            {adviceItems.length > 0 ? (
              <ul className="list-disc pl-4 space-y-1 text-slate-700 text-xs leading-relaxed">
                {adviceItems}
              </ul>
            ) : (
              <p className="text-xs text-emerald-800 leading-relaxed">
                Đã hoàn thành tốt cả 3 tiêu chí Mở mới, cơ cấu &gt;4 SKU và Tái phủ. Tiếp tục duy trì phong độ dẫn đầu!
              </p>
            )}
          </div>

          {/* Quick Actions (Quà Tặng & So Sánh) */}
          {(onCheckGifts || onCompareRep) && (
            <div className="grid grid-cols-2 gap-2">
              {onCheckGifts && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onCheckGifts(currentRep);
                  }}
                  className="min-h-[40px] px-3 py-2 bg-red-50 text-red-700 border border-red-200 rounded-xl hover:bg-red-100 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer active:scale-95 whitespace-nowrap"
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
                  className="min-h-[40px] px-3 py-2 text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 rounded-xl hover:bg-blue-100 flex items-center justify-center gap-1.5 transition-colors cursor-pointer active:scale-95 whitespace-nowrap"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
                  <span>So Sánh Nhân Sự</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Thumb-Friendly Sticky Modal Footer: Trước / Tiếp + Đóng */}
        <div className="bg-white px-3.5 py-3 sm:px-5 sm:py-3.5 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
          {salesReps.length > 1 ? (
            <div className="flex items-center gap-1.5 flex-1 sm:flex-none">
              <button
                type="button"
                onClick={handlePrevRep}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 min-h-[40px] sm:min-h-0 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-95 transition-all cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 shrink-0" />
                <span>Trước</span>
              </button>
              <button
                type="button"
                onClick={handleNextRep}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 min-h-[40px] sm:min-h-0 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-95 transition-all cursor-pointer"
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
            className="min-h-[40px] sm:min-h-0 px-5 py-2 text-xs font-extrabold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors cursor-pointer active:scale-95 shadow-xs text-center shrink-0"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
