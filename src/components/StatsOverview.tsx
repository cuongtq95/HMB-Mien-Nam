import React from 'react';
import { SalesRep } from '../types';
import { formatVND } from '../utils/scoreCalculator';
import { 
  TrendingUp, 
  Trophy, 
  Store, 
  Users, 
  CheckCircle2,
  Target
} from 'lucide-react';

interface StatsOverviewProps {
  salesReps: SalesRep[];
  isPrivateMode: boolean;
  periodBadge?: string;
  isD2?: boolean;
}

export const StatsOverview: React.FC<StatsOverviewProps> = ({
  salesReps,
  isPrivateMode,
  periodBadge = 'T8-T10',
  isD2 = false,
}) => {
  // Aggregate calculations
  const totalRevenue = salesReps.reduce((acc, r) => acc + r.revenue, 0);
  const totalRevenueOpenNew = salesReps.reduce((acc, r) => acc + (r.revenueOpenNew ?? 0), 0);
  const totalRevenueReCover = salesReps.reduce((acc, r) => acc + (r.revenueReCover ?? 0), 0);
  const totalOpenNew = salesReps.reduce((acc, r) => acc + r.openNew, 0);
  const totalReCover = salesReps.reduce((acc, r) => acc + r.reCover, 0);
  const totalTarget = salesReps.reduce((acc, r) => acc + r.targetTotal, 0) || 120;
  
  const activeCount = salesReps.filter((r) => r.totalScore > 0).length;
  const activePercentage = Math.round((activeCount / (salesReps.length || 1)) * 100);
  const targetCompletionRate = totalTarget > 0 ? Math.min(Math.round((totalOpenNew / totalTarget) * 100), 100) : 0;
  
  const top1 = salesReps.find((r) => r.currentRank === 1) || salesReps[0];

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 sm:gap-4 md:gap-6" id="stats-overview-grid">
      {/* 1. Hero Card: Tổng Doanh Số & Tiến Độ Team */}
      <div className="md:col-span-5 lg:col-span-4 bg-red-600 rounded-xl p-3.5 sm:p-6 text-white shadow-md flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-red-100 mb-0.5 sm:mb-1 gap-2">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider truncate">
              {isD2 ? 'Tổng Doanh Số (MM + Tái Phủ)' : 'Tổng Doanh Số Team Toàn Vùng'}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-red-700/80 text-white text-[10px] font-bold shrink-0">
              {periodBadge}
            </span>
          </div>
          <h3 className="text-xl sm:text-3xl font-black font-mono tracking-tight my-1 sm:my-2">
            {formatVND(totalRevenue, isPrivateMode)}
          </h3>
          {isD2 && (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10.5px] sm:text-[11px] text-red-100 font-mono mb-1.5 sm:mb-2">
              <span>MM: <strong className="text-white">{formatVND(totalRevenueOpenNew, isPrivateMode)}</strong></span>
              <span>•</span>
              <span>TP: <strong className="text-white">{formatVND(totalRevenueReCover, isPrivateMode)}</strong></span>
            </div>
          )}
          <div className="w-full bg-red-800 h-2 sm:h-3 rounded-full my-2 sm:my-3 overflow-hidden">
            <div
              className="bg-white h-full rounded-full transition-all duration-700"
              style={{ width: `${Math.max(activePercentage, 10)}%` }}
            />
          </div>
        </div>
        <div className="flex justify-between text-[11px] sm:text-xs font-medium text-red-100 pt-1.5 sm:pt-2 border-t border-red-500/60">
          <span>Tham gia: <strong className="text-white font-bold">{activePercentage}%</strong></span>
          <span>Có điểm: <strong className="text-white font-bold">{activeCount}/{salesReps.length}</strong></span>
        </div>
      </div>

      {/* 2. Secondary 3 Cards Grid (2 cols on mobile + Top 1 full-width compact row, 3 cols on sm+) */}
      <div className="md:col-span-7 lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-4">
        {/* Điểm Mở Mới & Tái Phủ */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 sm:p-5 flex flex-col justify-between hover:border-slate-300 transition-all">
          <div>
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10.5px] sm:text-xs font-bold text-slate-500 uppercase tracking-tight sm:tracking-wider leading-tight">
                Mở Mới &amp; Tái Phủ
              </span>
              <div className="p-1.5 sm:p-2 rounded-lg bg-red-50 text-red-600 shrink-0">
                <Store className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
            </div>
            <div className="mt-2 sm:mt-3 flex items-baseline gap-1">
              <span className="text-lg sm:text-2xl font-black text-slate-800 font-mono">
                {totalOpenNew + totalReCover}
              </span>
              <span className="text-[10.5px] sm:text-xs text-slate-500 font-medium">điểm</span>
            </div>
          </div>
          <div className="mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] sm:text-xs text-slate-600">
            <span className="font-semibold text-emerald-600">Mới: {totalOpenNew}</span>
            <span className="font-semibold text-slate-500">Tái: {totalReCover}</span>
          </div>
        </div>

        {/* Tiến Độ Target */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 sm:p-5 flex flex-col justify-between hover:border-slate-300 transition-all">
          <div>
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10.5px] sm:text-xs font-bold text-slate-500 uppercase tracking-tight sm:tracking-wider leading-tight">
                Tiến Độ Target
              </span>
              <div className="p-1.5 sm:p-2 rounded-lg bg-blue-50 text-blue-600 shrink-0">
                <Target className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
            </div>
            <div className="mt-2 sm:mt-3 flex items-baseline gap-1">
              <span className="text-lg sm:text-2xl font-black text-slate-800 font-mono">
                {totalOpenNew}
              </span>
              <span className="text-[10.5px] sm:text-xs text-slate-500 font-medium">/ {totalTarget}</span>
            </div>
          </div>
          <div className="mt-2 sm:mt-3">
            <div className="w-full bg-slate-100 h-1.5 sm:h-2 rounded-full overflow-hidden">
              <div
                className="bg-red-500 h-full rounded-full transition-all duration-700"
                style={{ width: `${targetCompletionRate}%` }}
              />
            </div>
            <div className="mt-1 flex justify-between text-[10px] sm:text-[11px] text-slate-500">
              <span>Đạt <strong className="text-red-600">{targetCompletionRate}%</strong></span>
              <span>Còn {Math.max(totalTarget - totalOpenNew, 0)}</span>
            </div>
          </div>
        </div>

        {/* Top 1 Quán Quân (compact horizontal bar on mobile) */}
        <div className="col-span-2 sm:col-span-1 bg-white rounded-xl shadow-sm border border-slate-200 p-3 sm:p-5 flex sm:flex-col items-center sm:items-stretch justify-between gap-2 hover:border-slate-300 transition-all">
          <div className="min-w-0 flex-1 sm:flex-none">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10.5px] sm:text-xs font-bold text-slate-500 uppercase tracking-tight sm:tracking-wider">
                Dẫn Đầu Bảng
              </span>
              <div className="hidden sm:flex p-2 rounded-lg bg-amber-50 text-amber-600">
                <Trophy className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-0.5 sm:mt-2">
              {top1 && top1.totalScore > 0 ? (
                <>
                  <h4 className="text-xs sm:text-sm font-black text-slate-900 truncate">
                    🏆 {top1.name}
                  </h4>
                  <p className="text-[10.5px] sm:text-[11px] text-slate-500 truncate">
                    {top1.territory} ({top1.region})
                  </p>
                </>
              ) : (
                <>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-600 truncate">
                    Chưa có điểm phát sinh
                  </h4>
                  <p className="text-[10.5px] sm:text-[11px] text-slate-400 truncate">
                    Đang chờ đồng bộ kết quả mới
                  </p>
                </>
              )}
            </div>
          </div>
          <div className="sm:mt-3 sm:pt-3 sm:border-t sm:border-slate-100 flex flex-col sm:flex-row items-end sm:items-center justify-between text-xs shrink-0">
            <span className="text-[10px] sm:text-xs text-slate-500">Điểm thi đua</span>
            <span className="font-mono font-black text-red-600 text-sm">
              {top1 && top1.totalScore > 0 ? `${top1.totalScore.toFixed(4)} đ` : '0.0000 đ'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
