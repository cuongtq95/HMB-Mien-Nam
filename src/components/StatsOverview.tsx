import React from 'react';
import { SalesRep } from '../types';
import { formatVND, formatScore } from '../utils/scoreCalculator';
import { formatPreventStragglerText, getDisplayTerritory } from '../utils/validateSalesData';
import { Trophy, Store, Target, CheckCircle2 } from 'lucide-react';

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
  // Aggregate calculations (preserved strictly unchanged)
  const totalRevenue = salesReps.reduce((acc, r) => acc + r.revenue, 0);
  const totalRevenueOpenNew = salesReps.reduce((acc, r) => acc + (r.revenueOpenNew ?? 0), 0);
  const totalRevenueReCover = salesReps.reduce((acc, r) => acc + (r.revenueReCover ?? 0), 0);
  const totalOpenNew = salesReps.reduce((acc, r) => acc + r.openNew, 0);
  const totalReCover = salesReps.reduce((acc, r) => acc + r.reCover, 0);
  const totalTarget = salesReps.reduce((acc, r) => acc + r.targetTotal, 0) || 120;

  const activeCount = salesReps.filter((r) => r.totalScore > 0).length;
  const activePercentage = Math.round((activeCount / (salesReps.length || 1)) * 100);
  const targetCompletionRate =
    totalTarget > 0 ? Math.min(Math.round((totalOpenNew / totalTarget) * 100), 100) : 0;

  const top1 = salesReps.find((r) => r.currentRank === 1) || salesReps[0];

  return (
    <section
      className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-4"
      id="stats-overview-grid"
      aria-label="Chỉ số tổng quan thi đua"
    >
      {/* 1. Primary Executive KPI Card: Tổng Doanh Số (Navy #0F172A, 14:1+ contrast) */}
      <div className="lg:col-span-4 bg-slate-900 rounded-2xl p-3.5 sm:p-6 text-white border border-slate-800 flex flex-col justify-between gap-2.5 sm:gap-4">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1 sm:mb-2">
            <span className="text-xs font-bold sm:uppercase sm:tracking-wider text-slate-200 whitespace-normal break-words">
              {isD2 ? 'Tổng doanh số (MM + Tái phủ)' : 'Tổng doanh số toàn vùng'}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-red-700 text-white text-xs font-bold shrink-0">
              {periodBadge}
            </span>
          </div>

          <div className="text-[24px] sm:text-4xl font-extrabold font-mono tabular-nums tracking-tight text-white leading-tight my-1 sm:my-1.5 break-words">
            {formatVND(totalRevenue, isPrivateMode)}
          </div>

          {isD2 && (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-300 font-mono tabular-nums mt-1 sm:mt-2">
              <span>
                MM: <strong className="text-white">{formatVND(totalRevenueOpenNew, isPrivateMode)}</strong>
              </span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span>
                TP: <strong className="text-white">{formatVND(totalRevenueReCover, isPrivateMode)}</strong>
              </span>
            </div>
          )}

          <div className="w-full bg-slate-700 h-1.5 sm:h-2 rounded-full mt-2.5 sm:mt-4 overflow-hidden">
            <div
              className="bg-emerald-400 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.max(activePercentage, 10)}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-xs font-medium text-slate-200 pt-2 sm:pt-3 border-t border-slate-700 tabular-nums">
          <span>
            Tham gia: <strong className="text-white font-bold">{activePercentage}%</strong>
          </span>
          <span>
            Có điểm: <strong className="text-white font-bold">{activeCount}/{salesReps.length}</strong>
          </span>
        </div>
      </div>

      {/* 2. Secondary 3 Executive KPI Cards */}
      <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
        {/* Điểm Mở Mới & Tái Phủ */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-5 flex flex-col justify-between gap-2 sm:gap-3 min-w-0">
          <div>
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-xs font-bold text-slate-600 sm:uppercase sm:tracking-wider leading-tight">
                Mở mới &amp; Tái phủ
              </span>
              <div className="p-1.5 sm:p-2 rounded-lg bg-red-50 text-red-700 shrink-0">
                <Store className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-2 sm:mt-3 flex items-baseline gap-1 flex-wrap">
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-mono tabular-nums leading-none">
                {totalOpenNew + totalReCover}
              </span>
              <span className="text-xs text-slate-600 font-semibold">điểm bán</span>
            </div>
          </div>

          <div className="pt-2 sm:pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1 text-xs tabular-nums">
            <span className="font-bold text-emerald-700 inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Mới: {totalOpenNew}
            </span>
            <span className="font-semibold text-slate-600">TP: {totalReCover}</span>
          </div>
        </div>

        {/* Tiến Độ Chỉ Tiêu */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-5 flex flex-col justify-between gap-2 sm:gap-3 min-w-0">
          <div>
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-xs font-bold text-slate-600 sm:uppercase sm:tracking-wider leading-tight">
                Tiến độ chỉ tiêu
              </span>
              <div className="p-1.5 sm:p-2 rounded-lg bg-slate-100 text-slate-700 shrink-0">
                <Target className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-2 sm:mt-3 flex items-baseline gap-1 flex-wrap">
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-mono tabular-nums leading-none">
                {totalOpenNew}
              </span>
              <span className="text-sm text-slate-600 font-semibold font-mono tabular-nums">
                / {totalTarget}
              </span>
            </div>
          </div>

          <div>
            <div className="w-full bg-slate-100 h-1.5 sm:h-2 rounded-full overflow-hidden">
              <div
                className="bg-red-700 h-full rounded-full transition-all duration-500"
                style={{ width: `${targetCompletionRate}%` }}
              />
            </div>
            <div className="mt-1.5 sm:mt-2 flex items-center justify-between text-xs text-slate-600 tabular-nums">
              <span>
                Đạt <strong className="text-red-700 font-bold">{targetCompletionRate}%</strong>
              </span>
              <span>Còn {Math.max(totalTarget - totalOpenNew, 0)}</span>
            </div>
          </div>
        </div>

        {/* Dẫn Đầu Bảng */}
        <div className="col-span-2 sm:col-span-1 bg-white rounded-2xl border border-slate-200 p-3 sm:p-5 flex flex-col justify-between gap-2 sm:gap-3 min-w-0">
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-600 sm:uppercase sm:tracking-wider">
                Dẫn đầu bảng
              </span>
              <div className="p-1.5 sm:p-2 rounded-lg bg-amber-50 text-amber-800 shrink-0">
                <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-1.5 sm:mt-3 min-w-0">
              {top1 && top1.totalScore > 0 ? (
                <>
                  <p className="text-sm sm:text-base font-extrabold text-slate-900 whitespace-normal break-words leading-snug">
                    {top1.name}
                  </p>
                  <p className="text-xs text-slate-600 whitespace-normal break-words text-pretty mt-0.5 sm:mt-1 font-medium leading-relaxed">
                    {formatPreventStragglerText(getDisplayTerritory(top1.territory))}{' '}
                    <span className="inline-block">
                      ({formatPreventStragglerText(top1.region)})
                    </span>
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-bold text-slate-700 whitespace-normal break-words">
                    Chưa có điểm phát sinh
                  </p>
                  <p className="text-xs text-slate-600 whitespace-normal break-words mt-0.5">
                    Đang chờ đồng bộ kết quả mới
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="pt-2 sm:pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-600 font-medium">Tổng điểm</span>
            <span className="font-mono tabular-nums font-extrabold text-red-700 text-sm sm:text-base">
              {top1 && top1.totalScore > 0 ? `${formatScore(top1.totalScore, 4)} đ` : '0.0000 đ'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
