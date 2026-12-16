import React from 'react';
import { NebiolinaRep } from '../../types';
import { formatScore, isValidNumericValue, UNAVAILABLE_VALUE_LABEL } from '../../utils/scoreCalculator';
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
      colors: ['#D97706', '#F59E0B', '#B91C1C', '#047857', '#FBBF24'],
    });
    setTimeout(() => {
      confetti({
        particleCount: 50,
        angle: 60,
        spread: 55,
        origin: { x: 0.1, y: 0.65 },
        colors: ['#F59E0B', '#D97706', '#B91C1C'],
      });
      confetti({
        particleCount: 50,
        angle: 120,
        spread: 55,
        origin: { x: 0.9, y: 0.65 },
        colors: ['#F59E0B', '#D97706', '#B91C1C'],
      });
    }, 180);
  };

  const formatCurrency = (val: number | null | undefined) => {
    if (isPrivateMode) return '****** đ';
    if (!isValidNumericValue(val)) return UNAVAILABLE_VALUE_LABEL;
    return `${(val / 1000000).toFixed(1)} tr VNĐ`;
  };

  const getCardConfig = (rank: number) => {
    switch (rank) {
      case 1:
        return {
          title: 'Hạng #1',
          badgeBg: 'bg-amber-300 text-slate-950 border-amber-400',
          cardBg: 'bg-amber-50/35 border-2 border-amber-400',
          medal: '🥇',
          rankColor: 'text-amber-900',
        };
      case 2:
        return {
          title: 'Hạng #2',
          badgeBg: 'bg-slate-700 text-white border-slate-800',
          cardBg: 'bg-white border border-slate-300',
          medal: '🥈',
          rankColor: 'text-slate-900',
        };
      case 3:
      case 4:
      default:
        return {
          title: 'Đồng Hạng #3',
          badgeBg: 'bg-orange-900 text-white border-orange-950',
          cardBg: 'bg-white border border-orange-300',
          medal: '🥉',
          rankColor: 'text-orange-950',
        };
    }
  };

  return (
    <section className="space-y-3 sm:space-y-4" aria-labelledby="nebiolina-podium-title">
      {/* Header bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-2.5 sm:gap-3">
        <div className="space-y-1 px-1 sm:px-0">
          <h2
            id="nebiolina-podium-title"
            className="text-[17px] sm:text-2xl font-bold sm:font-extrabold text-slate-900 tracking-tight flex items-center gap-2 sm:gap-2.5 leading-snug"
          >
            <span className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-amber-100 text-amber-900 shrink-0">
              <Trophy className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            </span>
            <span>Vinh Danh Top 4 Đủ Điều Kiện Đạt Giải</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed text-pretty">
            Hạng #1 · Hạng #2 · Đồng Hạng #3 (×2) — Đạt ≥&nbsp;5&nbsp;điểm mở mới &amp; DS&nbsp;≥&nbsp;20tr&nbsp;VNĐ.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2 w-full sm:w-auto lg:self-auto">
          {onShareTop && (
            <button
              type="button"
              onClick={onShareTop}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 sm:px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-bold active:scale-95 transition-colors cursor-pointer text-center whitespace-normal"
              title="Chia sẻ ảnh vinh danh các TDV đạt giải Nebiolina"
            >
              <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Chia sẻ vinh danh</span>
            </button>
          )}
          <button
            type="button"
            onClick={triggerConfetti}
            id="btn-celebrate-nebiolina"
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 sm:px-4 py-2 rounded-xl bg-amber-800 hover:bg-amber-900 text-white text-xs sm:text-sm font-bold active:scale-95 transition-colors cursor-pointer text-center whitespace-normal"
          >
            <Sparkles className="w-4 h-4 text-amber-200 shrink-0" aria-hidden="true" />
            <span>Pháo hoa vinh danh</span>
          </button>
        </div>
      </div>

      {/* Top 4 Qualified Honoree Cards */}
      {top4.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-sm text-slate-600 font-medium">
          Chưa có nhân sự đạt đồng thời cả 2 điều kiện xét giải (≥ 5 điểm mở mới &amp; doanh số ≥ 20tr VNĐ).
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch w-full max-w-full">
          {top4.map((rep, idx) => {
            const rank = idx + 1;
            const config = getCardConfig(rank);

            return (
              <div
                key={rep.id}
                onClick={() => onSelectRep?.(rep)}
                className={`rounded-2xl p-4 sm:p-5 transition-colors flex flex-col justify-between cursor-pointer group relative min-w-0 h-auto ${config.cardBg}`}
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
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold border ${config.badgeBg}`}
                    >
                      <span>{config.medal}</span>
                      <span>{config.title}</span>
                    </span>

                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span>Đạt giải</span>
                    </span>
                  </div>

                  {/* Name & Location */}
                  <div>
                    <div className="flex items-start justify-between gap-1.5">
                      <h3 className="text-base font-extrabold text-slate-900 group-hover:text-red-700 transition-colors whitespace-normal break-words leading-snug">
                        {rep.name}
                      </h3>
                      <ArrowUpRight className="w-4 h-4 text-slate-600 group-hover:text-red-700 transition-colors shrink-0 mt-0.5" />
                    </div>
                    <p className="text-xs text-slate-600 font-medium whitespace-normal break-words leading-relaxed mt-1">
                      {rep.territory} · <span className="text-slate-800 font-semibold">{rep.region}</span>
                    </p>
                  </div>
                </div>

                {/* Core Metrics Strip (Flat — zero nested border cards) */}
                <div className="my-4 space-y-2.5 bg-slate-50 rounded-xl p-3">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                    <span className="text-slate-600 font-medium flex items-center gap-1.5">
                      <Store className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span>Mở mới</span>
                    </span>
                    <div className="text-right font-mono tabular-nums">
                      <span className="font-extrabold text-slate-900">{rep.openNewCount}</span>
                      <span className="text-slate-600">/5</span>
                      <span className="ml-1 font-bold text-emerald-700">
                        ({(rep.openNewRatio * 100).toFixed(0)}%)
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                    <span className="text-slate-600 font-medium flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-amber-800 shrink-0" />
                      <span>Doanh số</span>
                    </span>
                    <div className="text-right font-mono tabular-nums break-words">
                      <span className="font-extrabold text-slate-900">{formatCurrency(rep.newRevenue)}</span>
                      <span className="ml-1 font-bold text-amber-900">
                        ({(rep.revenueRatio * 100).toFixed(0)}%)
                      </span>
                    </div>
                  </div>

                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden flex">
                    <div
                      className="bg-emerald-700 h-full"
                      style={{ width: `${Math.min(100, (rep.openNewScore / 0.6) * 60)}%` }}
                      title={`Mở mới 60%: ${formatScore(rep.openNewScore, 3)}đ`}
                    />
                    <div
                      className="bg-amber-600 h-full"
                      style={{ width: `${Math.min(100, (rep.revenueScore / 0.4) * 40)}%` }}
                      title={`Doanh số 40%: ${formatScore(rep.revenueScore, 3)}đ`}
                    />
                  </div>
                </div>

                {/* Bottom: Total Score */}
                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs text-slate-600 font-semibold">Tổng điểm</div>
                    <div className={`text-2xl font-extrabold font-mono tabular-nums leading-tight ${config.rankColor}`}>
                      {formatScore(rep.totalScore, 3)}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-slate-600 font-semibold">Tiến độ</div>
                    <div className="text-sm font-extrabold text-slate-900 font-mono tabular-nums">
                      {(rep.totalScore * 100).toFixed(0)}%
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
