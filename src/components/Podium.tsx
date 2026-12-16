import React from 'react';
import { SalesRep } from '../types';
import { formatVND } from '../utils/scoreCalculator';
import confetti from 'canvas-confetti';
import { Trophy, Sparkles, ArrowRightLeft, Award, CheckCircle2, ArrowUpRight, Share2 } from 'lucide-react';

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
    emoji: '🌟',
  },
  {
    rank: 3,
    matchName: 'Phạm Trường',
    displayName: 'TDV Phạm Trường',
    displayRegion: 'KV Miền Trung',
    awardTitle: 'GIẢI BA – VUA KIẾN TẠO',
    shortTitle: 'Giải Ba · Vua Kiến Tạo',
    reward: '1.000.000 VNĐ',
    emoji: '🔥',
  },
  {
    rank: 4,
    matchName: 'Đặng Văn Tú',
    displayName: 'TDV Đặng Văn Tú',
    displayRegion: 'KV HCM 1',
    awardTitle: 'ĐỒNG GIẢI KHUYẾN KHÍCH – VUA BỨT PHÁ',
    shortTitle: 'Khuyến Khích · Vua Bứt Phá',
    reward: '800.000 VNĐ/giải',
    emoji: '🎁',
  },
  {
    rank: 5,
    matchName: 'Trần Tú Trưng',
    displayName: 'TDV Trần Tú Trưng',
    displayRegion: 'KV HCM 2',
    awardTitle: 'ĐỒNG GIẢI KHUYẾN KHÍCH – VUA BỨT PHÁ',
    shortTitle: 'Khuyến Khích · Vua Bứt Phá',
    reward: '800.000 VNĐ/giải',
    emoji: '🎁',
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
      colors: ['#DC2626', '#EA580C', '#F59E0B', '#10B981', '#3B82F6'],
    });
    setTimeout(() => {
      confetti({
        particleCount: 50,
        angle: 60,
        spread: 55,
        origin: { x: 0.1, y: 0.65 },
        colors: ['#F59E0B', '#DC2626', '#FBBF24'],
      });
      confetti({
        particleCount: 50,
        angle: 120,
        spread: 55,
        origin: { x: 0.9, y: 0.65 },
        colors: ['#F59E0B', '#DC2626', '#FBBF24'],
      });
    }, 180);
  };

  const getMobileCardTone = (rank: number) => {
    if (rank === 1) {
      return {
        wrapper: 'bg-red-50/70 border-2 border-red-500 hover:bg-red-50',
        badge: 'bg-red-600 text-white border-red-700',
        titleColor: 'text-red-700',
        rewardColor: 'text-red-700',
      };
    }
    if (rank === 2) {
      return {
        wrapper: 'bg-slate-50 border-2 border-slate-300 hover:bg-slate-100/80',
        badge: 'bg-slate-700 text-white border-slate-800',
        titleColor: 'text-slate-800',
        rewardColor: 'text-slate-800',
      };
    }
    return {
      wrapper: 'bg-orange-50/70 border-2 border-orange-300 hover:bg-orange-50',
      badge: 'bg-orange-600 text-white border-orange-700',
      titleColor: 'text-orange-800',
      rewardColor: 'text-orange-800',
    };
  };

  return (
    <section
      className="bg-white rounded-xl shadow-sm border border-slate-200 p-3.5 sm:p-6 flex flex-col"
      id="podium-section"
      aria-labelledby="vinh-danh-top5-title"
    >
      {/* Ceremonial Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 font-semibold mb-1.5">
            <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              Chương trình đã hoàn thành
            </span>
            <span aria-hidden="true">·</span>
            <span>Thi đua Mở mới T8–T10</span>
            <span aria-hidden="true">·</span>
            <span className="text-red-700 font-bold">Tổng thưởng 6.100.000 VNĐ</span>
          </div>

          <h2
            id="vinh-danh-top5-title"
            className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5 text-balance"
          >
            <span className="p-2 rounded-xl bg-amber-100 text-amber-700 shrink-0">
              <Trophy className="w-5 h-5 sm:w-6 sm:h-6" />
            </span>
            <span>Vinh Danh Top 5 Xuất Sắc Nhất</span>
          </h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            Danh sách 5 cá nhân đạt giải chung cuộc chương trình T8–T10. Nhấp vào từng thẻ để xem bảng điểm chi tiết.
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
              onClick={() => onCompareTop(first.rep, second.rep)}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold rounded-lg transition-colors active:scale-95 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title={`So sánh trực tiếp ${first.award.displayName} và ${second.award.displayName}`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              <span>Đối Chiếu #1 vs #2</span>
            </button>
          )}

          <button
            onClick={triggerConfetti}
            id="btn-celebrate-top5"
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg transition-all active:scale-95 flex items-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-200 shrink-0" />
            <span>Pháo Hoa Vinh Danh</span>
          </button>
        </div>
      </div>

      {/* MOBILE VIEW FOR TOP 3 CHAMPIONS (Stacked horizontal cards so long award titles never squish) */}
      <div className="flex flex-col gap-3 mt-4 sm:hidden">
        {[first, second, third].map(({ award, rep }) => {
          const tone = getMobileCardTone(award.rank);
          const totalSku = rep.sku1 + rep.sku2_4 + rep.skuGt4;
          const openRate = rep.targetTotal > 0 ? Math.round((rep.openNew / rep.targetTotal) * 100) : 0;

          return (
            <div
              key={`mobile-${award.rank}-${rep.id}`}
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
                  <div className={`w-10 h-10 rounded-xl border flex flex-col items-center justify-center shrink-0 font-mono tabular-nums ${tone.badge}`}>
                    <span className="text-xs leading-none">{award.emoji}</span>
                    <span className="text-xs font-black leading-tight mt-0.5">#{award.rank}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className={`text-[11px] font-black uppercase tracking-wide leading-snug ${tone.titleColor}`}>
                      {award.awardTitle}
                    </div>
                    <h3 className="font-extrabold text-slate-900 text-base leading-snug mt-0.5 break-words">
                      {award.displayName}
                    </h3>
                    <p className="text-xs text-slate-600 font-medium mt-0.5">
                      <span>{award.displayRegion}</span>
                      {rep.territory && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="text-slate-500">{rep.territory}</span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              </div>

              <div className="flex items-center justify-between gap-2 bg-white/85 rounded-lg px-3 py-2 border border-slate-200/70">
                <span className="text-[11px] font-semibold text-slate-500">Phần thưởng</span>
                <span className={`text-sm font-mono tabular-nums font-black ${tone.rewardColor}`}>
                  {award.reward}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/60 text-xs">
                <div>
                  <span className="text-[11px] text-slate-500 block">Mở mới</span>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {rep.openNew}/{rep.targetTotal}
                    <span className="text-emerald-700 ml-1">({openRate}%)</span>
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-500 block">SKU · Tổng điểm</span>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {totalSku} SKU · <strong className="text-red-600">{rep.totalScore.toFixed(4)}đ</strong>
                  </span>
                </div>
                <div className="col-span-2 pt-1.5 border-t border-slate-200/50 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">Doanh số thực hiện</span>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {formatVND(rep.revenue, isPrivateMode)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* DESKTOP / TABLET VIEW FOR TOP 3 PODIUM PEDESTAL */}
      <div className="hidden sm:flex justify-center items-end gap-4 md:gap-6 mt-6 mb-2 pt-2 pb-2">
        {/* RANK 2 (Silver - Vua Phủ Sóng) */}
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
          className="flex flex-col items-center flex-1 max-w-[235px] cursor-pointer group min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded-xl"
          title={`Xem chi tiết của ${second.award.displayName}`}
        >
          <div className="w-full flex flex-col items-center text-center mb-2.5">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1">
              <span>{second.award.emoji}</span>
              <span>{second.award.shortTitle}</span>
            </span>
            <div className="w-full px-3 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl group-hover:border-slate-400 group-hover:bg-slate-100 transition-all shadow-xs min-h-[72px] flex flex-col justify-center">
              <div className="font-extrabold text-slate-900 text-sm md:text-base leading-tight group-hover:text-red-600 transition-colors break-words">
                {second.award.displayName}
              </div>
              <div className="text-[11px] text-slate-600 font-semibold mt-1">
                {second.award.displayRegion}
                {second.rep.territory ? ` · ${second.rep.territory}` : ''}
              </div>
            </div>
            <div className="text-xs font-mono tabular-nums font-black text-slate-800 mt-1.5">
              Phần thưởng: {second.award.reward}
            </div>
          </div>

          <div className="min-h-[126px] w-full bg-slate-300 group-hover:bg-slate-300/90 rounded-t-xl flex flex-col items-center justify-center text-slate-800 font-bold shadow-xs transition-colors p-2.5 text-center">
            <span className="text-xl font-black leading-none mb-1.5 font-mono tabular-nums">#2</span>
            <div className="text-[11px] text-slate-900 font-bold leading-tight font-mono tabular-nums">
              Điểm: <span className="font-black">{second.rep.totalScore.toFixed(4)} đ</span>
            </div>
            <div className="text-[11px] text-slate-800 font-bold leading-tight mt-0.5 font-mono tabular-nums">
              Mở mới: <span className="font-black">{second.rep.openNew}</span>
              <span className="text-[10px] text-slate-600 font-normal">/{second.rep.targetTotal}</span>
              <span className="mx-1 text-slate-500">·</span>
              <span>SKU: {second.rep.sku1 + second.rep.sku2_4 + second.rep.skuGt4}</span>
            </div>
            <div className="text-[11px] text-slate-900 font-mono tabular-nums font-bold mt-2 bg-white/80 px-2 py-0.5 rounded leading-tight w-full truncate">
              {formatVND(second.rep.revenue, isPrivateMode)}
            </div>
          </div>
        </div>

        {/* RANK 1 (Gold / Crimson - Vua Mở Mới) */}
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
          className="flex flex-col items-center flex-1 max-w-[280px] cursor-pointer group min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded-xl"
          title={`Xem chi tiết của ${first.award.displayName}`}
        >
          <div className="w-full flex flex-col items-center text-center mb-2.5">
            <div className="flex items-center justify-center gap-1 mb-1.5 text-xs font-black uppercase tracking-wider text-amber-800">
              <span>{first.award.emoji}</span>
              <span>{first.award.shortTitle}</span>
            </div>
            <div className="w-full px-3.5 py-3 bg-red-50/90 border-2 border-red-500 rounded-xl group-hover:border-red-600 group-hover:bg-red-100/80 transition-all shadow-sm min-h-[82px] flex flex-col justify-center">
              <div className="font-black text-red-700 text-base md:text-lg leading-tight tracking-tight break-words">
                {first.award.displayName}
              </div>
              <div className="text-xs text-red-950 font-bold mt-1">
                {first.award.displayRegion}
                {first.rep.territory ? ` · ${first.rep.territory}` : ''}
              </div>
            </div>
            <div className="text-xs md:text-sm font-mono tabular-nums font-black text-red-600 mt-1.5">
              Phần thưởng: {first.award.reward}
            </div>
          </div>

          <div className="min-h-[156px] w-full bg-red-600 group-hover:bg-red-700 rounded-t-xl flex flex-col items-center justify-center text-white font-bold shadow-md transition-colors p-3 text-center">
            <span className="text-2xl font-black leading-none mb-1.5 font-mono tabular-nums">#1</span>
            <div className="text-xs text-amber-200 font-black leading-tight font-mono tabular-nums">
              Điểm: {first.rep.totalScore.toFixed(4)} đ
            </div>
            <div className="text-xs text-white font-bold leading-tight mt-1 font-mono tabular-nums">
              Mở mới: <span className="text-amber-200 font-black">{first.rep.openNew}</span>
              <span className="text-[11px] text-red-100 font-normal">/{first.rep.targetTotal}</span>
              <span className="mx-1.5 text-red-200">·</span>
              <span>SKU: {first.rep.sku1 + first.rep.sku2_4 + first.rep.skuGt4}</span>
            </div>
            <div className="text-xs text-amber-300 font-mono tabular-nums font-black mt-2.5 bg-red-900/75 px-2.5 py-1 rounded leading-tight w-full truncate">
              {formatVND(first.rep.revenue, isPrivateMode)}
            </div>
          </div>
        </div>

        {/* RANK 3 (Bronze - Vua Kiến Tạo) */}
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
          className="flex flex-col items-center flex-1 max-w-[235px] cursor-pointer group min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded-xl"
          title={`Xem chi tiết của ${third.award.displayName}`}
        >
          <div className="w-full flex flex-col items-center text-center mb-2.5">
            <span className="text-[11px] font-black uppercase tracking-wider text-orange-700 mb-1.5 flex items-center gap-1">
              <span>{third.award.emoji}</span>
              <span>{third.award.shortTitle}</span>
            </span>
            <div className="w-full px-3 py-2.5 bg-orange-50 border-2 border-orange-300 rounded-xl group-hover:border-orange-400 group-hover:bg-orange-100/80 transition-all shadow-xs min-h-[72px] flex flex-col justify-center">
              <div className="font-extrabold text-slate-900 text-sm md:text-base leading-tight group-hover:text-red-600 transition-colors break-words">
                {third.award.displayName}
              </div>
              <div className="text-[11px] text-slate-600 font-semibold mt-1">
                {third.award.displayRegion}
                {third.rep.territory ? ` · ${third.rep.territory}` : ''}
              </div>
            </div>
            <div className="text-xs font-mono tabular-nums font-black text-orange-800 mt-1.5">
              Phần thưởng: {third.award.reward}
            </div>
          </div>

          <div className="min-h-[114px] w-full bg-orange-500 group-hover:bg-orange-600 rounded-t-xl flex flex-col items-center justify-center text-white font-bold shadow-xs transition-colors p-2.5 text-center">
            <span className="text-xl font-black leading-none mb-1.5 font-mono tabular-nums">#3</span>
            <div className="text-[11px] text-amber-100 font-black leading-tight font-mono tabular-nums">
              Điểm: {third.rep.totalScore.toFixed(4)} đ
            </div>
            <div className="text-[11px] text-white font-bold leading-tight mt-0.5 font-mono tabular-nums">
              Mở mới: <span className="text-amber-100 font-black">{third.rep.openNew}</span>
              <span className="text-[10px] text-orange-100 font-normal">/{third.rep.targetTotal}</span>
              <span className="mx-1 text-orange-200">·</span>
              <span>SKU: {third.rep.sku1 + third.rep.sku2_4 + third.rep.skuGt4}</span>
            </div>
            <div className="text-[11px] text-amber-200 font-mono tabular-nums font-bold mt-2 bg-orange-700/75 px-2 py-0.5 rounded leading-tight w-full truncate">
              {formatVND(third.rep.revenue, isPrivateMode)}
            </div>
          </div>
        </div>
      </div>

      {/* TIER 2: ĐỒNG GIẢI KHUYẾN KHÍCH – VUA BỨT PHÁ (TOP 4 & TOP 5) */}
      {runnersUp.length > 0 && (
        <div className="mt-4 sm:mt-5 pt-4 sm:pt-5 border-t border-slate-200/80">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-3">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-600 shrink-0" />
              <h3 className="text-sm sm:text-base font-black text-slate-900 uppercase tracking-tight">
                🎁 Đồng Giải Khuyến Khích – Vua Bứt Phá
              </h3>
            </div>
            <span className="text-xs font-mono tabular-nums font-bold text-amber-800">
              Phần thưởng: 800.000 VNĐ/giải
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-3.5">
            {runnersUp.map(({ award, rep }) => {
              const totalSku = rep.sku1 + rep.sku2_4 + rep.skuGt4;
              const openRate =
                rep.targetTotal > 0
                  ? Math.round((rep.openNew / rep.targetTotal) * 100)
                  : 0;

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
                  className="bg-amber-50/35 hover:bg-amber-50/75 border border-amber-200/90 hover:border-amber-400 rounded-xl p-3.5 sm:p-4 transition-all cursor-pointer group flex flex-col justify-between gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                  title={`Xem chi tiết của ${award.displayName}`}
                >
                  {/* Top info row */}
                  <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                    <div className="flex items-start gap-2.5 sm:gap-3 min-w-0 flex-1">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-amber-100 border border-amber-300 text-amber-900 flex flex-col items-center justify-center shrink-0 font-mono tabular-nums">
                        <span className="text-xs leading-none">{award.emoji}</span>
                        <span className="text-xs sm:text-sm font-black leading-tight mt-0.5">
                          #{award.rank}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <h4 className="font-extrabold text-slate-900 text-sm sm:text-base leading-snug group-hover:text-red-700 transition-colors break-words">
                            {award.displayName}
                          </h4>
                          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-red-600 transition-colors shrink-0" />
                        </div>
                        <p className="text-[11px] sm:text-xs text-slate-600 font-medium leading-snug mt-0.5 flex flex-wrap items-center gap-x-1.5">
                          <span className="font-bold text-slate-800">{award.displayRegion}</span>
                          {rep.territory && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-slate-500">{rep.territory}</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-amber-800">
                        Thưởng
                      </div>
                      <div className="text-xs sm:text-sm font-mono tabular-nums font-black text-red-600 whitespace-nowrap">
                        800.000 VNĐ
                      </div>
                    </div>
                  </div>

                  {/* Metrics strip: 2 columns + full-width revenue row on mobile, 4 items cleanly spaced on >=sm */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2.5 border-t border-amber-200/60 text-xs">
                    <div>
                      <span className="text-[11px] text-slate-500 block">Mở mới</span>
                      <span className="font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                        {rep.openNew}
                        <span className="text-slate-500 font-normal">/{rep.targetTotal}</span>
                        <span className="text-emerald-700 ml-1 font-semibold">({openRate}%)</span>
                      </span>
                    </div>
                    <div className="text-right sm:text-left">
                      <span className="text-[11px] text-slate-500 block">SKU · Điểm</span>
                      <span className="font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                        {totalSku} SKU
                        <span className="text-slate-400 mx-1">·</span>
                        <span className="text-red-600">{rep.totalScore.toFixed(2)}đ</span>
                      </span>
                    </div>
                    <div className="col-span-2 sm:col-span-1 pt-2 sm:pt-0 border-t sm:border-t-0 border-amber-200/50 flex items-center justify-between sm:block sm:text-right">
                      <span className="text-[11px] text-slate-500 sm:block">Doanh số</span>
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

      {/* Top 5 Aggregate Impact Footer Strip */}
      <div className="mt-4 sm:mt-5 pt-3.5 sm:pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 text-xs text-slate-600">
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-5 gap-y-2">
          <div>
            <span className="text-slate-500 block sm:inline">Tổng mở mới Top 5: </span>
            <strong className="font-mono tabular-nums font-extrabold text-slate-900">
              {totalTop5OpenNew} điểm bán
            </strong>
          </div>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">|</span>
          <div>
            <span className="text-slate-500 block sm:inline">Điểm TB Top 5: </span>
            <strong className="font-mono tabular-nums font-extrabold text-slate-900">
              {avgTop5Score.toFixed(4)} đ
            </strong>
          </div>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">|</span>
          <div className="col-span-2 sm:col-span-1">
            <span className="text-slate-500">Tổng doanh số Top 5: </span>
            <strong className="font-mono tabular-nums font-extrabold text-red-600">
              {formatVND(totalTop5Revenue, isPrivateMode)}
            </strong>
          </div>
        </div>

        <span className="text-[11px] text-slate-500 font-semibold">
          Tổng quỹ giải thưởng: <strong className="font-mono tabular-nums text-red-600">6.100.000 VNĐ</strong>
        </span>
      </div>
    </section>
  );
};
