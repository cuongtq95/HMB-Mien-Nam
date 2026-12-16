import React from 'react';
import { NebiolinaRep } from '../../types';
import confetti from 'canvas-confetti';
import { Trophy, CheckCircle2, Store, DollarSign, ArrowUpRight, Share2, Sparkles } from 'lucide-react';

interface NebiolinaPodiumProps {
  reps: NebiolinaRep[];
  isPrivateMode: boolean;
  onSelectRep?: (rep: NebiolinaRep) => void;
  onShareTop?: () => void;
}

export const NebiolinaPodium: React.FC<NebiolinaPodiumProps> = ({
  reps,
  isPrivateMode,
  onSelectRep,
  onShareTop,
}) => {
  // Honor Top 4 reps who meet all qualification criteria (>= 5 open new & >= 20M revenue)
  const top4 = [...reps]
    .filter((rep) => rep.isQualified)
    .sort((a, b) => b.totalScore - a.totalScore || b.newRevenue - a.newRevenue)
    .slice(0, 4);

  const triggerConfetti = () => {
    confetti({
      particleCount: 90,
      spread: 75,
      origin: { y: 0.58 },
      colors: ['#D97706', '#F59E0B', '#DC2626', '#10B981', '#FBBF24'],
    });
    setTimeout(() => {
      confetti({
        particleCount: 50,
        angle: 60,
        spread: 55,
        origin: { x: 0.1, y: 0.65 },
        colors: ['#F59E0B', '#D97706', '#DC2626'],
      });
      confetti({
        particleCount: 50,
        angle: 120,
        spread: 55,
        origin: { x: 0.9, y: 0.65 },
        colors: ['#F59E0B', '#D97706', '#DC2626'],
      });
    }, 180);
  };

  const formatCurrency = (val: number) => {
    if (isPrivateMode) return '****** đ';
    return `${(val / 1000000).toFixed(1)} tr VNĐ`;
  };

  const getCardConfig = (rank: number) => {
    switch (rank) {
      case 1:
        return {
          title: 'Hạng #1',
          badgeBg: 'bg-amber-400 text-slate-950 border-amber-300 shadow-2xs',
          cardBg: 'bg-amber-50/45 border-amber-300 shadow-xs',
          medal: '🥇',
          rankColor: 'text-amber-800',
        };
      case 2:
        return {
          title: 'Hạng #2',
          badgeBg: 'bg-stone-200 text-stone-900 border-stone-300 shadow-2xs',
          cardBg: 'bg-white border-stone-300 shadow-xs',
          medal: '🥈',
          rankColor: 'text-stone-700',
        };
      case 3:
      case 4:
      default:
        return {
          title: 'Đồng Hạng #3',
          badgeBg: 'bg-orange-100 text-orange-900 border-orange-300 shadow-2xs',
          cardBg: 'bg-white border-orange-200 shadow-xs',
          medal: '🥉',
          rankColor: 'text-orange-800',
        };
    }
  };

  return (
    <div className="space-y-3">
      {/* Header bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-xl bg-amber-100 text-amber-700 shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
              <span>Vinh Danh Top 4 Đủ Điều Kiện Đạt Giải</span>
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Hạng #1 · Hạng #2 · Đồng Hạng #3 (×2) — Đạt ≥ 5 điểm mở mới &amp; DS ≥ 20tr VNĐ
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto max-w-full">
          {onShareTop && (
            <button
              type="button"
              onClick={onShareTop}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              title="Chia sẻ ảnh vinh danh các TDV đạt giải Nebiolina"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>Chia sẻ các TDV được vinh danh</span>
            </button>
          )}
          <button
            type="button"
            onClick={triggerConfetti}
            id="btn-celebrate-nebiolina"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-200 shrink-0" />
            <span>Pháo Hoa Vinh Danh</span>
          </button>
        </div>
      </div>

      {/* Top 4 Qualified Honoree Cards */}
      {top4.length === 0 ? (
        <div className="bg-white rounded-2xl border border-amber-200/80 p-6 text-center text-xs sm:text-sm text-slate-500 font-medium">
          Chưa có nhân sự đạt đồng thời cả 2 điều kiện xét giải (≥ 5 điểm mở mới &amp; doanh số ≥ 20tr VNĐ).
        </div>
      ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 items-stretch w-full max-w-full">
        {top4.map((rep, idx) => {
          const rank = idx + 1;
          const config = getCardConfig(rank);

          return (
            <div
              key={rep.id}
              onClick={() => onSelectRep?.(rep)}
              className={`rounded-2xl p-4 sm:p-5 border transition-all duration-200 hover:-translate-y-1 hover:shadow-xl flex flex-col justify-between cursor-pointer group relative min-w-0 overflow-hidden ${config.cardBg}`}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectRep?.(rep);
                }
              }}
            >
              {/* Top Row: Rank Badge & Qualification Status */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black border uppercase tracking-wider ${config.badgeBg}`}>
                    <span>{config.medal}</span>
                    <span>{config.title}</span>
                  </span>

                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-md">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Đạt giải</span>
                  </span>
                </div>

                {/* Name & Location */}
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <h4 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-amber-800 transition-colors truncate">
                      {rep.name}
                    </h4>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 transition-colors shrink-0" />
                  </div>
                  <p className="text-xs text-slate-500 font-medium truncate mt-0.5">
                    {rep.territory} • <span className="text-slate-700 font-semibold">{rep.region}</span>
                  </p>
                </div>
              </div>

              {/* Core Metrics Box */}
              <div className="my-3 space-y-2 bg-white/90 rounded-xl p-2.5 sm:p-3 border border-slate-200/70">
                {/* Mở mới */}
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium flex items-center gap-1">
                    <Store className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Mở mới:</span>
                  </span>
                  <div className="text-right">
                    <span className="font-extrabold text-slate-900">{rep.openNewCount}</span>
                    <span className="text-[11px] text-slate-500"> / 5 điểm</span>
                    <span className="ml-1 text-[11px] font-bold text-emerald-700">
                      ({(rep.openNewRatio * 100).toFixed(0)}%)
                    </span>
                  </div>
                </div>

                {/* Doanh số */}
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Doanh số:</span>
                  </span>
                  <div className="text-right">
                    <span className="font-extrabold text-slate-900">{formatCurrency(rep.newRevenue)}</span>
                    <span className="ml-1 text-[11px] font-bold text-amber-700">
                      ({(rep.revenueRatio * 100).toFixed(0)}%)
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden flex">
                  <div
                    className="bg-emerald-500 h-full"
                    style={{ width: `${Math.min(100, (rep.openNewScore / 0.6) * 60)}%` }}
                    title={`Mở mới 60%: ${rep.openNewScore.toFixed(3)}đ`}
                  />
                  <div
                    className="bg-amber-500 h-full"
                    style={{ width: `${Math.min(100, (rep.revenueScore / 0.4) * 40)}%` }}
                    title={`Doanh số 40%: ${rep.revenueScore.toFixed(3)}đ`}
                  />
                </div>
              </div>

              {/* Bottom: Total Score */}
              <div className="pt-2.5 border-t border-slate-200/80 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                    Tổng Điểm
                  </div>
                  <div className={`text-lg sm:text-xl font-black font-mono tabular-nums ${config.rankColor}`}>
                    {rep.totalScore.toFixed(3)}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                    Tiến độ
                  </div>
                  <div className="text-xs font-black text-amber-800 font-mono tabular-nums">
                    {(rep.totalScore * 100).toFixed(0)}%
                  </div>
                </div>
              </div>

              {/* View details button hint */}
              <div className="mt-2 text-center">
                <span className="text-[11px] font-bold text-amber-700 group-hover:text-amber-900 group-hover:underline transition-colors flex items-center justify-center gap-1">
                  <span>Xem bảng dữ liệu chi tiết</span>
                  <span>→</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
      )}
    </div>
  );
};
