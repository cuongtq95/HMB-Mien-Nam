import React from 'react';
import { NebiolinaRep } from '../../types';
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

  const formatCurrency = (val: number) => {
    if (isPrivateMode) return '****** đ';
    return `${val.toLocaleString('vi-VN')} đ`;
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 w-full max-w-full">
      {/* Stat 1: Tổng nhân sự tham gia */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 border border-amber-200/80 shadow-2xs hover:shadow-xs transition-shadow min-w-0 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10px] sm:text-xs font-bold text-stone-600 uppercase tracking-tight sm:tracking-wider leading-tight">
            Nhân Sự Thi Đua
          </span>
          <div className="p-1.5 sm:p-2 rounded-xl bg-amber-100 text-amber-800 shrink-0">
            <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
          <span className="text-xl sm:text-3xl font-black text-slate-900 tabular-nums">
            {totalReps}
          </span>
          <span className="text-[11px] sm:text-xs text-slate-500 font-semibold">nhân viên</span>
        </div>
      </div>

      {/* Stat 2: Nhân sự Đạt Chuẩn Nhận Giải */}
      <div className="bg-amber-50/45 rounded-2xl p-3 sm:p-4 border border-amber-300/90 shadow-2xs hover:shadow-xs transition-shadow min-w-0 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10px] sm:text-xs font-bold text-amber-800 uppercase tracking-tight sm:tracking-wider leading-tight">
            Đạt Chuẩn Xét Giải
          </span>
          <div className="p-1.5 sm:p-2 rounded-xl bg-amber-200 text-amber-900 shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5 flex-wrap relative z-10">
          <span className="text-xl sm:text-3xl font-black text-amber-900 tabular-nums">
            {qualifiedReps}
          </span>
          <span className="text-[11px] sm:text-xs text-amber-800 font-bold tabular-nums">
            ({qualifiedPercentage}%)
          </span>
        </div>
        <div className="mt-1 text-[10px] sm:text-[11px] text-amber-900/80 font-medium leading-snug relative z-10">
          Đạt ≥ 5 điểm &amp; ≥ 20tr đ
        </div>
      </div>

      {/* Stat 3: Tổng điểm bán mở mới */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 border border-amber-200/80 shadow-2xs hover:shadow-xs transition-shadow min-w-0 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10px] sm:text-xs font-bold text-stone-600 uppercase tracking-tight sm:tracking-wider leading-tight">
            Tổng Điểm Mở Mới
          </span>
          <div className="p-1.5 sm:p-2 rounded-xl bg-emerald-100 text-emerald-800 shrink-0">
            <Store className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
          <span className="text-xl sm:text-3xl font-black text-emerald-800 tabular-nums">
            {totalOpenNew}
          </span>
          <span className="text-[11px] sm:text-xs text-slate-500 font-semibold">điểm bán</span>
        </div>
        <div className="mt-1 text-[10px] sm:text-[11px] text-slate-500 leading-snug">
          TB <strong className="tabular-nums">{avgOpenNew}</strong> điểm/người
        </div>
      </div>

      {/* Stat 4: Tổng doanh số mở mới */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 border border-amber-200/80 shadow-2xs hover:shadow-xs transition-shadow min-w-0 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10px] sm:text-xs font-bold text-stone-600 uppercase tracking-tight sm:tracking-wider leading-tight">
            Doanh Số Mở Mới
          </span>
          <div className="p-1.5 sm:p-2 rounded-xl bg-amber-100 text-amber-700 shrink-0">
            <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>
        <div className="mt-2 min-w-0">
          <span className="text-[15px] xs:text-base sm:text-2xl font-black text-amber-700 tabular-nums leading-tight break-words block">
            {formatCurrency(totalRevenue)}
          </span>
        </div>
        <div className="mt-1 text-[10px] sm:text-[11px] text-slate-500 leading-snug">
          Khách mở mới Nebiolina
        </div>
      </div>
    </div>
  );
};
