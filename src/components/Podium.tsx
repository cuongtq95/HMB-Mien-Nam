import React from 'react';
import { SalesRep } from '../types';
import { formatVND, formatScore } from '../utils/scoreCalculator';
import confetti from 'canvas-confetti';
import {
  Trophy,
  Sparkles,
  ArrowRightLeft,
  Award,
  CheckCircle2,
  ArrowUpRight,
  Share2,
} from 'lucide-react';

interface PodiumProps {
  salesReps: SalesRep[];
  isPrivateMode: boolean;
  onSelectRep: (rep: SalesRep) => void;
  onCompareTop?: (repA: SalesRep, repB: SalesRep) => void;
  onShareTop?: () => void;
}

interface OfficialAwardConfig {
  rank: number;
  matchName: string;
  displayName: string;
  displayRegion: string;
  awardTitle: string;
  shortTitle: string;
  reward: string;
  emoji: string;
}

const OFFICIAL_TOP5_AWARDS: OfficialAwardConfig[] = [
  {
    rank: 1,
    matchName: 'Nguyễn Ngọc Phát',
    displayName: 'TDV Nguyễn Ngọc Phát',
    displayRegion: 'KV Miền Trung',
    awardTitle: 'GIẢI NHẤT – VUA MỞ MỚI',
    shortTitle: 'Giải Nhất · Vua Mở Mới',
    reward: '2.000.000 VNĐ',
    emoji: '👑',
  },
  {
    rank: 2,
    matchName: 'Trần Văn Dương',
    displayName: 'TDV Trần Văn Dương',
    displayRegion: 'KV HCM 1',
    awardTitle: 'GIẢI NHÌ – VUA PHỦ SÓNG',
    shortTitle: 'Giải Nhì · Vua Phủ Sóng',
    reward: '1.500.000 VNĐ',
    emoji: '🥈',
  },
  {
    rank: 3,
    matchName: 'Phạm Trường',
    displayName: 'TDV Phạm Trường',
    displayRegion: 'KV Miền Trung',
    awardTitle: 'GIẢI BA – VUA KIẾN TẠO',
    shortTitle: 'Giải Ba · Vua Kiến Tạo',
    reward: '1.000.000 VNĐ',
    emoji: '🥉',
  },
  {
    rank: 4,
    matchName: 'Đặng Văn Tú',
    displayName: 'TDV Đặng Văn Tú',
    displayRegion: 'KV HCM 1',
    awardTitle: 'ĐỒNG GIẢI KHUYẾN KHÍCH – VUA BỨT PHÁ',
    shortTitle: 'Khuyến Khích · Vua Bứt Phá',
    reward: '800.000 VNĐ/giải',
    emoji: '🏅',
  },
  {
    rank: 5,
    matchName: 'Trần Tú Trưng',
    displayName: 'TDV Trần Tú Trưng',
    displayRegion: 'KV HCM 2',
    awardTitle: 'ĐỒNG GIẢI KHUYẾN KHÍCH – VUA BỨT PHÁ',
    shortTitle: 'Khuyến Khích · Vua Bứt Phá',
    reward: '800.000 VNĐ/giải',
    emoji: '🏅',
  },
];

function findHonoreeRep(salesReps: SalesRep[], config: OfficialAwardConfig): SalesRep | undefined {
  const target = config.matchName.toLowerCase();
  return (
    salesReps.find((r) => r.name.toLowerCase().trim() === target) ||
    salesReps.find((r) => r.name.toLowerCase().includes(target)) ||
    salesReps[config.rank - 1]
  );
}

export const Podium: React.FC<PodiumProps> = ({
  salesReps,
  isPrivateMode,
  onSelectRep,
  onCompareTop,
  onShareTop,
}) => {
  if (salesReps.length < 3) return null;

  const resolvedTop5 = OFFICIAL_TOP5_AWARDS.map((award) => ({
    award,
    rep: findHonoreeRep(salesReps, award),
  })).filter((item): item is { award: OfficialAwardConfig; rep: SalesRep } => Boolean(item.rep));

  if (resolvedTop5.length < 3) return null;

  const first = resolvedTop5[0];
  const second = resolvedTop5[1];
  const third = resolvedTop5[2];
  const runnersUp = resolvedTop5.slice(3);

  const totalTop5OpenNew = resolvedTop5.reduce((sum, item) => sum + item.rep.openNew, 0);
  const totalTop5Revenue = resolvedTop5.reduce((sum, item) => sum + item.rep.revenue, 0);
  const avgTop5Score =
    resolvedTop5.length > 0
      ? resolvedTop5.reduce((sum, item) => sum + item.rep.totalScore, 0) / resolvedTop5.length
      : 0;

  const triggerConfetti = () => {
    confetti({
      particleCount: 90,
      spread: 75,
      origin: { y: 0.58 },
      colors: ['#B91C1C', '#D97706', '#047857', '#0F172A', '#F59E0B'],
    });
    setTimeout(() => {
      confetti({
        particleCount: 50,
        angle: 60,
        spread: 55,
        origin: { x: 0.1, y: 0.65 },
        colors: ['#F59E0B', '#B91C1C', '#FBBF24'],
      });
      confetti({
        particleCount: 50,
        angle: 120,
        spread: 55,
        origin: { x: 0.9, y: 0.65 },
        colors: ['#F59E0B', '#B91C1C', '#FBBF24'],
      });
    }, 180);
  };

  const getPodiumStyle = (rank: number) => {
    if (rank === 1) {
      return {
        orderClass: 'md:order-2 md:-mt-3',
        card: 'bg-white border-2 border-amber-400 hover:border-amber-500',
        headerBg: 'bg-amber-50',
        rankBadge: 'bg-amber-300 text-slate-950 border border-amber-400',
        scoreColor: 'text-amber-900',
        rewardColor: 'text-red-700',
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
        rewardColor: 'text-slate-900',
        accentLabel: 'text-slate-700',
      };
    }
    return {
      orderClass: 'md:order-3',
      card: 'bg-white border border-orange-300 hover:border-orange-400',
      headerBg: 'bg-orange-50/80',
      rankBadge: 'bg-orange-900 text-white border border-orange-950',
      scoreColor: 'text-orange-950',
      rewardColor: 'text-orange-900',
      accentLabel: 'text-orange-900',
    };
  };

  return (
    <section
      className="space-y-3 sm:space-y-6"
      id="podium-section"
      aria-labelledby="vinh-danh-top5-title"
    >
      {/* Flat Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-2.5 sm:gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-slate-600">
            <span className="hidden sm:inline-flex items-center gap-1 text-emerald-700 font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Chương trình đã hoàn thành
            </span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span className="text-red-700 font-bold">Tổng thưởng 6.100.000 VNĐ</span>
          </div>

          <h2
            id="vinh-danh-top5-title"
            className="text-[17px] sm:text-2xl font-bold sm:font-extrabold text-slate-900 tracking-tight flex items-center gap-2 sm:gap-2.5 leading-snug text-balance"
          >
            <span className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-amber-100 text-amber-900 shrink-0">
              <Trophy className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            </span>
            <span>Vinh Danh Top 5 Xuất Sắc Nhất</span>
          </h2>
          <p className="text-slate-600 text-xs sm:text-sm leading-relaxed text-pretty max-w-2xl">
            Danh sách 5 cá nhân đạt giải chung cuộc chương trình T8–T10. Nhấn vào từng thẻ để xem bảng điểm chi tiết.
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
              title={`So sánh trực tiếp ${first.award.displayName} và ${second.award.displayName}`}
            >
              <ArrowRightLeft className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
              <span>Đối chiếu #1 &amp; #2</span>
            </button>
          )}
          <button
            type="button"
            onClick={triggerConfetti}
            id="btn-celebrate-top5"
            className="col-span-2 sm:col-span-1 min-h-[44px] px-3 sm:px-4 py-2 bg-amber-800 hover:bg-amber-900 text-white text-xs sm:text-sm font-bold rounded-xl transition-colors active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer text-center whitespace-normal"
          >
            <Sparkles className="w-4 h-4 text-amber-200 shrink-0" aria-hidden="true" />
            <span>Pháo hoa vinh danh</span>
          </button>
        </div>
      </div>

      {/* UNIFIED GOLD - SILVER - BRONZE PODIUM GRID */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end md:pt-3">
        {[first, second, third].map(({ award, rep }) => {
          const style = getPodiumStyle(award.rank);
          const totalSku = rep.sku1 + rep.sku2_4 + rep.skuGt4;
          const openRate = rep.targetTotal > 0 ? Math.round((rep.openNew / rep.targetTotal) * 100) : 0;

          return (
            <div
              key={`podium-${award.rank}-${rep.id}`}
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
              title={`Xem chi tiết của ${award.displayName}`}
            >
              <div className={`px-4 py-3.5 border-b border-slate-200/80 ${style.headerBg}`}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold tabular-nums ${style.rankBadge}`}
                    >
                      <span>{award.emoji}</span>
                      <span>#{award.rank}</span>
                    </span>
                    <span className={`text-xs font-bold uppercase tracking-wide ${style.accentLabel}`}>
                      {award.shortTitle}
                    </span>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-600 group-hover:text-red-700 shrink-0" />
                </div>

                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug group-hover:text-red-700 transition-colors whitespace-normal break-words">
                  {award.displayName}
                </h3>
                <p className="text-xs text-slate-600 font-medium mt-1 whitespace-normal break-words leading-relaxed">
                  <span className="font-semibold text-slate-800">{award.displayRegion}</span>
                  {rep.territory ? ` · ${rep.territory}` : ''}
                </p>
              </div>

              <div className={`p-4 sm:p-5 flex flex-col gap-3.5 ${award.rank === 1 ? 'md:py-6' : ''}`}>
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-600">Tổng điểm thi đua</div>
                    <div
                      className={`font-mono tabular-nums font-extrabold leading-none mt-1 ${
                        award.rank === 1 ? 'text-3xl' : 'text-2xl'
                      } ${style.scoreColor}`}
                    >
                      {formatScore(rep.totalScore, 4)}
                      <span className="text-sm font-bold text-slate-600 ml-1">đ</span>
                    </div>
                  </div>
                  <div className="text-left sm:text-right">
                    <div className="text-xs font-semibold text-slate-600">Phần thưởng</div>
                    <div className={`text-sm font-mono tabular-nums font-extrabold mt-0.5 ${style.rewardColor}`}>
                      {award.reward}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-3 border-t border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-600 block">Mở mới</span>
                    <span className="font-mono tabular-nums font-bold text-slate-900">
                      {rep.openNew}/{rep.targetTotal} ({openRate}%)
                    </span>
                  </div>
                  <div className="text-right sm:text-left">
                    <span className="text-slate-600 block">Tổng SKU</span>
                    <span className="font-mono tabular-nums font-bold text-slate-900">
                      {totalSku} SKU
                    </span>
                  </div>
                  <div className="col-span-2 sm:col-span-1 flex items-center justify-between sm:block sm:text-right pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    <span className="text-slate-600">Doanh số</span>
                    <span className="font-mono tabular-nums font-bold text-slate-900 sm:block">
                      {formatVND(rep.revenue, isPrivateMode)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* TIER 2: ĐỒNG GIẢI KHUYẾN KHÍCH */}
      {runnersUp.length > 0 && (
        <div className="space-y-3 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-800 shrink-0" />
              <span>Đồng Giải Khuyến Khích – Vua Bứt Phá</span>
            </h3>
            <span className="text-xs font-mono tabular-nums font-bold text-amber-900">
              Phần thưởng: 800.000 VNĐ/giải
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {runnersUp.map(({ award, rep }) => {
              const totalSku = rep.sku1 + rep.sku2_4 + rep.skuGt4;
              const openRate =
                rep.targetTotal > 0 ? Math.round((rep.openNew / rep.targetTotal) * 100) : 0;

              return (
                <div
                  key={`${award.rank}-${rep.id}`}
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
                  title={`Xem chi tiết của ${award.displayName}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex flex-col items-center justify-center shrink-0 font-mono tabular-nums">
                        <span className="text-xs leading-none">{award.emoji}</span>
                        <span className="text-xs font-extrabold leading-tight mt-0.5">
                          #{award.rank}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-extrabold text-slate-900 text-base leading-snug group-hover:text-red-700 transition-colors whitespace-normal break-words">
                            {award.displayName}
                          </h4>
                          <ArrowUpRight className="w-4 h-4 text-slate-600 group-hover:text-red-700 shrink-0" />
                        </div>
                        <p className="text-xs text-slate-600 font-medium mt-0.5 whitespace-normal break-words leading-relaxed">
                          <span className="font-semibold text-slate-800">{award.displayRegion}</span>
                          {rep.territory ? ` · ${rep.territory}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="text-left sm:text-right shrink-0">
                      <div className="text-xs font-semibold text-slate-600">Thưởng</div>
                      <div className="text-sm font-mono tabular-nums font-extrabold text-red-700 whitespace-nowrap mt-0.5">
                        800.000 VNĐ
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-3 border-t border-slate-100 text-xs">
                    <div>
                      <span className="text-slate-600 block">Mở mới</span>
                      <span className="font-mono tabular-nums font-bold text-slate-900">
                        {rep.openNew}/{rep.targetTotal} ({openRate}%)
                      </span>
                    </div>
                    <div className="text-right sm:text-left">
                      <span className="text-slate-600 block">SKU · Điểm</span>
                      <span className="font-mono tabular-nums font-bold text-slate-900">
                        {totalSku} · <span className="text-red-700">{formatScore(rep.totalScore, 2)}đ</span>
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
            <span className="text-slate-600">Tổng mở mới Top 5: </span>
            <strong className="font-mono tabular-nums font-bold text-slate-900">
              {totalTop5OpenNew} điểm bán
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
            <span className="text-slate-600">Tổng doanh số Top 5: </span>
            <strong className="font-mono tabular-nums font-bold text-red-700">
              {formatVND(totalTop5Revenue, isPrivateMode)}
            </strong>
          </div>
        </div>

        <span className="text-xs text-slate-600 font-medium">
          Tổng quỹ giải thưởng: <strong className="font-mono tabular-nums font-bold text-red-700">6.100.000 VNĐ</strong>
        </span>
      </div>
    </section>
  );
};
