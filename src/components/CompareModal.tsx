import React, { useState, useMemo } from 'react';
import { SalesRep } from '../types';
import { formatVND, formatScore } from '../utils/scoreCalculator';
import { getDisplayTerritory, isUnassignedRep } from '../utils/validateSalesData';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  LabelList,
} from 'recharts';
import {
  X,
  ArrowRightLeft,
  Trophy,
  Target,
  Layers,
  DollarSign,
  TrendingUp,
  Sparkles,
  Award,
  CheckCircle2,
  AlertCircle,
  BarChart2,
  Flame,
  User,
  Zap,
} from 'lucide-react';

interface CompareModalProps {
  salesReps: SalesRep[];
  initialRepAId?: string;
  initialRepBId?: string;
  isOpen: boolean;
  onClose: () => void;
  isPrivateMode: boolean;
  isD2?: boolean;
}

export const CompareModal: React.FC<CompareModalProps> = ({
  salesReps,
  initialRepAId,
  initialRepBId,
  isOpen,
  onClose,
  isPrivateMode,
  isD2 = false,
}) => {
  // Sort valid (assigned) reps by official rank for clean dropdown selection
  const sortedReps = useMemo(() => {
    return [...salesReps]
      .filter((r) => !isUnassignedRep(r))
      .sort((a, b) => a.currentRank - b.currentRank);
  }, [salesReps]);

  // Default selection: Rep A (initial or rank 1), Rep B (initial or rank 2)
  const [repAId, setRepAId] = useState<string>(() => {
    return initialRepAId || sortedReps[0]?.id || '';
  });

  const [repBId, setRepBId] = useState<string>(() => {
    if (initialRepBId && initialRepBId !== initialRepAId) return initialRepBId;
    return sortedReps[1]?.id || sortedReps[0]?.id || '';
  });

  const [chartView, setChartView] = useState<'scores' | 'volume' | 'sku' | 'radar'>('scores');

  // Update selection if initialRepAId or initialRepBId change when opening modal
  React.useEffect(() => {
    if (initialRepAId) setRepAId(initialRepAId);
    if (initialRepBId) setRepBId(initialRepBId);
  }, [initialRepAId, initialRepBId]);

  // Lock body scroll & close on ESC
  React.useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const repA = sortedReps.find((r) => r.id === repAId) || sortedReps[0];
  const repB = sortedReps.find((r) => r.id === repBId) || sortedReps[1] || sortedReps[0];

  if (!repA || !repB) return null;

  // Swap Rep A and Rep B
  const handleSwap = () => {
    const temp = repAId;
    setRepAId(repBId);
    setRepBId(temp);
  };

  // Helper quick selections
  const handleSelectTop1AsB = () => {
    if (sortedReps[0]) setRepBId(sortedReps[0].id);
  };

  const handleSelectNextRank = () => {
    const nextRep = sortedReps.find((r) => r.currentRank === repA.currentRank - 1);
    if (nextRep) setRepBId(nextRep.id);
  };

  // Calculate stats & differences
  const scoreDiff = repA.totalScore - repB.totalScore;
  const tc1Diff = repA.scoreTC1 - repB.scoreTC1;
  const tc2Diff = repA.scoreTC2 - repB.scoreTC2;
  const tc3Diff = repA.scoreTC3 - repB.scoreTC3;
  const openNewDiff = repA.openNew - repB.openNew;
  const revenueDiff = repA.revenue - repB.revenue;

  const repACompletion = repA.targetTotal > 0 ? Math.round((repA.openNew / repA.targetTotal) * 100) : 0;
  const repBCompletion = repB.targetTotal > 0 ? Math.round((repB.openNew / repB.targetTotal) * 100) : 0;

  const repASkuFactor = isD2
    ? (repA.skuOpenNew ?? 0) + (repA.skuReCover ?? 0)
    : repA.sku1 * 1.0 + repA.sku2_4 * 1.1 + repA.skuGt4 * 1.2;
  const repBSkuFactor = isD2
    ? (repB.skuOpenNew ?? 0) + (repB.skuReCover ?? 0)
    : repB.sku1 * 1.0 + repB.sku2_4 * 1.1 + repB.skuGt4 * 1.2;

  // Color constants
  const COLOR_A = '#DC2626'; // Red
  const COLOR_B = '#2563EB'; // Blue

  const repALabel = `${repA.name} (#${repA.currentRank})`;
  const repBLabel = `${repB.name} (#${repB.currentRank})`;

  // Chart Data: 1. Scores comparison
  const scoresChartData = isD2
    ? [
        {
          metric: 'Điểm Doanh số',
          repAValue: Number(repA.scoreTC1.toFixed(4)),
          repBValue: Number(repB.scoreTC1.toFixed(4)),
        },
        {
          metric: 'Điểm Độ phủ',
          repAValue: Number(repA.scoreTC2.toFixed(4)),
          repBValue: Number(repB.scoreTC2.toFixed(4)),
        },
        {
          metric: 'Điểm SKU',
          repAValue: Number(repA.scoreTC3.toFixed(4)),
          repBValue: Number(repB.scoreTC3.toFixed(4)),
        },
        {
          metric: 'Tổng Điểm',
          repAValue: Number(repA.totalScore.toFixed(4)),
          repBValue: Number(repB.totalScore.toFixed(4)),
        },
      ]
    : [
        {
          metric: 'TC1 - Mở mới (60%)',
          repAValue: Number(repA.scoreTC1.toFixed(4)),
          repBValue: Number(repB.scoreTC1.toFixed(4)),
        },
        {
          metric: 'TC2 - SKU (30%)',
          repAValue: Number(repA.scoreTC2.toFixed(4)),
          repBValue: Number(repB.scoreTC2.toFixed(4)),
        },
        {
          metric: 'TC3 - Doanh số (10%)',
          repAValue: Number(repA.scoreTC3.toFixed(4)),
          repBValue: Number(repB.scoreTC3.toFixed(4)),
        },
        {
          metric: 'Tổng Điểm Thi Đua',
          repAValue: Number(repA.totalScore.toFixed(4)),
          repBValue: Number(repB.totalScore.toFixed(4)),
        },
      ];

  // Chart Data: 2. Volume comparison (Open new, Target, Re-cover)
  const volumeChartData = [
    {
      metric: 'Target Giao',
      repAValue: repA.targetTotal,
      repBValue: repB.targetTotal,
    },
    {
      metric: isD2 ? 'KH Mở Mới' : 'Mở Mới Thực Tế',
      repAValue: repA.openNew,
      repBValue: repB.openNew,
    },
    {
      metric: isD2 ? 'KH Tái Phủ' : 'Tái Phủ',
      repAValue: repA.reCover,
      repBValue: repB.reCover,
    },
  ];

  // Chart Data: 3. SKU breakdown comparison
  const skuChartData = isD2
    ? [
        {
          metric: 'SKU Mở mới',
          repAValue: repA.skuOpenNew ?? 0,
          repBValue: repB.skuOpenNew ?? 0,
        },
        {
          metric: 'SKU Tái phủ',
          repAValue: repA.skuReCover ?? 0,
          repBValue: repB.skuReCover ?? 0,
        },
      ]
    : [
        {
          metric: '1 SKU (x1.0)',
          repAValue: repA.sku1,
          repBValue: repB.sku1,
        },
        {
          metric: '2-4 SKU (x1.1)',
          repAValue: repA.sku2_4,
          repBValue: repB.sku2_4,
        },
        {
          metric: '>4 SKU (x1.2)',
          repAValue: repA.skuGt4,
          repBValue: repB.skuGt4,
        },
      ];

  // Chart Data: 4. Radar Chart Normalized (0 - 100%)
  const maxScore = Math.max(repA.totalScore, repB.totalScore, 0.001);
  const maxOpen = Math.max(repA.openNew, repB.openNew, 1);
  const maxCover = Math.max(repA.reCover, repB.reCover, 1);
  const maxSku = Math.max(repASkuFactor, repBSkuFactor, 1);
  const maxRev = Math.max(repA.revenue, repB.revenue, 1);

  const radarChartData = [
    {
      subject: 'Tổng Điểm',
      [repA.name]: Math.round((repA.totalScore / maxScore) * 100),
      [repB.name]: Math.round((repB.totalScore / maxScore) * 100),
      fullMark: 100,
    },
    {
      subject: 'Mở Mới',
      [repA.name]: Math.round((repA.openNew / maxOpen) * 100),
      [repB.name]: Math.round((repB.openNew / maxOpen) * 100),
      fullMark: 100,
    },
    {
      subject: isD2 ? 'Tổng SKU' : 'Cơ Cấu SKU',
      [repA.name]: Math.round((repASkuFactor / maxSku) * 100),
      [repB.name]: Math.round((repBSkuFactor / maxSku) * 100),
      fullMark: 100,
    },
    {
      subject: 'Doanh Số',
      [repA.name]: Math.round((repA.revenue / maxRev) * 100),
      [repB.name]: Math.round((repB.revenue / maxRev) * 100),
      fullMark: 100,
    },
    {
      subject: 'Tái Phủ',
      [repA.name]: Math.round((repA.reCover / maxCover) * 100),
      [repB.name]: Math.round((repB.reCover / maxCover) * 100),
      fullMark: 100,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      id="compare-modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
    >
      <div
        className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden border-t sm:border border-slate-200 max-h-[94dvh] sm:max-h-[92vh] flex flex-col"
        id="compare-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-3.5 py-2.5 sm:p-5 flex items-start sm:items-center justify-between gap-2.5 sm:gap-3 border-b border-slate-800 shrink-0">
          <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-red-700 flex items-center justify-center text-white shrink-0">
              <ArrowRightLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2 id="compare-modal-title" className="text-base sm:text-lg font-bold flex flex-wrap items-center gap-2 leading-snug">
                <span>So Sánh Trực Tiếp 2 Nhân Sự</span>
                <span className="hidden sm:inline text-xs bg-red-900/70 text-red-100 font-semibold px-2 py-0.5 rounded-md border border-red-700">
                  Đối chiếu chỉ số
                </span>
              </h2>
              <p className="text-xs text-slate-300 mt-0.5 leading-snug sm:leading-relaxed">
                Đối chiếu 3 tiêu chí TC1, TC2, TC3, sản lượng mở mới, cơ cấu SKU và doanh số cạnh tranh
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] rounded-xl text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
            title="Đóng cửa sổ"
            aria-label="Đóng cửa sổ"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body (Scrollable) */}
        <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-5 flex-1 bg-slate-50">
          {/* Employee Selectors & Quick Swapper */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-3">
              {/* Rep A Selector */}
              <div className="space-y-1.5 min-w-0">
                <label htmlFor="compare-rep-a" className="text-xs font-bold text-red-700 flex items-center gap-1.5 uppercase tracking-wider">
                  <span className="w-3 h-3 rounded-full bg-red-700 inline-block shrink-0" />
                  <span>Nhân Viên A (Màu Đỏ):</span>
                </label>
                <select
                  id="compare-rep-a"
                  value={repAId}
                  onChange={(e) => setRepAId(e.target.value)}
                  className="w-full min-h-[44px] bg-red-50/50 border border-red-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-900 focus:border-red-700 transition-colors cursor-pointer"
                >
                  {sortedReps.map((r) => (
                    <option key={`a-${r.id}`} value={r.id}>
                      #{r.currentRank} - {r.name} ({getDisplayTerritory(r.territory)} • {r.region}) - {formatScore(r.totalScore, 4)} đ
                    </option>
                  ))}
                </select>
              </div>

              {/* Swap Button */}
              <div className="flex flex-col items-center justify-center pt-1 md:pt-5">
                <button
                  type="button"
                  onClick={handleSwap}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition-colors active:scale-95 cursor-pointer flex items-center gap-1.5 text-xs font-bold"
                  title="Đổi vị trí A và B"
                >
                  <ArrowRightLeft className="w-4 h-4 text-slate-700 shrink-0" />
                  <span className="md:hidden">Đổi vị trí A ↔ B</span>
                </button>
              </div>

              {/* Rep B Selector */}
              <div className="space-y-1.5 min-w-0">
                <label htmlFor="compare-rep-b" className="text-xs font-bold text-blue-700 flex items-center gap-1.5 uppercase tracking-wider">
                  <span className="w-3 h-3 rounded-full bg-blue-700 inline-block shrink-0" />
                  <span>Nhân Viên B (Màu Xanh):</span>
                </label>
                <select
                  id="compare-rep-b"
                  value={repBId}
                  onChange={(e) => setRepBId(e.target.value)}
                  className="w-full min-h-[44px] bg-blue-50/50 border border-blue-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-900 focus:border-blue-700 transition-colors cursor-pointer"
                >
                  {sortedReps.map((r) => (
                    <option key={`b-${r.id}`} value={r.id}>
                      #{r.currentRank} - {r.name} ({getDisplayTerritory(r.territory)} • {r.region}) - {formatScore(r.totalScore, 4)} đ
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Benchmark Chips */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
              <span className="text-slate-600 font-semibold">Gợi ý đối chiếu nhanh:</span>
              <button
                type="button"
                onClick={handleSelectTop1AsB}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-amber-50 text-amber-950 border border-amber-300 font-bold hover:bg-amber-100 transition-colors cursor-pointer flex items-center gap-1.5 text-xs whitespace-normal text-left"
              >
                <Trophy className="w-3.5 h-3.5 text-amber-800 shrink-0" />
                <span>Đối chiếu với Quán Quân (#1 {sortedReps[0]?.name})</span>
              </button>
              {repA.currentRank > 1 && (
                <button
                  type="button"
                  onClick={handleSelectNextRank}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-100 text-slate-800 border border-slate-300 font-semibold hover:bg-slate-200 transition-colors cursor-pointer flex items-center gap-1.5 text-xs whitespace-normal text-left"
                >
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>Đối chiếu với người xếp trên liền kề (#{repA.currentRank - 1})</span>
                </button>
              )}
            </div>
          </div>

          {/* Side-by-Side Head-to-Head Hero Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Card Rep A */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-red-200">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="w-12 h-12 rounded-xl bg-red-700 text-white font-black flex flex-col items-center justify-center shrink-0">
                    <span className="text-xs font-bold leading-none">#{repA.currentRank}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex flex-wrap items-center gap-1.5 leading-snug break-words">
                      <span>{repA.name}</span>
                      {repA.currentRank === 1 && (
                        <Sparkles className="w-4 h-4 text-amber-700 shrink-0" />
                      )}
                    </h3>
                    <div className="text-xs text-slate-600 mt-0.5 leading-relaxed break-words">
                      <span className="font-semibold text-slate-800">{getDisplayTerritory(repA.territory)}</span> · {repA.region}
                    </div>
                  </div>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <div className="text-xs font-bold text-red-700 uppercase">Điểm Thi Đua</div>
                  <div className="text-xl sm:text-2xl font-black font-mono tabular-nums text-red-800">
                    {formatScore(repA.totalScore, 4)} <span className="text-xs font-semibold">đ</span>
                  </div>
                </div>
              </div>

              {/* Quick Highlights Strip A (1-col on narrow mobile, 3-col on sm+ so numbers never truncate) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-100 text-left sm:text-center text-xs">
                <div className="bg-red-50/60 p-2.5 rounded-xl border border-red-200/80 min-w-0">
                  <span className="text-xs text-slate-600 font-semibold block">
                    {isD2 ? 'Điểm Doanh số' : 'TC1 (Mở Mới)'}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-red-800 text-sm block mt-0.5">
                    {formatScore(repA.scoreTC1, 4)} đ
                  </span>
                  <span className="text-xs text-slate-700 block mt-0.5 font-mono tabular-nums break-words">
                    {isD2 ? formatVND(repA.revenue, isPrivateMode) : `${repA.openNew}/${repA.targetTotal} (${repACompletion}%)`}
                  </span>
                </div>
                <div className="bg-red-50/60 p-2.5 rounded-xl border border-red-200/80 min-w-0">
                  <span className="text-xs text-slate-600 font-semibold block">
                    {isD2 ? 'Điểm Độ phủ' : 'TC2 (Cơ Cấu SKU)'}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-red-800 text-sm block mt-0.5">
                    {formatScore(repA.scoreTC2, 4)} đ
                  </span>
                  <span className="text-xs text-slate-700 block mt-0.5 font-mono tabular-nums break-words">
                    {isD2 ? `MM ${repA.openNew}/${repA.targetTotal} · TP ${repA.reCover}` : `${repA.sku1} | ${repA.sku2_4} | ${repA.skuGt4}`}
                  </span>
                </div>
                <div className="bg-red-50/60 p-2.5 rounded-xl border border-red-200/80 min-w-0">
                  <span className="text-xs text-slate-600 font-semibold block">
                    {isD2 ? 'Điểm SKU' : 'TC3 (Doanh Số)'}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-red-800 text-sm block mt-0.5">
                    {formatScore(repA.scoreTC3, 4)} đ
                  </span>
                  <span className="text-xs text-slate-700 block mt-0.5 font-mono tabular-nums break-words">
                    {isD2 ? `MM ${repA.skuOpenNew ?? 0} | TP ${repA.skuReCover ?? 0}` : formatVND(repA.revenue, isPrivateMode)}
                  </span>
                </div>
              </div>
            </div>

            {/* Card Rep B */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-blue-200">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="w-12 h-12 rounded-xl bg-blue-700 text-white font-black flex flex-col items-center justify-center shrink-0">
                    <span className="text-xs font-bold leading-none">#{repB.currentRank}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-extrabold text-slate-900 text-base sm:text-lg flex flex-wrap items-center gap-1.5 leading-snug break-words">
                      <span>{repB.name}</span>
                      {repB.currentRank === 1 && (
                        <Sparkles className="w-4 h-4 text-amber-700 shrink-0" />
                      )}
                    </h3>
                    <div className="text-xs text-slate-600 mt-0.5 leading-relaxed break-words">
                      <span className="font-semibold text-slate-800">{getDisplayTerritory(repB.territory)}</span> · {repB.region}
                    </div>
                  </div>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <div className="text-xs font-bold text-blue-700 uppercase">Điểm Thi Đua</div>
                  <div className="text-xl sm:text-2xl font-black font-mono tabular-nums text-blue-800">
                    {formatScore(repB.totalScore, 4)} <span className="text-xs font-semibold">đ</span>
                  </div>
                </div>
              </div>

              {/* Quick Highlights Strip B */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-100 text-left sm:text-center text-xs">
                <div className="bg-blue-50/60 p-2.5 rounded-xl border border-blue-200/80 min-w-0">
                  <span className="text-xs text-slate-600 font-semibold block">
                    {isD2 ? 'Điểm Doanh số' : 'TC1 (Mở Mới)'}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-blue-800 text-sm block mt-0.5">
                    {formatScore(repB.scoreTC1, 4)} đ
                  </span>
                  <span className="text-xs text-slate-700 block mt-0.5 font-mono tabular-nums break-words">
                    {isD2 ? formatVND(repB.revenue, isPrivateMode) : `${repB.openNew}/${repB.targetTotal} (${repBCompletion}%)`}
                  </span>
                </div>
                <div className="bg-blue-50/60 p-2.5 rounded-xl border border-blue-200/80 min-w-0">
                  <span className="text-xs text-slate-600 font-semibold block">
                    {isD2 ? 'Điểm Độ phủ' : 'TC2 (Cơ Cấu SKU)'}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-blue-800 text-sm block mt-0.5">
                    {formatScore(repB.scoreTC2, 4)} đ
                  </span>
                  <span className="text-xs text-slate-700 block mt-0.5 font-mono tabular-nums break-words">
                    {isD2 ? `MM ${repB.openNew}/${repB.targetTotal} · TP ${repB.reCover}` : `${repB.sku1} | ${repB.sku2_4} | ${repB.skuGt4}`}
                  </span>
                </div>
                <div className="bg-blue-50/60 p-2.5 rounded-xl border border-blue-200/80 min-w-0">
                  <span className="text-xs text-slate-600 font-semibold block">
                    {isD2 ? 'Điểm SKU' : 'TC3 (Doanh Số)'}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-blue-800 text-sm block mt-0.5">
                    {formatScore(repB.scoreTC3, 4)} đ
                  </span>
                  <span className="text-xs text-slate-700 block mt-0.5 font-mono tabular-nums break-words">
                    {isD2 ? `MM ${repB.skuOpenNew ?? 0} | TP ${repB.skuReCover ?? 0}` : formatVND(repB.revenue, isPrivateMode)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Delta Gap Banner */}
          <div className="bg-slate-900 text-white rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
                <Flame className="w-4 h-4" />
              </div>
              <div className="text-xs sm:text-sm min-w-0">
                <div className="font-bold text-slate-100 break-words">
                  {scoreDiff > 0 ? (
                    <>
                      <strong className="text-red-300">{repA.name}</strong> đang dẫn trước{' '}
                      <strong className="text-blue-300">{repB.name}</strong>
                    </>
                  ) : scoreDiff < 0 ? (
                    <>
                      <strong className="text-blue-300">{repB.name}</strong> đang dẫn trước{' '}
                      <strong className="text-red-300">{repA.name}</strong>
                    </>
                  ) : (
                    <>Hai nhân sự đang bằng điểm số thi đua!</>
                  )}
                </div>
                <p className="text-xs text-slate-300 mt-1 break-words">
                  Chênh lệch tổng điểm: <strong className="text-amber-300 font-mono tabular-nums">{Math.abs(scoreDiff).toFixed(4)} đ</strong> ·
                  Chênh lệch mở mới: <strong className="text-white font-mono tabular-nums">{Math.abs(openNewDiff)} điểm bán</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
              <span className="text-xs font-mono tabular-nums font-bold bg-white/10 px-3 py-1.5 rounded-lg border border-white/15">
                Δ = {scoreDiff >= 0 ? `+${scoreDiff.toFixed(4)}` : scoreDiff.toFixed(4)} đ
              </span>
            </div>
          </div>

          {/* Visual Comparative Charts Section */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-red-600" />
                <h4 className="text-sm font-bold text-slate-900">
                  Biểu Đồ Đối Chiếu Các Chỉ Số Thi Đua Cạnh Nhau
                </h4>
              </div>

              {/* Chart Subtabs */}
              <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setChartView('scores')}
                  className={`min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-normal text-center ${
                    chartView === 'scores'
                      ? 'bg-white text-slate-900 border border-slate-200'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  3 Tiêu Chí &amp; Tổng Điểm
                </button>
                <button
                  type="button"
                  onClick={() => setChartView('volume')}
                  className={`min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-normal text-center ${
                    chartView === 'volume'
                      ? 'bg-white text-slate-900 border border-slate-200'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  Mở Mới &amp; Target
                </button>
                <button
                  type="button"
                  onClick={() => setChartView('sku')}
                  className={`min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-normal text-center ${
                    chartView === 'sku'
                      ? 'bg-white text-slate-900 border border-slate-200'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  Cơ Cấu SKU
                </button>
                <button
                  type="button"
                  onClick={() => setChartView('radar')}
                  className={`min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-normal text-center ${
                    chartView === 'radar'
                      ? 'bg-white text-slate-900 border border-slate-200'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  Biểu Đồ Năng Lực
                </button>
              </div>
            </div>

            {/* Render Selected Chart */}
            <div className="h-72 w-full pt-2">
              {chartView === 'scores' && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={scoresChartData} margin={{ top: 20, right: 20, left: 0, bottom: 20 }} barGap={6}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis
                      dataKey="metric"
                      tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }}
                      interval={0}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      tickFormatter={(v) => `${v}đ`}
                      domain={[0, (dataMax: number) => Number((dataMax * 1.18).toFixed(2)) || 1]}
                    />
                    <Tooltip
                      formatter={(value: any, name: any) => [
                        `${Number(value).toFixed(4)} đ`,
                        String(name),
                      ]}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #CBD5E1',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                        fontSize: '12px',
                      }}
                    />
                    <Legend
                      verticalAlign="top"
                      height={36}
                      wrapperStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                    />
                    <Bar dataKey="repAValue" name={repALabel} fill={COLOR_A} radius={[6, 6, 0, 0]} maxBarSize={45}>
                      <LabelList
                        dataKey="repAValue"
                        position="top"
                        formatter={(v: any) => Number(v).toFixed(3)}
                        style={{ fill: '#B91C1C', fontSize: 12, fontWeight: 700 }}
                      />
                    </Bar>
                    <Bar dataKey="repBValue" name={repBLabel} fill={COLOR_B} radius={[6, 6, 0, 0]} maxBarSize={45}>
                      <LabelList
                        dataKey="repBValue"
                        position="top"
                        formatter={(v: any) => Number(v).toFixed(3)}
                        style={{ fill: '#1D4ED8', fontSize: 12, fontWeight: 700 }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}

              {chartView === 'volume' && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={volumeChartData} margin={{ top: 20, right: 20, left: 0, bottom: 20 }} barGap={6}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis
                      dataKey="metric"
                      tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }}
                      interval={0}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      tickFormatter={(v) => `${v} điểm`}
                      domain={[0, (dataMax: number) => Math.ceil(dataMax * 1.18) || 10]}
                    />
                    <Tooltip
                      formatter={(value: any, name: any) => [`${value} điểm bán`, String(name)]}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #CBD5E1',
                        fontSize: '12px',
                      }}
                    />
                    <Legend
                      verticalAlign="top"
                      height={36}
                      wrapperStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                    />
                    <Bar dataKey="repAValue" name={repALabel} fill={COLOR_A} radius={[6, 6, 0, 0]} maxBarSize={45}>
                      <LabelList
                        dataKey="repAValue"
                        position="top"
                        style={{ fill: '#B91C1C', fontSize: 11, fontWeight: 700 }}
                      />
                    </Bar>
                    <Bar dataKey="repBValue" name={repBLabel} fill={COLOR_B} radius={[6, 6, 0, 0]} maxBarSize={45}>
                      <LabelList
                        dataKey="repBValue"
                        position="top"
                        style={{ fill: '#1D4ED8', fontSize: 11, fontWeight: 700 }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}

              {chartView === 'sku' && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={skuChartData} margin={{ top: 20, right: 20, left: 0, bottom: 20 }} barGap={6}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis
                      dataKey="metric"
                      tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }}
                      interval={0}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      tickFormatter={(v) => `${v} ĐB`}
                      domain={[0, (dataMax: number) => Math.ceil(dataMax * 1.18) || 10]}
                    />
                    <Tooltip
                      formatter={(value: any, name: any) => [`${value} điểm bán`, String(name)]}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #CBD5E1',
                        fontSize: '12px',
                      }}
                    />
                    <Legend
                      verticalAlign="top"
                      height={36}
                      wrapperStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                    />
                    <Bar dataKey="repAValue" name={repALabel} fill={COLOR_A} radius={[6, 6, 0, 0]} maxBarSize={45}>
                      <LabelList
                        dataKey="repAValue"
                        position="top"
                        style={{ fill: '#B91C1C', fontSize: 11, fontWeight: 700 }}
                      />
                    </Bar>
                    <Bar dataKey="repBValue" name={repBLabel} fill={COLOR_B} radius={[6, 6, 0, 0]} maxBarSize={45}>
                      <LabelList
                        dataKey="repBValue"
                        position="top"
                        style={{ fill: '#1D4ED8', fontSize: 11, fontWeight: 700 }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}

              {chartView === 'radar' && (
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart outerRadius={90} data={radarChartData}>
                    <PolarGrid stroke="#CBD5E1" />
                    <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12, fill: '#334155', fontWeight: 600 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Radar
                      name={repA.name}
                      dataKey={repA.name}
                      stroke={COLOR_A}
                      fill={COLOR_A}
                      fillOpacity={0.4}
                    />
                    <Radar
                      name={repB.name}
                      dataKey={repB.name}
                      stroke={COLOR_B}
                      fill={COLOR_B}
                      fillOpacity={0.4}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 'bold', paddingTop: '10px' }} />
                    <Tooltip formatter={(v: any) => [`${v}% công suất`, '']} />
                  </RadarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Detailed Side-by-Side Comparison Matrix */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-100 p-3.5 sm:p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Target className="w-4 h-4 text-red-700 shrink-0" />
                <span>Bảng Đối Chiếu Chi Tiết Từng Chỉ Số</span>
              </h4>
              <span className="text-xs text-slate-600 hidden sm:inline">
                Huy hiệu <span className="text-emerald-700 font-bold">Vượt trội</span> đánh dấu chỉ số cao hơn
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left min-w-[540px]">
                <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 uppercase text-xs">
                  <tr>
                    <th scope="col" className="py-3 px-4 w-1/3">Chỉ Số Đánh Giá</th>
                    <th scope="col" className="py-3 px-4 text-center w-1/3 text-red-800 bg-red-50/50">
                      {repA.name} (#{repA.currentRank})
                    </th>
                    <th scope="col" className="py-3 px-4 text-center w-1/3 text-blue-800 bg-blue-50/50">
                      {repB.name} (#{repB.currentRank})
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {/* Total Score */}
                  <tr className="bg-amber-50/50 font-bold">
                    <td className="py-3 px-4 text-slate-900 font-black">
                      <div className="flex items-center gap-1.5">
                        <Trophy className="w-4 h-4 text-amber-700 shrink-0" />
                        <span>ĐIỂM THI ĐUA TỔNG</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center font-mono tabular-nums text-sm bg-red-50/20">
                      <span className="text-red-800 font-black">{formatScore(repA.totalScore, 4)} đ</span>
                      {scoreDiff > 0 && (
                        <span className="ml-1.5 text-xs text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md inline-block font-bold">
                          +{scoreDiff.toFixed(4)}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center font-mono tabular-nums text-sm bg-blue-50/20">
                      <span className="text-blue-800 font-black">{formatScore(repB.totalScore, 4)} đ</span>
                      {scoreDiff < 0 && (
                        <span className="ml-1.5 text-xs text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md inline-block font-bold">
                          +{Math.abs(scoreDiff).toFixed(4)}
                        </span>
                      )}
                    </td>
                  </tr>

                  {/* TC1 Breakdown */}
                  <tr>
                    <td className="py-2.5 px-4 font-semibold text-slate-800">
                      <div className="text-red-800 font-bold">
                        {isD2 ? '1. Điểm Doanh số (TC1)' : '1. Điểm TC1 - Mở Mới (60%)'}
                      </div>
                      <span className="text-xs text-slate-600 block mt-0.5">
                        {isD2
                          ? 'Công thức: ((DS MM + DS TP) / (Target * 2.5tr)) * 40%'
                          : 'Công thức: (Mở mới / Target) * 60%'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono tabular-nums font-bold text-red-800">
                      {formatScore(repA.scoreTC1, 4)} đ
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono tabular-nums font-bold text-blue-800">
                      {formatScore(repB.scoreTC1, 4)} đ
                    </td>
                  </tr>

                  {/* Open New / Revenue details */}
                  <tr className="bg-slate-50/60">
                    <td className="py-2.5 px-4 text-slate-700 pl-6">
                      {isD2 ? '• Tổng Doanh số (MM + TP)' : '• Thực hiện Mở mới / Target'}
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono tabular-nums">
                      {isD2 ? (
                        <strong className="text-slate-900">{formatVND(repA.revenue, isPrivateMode)}</strong>
                      ) : (
                        <><strong>{repA.openNew}</strong> / {repA.targetTotal} điểm ({repACompletion}%)</>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono tabular-nums">
                      {isD2 ? (
                        <strong className="text-slate-900">{formatVND(repB.revenue, isPrivateMode)}</strong>
                      ) : (
                        <><strong>{repB.openNew}</strong> / {repB.targetTotal} điểm ({repBCompletion}%)</>
                      )}
                    </td>
                  </tr>

                  {/* TC2 Breakdown */}
                  <tr>
                    <td className="py-2.5 px-4 font-semibold text-slate-800">
                      <div className="text-blue-800 font-bold">
                        {isD2 ? '2. Điểm Độ phủ (TC2)' : '2. Điểm TC2 - Cơ Cấu SKU (30%)'}
                      </div>
                      <span className="text-xs text-slate-600 block mt-0.5">
                        {isD2
                          ? 'Công thức: [(KH MM / Target × 60%) + (KH TP / Target × 40%)] × 50%'
                          : 'Công thức: (Hệ số SKU / Mở mới) * 30%'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono tabular-nums font-bold text-red-800">
                      {formatScore(repA.scoreTC2, 4)} đ
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono tabular-nums font-bold text-blue-800">
                      {formatScore(repB.scoreTC2, 4)} đ
                    </td>
                  </tr>

                  {/* Coverage / SKU Details */}
                  <tr className="bg-slate-50/60">
                    <td className="py-2.5 px-4 text-slate-700 pl-6">
                      {isD2 ? '• KH Mở mới / Target & KH Tái phủ' : '• Phân bổ SKU (1 | 2-4 | >4)'}
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono tabular-nums">
                      {isD2
                        ? `${repA.openNew}/${repA.targetTotal} (${repACompletion}%) · TP: ${repA.reCover}`
                        : `${repA.sku1} | ${repA.sku2_4} | ${repA.skuGt4} (Hệ số: ${repASkuFactor.toFixed(1)})`}
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono tabular-nums">
                      {isD2
                        ? `${repB.openNew}/${repB.targetTotal} (${repBCompletion}%) · TP: ${repB.reCover}`
                        : `${repB.sku1} | ${repB.sku2_4} | ${repB.skuGt4} (Hệ số: ${repBSkuFactor.toFixed(1)})`}
                    </td>
                  </tr>

                  {/* TC3 Breakdown */}
                  <tr>
                    <td className="py-2.5 px-4 font-semibold text-slate-800">
                      <div className="text-emerald-800 font-bold">
                        {isD2 ? '3. Điểm SKU (TC3)' : '3. Điểm TC3 - Doanh Số (10%)'}
                      </div>
                      <span className="text-xs text-slate-600 block mt-0.5">
                        {isD2
                          ? 'Công thức: min((Tổng SKU / Tổng KH) / 2, 120%) × 10%'
                          : 'Công thức: (Doanh số / (Target * 1.4tr)) * 10%'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono tabular-nums font-bold text-red-800">
                      {formatScore(repA.scoreTC3, 4)} đ
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono tabular-nums font-bold text-blue-800">
                      {formatScore(repB.scoreTC3, 4)} đ
                    </td>
                  </tr>

                  {/* SKU / Revenue Details */}
                  <tr className="bg-slate-50/60">
                    <td className="py-2.5 px-4 text-slate-700 pl-6">
                      {isD2 ? '• SKU Mở mới / SKU Tái phủ' : '• Doanh số thực hiện (VNĐ)'}
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono tabular-nums font-semibold text-slate-900">
                      {isD2
                        ? `${repA.skuOpenNew ?? 0} MM / ${repA.skuReCover ?? 0} TP`
                        : formatVND(repA.revenue, isPrivateMode)}
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono tabular-nums font-semibold text-slate-900">
                      {isD2
                        ? `${repB.skuOpenNew ?? 0} MM / ${repB.skuReCover ?? 0} TP`
                        : formatVND(repB.revenue, isPrivateMode)}
                    </td>
                  </tr>

                  {/* Re-cover / DS Split Details */}
                  <tr>
                    <td className="py-2.5 px-4 text-slate-700 pl-6">
                      {isD2 ? '• Chi tiết DS Mở mới / DS Tái phủ' : '• Tái phủ điểm bán cũ'}
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono tabular-nums">
                      {isD2
                        ? `${formatVND(repA.revenueOpenNew ?? 0, isPrivateMode)} / ${formatVND(repA.revenueReCover ?? 0, isPrivateMode)}`
                        : `${repA.reCover} điểm bán`}
                    </td>
                    <td className="py-2.5 px-4 text-center font-mono tabular-nums">
                      {isD2
                        ? `${formatVND(repB.revenueOpenNew ?? 0, isPrivateMode)} / ${formatVND(repB.revenueReCover ?? 0, isPrivateMode)}`
                        : `${repB.reCover} điểm bán`}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:p-4 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0">
          <div className="text-xs text-slate-600">
            Dữ liệu được cập nhật và đồng bộ theo thời gian thực từ cơ sở dữ liệu HMB Miền Nam
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] sm:min-h-[40px] px-5 py-2 bg-slate-900 hover:bg-black text-white font-bold rounded-xl text-xs sm:text-sm transition-colors cursor-pointer shrink-0"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
