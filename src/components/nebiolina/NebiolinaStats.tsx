import React from 'react';
import { NebiolinaRep } from '../../types';
import { formatVND } from '../../utils/scoreCalculator';
import { Users, CheckCircle2, Store, DollarSign } from 'lucide-react';

interface NebiolinaStatsProps {
  reps: NebiolinaRep[];
  isPrivateMode: boolean;
}

export const NebiolinaStats: React.FC<NebiolinaStatsProps> = ({ reps, isPrivateMode }) => {
  const totalReps = reps.length;
  const qualifiedReps = reps.filter((r) => r.isQualified).length;
  const totalOpenNew = reps.reduce((sum, r) => sum + r.openNewCount, 0);
  const totalRevenue = reps.reduce((sum, r) => sum + r.newRevenue, 0);

  const qualifiedPercentage = totalReps > 0 ? ((qualifiedReps / totalReps) * 100).toFixed(0) : '0';
  const avgOpenNew = totalReps > 0 ? (totalOpenNew / totalReps).toFixed(1) : '0';

  return (
    <section
      className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 w-full max-w-full"
      aria-label="Chỉ số tổng quan Nebiolina"
    >
      {/* Stat 1: Tổng nhân sự tham gia */}
      <div className="bg-white rounded-2xl p-3 sm:p-5 border border-slate-200 min-w-0 flex flex-col justify-between gap-2 sm:gap-3">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-xs font-bold text-slate-600 sm:uppercase sm:tracking-wider leading-tight">
            Nhân sự
          </span>
          <div className="p-1.5 sm:p-2 rounded-lg bg-slate-100 text-slate-700 shrink-0">
            <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
          </div>
        </div>
        <div className="flex items-baseline gap-1.5 flex-wrap">
          <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-mono tabular-nums leading-none">
            {totalReps}
          </span>
          <span className="text-xs text-slate-600 font-semibold">nhân viên</span>
        </div>
      </div>

      {/* Stat 2: Nhân sự Đạt Chuẩn Nhận Giải */}
      <div className="bg-slate-900 rounded-2xl p-3 sm:p-5 border border-slate-800 text-white min-w-0 flex flex-col justify-between gap-2 sm:gap-3">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-xs font-bold text-slate-200 sm:uppercase sm:tracking-wider leading-tight">
            Đạt chuẩn
          </span>
          <div className="p-1.5 sm:p-2 rounded-lg bg-slate-800 text-amber-300 shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
          </div>
        </div>
        <div>
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono tabular-nums leading-none">
              {qualifiedReps}
            </span>
            <span className="text-xs text-amber-300 font-bold font-mono tabular-nums">
              ({qualifiedPercentage}%)
            </span>
          </div>
          <div className="mt-1 sm:mt-1.5 text-xs text-slate-300 font-medium leading-snug">
            ≥ 5 điểm &amp; ≥ 20tr
          </div>
        </div>
      </div>

      {/* Stat 3: Tổng điểm bán mở mới */}
      <div className="bg-white rounded-2xl p-3 sm:p-5 border border-slate-200 min-w-0 flex flex-col justify-between gap-2 sm:gap-3">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-xs font-bold text-slate-600 sm:uppercase sm:tracking-wider leading-tight">
            Điểm mở mới
          </span>
          <div className="p-1.5 sm:p-2 rounded-lg bg-emerald-50 text-emerald-700 shrink-0">
            <Store className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
          </div>
        </div>
        <div>
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-2xl sm:text-3xl font-extrabold text-emerald-700 font-mono tabular-nums leading-none">
              {totalOpenNew}
            </span>
            <span className="text-xs text-slate-600 font-semibold">điểm</span>
          </div>
          <div className="mt-1 sm:mt-1.5 text-xs text-slate-600">
            TB <strong className="font-mono tabular-nums text-slate-900">{avgOpenNew}</strong>/người
          </div>
        </div>
      </div>

      {/* Stat 4: Tổng doanh số mở mới */}
      <div className="bg-white rounded-2xl p-3 sm:p-5 border border-slate-200 min-w-0 flex flex-col justify-between gap-2 sm:gap-3">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-xs font-bold text-slate-600 sm:uppercase sm:tracking-wider leading-tight">
            Doanh số mở mới
          </span>
          <div className="p-1.5 sm:p-2 rounded-lg bg-amber-50 text-amber-800 shrink-0">
            <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
          </div>
        </div>
        <div>
          <span className="text-base sm:text-2xl font-extrabold text-slate-900 font-mono tabular-nums leading-tight break-words block">
            {formatVND(totalRevenue, isPrivateMode)}
          </span>
          <div className="mt-1 sm:mt-1.5 text-xs text-slate-600 leading-snug">
            Khách mở mới
          </div>
        </div>
      </div>
    </section>
  );
};
