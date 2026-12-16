import React from 'react';
import { Loader2, Sparkles, Database } from 'lucide-react';
import { motion } from 'motion/react';

import { CampaignType } from '../types';

interface SkeletonLoadingProps {
  campaign?: CampaignType;
  message?: string;
}

export const SkeletonLoading: React.FC<SkeletonLoadingProps> = ({
  campaign = 'general_d2',
  message = 'Đang đồng bộ & nạp dữ liệu thi đua thời gian thực từ Google Sheets...',
}) => {
  const isNebiolina = campaign === 'nebiolina';
  const isD2 = campaign === 'general_d2';

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.25 }}
      className="space-y-6 select-none"
      aria-busy="true"
      aria-live="polite"
    >
      {/* Top Real-time Fetching Notification Card */}
      <div className={`p-4 rounded-2xl border shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 bg-white ${
        isNebiolina
          ? 'border-amber-200'
          : 'border-red-200'
      }`}>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className={`p-2.5 rounded-xl shrink-0 ${
            isNebiolina ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-700'
          }`}>
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 text-xs sm:text-sm">
                {message}
              </span>
              <span className="relative flex h-2 w-2">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  isNebiolina ? 'bg-amber-400' : 'bg-red-400'
                }`} />
                <span className={`relative inline-flex rounded-full h-2 w-2 ${
                  isNebiolina ? 'bg-amber-500' : 'bg-red-500'
                }`} />
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 font-medium flex items-center gap-1.5">
              <Database className="w-3 h-3 text-slate-400 shrink-0" />
              <span>Đang kết nối API Google Sheets • Đang tính điểm xếp hạng & điều kiện xét giải...</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs shrink-0 self-end sm:self-auto">
          <span className={`px-2.5 py-1 rounded-lg font-bold text-[11px] border ${
            isNebiolina 
              ? 'bg-amber-100/70 text-amber-900 border-amber-300' 
              : 'bg-slate-100 text-slate-700 border-slate-200'
          }`}>
            {isNebiolina
              ? 'Nhóm hàng: Nebiolina'
              : isD2
              ? 'Chiến dịch: Đợt 2 (1/11–31/12)'
              : 'Chiến dịch: T8 - T10'}
          </span>
        </div>
      </div>

      {isNebiolina ? (
        /* NEBIOLINA SKELETON LAYOUT */
        <>
          {/* Rules Banner Skeleton */}
          <div className="bg-white rounded-3xl p-4 sm:p-6 border border-amber-200/70 shadow-2xs space-y-4 animate-pulse">
            <div className="flex flex-col lg:flex-row justify-between gap-6">
              {/* Left Column */}
              <div className="space-y-3 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="h-6 w-52 bg-amber-100/80 rounded-full" />
                  <div className="h-6 w-36 bg-slate-100 rounded-full" />
                  <div className="h-6 w-64 bg-amber-50 rounded-full" />
                </div>
                <div className="space-y-1.5 pt-1">
                  <div className="h-8 w-3/4 max-w-md bg-slate-200 rounded-xl" />
                  <div className="h-4 w-full max-w-lg bg-slate-100 rounded-md" />
                </div>
                {/* Condition Cards Skeleton */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                  <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200/80 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-100/80 shrink-0" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-4 w-28 bg-slate-200 rounded" />
                      <div className="h-3 w-40 bg-slate-100 rounded" />
                    </div>
                  </div>
                  <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200/80 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-100/80 shrink-0" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-4 w-32 bg-slate-200 rounded" />
                      <div className="h-3 w-36 bg-slate-100 rounded" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Prize Skeleton */}
              <div className="lg:min-w-[280px] space-y-3 shrink-0">
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2">
                  <div className="h-4 w-36 bg-amber-200/70 rounded" />
                  <div className="space-y-1.5 pt-1">
                    <div className="h-7 w-full bg-amber-100/60 rounded-xl" />
                    <div className="h-7 w-full bg-slate-200/70 rounded-xl" />
                    <div className="h-7 w-full bg-amber-50 rounded-xl" />
                  </div>
                  <div className="h-4 w-full bg-slate-100 rounded pt-1" />
                </div>
                <div className="h-10 w-full bg-amber-300/80 rounded-xl" />
              </div>
            </div>
          </div>

          {/* Stats KPI Skeleton Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="h-3.5 w-24 bg-slate-200 rounded" />
                  <div className="w-8 h-8 rounded-xl bg-amber-100/70" />
                </div>
                <div className="h-7 w-32 bg-slate-300 rounded-lg" />
                <div className="h-3 w-40 bg-slate-100 rounded" />
              </div>
            ))}
          </div>

          {/* Top 4 Podium Skeleton */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-2xs space-y-4 animate-pulse">
            <div className="flex items-center justify-between">
              <div className="h-6 w-48 bg-slate-200 rounded-lg" />
              <div className="h-4 w-28 bg-slate-100 rounded" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/80 flex flex-col items-center text-center space-y-3">
                  <div className="w-14 h-14 rounded-full bg-slate-200" />
                  <div className="space-y-1.5 w-full flex flex-col items-center">
                    <div className="h-4 w-24 bg-slate-300 rounded" />
                    <div className="h-3 w-16 bg-slate-200 rounded" />
                  </div>
                  <div className="h-6 w-20 bg-amber-100 rounded-full" />
                </div>
              ))}
            </div>
          </div>

          {/* Leaderboard Table Skeleton */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-2xs space-y-4 animate-pulse">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="h-10 w-full sm:w-72 bg-slate-100 rounded-xl" />
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="h-9 w-24 bg-slate-100 rounded-lg" />
                <div className="h-9 w-24 bg-slate-100 rounded-lg" />
                <div className="h-9 w-28 bg-slate-200 rounded-lg" />
              </div>
            </div>

            {/* Table Rows Skeleton */}
            <div className="border border-slate-100 rounded-2xl overflow-hidden divide-y divide-slate-100">
              <div className="h-11 bg-slate-100/90 w-full" />
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="p-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-slate-200" />
                    <div className="w-8 h-8 rounded-full bg-slate-200" />
                    <div className="space-y-1">
                      <div className="h-4 w-28 bg-slate-300 rounded" />
                      <div className="h-3 w-20 bg-slate-100 rounded" />
                    </div>
                  </div>
                  <div className="hidden sm:flex items-center gap-6">
                    <div className="h-4 w-20 bg-slate-200 rounded" />
                    <div className="h-4 w-24 bg-slate-200 rounded" />
                  </div>
                  <div className="h-6 w-16 bg-amber-100 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        /* GENERAL COMPETITION SKELETON LAYOUT */
        <>
          {/* Key Metrics Overview Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 animate-pulse">
            <div className="lg:col-span-1 bg-red-600/90 rounded-3xl p-6 space-y-4">
              <div className="h-4 w-32 bg-red-400 rounded" />
              <div className="h-10 w-44 bg-white/70 rounded-xl" />
              <div className="h-3 w-full bg-red-400 rounded" />
            </div>
            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[1, 2].map((i) => (
                <div key={i} className="bg-white rounded-3xl p-5 border border-slate-200 space-y-3">
                  <div className="h-4 w-28 bg-slate-200 rounded" />
                  <div className="h-8 w-36 bg-slate-300 rounded-lg" />
                  <div className="h-3 w-full bg-slate-100 rounded" />
                </div>
              ))}
            </div>
          </div>

          {/* Top 5 Vinh Danh Skeleton */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-2xs space-y-4 animate-pulse">
            <div className="h-6 w-56 bg-slate-200 rounded-lg" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-slate-50 rounded-2xl p-5 border border-slate-200 flex flex-col items-center space-y-3">
                  <div className="w-16 h-16 rounded-full bg-slate-200" />
                  <div className="h-4 w-28 bg-slate-300 rounded" />
                  <div className="h-6 w-20 bg-amber-100 rounded-full" />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2">
              {[4, 5].map((i) => (
                <div key={i} className="bg-slate-50 rounded-xl p-4 border border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-100" />
                    <div className="space-y-1.5">
                      <div className="h-4 w-28 bg-slate-300 rounded" />
                      <div className="h-3 w-20 bg-slate-200 rounded" />
                    </div>
                  </div>
                  <div className="h-5 w-20 bg-red-100 rounded" />
                </div>
              ))}
            </div>
          </div>

          {/* Full Leaderboard Table Skeleton */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-2xs space-y-4 animate-pulse">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="h-10 w-full sm:w-72 bg-slate-100 rounded-xl" />
              <div className="h-9 w-32 bg-slate-200 rounded-lg" />
            </div>
            <div className="border border-slate-100 rounded-2xl overflow-hidden divide-y divide-slate-100">
              <div className="h-11 bg-slate-100 w-full" />
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="p-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-slate-200" />
                    <div className="h-4 w-32 bg-slate-300 rounded" />
                  </div>
                  <div className="h-4 w-24 bg-slate-200 rounded" />
                  <div className="h-6 w-16 bg-red-100 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
};
