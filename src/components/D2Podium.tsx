import React from 'react';
import { SalesRep } from '../types';
import { formatVND } from '../utils/scoreCalculator';
import {
  Trophy,
  ArrowRightLeft,
  Award,
  CheckCircle2,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  Clock,
  Share2,
} from 'lucide-react';

interface D2PodiumProps {
  salesReps: SalesRep[];
  isPrivateMode: boolean;
  onSelectRep: (rep: SalesRep) => void;
  onCompareTop?: (repA: SalesRep, repB: SalesRep) => void;
  onShareTop?: () => void;
}

interface D2RankTier {
  rank: number;
  label: string;
  shortLabel: string;
  emoji: string;
}

const D2_RANK_TIERS: D2RankTier[] = [
  {
    rank: 1,
    label: 'TOP 1 · DẪN ĐẦU',
    shortLabel: 'Hạng #1 · Dẫn Đầu',
    emoji: '🥇',
  },
  {
    rank: 2,
    label: 'TOP 2',
    shortLabel: 'Hạng #2',
    emoji: '🥈',
  },
  {
    rank: 3,
    label: 'TOP 3',
    shortLabel: 'Hạng #3',
    emoji: '🥉',
  },
  {
    rank: 4,
    label: 'KHUYẾN KHÍCH · TOP 4',
    shortLabel: 'Khuyến Khích · #4',
    emoji: '🏅',
  },
  {
    rank: 5,
    label: 'KHUYẾN KHÍCH · TOP 5',
    shortLabel: 'Khuyến Khích · #5',
    emoji: '🏅',
  },
];

const getD2TotalSku = (rep: SalesRep): number => {
  if (typeof rep.skuOpenNew === 'number' || typeof rep.skuReCover === 'number') {
    return (rep.skuOpenNew ?? 0) + (rep.skuReCover ?? 0);
  }
  return rep.sku1 + rep.sku2_4 + rep.skuGt4;
};

const getOpenNewPct = (rep: SalesRep): number => {
  if (rep.targetTotal <= 0) return 0;
  return Math.round((rep.openNew / rep.targetTotal) * 100);
};

const isD2Qualified = (rep: SalesRep): boolean => {
  return rep.targetTotal > 0 && rep.openNew >= rep.targetTotal;
};

export const D2Podium: React.FC<D2PodiumProps> = ({
  salesReps,
  isPrivateMode,
  onSelectRep,
  onCompareTop,
  onShareTop,
}) => {
  const activeTop5 = salesReps
    .filter((r) => r.name && r.name.trim() !== '' && r.name.trim() !== '(Trống)')
    .slice(0, 5);

  if (activeTop5.length < 3) return null;

  const first = { tier: D2_RANK_TIERS[0], rep: activeTop5[0] };
  const second = { tier: D2_RANK_TIERS[1], rep: activeTop5[1] };
  const third = { tier: D2_RANK_TIERS[2], rep: activeTop5[2] };
  const runnersUp = activeTop5.slice(3, 5).map((rep, idx) => ({
    tier: D2_RANK_TIERS[3 + idx],
    rep,
  }));

  const totalTop5OpenNew = activeTop5.reduce((sum, r) => sum + r.openNew, 0);
  const totalTop5ReCover = activeTop5.reduce((sum, r) => sum + r.reCover, 0);
  const totalTop5Revenue = activeTop5.reduce((sum, r) => sum + r.revenue, 0);
  const avgTop5Score =
    activeTop5.length > 0
      ? activeTop5.reduce((sum, r) => sum + r.totalScore, 0) / activeTop5.length
      : 0;

  const renderRankDeltaChip = (rep: SalesRep) => {
    if (!rep.hasBaseline) return null;
    if (rep.previousRank === null) {
      return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200">
          Mới
        </span>
      );
    }
    const delta = rep.rankDelta ?? 0;
    if (delta > 0) {
      return (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-extrabold tabular-nums bg-emerald-50 text-emerald-700 border border-emerald-200">
          <TrendingUp className="w-2.5 h-2.5" />+{delta}
        </span>
      );
    }
    if (delta < 0) {
      return (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-extrabold tabular-nums bg-red-50 text-red-600 border border-red-200">
          <TrendingDown className="w-2.5 h-2.5" />
          {delta}
        </span>
      );
    }
    return null;
  };

  const renderQualificationTag = (rep: SalesRep) => {
    const qualified = isD2Qualified(rep);
    const pct = getOpenNewPct(rep);
    if (qualified) {
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
          <CheckCircle2 className="w-3 h-3 shrink-0" />
          Đạt {pct}% CT
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
        <Clock className="w-3 h-3 shrink-0" />
        Đạt {pct}% CT
      </span>
    );
  };

  const getMobileCardTone = (rank: number) => {
    if (rank === 1) {
      return {
        wrapper: 'bg-red-50/70 border-2 border-red-500 hover:bg-red-50',
        badge: 'bg-red-600 text-white border-red-700',
        titleColor: 'text-red-700',
      };
    }
    if (rank === 2) {
      return {
        wrapper: 'bg-slate-50 border-2 border-slate-300 hover:bg-slate-100/80',
        badge: 'bg-slate-700 text-white border-slate-800',
        titleColor: 'text-slate-800',
      };
    }
    return {
      wrapper: 'bg-orange-50/70 border-2 border-orange-300 hover:bg-orange-50',
      badge: 'bg-orange-600 text-white border-orange-700',
      titleColor: 'text-orange-800',
    };
  };

  return (
    <section
      className="bg-white rounded-xl shadow-sm border border-slate-200 p-3.5 sm:p-6 flex flex-col"
      id="d2-podium-section"
      aria-labelledby="d2-top3-title"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 font-semibold mb-1.5">
            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-bold">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              Đang diễn ra · 01/11 – 31/12
            </span>
            <span aria-hidden="true">·</span>
            <span>Top Mở Mới Miền Nam – Đợt 2</span>
          </div>

          <h2
            id="d2-top3-title"
            className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5 text-balance"
          >
            <span className="p-2 rounded-xl bg-amber-100 text-amber-700 shrink-0">
              <Trophy className="w-5 h-5 sm:w-6 sm:h-6" />
            </span>
            <span>Top 3 TDV Đang Thực Hiện Tốt Nhất</span>
          </h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            Bảng xếp hạng dẫn đầu cập nhật trực tiếp từ Google Sheets cùng 02 vị trí khuyến khích ngay phía sau. Nhấp vào từng thẻ để xem chi tiết.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onShareTop && (
            <button
              type="button"
              onClick={onShareTop}
              className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg transition-colors active:scale-95 flex items-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap"
              title="Chia sẻ bảng xếp hạng Top theo tổng hoặc theo khu vực"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>Chia sẻ Top</span>
            </button>
          )}
          {onCompareTop && (
            <button
              type="button"
              onClick={() => onCompareTop(first.rep, second.rep)}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold rounded-lg transition-colors active:scale-95 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title={`So sánh trực tiếp ${first.rep.name} và ${second.rep.name}`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              <span>Đối Chiếu #1 vs #2</span>
            </button>
          )}
        </div>
      </div>

      {/* MOBILE VIEW: TOP 3 STACKED CARDS */}
      <div className="flex flex-col gap-3 mt-4 sm:hidden">
        {[first, second, third].map(({ tier, rep }) => {
          const tone = getMobileCardTone(tier.rank);
          const totalSku = getD2TotalSku(rep);

          return (
            <div
              key={`d2-mobile-${tier.rank}-${rep.id}`}
              onClick={() => onSelectRep(rep)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectRep(rep);
                }
              }}
              role="button"
              tabIndex={0}
              className={`rounded-xl p-3.5 transition-all cursor-pointer group flex flex-col gap-2.5 ${tone.wrapper}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <div
                    className={`w-10 h-10 rounded-xl border flex flex-col items-center justify-center shrink-0 font-mono tabular-nums ${tone.badge}`}
                  >
                    <span className="text-xs leading-none">{tier.emoji}</span>
                    <span className="text-xs font-black leading-tight mt-0.5">#{rep.currentRank}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`text-[11px] font-black uppercase tracking-wide leading-snug ${tone.titleColor}`}
                      >
                        {tier.label}
                      </span>
                      {renderRankDeltaChip(rep)}
                    </div>
                    <h3 className="font-extrabold text-slate-900 text-base leading-snug mt-0.5 break-words">
                      {rep.name}
                    </h3>
                    <p className="text-xs text-slate-600 font-medium mt-0.5">
                      <span>{rep.region}</span>
                      {rep.territory && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-500">{rep.territory}</span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              </div>

              <div className="flex items-center justify-between gap-2 bg-white/85 rounded-lg px-3 py-2 border border-slate-200/70">
                <div className="flex items-center gap-1.5">
                  {renderQualificationTag(rep)}
                </div>
                <span className="text-xs font-mono tabular-nums font-black text-red-600">
                  {rep.totalScore.toFixed(4)} đ
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/60 text-xs">
                <div>
                  <span className="text-[11px] text-slate-500 block">Mở mới · Tái phủ</span>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {rep.openNew}/{rep.targetTotal} MM · {rep.reCover} TP
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-500 block">Tổng SKU</span>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {totalSku} SKU
                  </span>
                </div>
                <div className="col-span-2 pt-1.5 border-t border-slate-200/50 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">Tổng DS (MM + TP)</span>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {formatVND(rep.revenue, isPrivateMode)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* DESKTOP / TABLET VIEW: TOP 3 PODIUM PEDESTAL */}
      <div className="hidden sm:flex justify-center items-end gap-4 md:gap-6 mt-6 mb-2 pt-2 pb-2">
        {/* RANK 2 (Left - Silver) */}
        <div
          onClick={() => onSelectRep(second.rep)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectRep(second.rep);
            }
          }}
          role="button"
          tabIndex={0}
          className="flex flex-col items-center flex-1 max-w-[250px] cursor-pointer group min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded-xl"
          title={`Xem chi tiết của ${second.rep.name}`}
        >
          <div className="w-full flex flex-col items-center text-center mb-2.5">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1">
              <span>{second.tier.emoji}</span>
              <span>{second.tier.shortLabel}</span>
              {renderRankDeltaChip(second.rep)}
            </span>
            <div className="w-full px-3 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl group-hover:border-slate-400 group-hover:bg-slate-100 transition-all shadow-xs min-h-[84px] flex flex-col items-center justify-center">
              <div className="font-extrabold text-slate-900 text-sm md:text-base leading-tight group-hover:text-red-600 transition-colors break-words">
                {second.rep.name}
              </div>
              <div className="text-[11px] text-slate-600 font-semibold mt-1">
                {second.rep.region}
                {second.rep.territory ? ` · ${second.rep.territory}` : ''}
              </div>
              <div className="mt-1.5">{renderQualificationTag(second.rep)}</div>
            </div>
          </div>

          <div className="min-h-[132px] w-full bg-slate-300 group-hover:bg-slate-300/90 rounded-t-xl flex flex-col items-center justify-center text-slate-800 font-bold shadow-xs transition-colors p-2.5 text-center">
            <span className="text-xl font-black leading-none mb-1.5 font-mono tabular-nums">
              #{second.rep.currentRank}
            </span>
            <div className="text-[11px] text-slate-900 font-bold leading-tight font-mono tabular-nums">
              Điểm: <span className="font-black">{second.rep.totalScore.toFixed(4)} đ</span>
            </div>
            <div className="text-[11px] text-slate-800 font-bold leading-tight mt-1 font-mono tabular-nums">
              MM: <span className="font-black">{second.rep.openNew}</span>
              <span className="text-[10px] text-slate-600 font-normal">/{second.rep.targetTotal}</span>
              <span className="mx-1 text-slate-500">·</span>
              <span>TP: {second.rep.reCover}</span>
              <span className="mx-1 text-slate-500">·</span>
              <span>SKU: {getD2TotalSku(second.rep)}</span>
            </div>
            <div className="text-[11px] text-slate-900 font-mono tabular-nums font-bold mt-2 bg-white/85 px-2 py-0.5 rounded leading-tight w-full truncate">
              {formatVND(second.rep.revenue, isPrivateMode)}
            </div>
          </div>
        </div>

        {/* RANK 1 (Center - Crimson) */}
        <div
          onClick={() => onSelectRep(first.rep)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectRep(first.rep);
            }
          }}
          role="button"
          tabIndex={0}
          className="flex flex-col items-center flex-1 max-w-[290px] cursor-pointer group min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded-xl"
          title={`Xem chi tiết của ${first.rep.name}`}
        >
          <div className="w-full flex flex-col items-center text-center mb-2.5">
            <div className="flex items-center justify-center gap-1 mb-1.5 text-xs font-black uppercase tracking-wider text-amber-800">
              <span>{first.tier.emoji}</span>
              <span>{first.tier.shortLabel}</span>
              {renderRankDeltaChip(first.rep)}
            </div>
            <div className="w-full px-3.5 py-3 bg-red-50/90 border-2 border-red-500 rounded-xl group-hover:border-red-600 group-hover:bg-red-100/80 transition-all shadow-sm min-h-[94px] flex flex-col items-center justify-center">
              <div className="font-black text-red-700 text-base md:text-lg leading-tight tracking-tight break-words">
                {first.rep.name}
              </div>
              <div className="text-xs text-red-950 font-bold mt-1">
                {first.rep.region}
                {first.rep.territory ? ` · ${first.rep.territory}` : ''}
              </div>
              <div className="mt-1.5">{renderQualificationTag(first.rep)}</div>
            </div>
          </div>

          <div className="min-h-[164px] w-full bg-red-600 group-hover:bg-red-700 rounded-t-xl flex flex-col items-center justify-center text-white font-bold shadow-md transition-colors p-3 text-center">
            <span className="text-2xl font-black leading-none mb-1.5 font-mono tabular-nums">
              #{first.rep.currentRank}
            </span>
            <div className="text-xs text-amber-200 font-black leading-tight font-mono tabular-nums">
              Điểm: {first.rep.totalScore.toFixed(4)} đ
            </div>
            <div className="text-xs text-white font-bold leading-tight mt-1 font-mono tabular-nums">
              MM: <span className="text-amber-200 font-black">{first.rep.openNew}</span>
              <span className="text-[11px] text-red-100 font-normal">/{first.rep.targetTotal}</span>
              <span className="mx-1 text-red-200">·</span>
              <span>TP: {first.rep.reCover}</span>
              <span className="mx-1 text-red-200">·</span>
              <span>SKU: {getD2TotalSku(first.rep)}</span>
            </div>
            <div className="text-xs text-amber-300 font-mono tabular-nums font-black mt-2.5 bg-red-900/75 px-2.5 py-1 rounded leading-tight w-full truncate">
              {formatVND(first.rep.revenue, isPrivateMode)}
            </div>
          </div>
        </div>

        {/* RANK 3 (Right - Bronze / Orange) */}
        <div
          onClick={() => onSelectRep(third.rep)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectRep(third.rep);
            }
          }}
          role="button"
          tabIndex={0}
          className="flex flex-col items-center flex-1 max-w-[250px] cursor-pointer group min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded-xl"
          title={`Xem chi tiết của ${third.rep.name}`}
        >
          <div className="w-full flex flex-col items-center text-center mb-2.5">
            <span className="text-[11px] font-black uppercase tracking-wider text-orange-700 mb-1.5 flex items-center gap-1">
              <span>{third.tier.emoji}</span>
              <span>{third.tier.shortLabel}</span>
              {renderRankDeltaChip(third.rep)}
            </span>
            <div className="w-full px-3 py-2.5 bg-orange-50 border-2 border-orange-300 rounded-xl group-hover:border-orange-400 group-hover:bg-orange-100/80 transition-all shadow-xs min-h-[84px] flex flex-col items-center justify-center">
              <div className="font-extrabold text-slate-900 text-sm md:text-base leading-tight group-hover:text-red-600 transition-colors break-words">
                {third.rep.name}
              </div>
              <div className="text-[11px] text-slate-600 font-semibold mt-1">
                {third.rep.region}
                {third.rep.territory ? ` · ${third.rep.territory}` : ''}
              </div>
              <div className="mt-1.5">{renderQualificationTag(third.rep)}</div>
            </div>
          </div>

          <div className="min-h-[118px] w-full bg-orange-500 group-hover:bg-orange-600 rounded-t-xl flex flex-col items-center justify-center text-white font-bold shadow-xs transition-colors p-2.5 text-center">
            <span className="text-xl font-black leading-none mb-1.5 font-mono tabular-nums">
              #{third.rep.currentRank}
            </span>
            <div className="text-[11px] text-amber-100 font-black leading-tight font-mono tabular-nums">
              Điểm: {third.rep.totalScore.toFixed(4)} đ
            </div>
            <div className="text-[11px] text-white font-bold leading-tight mt-1 font-mono tabular-nums">
              MM: <span className="text-amber-100 font-black">{third.rep.openNew}</span>
              <span className="text-[10px] text-orange-100 font-normal">/{third.rep.targetTotal}</span>
              <span className="mx-1 text-orange-200">·</span>
              <span>TP: {third.rep.reCover}</span>
              <span className="mx-1 text-orange-200">·</span>
              <span>SKU: {getD2TotalSku(third.rep)}</span>
            </div>
            <div className="text-[11px] text-amber-200 font-mono tabular-nums font-bold mt-2 bg-orange-700/75 px-2 py-0.5 rounded leading-tight w-full truncate">
              {formatVND(third.rep.revenue, isPrivateMode)}
            </div>
          </div>
        </div>
      </div>

      {/* 2 VỊ TRÍ KHUYẾN KHÍCH NGAY PHÍA SAU (#4 & #5) */}
      {runnersUp.length > 0 && (
        <div className="mt-4 sm:mt-5 pt-4 sm:pt-5 border-t border-slate-200/80">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-3">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-600 shrink-0" />
              <h3 className="text-sm sm:text-base font-black text-slate-900 uppercase tracking-tight">
                🏅 Nhóm Khuyến Khích (Hạng #4 & #5)
              </h3>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              02 vị trí bám sát Top 3
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-3.5">
            {runnersUp.map(({ tier, rep }) => {
              const totalSku = getD2TotalSku(rep);

              return (
                <div
                  key={`d2-kk-${tier.rank}-${rep.id}`}
                  onClick={() => onSelectRep(rep)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectRep(rep);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  className="bg-amber-50/35 hover:bg-amber-50/75 border border-amber-200/90 hover:border-amber-400 rounded-xl p-3.5 sm:p-4 transition-all cursor-pointer group flex flex-col justify-between gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                  title={`Xem chi tiết của ${rep.name}`}
                >
                  <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                    <div className="flex items-start gap-2.5 sm:gap-3 min-w-0 flex-1">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-amber-100 border border-amber-300 text-amber-900 flex flex-col items-center justify-center shrink-0 font-mono tabular-nums">
                        <span className="text-xs leading-none">{tier.emoji}</span>
                        <span className="text-xs sm:text-sm font-black leading-tight mt-0.5">
                          #{rep.currentRank}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h4 className="font-extrabold text-slate-900 text-sm sm:text-base leading-snug group-hover:text-red-700 transition-colors break-words">
                            {rep.name}
                          </h4>
                          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-red-600 transition-colors shrink-0" />
                          {renderRankDeltaChip(rep)}
                        </div>
                        <p className="text-[11px] sm:text-xs text-slate-600 font-medium leading-snug mt-0.5 flex flex-wrap items-center gap-x-1.5">
                          <span className="font-bold text-slate-800">{rep.region}</span>
                          {rep.territory && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-slate-500">{rep.territory}</span>
                            </>
                          )}
                        </p>
                        <div className="mt-1.5">{renderQualificationTag(rep)}</div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Tổng điểm
                      </div>
                      <div className="text-sm sm:text-base font-mono tabular-nums font-black text-red-600 whitespace-nowrap">
                        {rep.totalScore.toFixed(4)} đ
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2.5 border-t border-amber-200/60 text-xs">
                    <div>
                      <span className="text-[11px] text-slate-500 block">Mở mới · Tái phủ</span>
                      <span className="font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                        {rep.openNew}
                        <span className="text-slate-500 font-normal">/{rep.targetTotal}</span>
                        <span className="text-slate-400 mx-1">·</span>
                        <span className="text-teal-700">{rep.reCover} TP</span>
                      </span>
                    </div>
                    <div className="text-right sm:text-left">
                      <span className="text-[11px] text-slate-500 block">Tổng SKU</span>
                      <span className="font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                        {totalSku} SKU
                      </span>
                    </div>
                    <div className="col-span-2 sm:col-span-1 pt-2 sm:pt-0 border-t sm:border-t-0 border-amber-200/50 flex items-center justify-between sm:block sm:text-right">
                      <span className="text-[11px] text-slate-500 sm:block">Tổng DS (MM+TP)</span>
                      <span className="font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                        {formatVND(rep.revenue, isPrivateMode)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Top 5 Aggregate Footer */}
      <div className="mt-4 sm:mt-5 pt-3.5 sm:pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 text-xs text-slate-600">
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-5 gap-y-2">
          <div>
            <span className="text-slate-500 block sm:inline">Tổng MM / TP Top 5: </span>
            <strong className="font-mono tabular-nums font-extrabold text-slate-900">
              {totalTop5OpenNew} MM · {totalTop5ReCover} TP
            </strong>
          </div>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
            |
          </span>
          <div>
            <span className="text-slate-500 block sm:inline">Điểm TB Top 5: </span>
            <strong className="font-mono tabular-nums font-extrabold text-slate-900">
              {avgTop5Score.toFixed(4)} đ
            </strong>
          </div>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
            |
          </span>
          <div className="col-span-2 sm:col-span-1">
            <span className="text-slate-500">Tổng DS Top 5: </span>
            <strong className="font-mono tabular-nums font-extrabold text-red-600">
              {formatVND(totalTop5Revenue, isPrivateMode)}
            </strong>
          </div>
        </div>

        <span className="text-[11px] text-slate-500 font-semibold">
          Điều kiện đạt chuẩn: <strong className="text-emerald-700">≥ 100% chỉ tiêu mở mới</strong>
        </span>
      </div>
    </section>
  );
};
