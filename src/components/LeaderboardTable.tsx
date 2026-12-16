import React, { useState, useMemo, useEffect } from 'react';
import { SalesRep } from '../types';
import { formatVND } from '../utils/scoreCalculator';
import {
  Search,
  Filter,
  ArrowUpDown,
  Gift,
  Eye,
  HelpCircle,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Minus,
  ChevronDown,
  ChevronUp,
  Target,
  Layers,
  DollarSign,
  UserCheck,
  ArrowRightLeft,
  Share2,
} from 'lucide-react';

interface LeaderboardTableProps {
  salesReps: SalesRep[];
  isPrivateMode: boolean;
  isD2?: boolean;
  selectedRepId?: string | null;
  baselineLabel?: string;
  onlyMovers?: boolean;
  onClearOnlyMovers?: () => void;
  onViewRep: (rep: SalesRep) => void;
  onCheckGifts?: (rep: SalesRep) => void;
  onOpenRules?: () => void;
  onCompareRep?: (rep: SalesRep) => void;
  onShareRep?: (rep: SalesRep) => void;
  onShareTop?: (initialRegion?: string) => void;
}

type SortField =
  | 'currentRank'
  | 'name'
  | 'territory'
  | 'region'
  | 'targetTotal'
  | 'openNew'
  | 'reCover'
  | 'revenue'
  | 'totalScore';

export const LeaderboardTable: React.FC<LeaderboardTableProps> = ({
  salesReps,
  isPrivateMode,
  isD2 = false,
  selectedRepId = null,
  baselineLabel = 'Mốc chốt',
  onlyMovers = false,
  onClearOnlyMovers,
  onViewRep,
  onCheckGifts,
  onOpenRules,
  onCompareRep,
  onShareRep,
  onShareTop,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedRegion, setSelectedRegion] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<'ALL' | 'ACTIVE' | 'ZERO' | 'TOP5' | 'TOP10'>('ALL');
  const [sortField, setSortField] = useState<SortField>('currentRank');
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [expandedRepId, setExpandedRepId] = useState<string | null>(null);
  const [activeRepId, setActiveRepId] = useState<string | null>(selectedRepId);

  useEffect(() => {
    setActiveRepId(selectedRepId ?? null);
  }, [selectedRepId]);

  // Region options
  const regions: { id: string; label: string; shortLabel?: string }[] = [
    { id: 'ALL', label: 'Toàn Bộ' },
    { id: 'Hồ Chí Minh 1', label: 'TP.HCM 1' },
    { id: 'Hồ Chí Minh 2', label: 'TP.HCM 2' },
    { id: 'Miền Trung', label: 'Miền Trung' },
    { id: 'Miền Tây', label: 'Miền Tây' },
    { id: 'Nam Miền Trung Tây Nguyên', label: 'Nam MT & Tây Nguyên', shortLabel: 'Nam MT & TN' },
  ];

  // Filtering & Sorting
  const filteredData = useMemo(() => {
    let result = [...salesReps];

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.territory.toLowerCase().includes(q) ||
          r.region.toLowerCase().includes(q)
      );
    }

    // Region filter
    if (selectedRegion !== 'ALL') {
      result = result.filter((r) => r.region === selectedRegion);
    }

    // Status filter
    if (selectedStatus === 'ACTIVE') {
      result = result.filter((r) => r.totalScore > 0 || r.revenue > 0);
    } else if (selectedStatus === 'ZERO') {
      result = result.filter((r) => r.totalScore === 0 && r.revenue === 0);
    } else if (selectedStatus === 'TOP5') {
      result = result.filter((r) => r.currentRank <= 5);
    } else if (selectedStatus === 'TOP10') {
      result = result.filter((r) => r.currentRank <= 10);
    }

    if (onlyMovers) {
      result = result.filter(
        (r) => r.hasBaseline && (r.previousRank === null || (r.rankDelta ?? 0) !== 0)
      );
    }

    // Sorting
    result.sort((a, b) => {
      let valA: any = a[sortField];
      let valB: any = b[sortField];

      if (typeof valA === 'string') {
        return sortAsc
          ? valA.localeCompare(valB, 'vi')
          : valB.localeCompare(valA, 'vi');
      }

      return sortAsc ? valA - valB : valB - valA;
    });

    return result;
  }, [salesReps, searchQuery, selectedRegion, selectedStatus, onlyMovers, sortField, sortAsc]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(field === 'currentRank' || field === 'name');
    }
  };

  const toggleExpand = (repId: string) => {
    setExpandedRepId((prev) => {
      const next = prev === repId ? null : repId;
      setActiveRepId(next);
      return next;
    });
  };

  const getRankBadge = (rank: number) => {
    if (rank === 1) {
      return (
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 border border-amber-300 shadow-2xs text-base leading-none" title="Hạng 1 - Quán Quân">
          🥇
        </span>
      );
    }
    if (rank === 2) {
      return (
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 border border-slate-300 shadow-2xs text-base leading-none" title="Hạng 2 - Á Quân">
          🥈
        </span>
      );
    }
    if (rank === 3) {
      return (
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-orange-100 border border-orange-300 shadow-2xs text-base leading-none" title="Hạng 3 - Quý Quân">
          🥉
        </span>
      );
    }
    if (rank <= 5) {
      return (
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-50 text-amber-900 font-black text-xs border border-amber-300 shadow-2xs" title={`Hạng ${rank} - Top 5 Xuất Sắc`}>
          {rank}
        </span>
      );
    }
    if (rank <= 10) {
      return (
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-red-50 text-[#B8141B] font-bold text-xs border border-red-200">
          {rank}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center justify-center w-6 h-6 rounded-md text-slate-500 font-medium text-xs">
        {rank}
      </span>
    );
  };

  const getRankDelta = (rep: SalesRep) => {
    if (rep.hasBaseline && rep.previousRank === null) {
      return (
        <span
          className="inline-flex items-center px-1 py-0.5 rounded text-[9px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200 ml-1"
          title={`Nhân sự mới so với ${baselineLabel}`}
        >
          Mới
        </span>
      );
    }

    const diff =
      typeof rep.rankDelta === 'number'
        ? rep.rankDelta
        : rep.initialRank - rep.currentRank;

    if (diff > 0) {
      return (
        <span
          className="inline-flex items-center px-1 py-0.5 rounded text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 ml-1 tabular-nums"
          title={`Tăng ${diff} bậc (từ hạng #${rep.previousRank ?? rep.initialRank} lên #${rep.currentRank})`}
        >
          <TrendingUp className="w-2.5 h-2.5 inline mr-0.5" />+{diff}
        </span>
      );
    }
    if (diff < 0) {
      return (
        <span
          className="inline-flex items-center px-1 py-0.5 rounded text-[10px] font-extrabold bg-red-50 text-red-600 border border-red-200 ml-1 tabular-nums"
          title={`Giảm ${Math.abs(diff)} bậc (từ hạng #${rep.previousRank ?? rep.initialRank} xuống #${rep.currentRank})`}
        >
          <TrendingDown className="w-2.5 h-2.5 inline mr-0.5" />{diff}
        </span>
      );
    }
    return (
      <span
        className="text-[10px] text-slate-400 ml-1"
        title={
          rep.hasBaseline
            ? `Giữ nguyên hạng #${rep.currentRank} so với ${baselineLabel}`
            : 'Không đổi'
        }
      >
        <Minus className="w-2.5 h-2.5 inline" />
      </span>
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden" id="leaderboard-table-section">
      {/* Controls Bar: Filters & Search */}
      <div className="p-4 sm:p-5 border-b border-slate-200 bg-white space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 shrink-0"></span>
              <span>Bảng Xếp Hạng Toàn Bộ Nhân Sự</span>
              <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                {filteredData.length}/{salesReps.length}
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {isD2
                ? 'Chạm hoặc nhấp vào nhân sự để xem chi tiết: Tổng điểm = Điểm Doanh số + Điểm Độ phủ + Điểm SKU'
                : 'Chạm hoặc nhấp vào nhân sự để xem chi tiết điểm 3 tiêu chí TC1, TC2, TC3'}
            </p>
          </div>

          {/* Search Box + Share Top Button */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                id="input-search-rep"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm theo tên hoặc địa bàn..."
                className="w-full pl-10 pr-3.5 py-2 text-xs bg-slate-50 hover:bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600 transition-all font-medium"
              />
            </div>

            {onShareTop && (
              <button
                type="button"
                onClick={() => onShareTop(selectedRegion)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-2xs active:scale-95 transition-all cursor-pointer shrink-0 whitespace-nowrap"
                title="Chia sẻ bảng xếp hạng Top theo tổng hoặc theo khu vực"
              >
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span>Chia sẻ Top</span>
              </button>
            )}
          </div>
        </div>

        {onlyMovers && (
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-xs">
            <span className="font-bold text-red-800">
              Đang lọc các nhân sự có biến động thứ hạng ({baselineLabel})
            </span>
            {onClearOnlyMovers && (
              <button
                type="button"
                onClick={onClearOnlyMovers}
                className="font-bold text-red-700 hover:underline cursor-pointer"
              >
                Bỏ lọc
              </button>
            )}
          </div>
        )}

        {/* Filter Pills */}
        <div className="flex flex-col gap-2.5 pt-1">
          {/* Region Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 flex items-center gap-1 shrink-0 whitespace-nowrap">
              <Filter className="w-3.5 h-3.5 text-slate-400" /> Khu vực:
            </span>
            <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 w-full sm:w-auto">
              {regions.map((reg) => (
                <button
                  key={reg.id}
                  onClick={() => setSelectedRegion(reg.id)}
                  className={`px-2 sm:px-2.5 py-1.5 sm:py-1 min-h-[34px] sm:min-h-0 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap flex items-center justify-center transition-all cursor-pointer ${
                    selectedRegion === reg.id
                      ? 'bg-red-600 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200/60'
                  }`}
                >
                  {reg.shortLabel ? (
                    <>
                      <span className="sm:hidden">{reg.shortLabel}</span>
                      <span className="hidden sm:inline">{reg.label}</span>
                    </>
                  ) : (
                    reg.label
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Status Tabs & Rules trigger */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            {(onCompareRep || onOpenRules) && (
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2">
                {onCompareRep && (
                  <button
                    onClick={() => onCompareRep(filteredData[0] || salesReps[0])}
                    className="px-2.5 py-1.5 sm:py-1 min-h-[34px] sm:min-h-0 text-[11px] sm:text-xs font-bold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                    title="So sánh trực tiếp 2 nhân sự bất kỳ và đối chiếu biểu đồ"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>So Sánh 2 Nhân Sự</span>
                  </button>
                )}

                {onOpenRules && (
                  <button
                    onClick={onOpenRules}
                    className="px-2.5 py-1.5 sm:py-1 min-h-[34px] sm:min-h-0 text-[11px] sm:text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                    title="Xem công thức tính TC1, TC2, TC3 & Quy tắc xét bằng điểm"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Quy Chế Điểm</span>
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-5 sm:inline-flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 w-full sm:w-auto lg:ml-auto">
              <button
                onClick={() => setSelectedStatus('ALL')}
                className={`px-1 sm:px-2.5 py-1.5 sm:py-1 rounded-md text-[11px] sm:text-xs font-bold whitespace-nowrap flex items-center justify-center transition-all cursor-pointer ${
                  selectedStatus === 'ALL'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tất cả
              </button>
              <button
                onClick={() => setSelectedStatus('ACTIVE')}
                className={`px-1 sm:px-2.5 py-1.5 sm:py-1 rounded-md text-[11px] sm:text-xs font-bold whitespace-nowrap flex items-center justify-center transition-all cursor-pointer ${
                  selectedStatus === 'ACTIVE'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Có điểm
              </button>
              <button
                onClick={() => setSelectedStatus('TOP5')}
                className={`px-1 sm:px-2.5 py-1.5 sm:py-1 rounded-md text-[11px] sm:text-xs font-bold whitespace-nowrap flex items-center justify-center transition-all cursor-pointer ${
                  selectedStatus === 'TOP5'
                    ? 'bg-amber-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Top 5
              </button>
              <button
                onClick={() => setSelectedStatus('TOP10')}
                className={`px-1 sm:px-2.5 py-1.5 sm:py-1 rounded-md text-[11px] sm:text-xs font-bold whitespace-nowrap flex items-center justify-center transition-all cursor-pointer ${
                  selectedStatus === 'TOP10'
                    ? 'bg-red-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Top 10
              </button>
              <button
                onClick={() => setSelectedStatus('ZERO')}
                className={`px-1 sm:px-2.5 py-1.5 sm:py-1 rounded-md text-[11px] sm:text-xs font-bold whitespace-nowrap flex items-center justify-center transition-all cursor-pointer ${
                  selectedStatus === 'ZERO'
                    ? 'bg-amber-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Chưa điểm
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 1. MOBILE CARD VIEW (Always on Mobile < md)              */}
      {/* ======================================================== */}
      <div className="block md:hidden divide-y divide-slate-100">
        {filteredData.length === 0 ? (
          <div className="p-6 text-center text-slate-400 text-xs">
            Không tìm thấy nhân sự phù hợp với điều kiện lọc.
          </div>
        ) : (
          filteredData.map((rep) => {
            const isTop5 = rep.currentRank <= 5;
            const isExpanded = expandedRepId === rep.id;
            const isSelected = isExpanded || activeRepId === rep.id;
            const completionRate = rep.targetTotal > 0 ? Math.round((rep.openNew / rep.targetTotal) * 100) : 0;

            return (
              <div
                key={rep.id}
                aria-selected={isSelected}
                className={`p-3 border-l-4 transition-all duration-150 ${
                  isSelected
                    ? 'bg-red-50/85 border-l-red-600 shadow-[inset_0_0_0_1px_rgba(252,165,165,0.6)]'
                    : isTop5
                    ? 'bg-amber-50/25 border-l-transparent hover:bg-red-50/60 hover:border-l-red-300 active:bg-red-50/80'
                    : 'bg-white border-l-transparent hover:bg-red-50/60 hover:border-l-red-300 active:bg-red-50/80'
                }`}
              >
                {/* Top Row: Rank, Name, Badges & Score */}
                <div
                  onClick={() => toggleExpand(rep.id)}
                  className="flex items-start justify-between gap-2.5 cursor-pointer select-none"
                >
                  <div className="flex items-start gap-2.5 flex-1 min-w-0">
                    <div className="shrink-0 flex flex-col items-center gap-1">
                      {getRankBadge(rep.currentRank)}
                      {getRankDelta(rep)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveRepId(rep.id);
                            onViewRep(rep);
                          }}
                          className={`font-extrabold text-sm sm:text-base tracking-tight truncate text-left underline decoration-dotted underline-offset-4 transition-colors cursor-pointer ${
                            isSelected
                              ? 'text-red-700 decoration-red-500'
                              : 'text-slate-900 decoration-slate-300 hover:text-red-700'
                          }`}
                        >
                          {rep.name}
                        </button>
                        {rep.currentRank === 1 && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-300">
                            👑 Top 1
                          </span>
                        )}
                        {rep.currentRank === 2 && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-300">
                            Top 2
                          </span>
                        )}
                        {rep.currentRank === 3 && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-orange-100 text-orange-800 border border-orange-200">
                            Top 3
                          </span>
                        )}
                        {(rep.currentRank === 4 || rep.currentRank === 5) && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            Top {rep.currentRank}
                          </span>
                        )}
                      </div>
                      {/* Địa bàn thể hiện nhỏ dưới tên */}
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate font-medium">
                        <span className="text-slate-700 font-semibold">{rep.territory}</span>
                        <span className="text-slate-400 mx-1">•</span>
                        <span className="text-slate-500">{rep.region}</span>
                      </div>
                    </div>
                  </div>

                  {/* Total Score Badge */}
                  <div className="shrink-0 text-right">
                    <div
                      className={`inline-block px-2.5 py-1 rounded-lg font-mono font-black text-xs transition-all ${
                        isSelected && rep.totalScore > 0
                          ? 'bg-red-600 text-white border border-red-600 shadow-xs'
                          : rep.totalScore > 0
                          ? 'bg-red-50 text-red-700 border border-red-200 shadow-2xs'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {rep.totalScore > 0 ? `${rep.totalScore.toFixed(4)} đ` : '0.0000'}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 flex items-center justify-end gap-0.5">
                      <span>{isExpanded ? 'Ẩn' : 'Chi tiết'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Mobile Quick Stats Summary Strip */}
                <div 
                  onClick={() => toggleExpand(rep.id)}
                  className="mt-2.5 grid grid-cols-3 gap-1.5 text-center text-xs bg-slate-50 p-2 rounded-lg border border-slate-200/70 cursor-pointer"
                >
                  {isD2 ? (
                    <>
                      <div>
                        <span className="text-[10px] text-slate-500 block">KH (MM / TP)</span>
                        <span className="font-mono font-bold text-slate-800">
                          <strong className="text-red-600">{rep.openNew}</strong>
                          <span className="text-[10px] text-slate-500 font-normal">/{rep.targetTotal}</span>
                        </span>
                        <span className="text-[10px] text-slate-500 block font-mono">
                          TP: {rep.reCover} ({completionRate}%)
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] text-slate-500 block">SKU (MM / TP)</span>
                        <span className="font-mono font-bold text-slate-800 text-xs">
                          {rep.skuOpenNew ?? 0} / {rep.skuReCover ?? 0}
                        </span>
                        <span className="text-[10px] text-slate-400 block font-mono">
                          TB {rep.openNew + rep.reCover > 0 ? (((rep.skuOpenNew ?? 0) + (rep.skuReCover ?? 0)) / (rep.openNew + rep.reCover)).toFixed(1) : '0.0'}/KH
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] text-slate-500 block">Tổng DS</span>
                        <span className="font-mono font-bold text-slate-900 truncate block text-[11px]">
                          {formatVND(rep.revenue, isPrivateMode)}
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* 1. Số lượng thực hiện mở mới */}
                      <div>
                        <span className="text-[10px] text-slate-500 block">Thực Hiện Mở Mới</span>
                        <span className="font-mono font-bold text-slate-800">
                          <strong className="text-red-600">{rep.openNew}</strong>
                          <span className="text-[10px] text-slate-500 font-normal">/{rep.targetTotal}</span>
                        </span>
                        <span className="text-[10px] text-slate-500 block font-mono">({completionRate}%)</span>
                      </div>

                      {/* 2. Cơ cấu SKU */}
                      <div>
                        <span className="text-[10px] text-slate-500 block">SKU (1/2-4/&gt;4)</span>
                        <span className="font-mono font-bold text-slate-800 text-xs">
                          {rep.sku1} / {rep.sku2_4} / {rep.skuGt4}
                        </span>
                        <span className="text-[10px] text-slate-400 block font-mono">1 / 2-4 / &gt;4 SKU</span>
                      </div>

                      {/* 3. Doanh số */}
                      <div>
                        <span className="text-[10px] text-slate-500 block">Doanh Số</span>
                        <span className="font-mono font-bold text-slate-900 truncate block text-[11px]">
                          {formatVND(rep.revenue, isPrivateMode)}
                        </span>
                      </div>
                    </>
                  )}
                </div>

                {/* Expanded Details: 3 Criteria Breakdown */}
                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-slate-200 space-y-2.5 text-xs animate-fadeIn">
                    <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                      <span className="flex items-center gap-1 text-red-700">
                        <Target className="w-3.5 h-3.5" />
                        {isD2 ? 'Tổng = Doanh số + Độ phủ + SKU:' : 'Chi Tiết 3 Tiêu Chí Tính Điểm:'}
                      </span>
                      <span className="text-slate-500 font-mono font-normal">
                        Tổng = {rep.totalScore.toFixed(4)} đ
                      </span>
                    </div>

                    {isD2 ? (
                      <>
                        {/* D2 TC1: Điểm Doanh số */}
                        <div className="bg-emerald-50/60 p-2.5 rounded-lg border border-emerald-200">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-emerald-900">1. Điểm Doanh số (TC1):</span>
                            <span className="font-mono font-black text-emerald-700 bg-white px-2 py-0.5 rounded border border-emerald-200">
                              {rep.scoreTC1.toFixed(4)} đ
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono mt-1">
                            <div className="bg-white p-1.5 rounded border border-emerald-100">
                              <span className="text-[10px] text-slate-500 block">DS Mở mới</span>
                              <strong className="text-slate-900">{formatVND(rep.revenueOpenNew ?? 0, isPrivateMode)}</strong>
                            </div>
                            <div className="bg-white p-1.5 rounded border border-emerald-100">
                              <span className="text-[10px] text-slate-500 block">DS Tái phủ</span>
                              <strong className="text-slate-900">{formatVND(rep.revenueReCover ?? 0, isPrivateMode)}</strong>
                            </div>
                          </div>
                        </div>

                        {/* D2 TC2: Điểm Độ phủ */}
                        <div className="bg-red-50/60 p-2.5 rounded-lg border border-red-200">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-red-900">2. Điểm Độ phủ (TC2):</span>
                            <span className="font-mono font-black text-red-700 bg-white px-2 py-0.5 rounded border border-red-200">
                              {rep.scoreTC2.toFixed(4)} đ
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600">
                            KH Mở mới: <strong className="text-slate-900">{rep.openNew}/{rep.targetTotal}</strong> ({completionRate}%) · KH Tái phủ: <strong className="text-slate-900">{rep.reCover}</strong>
                          </div>
                          <div className="mt-1.5 w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-red-600 h-full rounded-full"
                              style={{ width: `${Math.min(completionRate, 100)}%` }}
                            />
                          </div>
                        </div>

                        {/* D2 TC3: Điểm SKU */}
                        <div className="bg-blue-50/60 p-2.5 rounded-lg border border-blue-200">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-blue-900">3. Điểm SKU (TC3):</span>
                            <span className="font-mono font-black text-blue-700 bg-white px-2 py-0.5 rounded border border-blue-200">
                              {rep.scoreTC3.toFixed(4)} đ
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-1 text-center font-mono text-[11px] mt-1">
                            <div className="bg-white p-1 rounded border border-blue-100">
                              SKU MM: <strong>{rep.skuOpenNew ?? 0}</strong>
                            </div>
                            <div className="bg-white p-1 rounded border border-blue-100">
                              SKU TP: <strong>{rep.skuReCover ?? 0}</strong>
                            </div>
                            <div className="bg-white p-1 rounded border border-blue-100">
                              TB: <strong>{rep.openNew + rep.reCover > 0 ? (((rep.skuOpenNew ?? 0) + (rep.skuReCover ?? 0)) / (rep.openNew + rep.reCover)).toFixed(2) : '0.00'}</strong>
                            </div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        {/* TC1 Card */}
                        <div className="bg-red-50/60 p-2.5 rounded-lg border border-red-200">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-red-900 flex items-center gap-1">
                              1. TC1 - Mở Mới (60%):
                            </span>
                            <span className="font-mono font-black text-red-700 bg-white px-2 py-0.5 rounded border border-red-200">
                              {rep.scoreTC1.toFixed(4)} đ
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600">
                            Đạt {rep.openNew}/{rep.targetTotal} điểm ({completionRate}% Target).
                          </div>
                          <div className="mt-1.5 w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-red-600 h-full rounded-full"
                              style={{ width: `${Math.min(completionRate, 100)}%` }}
                            />
                          </div>
                        </div>

                        {/* TC2 Card */}
                        <div className="bg-blue-50/60 p-2.5 rounded-lg border border-blue-200">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-blue-900 flex items-center gap-1">
                              2. TC2 - Cơ Cấu SKU (30%):
                            </span>
                            <span className="font-mono font-black text-blue-700 bg-white px-2 py-0.5 rounded border border-blue-200">
                              {rep.scoreTC2.toFixed(4)} đ
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-1 text-center font-mono text-[11px] mt-1">
                            <div className="bg-white p-1 rounded border border-blue-100">
                              1 SKU: <strong>{rep.sku1}</strong>
                            </div>
                            <div className="bg-white p-1 rounded border border-blue-100">
                              2-4 SKU: <strong>{rep.sku2_4}</strong>
                            </div>
                            <div className="bg-white p-1 rounded border border-blue-100">
                              &gt;4 SKU: <strong>{rep.skuGt4}</strong>
                            </div>
                          </div>
                        </div>

                        {/* TC3 Card */}
                        <div className="bg-emerald-50/60 p-2.5 rounded-lg border border-emerald-200">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-emerald-900 flex items-center gap-1">
                              3. TC3 - Doanh Số (10%):
                            </span>
                            <span className="font-mono font-black text-emerald-700 bg-white px-2 py-0.5 rounded border border-emerald-200">
                              {rep.scoreTC3.toFixed(4)} đ
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-700 font-mono">
                            Doanh số: <strong>{formatVND(rep.revenue, isPrivateMode)}</strong>
                          </div>
                        </div>
                      </>
                    )}

                    {onShareRep && (
                      <div className="pt-1 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onShareRep(rep);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold active:scale-95 transition-all cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Chia sẻ</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* ======================================================== */}
      {/* 2. DESKTOP TABLE VIEW (Hidden on Mobile < md)            */}
      {/* ======================================================== */}
      <div className="hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600 border-separate border-spacing-0">
            <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px] select-none">
              <tr>
                <th
                  onClick={() => handleSort('currentRank')}
                  className="bg-slate-50 py-3 px-3.5 text-center cursor-pointer hover:bg-slate-100 transition-colors border-b border-slate-200 w-[76px]"
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>Hạng</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400 shrink-0" />
                  </div>
                </th>

                <th
                  onClick={() => handleSort('name')}
                  className="bg-slate-50 py-3 px-3 cursor-pointer hover:bg-slate-100 transition-colors border-b border-slate-200 min-w-[200px]"
                >
                  <div className="flex items-center gap-1">
                    <span className="truncate">Nhân Viên</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400 shrink-0" />
                  </div>
                </th>

                <th
                  onClick={() => handleSort('region')}
                  className="py-3 px-3 cursor-pointer hover:bg-slate-100 transition-colors border-b border-slate-200 whitespace-nowrap"
                >
                  <div className="flex items-center gap-1">
                    <span>Khu Vực</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>

              <th
                onClick={() => handleSort('targetTotal')}
                className="py-3 px-2.5 text-center cursor-pointer hover:bg-slate-100 transition-colors border-b border-slate-200 whitespace-nowrap"
                title="Chỉ tiêu Target tổng mở mới"
              >
                Target
              </th>

              <th
                onClick={() => handleSort('openNew')}
                className="py-3 px-2.5 text-center cursor-pointer hover:bg-slate-100 transition-colors border-b border-slate-200 whitespace-nowrap"
                title={isD2 ? 'Số khách hàng Mở mới' : 'Thực hiện Mở mới điểm bán'}
              >
                <div className="flex items-center justify-center gap-1">
                  <span>{isD2 ? 'KH Mở Mới' : 'Thực Hiện Mở Mới'}</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>

              <th
                onClick={() => handleSort('reCover')}
                className="py-3 px-2.5 text-center cursor-pointer hover:bg-slate-100 transition-colors border-b border-slate-200 whitespace-nowrap"
                title={isD2 ? 'Số khách hàng Tái phủ' : 'Thực hiện Tái phủ điểm bán cũ'}
              >
                {isD2 ? 'KH Tái Phủ' : 'Tái Phủ'}
              </th>

              <th
                className="py-3 px-2.5 text-center border-b border-slate-200 whitespace-nowrap"
                title={isD2 ? 'Số lượng SKU Mở mới / SKU Tái phủ' : 'Cơ cấu phân bổ SKU (1 SKU / 2-4 SKU / >4 SKU)'}
              >
                {isD2 ? 'SKU (MM / TP)' : 'SKU (1/2-4/>4)'}
              </th>

              <th
                onClick={() => handleSort('revenue')}
                className="py-3 px-3.5 text-right cursor-pointer hover:bg-slate-100 transition-colors border-b border-slate-200 whitespace-nowrap"
                title={isD2 ? 'Tổng Doanh số = DS Mở mới + DS Tái phủ' : 'Doanh số thực hiện'}
              >
                <div className="flex items-center justify-end gap-1">
                  <span>{isD2 ? 'Doanh Số (MM+TP)' : 'Doanh Số'}</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>

              <th
                onClick={() => handleSort('totalScore')}
                className="py-3 px-3.5 text-right cursor-pointer hover:bg-slate-100 transition-colors border-b border-slate-200 whitespace-nowrap"
                title={
                  isD2
                    ? 'Tổng điểm = Điểm Doanh số + Điểm Độ phủ + Điểm SKU'
                    : 'ĐIỂM THI ĐUA TỔNG = TC1 (60%) + TC2 (30%) + TC3 (10%)'
                }
              >
                <div className="flex items-center justify-end gap-1">
                  <span className="text-red-600 font-bold">{isD2 ? 'Tổng Điểm' : 'Điểm Thi Đua'}</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {filteredData.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-8 text-center text-slate-400 text-sm">
                  Không tìm thấy nhân sự phù hợp với điều kiện lọc.
                </td>
              </tr>
            ) : (
              filteredData.map((rep) => {
                const isTop5 = rep.currentRank <= 5;
                const isBlankRep = rep.name.includes('trống');
                const isExpanded = expandedRepId === rep.id;
                const isSelected = isExpanded || activeRepId === rep.id;
                const completionRate = rep.targetTotal > 0 ? Math.round((rep.openNew / rep.targetTotal) * 100) : 0;

                const stickyBg = isSelected
                  ? 'bg-red-50 group-hover:bg-red-100'
                  : isTop5
                  ? 'bg-[#fffdf4] group-hover:bg-red-50'
                  : 'bg-white group-hover:bg-red-50';

                return (
                  <React.Fragment key={rep.id}>
                    <tr
                      onClick={() => toggleExpand(rep.id)}
                      aria-selected={isSelected}
                      className={`group transition-colors duration-150 cursor-pointer ${
                        isSelected
                          ? 'bg-red-50 hover:bg-red-100 font-medium'
                          : isTop5
                          ? 'bg-[#fffdf4] font-medium hover:bg-red-50'
                          : 'bg-white hover:bg-red-50'
                      } ${isBlankRep ? 'opacity-50 italic' : ''}`}
                    >
                      {/* Rank */}
                      <td
                        className={`py-3 px-3.5 text-center border-b border-slate-100 transition-colors ${
                          isSelected ? 'shadow-[inset_4px_0_0_0_#dc2626]' : ''
                        }`}
                      >
                        <div className="flex items-center justify-center gap-0.5">
                          {getRankBadge(rep.currentRank)}
                          {getRankDelta(rep)}
                        </div>
                      </td>

                      {/* Sales Rep Name + Địa bàn */}
                      <td
                        className="py-3.5 px-3 border-b border-slate-100 transition-colors"
                      >
                        <div 
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveRepId(rep.id);
                            onViewRep(rep);
                          }}
                          className={`font-extrabold text-xs md:text-sm transition-colors flex items-center gap-1 flex-wrap cursor-pointer ${
                            isSelected
                              ? 'text-red-700'
                              : 'text-slate-900 group-hover:text-red-700'
                          }`}
                          title={`Xem chi tiết hồ sơ điểm thi đua của ${rep.name}`}
                        >
                          <span
                            className={`underline underline-offset-4 transition-colors leading-snug ${
                              isSelected
                                ? 'decoration-red-500'
                                : 'decoration-dotted decoration-slate-300 group-hover:decoration-red-500'
                            }`}
                          >
                            {rep.name}
                          </span>
                          {rep.currentRank === 1 && (
                            <span className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-300">
                              👑 Top 1
                            </span>
                          )}
                          {rep.currentRank === 2 && (
                            <span className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-300">
                              Top 2
                            </span>
                          )}
                          {rep.currentRank === 3 && (
                            <span className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-orange-100 text-orange-800 border border-orange-200">
                              Top 3
                            </span>
                          )}
                          {(rep.currentRank === 4 || rep.currentRank === 5) && (
                            <span className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              Top {rep.currentRank}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] md:text-[11px] text-slate-500 font-semibold mt-0.5 truncate">
                          {rep.territory}
                        </div>
                      </td>

                      {/* Region */}
                      <td className="py-3 px-3 border-b border-slate-100 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors ${
                            isSelected
                              ? 'bg-white/90 text-red-900 border border-red-200/80'
                              : 'bg-slate-100 group-hover:bg-white text-slate-700'
                          }`}
                        >
                          {rep.region}
                        </span>
                      </td>

                      {/* Target */}
                      <td className="py-3 px-2.5 text-center font-mono font-medium text-slate-700 border-b border-slate-100 whitespace-nowrap">
                        {rep.targetTotal}
                      </td>

                      {/* Open New */}
                      <td className="py-3 px-2.5 text-center font-mono border-b border-slate-100 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded font-bold ${
                            rep.openNew > 0
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'text-slate-400'
                          }`}
                        >
                          {rep.openNew}
                        </span>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {completionRate}%
                        </div>
                      </td>

                      {/* Re-cover */}
                      <td className="py-3 px-2.5 text-center font-mono text-slate-600 border-b border-slate-100 whitespace-nowrap">
                        {rep.reCover}
                      </td>

                      {/* SKU Column */}
                      <td className="py-3 px-2.5 text-center font-mono text-slate-800 text-xs border-b border-slate-100 whitespace-nowrap">
                        {isD2 ? (
                          <div>
                            <span className="font-semibold text-slate-800">
                              {rep.skuOpenNew ?? 0} / {rep.skuReCover ?? 0}
                            </span>
                            <div className="text-[10px] text-slate-400 font-mono">
                              TB {rep.openNew + rep.reCover > 0 ? (((rep.skuOpenNew ?? 0) + (rep.skuReCover ?? 0)) / (rep.openNew + rep.reCover)).toFixed(1) : '0.0'}
                            </div>
                          </div>
                        ) : (
                          <span className="font-semibold text-slate-800">
                            {rep.sku1} / {rep.sku2_4} / {rep.skuGt4}
                          </span>
                        )}
                      </td>

                      {/* Revenue */}
                      <td className="py-3 px-3.5 text-right font-mono font-semibold text-slate-900 border-b border-slate-100 whitespace-nowrap">
                        <div>{formatVND(rep.revenue, isPrivateMode)}</div>
                        {isD2 && ((rep.revenueOpenNew ?? 0) > 0 || (rep.revenueReCover ?? 0) > 0) && (
                          <div className="text-[10px] font-normal text-slate-400">
                            MM {isPrivateMode ? '***' : `${((rep.revenueOpenNew ?? 0) / 1000000).toFixed(1)}tr`} · TP {isPrivateMode ? '***' : `${((rep.revenueReCover ?? 0) / 1000000).toFixed(1)}tr`}
                          </div>
                        )}
                      </td>

                      {/* Total Competition Score */}
                      <td className="py-3 px-3.5 text-right font-mono font-bold border-b border-slate-100 whitespace-nowrap">
                        <span
                          className={`px-2 py-1 rounded-md transition-all ${
                            isSelected && rep.totalScore > 0
                              ? 'bg-red-600 text-white border border-red-600 font-extrabold text-xs shadow-xs'
                              : rep.totalScore > 0
                              ? 'bg-red-50 text-red-700 border border-red-200 group-hover:border-red-300 group-hover:bg-red-100/80 font-extrabold text-xs shadow-2xs'
                              : 'text-slate-400 font-normal'
                          }`}
                        >
                          {rep.totalScore > 0 ? `${rep.totalScore.toFixed(4)} đ` : '0.0000'}
                        </span>
                      </td>
                    </tr>

                    {/* Inline Expanded Detail Drawer for 3 Criteria */}
                    {isExpanded && (
                      <tr className="bg-red-50/40 border-b border-red-200/80 shadow-[inset_4px_0_0_0_#dc2626]">
                        <td colSpan={9} className="p-4">
                          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs space-y-3">
                            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900 text-sm">
                                  {isD2 ? `Chi Tiết Tổng Điểm: ${rep.name}` : `Chi Tiết 3 Tiêu Chí Thi Đua: ${rep.name}`}
                                </span>
                                <span className="text-xs text-slate-500">
                                  ({rep.territory} • {rep.region})
                                </span>
                              </div>
                              <div className="flex items-center gap-2 flex-wrap">
                                {isD2 && (
                                  <span className="text-[11px] font-mono font-bold text-red-700 bg-red-50 px-2.5 py-0.5 rounded-md border border-red-200">
                                    Tổng điểm = Điểm Doanh số + Điểm Độ phủ + Điểm SKU
                                  </span>
                                )}
                                {onShareRep && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onShareRep(rep);
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold transition-colors cursor-pointer"
                                  >
                                    <Share2 className="w-3 h-3" />
                                    <span>Chia sẻ</span>
                                  </button>
                                )}
                              </div>
                            </div>

                            {isD2 ? (
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                {/* D2 TC1: Điểm Doanh số */}
                                <div className="bg-emerald-50/50 p-3 rounded-lg border border-emerald-200/80">
                                  <div className="flex items-center justify-between text-xs mb-1">
                                    <span className="font-bold text-emerald-900">1. Điểm Doanh số (TC1)</span>
                                    <span className="font-mono font-bold text-emerald-700 bg-white px-2 py-0.5 rounded border border-emerald-200">
                                      {rep.scoreTC1.toFixed(4)} đ
                                    </span>
                                  </div>
                                  <div className="text-xs text-slate-600 mt-1 space-y-0.5 font-mono">
                                    <div>DS Mở mới: <strong className="text-slate-900">{formatVND(rep.revenueOpenNew ?? 0, isPrivateMode)}</strong></div>
                                    <div>DS Tái phủ: <strong className="text-slate-900">{formatVND(rep.revenueReCover ?? 0, isPrivateMode)}</strong></div>
                                    <div className="pt-1 border-t border-emerald-200/60">Tổng DS: <strong className="text-emerald-800">{formatVND(rep.revenue, isPrivateMode)}</strong></div>
                                  </div>
                                </div>

                                {/* D2 TC2: Điểm Độ phủ */}
                                <div className="bg-red-50/50 p-3 rounded-lg border border-red-200/80">
                                  <div className="flex items-center justify-between text-xs mb-1">
                                    <span className="font-bold text-red-900">2. Điểm Độ phủ (TC2)</span>
                                    <span className="font-mono font-bold text-red-700 bg-white px-2 py-0.5 rounded border border-red-200">
                                      {rep.scoreTC2.toFixed(4)} đ
                                    </span>
                                  </div>
                                  <div className="text-xs text-slate-600 mt-1">
                                    KH Mở mới: <strong className="text-slate-900">{rep.openNew}</strong> / {rep.targetTotal} · KH Tái phủ: <strong className="text-slate-900">{rep.reCover}</strong>
                                  </div>
                                  <div className="mt-2 w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                    <div
                                      className="bg-red-600 h-full rounded-full"
                                      style={{ width: `${Math.min(completionRate, 100)}%` }}
                                    />
                                  </div>
                                  <div className="text-[10px] text-slate-500 mt-1 flex justify-between">
                                    <span>T11: {rep.targetT11 ?? rep.targetTotal} · T12: {rep.targetT12 ?? 0}</span>
                                    <span>Đạt {completionRate}% Target</span>
                                  </div>
                                </div>

                                {/* D2 TC3: Điểm SKU */}
                                <div className="bg-blue-50/50 p-3 rounded-lg border border-blue-200/80">
                                  <div className="flex items-center justify-between text-xs mb-1">
                                    <span className="font-bold text-blue-900">3. Điểm SKU (TC3)</span>
                                    <span className="font-mono font-bold text-blue-700 bg-white px-2 py-0.5 rounded border border-blue-200">
                                      {rep.scoreTC3.toFixed(4)} đ
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-3 gap-1 text-center font-mono text-xs mt-2">
                                    <div className="bg-white py-1 rounded border border-blue-100 text-slate-700">
                                      SKU MM: <strong>{rep.skuOpenNew ?? 0}</strong>
                                    </div>
                                    <div className="bg-white py-1 rounded border border-blue-100 text-slate-700">
                                      SKU TP: <strong>{rep.skuReCover ?? 0}</strong>
                                    </div>
                                    <div className="bg-white py-1 rounded border border-blue-100 text-blue-800">
                                      TB/KH: <strong>{rep.openNew + rep.reCover > 0 ? (((rep.skuOpenNew ?? 0) + (rep.skuReCover ?? 0)) / (rep.openNew + rep.reCover)).toFixed(2) : '0.00'}</strong>
                                    </div>
                                  </div>
                                  <div className="text-[10px] text-slate-500 mt-1.5 text-right">
                                    Trần tối đa Điểm SKU: 0.1200 đ
                                  </div>
                                </div>
                              </div>
                            ) : (
                              /* 3 Criteria Cards in Grid (Đợt 1) */
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                {/* TC1 */}
                                <div className="bg-red-50/50 p-3 rounded-lg border border-red-200/80">
                                  <div className="flex items-center justify-between text-xs mb-1">
                                    <span className="font-bold text-red-900">TC1: Mở Mới (60%)</span>
                                    <span className="font-mono font-bold text-red-700 bg-white px-2 py-0.5 rounded border border-red-200">
                                      {rep.scoreTC1.toFixed(4)} đ
                                    </span>
                                  </div>
                                  <div className="text-xs text-slate-600 mt-1">
                                    Mở mới: <strong className="text-slate-900">{rep.openNew}</strong> / {rep.targetTotal} điểm
                                  </div>
                                  <div className="mt-2 w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                    <div
                                      className="bg-red-600 h-full rounded-full"
                                      style={{ width: `${Math.min(completionRate, 100)}%` }}
                                    />
                                  </div>
                                  <div className="text-[10px] text-slate-500 mt-1 text-right">
                                    Đạt {completionRate}% Target mở mới
                                  </div>
                                </div>

                                {/* TC2 */}
                                <div className="bg-blue-50/50 p-3 rounded-lg border border-blue-200/80">
                                  <div className="flex items-center justify-between text-xs mb-1">
                                    <span className="font-bold text-blue-900">TC2: Cơ Cấu SKU (30%)</span>
                                    <span className="font-mono font-bold text-blue-700 bg-white px-2 py-0.5 rounded border border-blue-200">
                                      {rep.scoreTC2.toFixed(4)} đ
                                    </span>
                                  </div>
                                  <div className="text-xs text-slate-600 mt-1 flex items-center justify-between">
                                    <span>Phân bổ điểm bán SKU:</span>
                                  </div>
                                  <div className="grid grid-cols-3 gap-1 text-center font-mono text-xs mt-1.5">
                                    <div className="bg-white py-1 rounded border border-blue-100 text-slate-700">
                                      1 SKU: <strong>{rep.sku1}</strong>
                                    </div>
                                    <div className="bg-white py-1 rounded border border-blue-100 text-slate-700">
                                      2-4 SKU: <strong>{rep.sku2_4}</strong>
                                    </div>
                                    <div className="bg-white py-1 rounded border border-blue-100 text-slate-700">
                                      &gt;4 SKU: <strong>{rep.skuGt4}</strong>
                                    </div>
                                  </div>
                                </div>

                                {/* TC3 */}
                                <div className="bg-emerald-50/50 p-3 rounded-lg border border-emerald-200/80">
                                  <div className="flex items-center justify-between text-xs mb-1">
                                    <span className="font-bold text-emerald-900">TC3: Doanh Số (10%)</span>
                                    <span className="font-mono font-bold text-emerald-700 bg-white px-2 py-0.5 rounded border border-emerald-200">
                                      {rep.scoreTC3.toFixed(4)} đ
                                    </span>
                                  </div>
                                  <div className="text-xs text-slate-600 mt-1">
                                    Doanh số: <strong className="font-mono text-slate-900">{formatVND(rep.revenue, isPrivateMode)}</strong>
                                  </div>
                                  <div className="text-xs text-slate-600 mt-1">
                                    Tái phủ: <strong className="font-mono text-slate-900">{rep.reCover}</strong> điểm bán
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
};
