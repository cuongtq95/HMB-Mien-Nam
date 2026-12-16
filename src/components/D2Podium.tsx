import React from 'react';
import { SalesRep } from '../types';
import { formatVND, formatScore } from '../utils/scoreCalculator';
import { CAMPAIGN_CONFIG } from '../config/campaigns';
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
  Activity,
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
  medal: string;
}

const D2_RANK_TIERS: D2RankTier[] = [
  { rank: 1, label: 'Hạng 1 · Dẫn đầu', medal: '🥇' },
  { rank: 2, label: 'Hạng 2 · Á quân', medal: '🥈' },
  { rank: 3, label: 'Hạng 3 · Quý quân', medal: '🥉' },
  { rank: 4, label: 'Khuyến khích · #4', medal: '🏅' },
  { rank: 5, label: 'Khuyến khích · #5', medal: '🏅' },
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
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200">
          Mới
        </span>
      );
    }
    const delta = rep.rankDelta ?? 0;
    if (delta > 0) {
      return (
        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-xs font-bold tabular-nums bg-emerald-50 text-emerald-800 border border-emerald-200">
          <TrendingUp className="w-3.5 h-3.5 shrink-0" />+{delta}
        </span>
      );
    }
    if (delta < 0) {
      return (
        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-xs font-bold tabular-nums bg-red-50 text-red-700 border border-red-200">
          <TrendingDown className="w-3.5 h-3.5 shrink-0" />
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
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-normal break-words tabular-nums">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
          Đạt {pct}% chỉ tiêu
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-900 border border-amber-300 whitespace-normal break-words tabular-nums">
        <Clock className="w-3.5 h-3.5 text-amber-800 shrink-0" />
        Đạt {pct}% chỉ tiêu
      </span>
    );
  };

  // Gold - Silver - Bronze Executive Tier Styling (100% WCAG AA contrast, zero decorative top-stripe borders)
  const getPodiumCardStyle = (rank: number) => {
    if (rank === 1) {
      return {
        orderClass: 'md:order-2 md:-mt-3',
        card: 'bg-white border-2 border-amber-400 hover:border-amber-500',
        headerBg: 'bg-amber-50',
        rankBadge: 'bg-amber-300 text-slate-950 border border-amber-400',
        scoreColor: 'text-amber-900',
        progressColor: 'bg-amber-600',
        accentLabel: 'text-amber-900',
      };
    }
    if (rank === 2) {
      return {
        orderClass: 'md:order-1',
        card: 'bg-white border border-slate-300 hover:border-slate-400',
        headerBg: 'bg-slate-100/90',
        rankBadge: 'bg-slate-700 text-white border border-slate-800',
        scoreColor: 'text-slate-900',
        progressColor: 'bg-slate-600',
        accentLabel: 'text-slate-700',
      };
    }
    return {
      orderClass: 'md:order-3',
      card: 'bg-white border border-orange-300 hover:border-orange-400',
      headerBg: 'bg-orange-50/80',
      rankBadge: 'bg-orange-900 text-white border border-orange-950',
      scoreColor: 'text-orange-950',
      progressColor: 'bg-orange-700',
      accentLabel: 'text-orange-900',
    };
  };

  const podiumEntries = [first, second, third];

  return (
    <section
      className="space-y-3 sm:space-y-6"
      id="d2-podium-section"
      aria-labelledby="d2-top3-title"
    >
      {/* Flat Section Header directly on #F8FAFC canvas (Zero nested cards) */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-2.5 sm:gap-4">
        <div className="space-y-1 px-1 sm:px-0">
          <div className="hidden sm:flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-bold">
              <Activity className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {CAMPAIGN_CONFIG.general_d2.statusLabel} · {CAMPAIGN_CONFIG.general_d2.officialShortRange}
            </span>
            <span aria-hidden="true">·</span>
            <span>{CAMPAIGN_CONFIG.general_d2.shortName}</span>
          </div>

          <h2
            id="d2-top3-title"
            className="text-[17px] sm:text-2xl font-bold sm:font-extrabold text-slate-900 tracking-tight flex items-center gap-2 sm:gap-2.5 leading-snug text-balance"
          >
            <span className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-amber-100 text-amber-900 shrink-0">
              <Trophy className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            </span>
            <span>Top 3 TDV Dẫn Đầu</span>
          </h2>

          <p className="text-slate-600 text-xs sm:text-sm leading-relaxed text-pretty max-w-2xl">
            Cập nhật trực tiếp từ Google Sheets cùng 02 vị trí bám sát Top 3. Nhấn vào từng thẻ để xem bảng điểm chi tiết.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2 w-full sm:w-auto shrink-0">
          {onShareTop && (
            <button
              type="button"
              onClick={onShareTop}
              className="min-h-[44px] px-3 sm:px-4 py-2 bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-bold rounded-xl transition-colors active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer text-center whitespace-normal"
              title="Chia sẻ bảng xếp hạng Top theo tổng hoặc theo khu vực"
            >
              <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Chia sẻ Top</span>
            </button>
          )}
          {onCompareTop && (
            <button
              type="button"
              onClick={() => onCompareTop(first.rep, second.rep)}
              className="min-h-[44px] px-3 sm:px-4 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs sm:text-sm font-bold rounded-xl transition-colors active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer text-center whitespace-normal"
              title={`So sánh trực tiếp ${first.rep.name} và ${second.rep.name}`}
            >
              <ArrowRightLeft className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
              <span>Đối chiếu #1 &amp; #2</span>
            </button>
          )}
        </div>
      </div>

      {/* UNIFIED GOLD - SILVER - BRONZE PODIUM GRID (Mobile: #1->#2->#3 stack; Desktop: #2 | #1 elevated | #3) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end md:pt-3">
        {podiumEntries.map(({ tier, rep }) => {
          const style = getPodiumCardStyle(tier.rank);
          const totalSku = getD2TotalSku(rep);
          const pct = getOpenNewPct(rep);

          return (
            <div
              key={`d2-podium-${tier.rank}-${rep.id}`}
              onClick={() => onSelectRep(rep)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectRep(rep);
                }
              }}
              role="button"
              tabIndex={0}
              className={`rounded-2xl overflow-hidden transition-colors cursor-pointer group flex flex-col justify-between ${style.card} ${style.orderClass}`}
              title={`Xem chi tiết hồ sơ của ${rep.name}`}
            >
              {/* Card Top Identity Strip */}
              <div className={`px-4 py-3.5 border-b border-slate-200/80 ${style.headerBg}`}>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold tabular-nums ${style.rankBadge}`}
                    >
                      <span>{tier.medal}</span>
                      <span>#{rep.currentRank}</span>
                    </span>
                    <span className={`text-xs font-bold uppercase tracking-wider ${style.accentLabel}`}>
                      {tier.rank === 1 ? 'Dẫn đầu' : tier.rank === 2 ? 'Á quân' : 'Quý quân'}
                    </span>
                    {renderRankDeltaChip(rep)}
                  </div>

                  <ArrowUpRight className="w-4 h-4 text-slate-600 group-hover:text-red-700 transition-colors shrink-0" />
                </div>

                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug group-hover:text-red-700 transition-colors whitespace-normal break-words">
                  {rep.name}
                </h3>
                <p className="text-xs text-slate-600 font-medium mt-1 whitespace-normal break-words leading-relaxed">
                  <span className="font-semibold text-slate-800">{rep.region}</span>
                  {rep.territory ? ` · ${rep.territory}` : ''}
                </p>
              </div>

              {/* Card Body: Score + Target Progress + Core Metrics */}
              <div className={`p-4 sm:p-5 flex flex-col gap-4 ${tier.rank === 1 ? 'md:py-6' : ''}`}>
                {/* Score & Target Completion */}
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-600">Tổng điểm thi đua</div>
                    <div
                      className={`font-mono tabular-nums font-extrabold tracking-tight leading-none mt-1 ${
                        tier.rank === 1 ? 'text-3xl' : 'text-2xl'
                      } ${style.scoreColor}`}
                    >
                      {formatScore(rep.totalScore, 4)}
                      <span className="text-sm font-bold text-slate-600 ml-1">đ</span>
                    </div>
                  </div>
                  {renderQualificationTag(rep)}
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                    <span className="font-medium">Hoàn thành chỉ tiêu mở mới</span>
                    <strong className="font-mono text-slate-900">
                      {rep.openNew}/{rep.targetTotal} ({pct}%)
                    </strong>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${style.progressColor}`}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Flat Key Metrics Grid (2-col + full-width revenue on mobile; 3-col on sm+) */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-3 border-t border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-600 block">Tái phủ</span>
                    <span className="font-mono tabular-nums font-bold text-slate-900 text-sm">
                      {rep.reCover} KH
                    </span>
                  </div>
                  <div className="text-right sm:text-left">
                    <span className="text-slate-600 block">Tổng SKU</span>
                    <span className="font-mono tabular-nums font-bold text-slate-900 text-sm">
                      {totalSku} SKU
                    </span>
                  </div>
                  <div className="col-span-2 sm:col-span-1 flex items-center justify-between sm:block sm:text-right pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    <span className="text-slate-600">Doanh số</span>
                    <span className="font-mono tabular-nums font-bold text-slate-900 text-sm sm:block">
                      {formatVND(rep.revenue, isPrivateMode)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2 VỊ TRÍ BỨT PHÁ / KHUYẾN KHÍCH (#4 & #5) — Flat cards directly on canvas */}
      {runnersUp.length > 0 && (
        <div className="space-y-3 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-800 shrink-0" />
              <span>Nhóm Bứt Phá &amp; Khuyến Khích (Hạng #4 &amp; #5)</span>
            </h3>
            <span className="text-xs font-semibold text-slate-600">
              02 vị trí bám sát Top 3
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  className="bg-white hover:border-slate-300 border border-slate-200 rounded-2xl p-4 sm:p-5 transition-colors cursor-pointer group flex flex-col justify-between gap-4"
                  title={`Xem chi tiết của ${rep.name}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 text-slate-900 flex flex-col items-center justify-center shrink-0 font-mono tabular-nums">
                        <span className="text-xs leading-none">{tier.medal}</span>
                        <span className="text-xs font-extrabold leading-tight mt-0.5">
                          #{rep.currentRank}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h4 className="font-extrabold text-slate-900 text-base leading-snug group-hover:text-red-700 transition-colors whitespace-normal break-words">
                            {rep.name}
                          </h4>
                          <ArrowUpRight className="w-4 h-4 text-slate-600 group-hover:text-red-700 transition-colors shrink-0" />
                          {renderRankDeltaChip(rep)}
                        </div>
                        <p className="text-xs text-slate-600 font-medium leading-relaxed mt-0.5 whitespace-normal break-words">
                          <span className="font-semibold text-slate-800">{rep.region}</span>
                          {rep.territory ? ` · ${rep.territory}` : ''}
                        </p>
                        <div className="mt-2">{renderQualificationTag(rep)}</div>
                      </div>
                    </div>

                    <div className="text-left sm:text-right shrink-0">
                      <div className="text-xs font-semibold text-slate-600">Tổng điểm</div>
                      <div className="text-lg font-mono tabular-nums font-extrabold text-red-700 whitespace-nowrap mt-0.5">
                        {formatScore(rep.totalScore, 4)} đ
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-3 border-t border-slate-100 text-xs">
                    <div>
                      <span className="text-slate-600 block">Mở mới · Tái phủ</span>
                      <span className="font-mono tabular-nums font-bold text-slate-900">
                        {rep.openNew}/{rep.targetTotal} · {rep.reCover} TP
                      </span>
                    </div>
                    <div className="text-right sm:text-left">
                      <span className="text-slate-600 block">Tổng SKU</span>
                      <span className="font-mono tabular-nums font-bold text-slate-900">
                        {totalSku} SKU
                      </span>
                    </div>
                    <div className="col-span-2 sm:col-span-1 flex flex-wrap items-center justify-between sm:block sm:text-right pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 gap-1">
                      <span className="text-slate-600">Doanh số</span>
                      <span className="font-mono tabular-nums font-bold text-slate-900 sm:block break-words">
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

      {/* Top 5 Aggregate Summary Bar */}
      <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 text-xs text-slate-700">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <div>
            <span className="text-slate-600">Tổng MM / TP Top 5: </span>
            <strong className="font-mono tabular-nums font-bold text-slate-900">
              {totalTop5OpenNew} MM · {totalTop5ReCover} TP
            </strong>
          </div>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">|</span>
          <div>
            <span className="text-slate-600">Điểm TB Top 5: </span>
            <strong className="font-mono tabular-nums font-bold text-slate-900">
              {formatScore(avgTop5Score, 4)} đ
            </strong>
          </div>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">|</span>
          <div>
            <span className="text-slate-600">Tổng DS Top 5: </span>
            <strong className="font-mono tabular-nums font-bold text-red-700">
              {formatVND(totalTop5Revenue, isPrivateMode)}
            </strong>
          </div>
        </div>

        <span className="text-xs text-slate-600 font-medium">
          Điều kiện đạt chuẩn: <strong className="text-emerald-700 font-bold">≥ 100% chỉ tiêu mở mới</strong>
        </span>
      </div>
    </section>
  );
};
