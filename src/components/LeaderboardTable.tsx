import React, { useState, useMemo, useEffect } from 'react';
import { SalesRep } from '../types';
import { formatVND, formatScore } from '../utils/scoreCalculator';
import { buildRepSearchIndex, matchesNormalizedSearch } from '../utils/normalizeSearch';
import {
  computeRegionalRankMap,
  evaluateD2Eligibility,
  getDisplayRepName,
  getDisplayTerritory,
  isUnassignedRep,
} from '../utils/validateSalesData';
import {
  Search,
  Filter,
  ArrowUpDown,
  HelpCircle,
  TrendingUp,
  TrendingDown,
  Minus,
  ChevronDown,
  ChevronUp,
  Target,
  ArrowRightLeft,
  Share2,
  CheckCircle2,
  Clock,
  Eye,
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

  const regions: { id: string; label: string; shortLabel?: string }[] = [
    { id: 'ALL', label: 'Toàn bộ' },
    { id: 'Hồ Chí Minh 1', label: 'TP.HCM 1' },
    { id: 'Hồ Chí Minh 2', label: 'TP.HCM 2' },
    { id: 'Miền Trung', label: 'Miền Trung' },
    { id: 'Miền Tây', label: 'Miền Tây' },
    { id: 'Nam Miền Trung Tây Nguyên', label: 'Nam MT & Tây Nguyên', shortLabel: 'Nam MT & TN' },
  ];

  // Pre-normalized Vietnamese search index (accent-insensitive, Đ/đ -> d, zero repeated work)
  const searchIndexMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof buildRepSearchIndex>>();
    for (const rep of salesReps) {
      map.set(
        rep.id,
        buildRepSearchIndex({
          name: rep.name,
          displayName: getDisplayRepName(rep.name),
          territory: rep.territory,
          region: rep.region,
        })
      );
    }
    return map;
  }, [salesReps]);

  // Derived regional ranking based strictly on official rank order (never overwrites currentRank)
  const regionalRankMap = useMemo(
    () => computeRegionalRankMap(salesReps, selectedRegion),
    [salesReps, selectedRegion]
  );

  // Filtering & Sorting (preserves official ranks, scores, and active user filters across refreshes)
  const filteredData = useMemo(() => {
    let result = [...salesReps];

    if (searchQuery.trim()) {
      result = result.filter((r) => {
        const indexed = searchIndexMap.get(r.id);
        return indexed ? matchesNormalizedSearch(indexed, searchQuery) : true;
      });
    }

    if (selectedRegion !== 'ALL') {
      result = result.filter((r) => r.region === selectedRegion);
    }

    if (selectedStatus === 'ACTIVE') {
      result = result.filter((r) => r.totalScore > 0 || r.revenue > 0);
    } else if (selectedStatus === 'ZERO') {
      result = result.filter((r) => r.totalScore === 0 && r.revenue === 0);
    } else if (selectedStatus === 'TOP5') {
      result = result.filter((r) =>
        selectedRegion === 'ALL'
          ? r.currentRank <= 5
          : (regionalRankMap.get(r.id) ?? Infinity) <= 5
      );
    } else if (selectedStatus === 'TOP10') {
      result = result.filter((r) =>
        selectedRegion === 'ALL'
          ? r.currentRank <= 10
          : (regionalRankMap.get(r.id) ?? Infinity) <= 10
      );
    }

    if (onlyMovers) {
      result = result.filter(
        (r) => r.hasBaseline && (r.previousRank === null || (r.rankDelta ?? 0) !== 0)
      );
    }

    result.sort((a, b) => {
      const valA: any = a[sortField];
      const valB: any = b[sortField];

      if (typeof valA === 'string') {
        return sortAsc
          ? valA.localeCompare(valB, 'vi')
          : valB.localeCompare(valA, 'vi');
      }

      return sortAsc ? valA - valB : valB - valA;
    });

    return result;
  }, [
    salesReps,
    searchIndexMap,
    regionalRankMap,
    searchQuery,
    selectedRegion,
    selectedStatus,
    onlyMovers,
    sortField,
    sortAsc,
  ]);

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
        <span
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-amber-300 text-slate-950 font-mono font-extrabold text-xs border border-amber-400 tabular-nums"
          title="Hạng 1 - Quán Quân"
        >
          #1
        </span>
      );
    }
    if (rank === 2) {
      return (
        <span
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-700 text-white font-mono font-extrabold text-xs border border-slate-800 tabular-nums"
          title="Hạng 2 - Á Quân"
        >
          #2
        </span>
      );
    }
    if (rank === 3) {
      return (
        <span
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-orange-900 text-white font-mono font-extrabold text-xs border border-orange-950 tabular-nums"
          title="Hạng 3 - Quý Quân"
        >
          #3
        </span>
      );
    }
    if (rank <= 5) {
      return (
        <span
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-amber-50 text-amber-900 font-mono font-extrabold text-xs border border-amber-300 tabular-nums"
          title={`Hạng ${rank} - Top 5 Xuất Sắc`}
        >
          #{rank}
        </span>
      );
    }
    if (rank <= 10) {
      return (
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-red-50 text-red-800 font-mono font-bold text-xs border border-red-200 tabular-nums">
          #{rank}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-700 font-mono font-semibold text-xs tabular-nums">
        {rank}
      </span>
    );
  };

  const getRankDelta = (rep: SalesRep) => {
    if (rep.hasBaseline && rep.previousRank === null) {
      return (
        <span
          className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200"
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
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 tabular-nums"
          title={`Tăng ${diff} bậc (từ hạng #${rep.previousRank ?? rep.initialRank} lên #${rep.currentRank})`}
        >
          <TrendingUp className="w-3 h-3 shrink-0" />+{diff}
        </span>
      );
    }
    if (diff < 0) {
      return (
        <span
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-xs font-bold bg-red-50 text-red-700 border border-red-200 tabular-nums"
          title={`Giảm ${Math.abs(diff)} bậc (từ hạng #${rep.previousRank ?? rep.initialRank} xuống #${rep.currentRank})`}
        >
          <TrendingDown className="w-3 h-3 shrink-0" />
          {diff}
        </span>
      );
    }
    return (
      <span
        className="inline-flex items-center text-xs text-slate-600"
        title={
          rep.hasBaseline
            ? `Giữ nguyên hạng #${rep.currentRank} so với ${baselineLabel}`
            : 'Giữ nguyên thứ hạng'
        }
        aria-label="Giữ nguyên hạng"
      >
        <Minus className="w-3.5 h-3.5" />
      </span>
    );
  };

  const renderTargetBadge = (rep: SalesRep, completionRate: number) => {
    if (rep.targetTotal <= 0) {
      return (
        <span
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md tabular-nums"
          title="Chưa giao chỉ tiêu mở mới"
        >
          —
        </span>
      );
    }
    const isCompleted = rep.openNew >= rep.targetTotal;
    const d2Eligibility = isD2 ? evaluateD2Eligibility(rep) : null;
    if (isCompleted) {
      return (
        <span
          className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md tabular-nums"
          title={
            d2Eligibility
              ? `${d2Eligibility.personalStatusLabel}. ${d2Eligibility.regionalConditionNote}.`
              : `Hoàn thành ${completionRate}% chỉ tiêu mở mới`
          }
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
          {completionRate}%
        </span>
      );
    }
    return (
      <span
        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md tabular-nums"
        title={
          d2Eligibility
            ? `${d2Eligibility.personalStatusLabel}. ${d2Eligibility.regionalConditionNote}.`
            : `Đạt ${completionRate}% chỉ tiêu mở mới`
        }
      >
        <Clock className="w-3.5 h-3.5 text-slate-600 shrink-0" />
        {completionRate}%
      </span>
    );
  };

  return (
    <section
      className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
      id="leaderboard-table-section"
      aria-labelledby="leaderboard-section-title"
    >
      {/* Controls Bar: Filters & Search */}
      <div className="p-3 sm:p-6 border-b border-slate-200 bg-white space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          <div>
            <h2
              id="leaderboard-section-title"
              className="text-[17px] sm:text-2xl font-bold sm:font-extrabold text-slate-900 tracking-tight flex flex-wrap items-center gap-2 leading-snug"
            >
              <span>Bảng Xếp Hạng Nhân Sự</span>
              <span className="text-xs font-bold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg tabular-nums">
                {filteredData.length}/{salesReps.length}
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5 sm:mt-1 leading-relaxed">
              {isD2
                ? 'Nhấn vào từng dòng để xem chi tiết: Tổng điểm = Doanh số + Độ phủ + SKU.'
                : 'Nhấn vào từng dòng để xem chi tiết 3 tiêu chí TC1, TC2, TC3.'}
            </p>
          </div>

          {/* Search Box + Share Top Button */}
          <div className="flex flex-wrap sm:flex-nowrap items-stretch sm:items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 min-w-[180px] sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none" aria-hidden="true" />
              <input
                type="text"
                id="input-search-rep"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm theo tên hoặc địa bàn..."
                aria-label="Tìm nhân sự theo tên hoặc địa bàn"
                className="w-full min-h-[44px] pl-9 pr-3 py-2 text-sm bg-slate-50 hover:bg-white text-slate-900 placeholder:text-slate-600 border border-slate-300 rounded-xl focus:border-slate-900 transition-colors font-medium"
              />
            </div>

            {onShareTop && (
              <button
                type="button"
                onClick={() => onShareTop(selectedRegion)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 sm:px-3.5 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-bold active:scale-95 transition-colors cursor-pointer shrink-0 whitespace-normal text-center"
                title="Chia sẻ bảng xếp hạng Top theo tổng hoặc theo khu vực"
              >
                <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Chia sẻ Top</span>
              </button>
            )}
          </div>
        </div>

        {onlyMovers && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-red-50 border border-red-200 text-xs">
            <span className="font-bold text-red-800 break-words">
              Đang lọc các nhân sự có biến động thứ hạng ({baselineLabel})
            </span>
            {onClearOnlyMovers && (
              <button
                type="button"
                onClick={onClearOnlyMovers}
                className="min-h-[36px] px-2 font-bold text-red-700 hover:underline cursor-pointer"
              >
                Bỏ lọc
              </button>
            )}
          </div>
        )}

        {/* Filter Controls */}
        <div className="flex flex-col gap-3">
          {/* Region Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 shrink-0">
              <Filter className="w-3.5 h-3.5 text-slate-600" /> Khu vực:
            </span>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-1.5 w-full sm:w-auto">
              {regions.map((reg) => (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => setSelectedRegion(reg.id)}
                  className={`min-h-[44px] sm:min-h-[36px] px-2.5 py-2 sm:py-1.5 rounded-lg text-xs font-bold whitespace-normal break-words text-center flex items-center justify-center leading-snug transition-colors cursor-pointer ${
                    selectedRegion === reg.id
                      ? 'bg-red-700 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                  }`}
                >
                  {reg.label}
                </button>
              ))}
            </div>
          </div>

          {/* Secondary Actions & Status Filter */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            {(onCompareRep || onOpenRules) && (
              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                {onCompareRep && (
                  <button
                    type="button"
                    onClick={() => {
                      const firstSelectable =
                        filteredData.find((r) => !isUnassignedRep(r)) ||
                        salesReps.find((r) => !isUnassignedRep(r)) ||
                        filteredData[0] ||
                        salesReps[0];
                      if (firstSelectable) onCompareRep(firstSelectable);
                    }}
                    className="min-h-[44px] sm:min-h-[36px] px-3 py-2 sm:py-1.5 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg flex items-center justify-center gap-1.5 whitespace-normal text-center transition-colors cursor-pointer"
                    title="So sánh trực tiếp 2 nhân sự bất kỳ và đối chiếu biểu đồ"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                    <span>So sánh 2 nhân sự</span>
                  </button>
                )}

                {onOpenRules && (
                  <button
                    type="button"
                    onClick={onOpenRules}
                    className="min-h-[44px] sm:min-h-[36px] px-3 py-2 sm:py-1.5 text-xs font-bold text-amber-950 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg flex items-center justify-center gap-1.5 whitespace-normal text-center transition-colors cursor-pointer"
                    title="Xem công thức tính điểm & quy tắc xét bằng điểm"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-amber-800 shrink-0" />
                    <span>Quy chế điểm</span>
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 min-[360px]:grid-cols-3 sm:flex sm:flex-wrap items-stretch sm:items-center gap-1.5 w-full sm:w-auto lg:ml-auto">
              <button
                type="button"
                onClick={() => setSelectedStatus('ALL')}
                className={`min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-normal text-center flex items-center justify-center transition-colors cursor-pointer ${
                  selectedStatus === 'ALL'
                    ? 'bg-slate-900 text-white border border-slate-900'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                }`}
              >
                Tất cả
              </button>
              <button
                type="button"
                onClick={() => setSelectedStatus('ACTIVE')}
                className={`min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-normal text-center flex items-center justify-center transition-colors cursor-pointer ${
                  selectedStatus === 'ACTIVE'
                    ? 'bg-emerald-700 text-white border border-emerald-700'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                }`}
              >
                Có điểm
              </button>
              <button
                type="button"
                onClick={() => setSelectedStatus('TOP5')}
                title={
                  selectedRegion === 'ALL'
                    ? 'Hiển thị Top 5 toàn miền'
                    : `Hiển thị Top 5 khu vực ${selectedRegion}`
                }
                className={`min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-normal text-center flex items-center justify-center transition-colors cursor-pointer ${
                  selectedStatus === 'TOP5'
                    ? 'bg-amber-800 text-white border border-amber-800'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                }`}
              >
                Top 5
              </button>
              <button
                type="button"
                onClick={() => setSelectedStatus('TOP10')}
                title={
                  selectedRegion === 'ALL'
                    ? 'Hiển thị Top 10 toàn miền'
                    : `Hiển thị Top 10 khu vực ${selectedRegion}`
                }
                className={`min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-normal text-center flex items-center justify-center transition-colors cursor-pointer ${
                  selectedStatus === 'TOP10'
                    ? 'bg-red-700 text-white border border-red-700'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                }`}
              >
                Top 10
              </button>
              <button
                type="button"
                onClick={() => setSelectedStatus('ZERO')}
                className={`col-span-2 sm:col-span-1 min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-normal text-center flex items-center justify-center transition-colors cursor-pointer ${
                  selectedStatus === 'ZERO'
                    ? 'bg-slate-700 text-white border border-slate-700'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                }`}
              >
                Chưa điểm
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 1. MOBILE & TABLET COMPACT EXPANDABLE LIST (< lg)        */}
      {/* ======================================================== */}
      <div className="block lg:hidden divide-y divide-slate-200">
        {filteredData.length === 0 ? (
          <div className="p-8 text-center text-slate-600 text-sm">
            Không tìm thấy nhân sự phù hợp với điều kiện lọc.
          </div>
        ) : (
          filteredData.map((rep) => {
            const isTop5 = rep.currentRank <= 5;
            const isBlankRep = isUnassignedRep(rep);
            const displayName = getDisplayRepName(rep.name);
            const displayTerritory = getDisplayTerritory(rep.territory);
            const isExpanded = expandedRepId === rep.id;
            const isSelected = isExpanded || activeRepId === rep.id;
            const completionRate =
              rep.targetTotal > 0 ? Math.round((rep.openNew / rep.targetTotal) * 100) : 0;

            return (
              <div
                key={rep.id}
                aria-selected={isSelected}
                className={`p-3.5 transition-colors ${
                  isSelected
                    ? 'bg-red-50/70'
                    : isTop5
                    ? 'bg-amber-50/35'
                    : 'bg-white'
                } ${isBlankRep ? 'opacity-70' : ''}`}
              >
                {/* Compact Primary Row: Rank + Name + Score + Target % + Expand */}
                <button
                  type="button"
                  onClick={() => toggleExpand(rep.id)}
                  aria-expanded={isExpanded}
                  className="w-full text-left flex items-start justify-between gap-2.5 cursor-pointer select-none rounded-lg"
                >
                  <div className="flex items-start gap-2.5 flex-1 min-w-0">
                    <div className="shrink-0 flex flex-col items-center gap-1">
                      {getRankBadge(rep.currentRank)}
                      {getRankDelta(rep)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div
                        className={`font-extrabold text-[15px] leading-snug break-words ${
                          isBlankRep ? 'text-slate-600 italic' : 'text-slate-900'
                        }`}
                      >
                        {displayName}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5 whitespace-normal break-words leading-relaxed font-medium">
                        <span className="text-slate-800 font-semibold">{displayTerritory}</span>
                        <span className="mx-1">·</span>
                        <span>{rep.region}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {renderTargetBadge(rep, completionRate)}
                        <span className="text-xs font-mono tabular-nums font-semibold text-slate-700">
                          MM {rep.openNew}/{rep.targetTotal}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right Score & Expand Cue */}
                  <div className="shrink-0 text-right flex flex-col items-end gap-1.5">
                    <div
                      className={`px-2.5 py-1 rounded-lg font-mono tabular-nums font-extrabold text-sm ${
                        isSelected && rep.totalScore > 0
                          ? 'bg-red-700 text-white'
                          : rep.totalScore > 0
                          ? 'bg-red-50 text-red-800 border border-red-200'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {rep.totalScore > 0 ? `${formatScore(rep.totalScore, 4)} đ` : formatScore(rep.totalScore, 4)}
                    </div>
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-slate-600">
                      <span>{isExpanded ? 'Thu gọn' : 'Chi tiết'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                  </div>
                </button>

                {/* Expandable Full Detail Section (Clean flat strips, >= 12px) */}
                {isExpanded && (
                  <div className="mt-3.5 pt-3.5 border-t border-slate-200 space-y-3 text-xs">
                    {/* Quick Summary Numbers (unclipped on 360px mobile) */}
                    <div className="grid grid-cols-2 gap-2.5 bg-slate-50 p-3 rounded-xl">
                      <div>
                        <span className="text-slate-600 block">
                          {isD2 ? 'KH (MM / TP)' : 'Mở mới'}
                        </span>
                        <span className="font-mono tabular-nums font-bold text-slate-900 text-sm block mt-0.5">
                          {isD2 ? `${rep.openNew} / ${rep.reCover}` : `${rep.openNew}/${rep.targetTotal}`}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-600 block">
                          {isD2 ? 'SKU (MM / TP)' : 'SKU (1/2-4/>4)'}
                        </span>
                        <span className="font-mono tabular-nums font-bold text-slate-900 text-sm block mt-0.5">
                          {isD2
                            ? `${rep.skuOpenNew ?? 0} / ${rep.skuReCover ?? 0}`
                            : `${rep.sku1}/${rep.sku2_4}/${rep.skuGt4}`}
                        </span>
                      </div>
                      <div className="col-span-2 flex items-center justify-between pt-2 border-t border-slate-200/80">
                        <span className="text-slate-600 font-medium">Tổng doanh số</span>
                        <span className="font-mono tabular-nums font-bold text-slate-900 text-sm">
                          {formatVND(rep.revenue, isPrivateMode)}
                        </span>
                      </div>
                    </div>

                    {/* 3 Criteria Breakdown */}
                    <div className="space-y-2">
                      <div className="font-bold text-slate-800 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-red-700">
                          <Target className="w-4 h-4 shrink-0" />
                          {isD2 ? 'Chi tiết 3 thành phần điểm' : 'Chi tiết 3 tiêu chí'}
                        </span>
                        <span className="font-mono tabular-nums text-slate-700">
                          Tổng: {rep.totalScore.toFixed(4)} đ
                        </span>
                      </div>

                      {isD2 ? (
                        <div className="space-y-2">
                          <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-200 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-emerald-900">1. Điểm Doanh số (TC1)</span>
                              <span className="font-mono tabular-nums font-extrabold text-emerald-800">
                                {rep.scoreTC1.toFixed(4)} đ
                              </span>
                            </div>
                            <div className="text-slate-700 font-mono tabular-nums">
                              DS MM: <strong>{formatVND(rep.revenueOpenNew ?? 0, isPrivateMode)}</strong> · DS TP:{' '}
                              <strong>{formatVND(rep.revenueReCover ?? 0, isPrivateMode)}</strong>
                            </div>
                          </div>

                          <div className="bg-red-50/70 p-3 rounded-xl border border-red-200 space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-red-900">2. Điểm Độ phủ (TC2)</span>
                              <span className="font-mono tabular-nums font-extrabold text-red-800">
                                {rep.scoreTC2.toFixed(4)} đ
                              </span>
                            </div>
                            <div className="text-slate-700 tabular-nums">
                              KH Mở mới: <strong className="text-slate-900">{rep.openNew}/{rep.targetTotal}</strong> ({completionRate}%) · Tái phủ: <strong className="text-slate-900">{rep.reCover}</strong>
                            </div>
                            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                              <div
                                className="bg-red-700 h-full rounded-full"
                                style={{ width: `${Math.min(completionRate, 100)}%` }}
                              />
                            </div>
                          </div>

                          <div className="bg-blue-50/70 p-3 rounded-xl border border-blue-200 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-blue-900">3. Điểm SKU (TC3)</span>
                              <span className="font-mono tabular-nums font-extrabold text-blue-800">
                                {rep.scoreTC3.toFixed(4)} đ
                              </span>
                            </div>
                            <div className="text-slate-700 font-mono tabular-nums">
                              SKU MM: <strong>{rep.skuOpenNew ?? 0}</strong> · SKU TP: <strong>{rep.skuReCover ?? 0}</strong> · TB:{' '}
                              <strong>
                                {rep.openNew + rep.reCover > 0
                                  ? (((rep.skuOpenNew ?? 0) + (rep.skuReCover ?? 0)) / (rep.openNew + rep.reCover)).toFixed(2)
                                  : '0.00'}
                              </strong>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="bg-red-50/70 p-3 rounded-xl border border-red-200 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-red-900">1. TC1 - Mở Mới (60%)</span>
                              <span className="font-mono tabular-nums font-extrabold text-red-800">
                                {rep.scoreTC1.toFixed(4)} đ
                              </span>
                            </div>
                            <div className="text-slate-700 tabular-nums">
                              Đạt {rep.openNew}/{rep.targetTotal} điểm ({completionRate}% Target).
                            </div>
                          </div>

                          <div className="bg-blue-50/70 p-3 rounded-xl border border-blue-200 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-blue-900">2. TC2 - Cơ Cấu SKU (30%)</span>
                              <span className="font-mono tabular-nums font-extrabold text-blue-800">
                                {rep.scoreTC2.toFixed(4)} đ
                              </span>
                            </div>
                            <div className="text-slate-700 font-mono tabular-nums">
                              1 SKU: <strong>{rep.sku1}</strong> · 2-4 SKU: <strong>{rep.sku2_4}</strong> · &gt;4 SKU: <strong>{rep.skuGt4}</strong>
                            </div>
                          </div>

                          <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-200 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-emerald-900">3. TC3 - Doanh Số (10%)</span>
                              <span className="font-mono tabular-nums font-extrabold text-emerald-800">
                                {rep.scoreTC3.toFixed(4)} đ
                              </span>
                            </div>
                            <div className="text-slate-700 font-mono tabular-nums">
                              Doanh số: <strong>{formatVND(rep.revenue, isPrivateMode)}</strong>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Action buttons (Thumb-friendly 2-col on mobile; hidden for unassigned territory rows) */}
                    {!isBlankRep && (
                      <div className={`pt-1 grid ${onShareRep ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveRepId(rep.id);
                            onViewRep(rep);
                          }}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 text-xs font-bold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 shrink-0" />
                          <span>Hồ sơ chi tiết</span>
                        </button>

                        {onShareRep && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onShareRep(rep);
                            }}
                            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-bold active:scale-95 transition-colors cursor-pointer"
                          >
                            <Share2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Chia sẻ</span>
                          </button>
                        )}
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
      {/* 2. DESKTOP TABLE VIEW (>= lg, zero horizontal scroll)    */}
      {/* ======================================================== */}
      <div className="hidden lg:block">
        <div className="overflow-y-auto max-h-[75vh]">
          <table className="w-full table-fixed text-left text-[13px] xl:text-sm text-slate-700 border-separate border-spacing-0">
            <colgroup>
              <col className="w-[7%]" />
              <col className="w-[22.5%]" />
              <col className="w-[12.5%]" />
              <col className="w-[6%]" />
              <col className="w-[8.5%]" />
              <col className="w-[6.5%]" />
              <col className="w-[9.5%]" />
              <col className="w-[15.5%]" />
              <col className="w-[12%]" />
            </colgroup>
            <thead className="sticky top-0 z-10 bg-slate-50 text-slate-700 font-bold uppercase tracking-tight xl:tracking-wider text-xs select-none">
              <tr>
                <th
                  scope="col"
                  aria-sort={sortField === 'currentRank' ? (sortAsc ? 'ascending' : 'descending') : 'none'}
                  className="bg-slate-50 p-0 text-center align-bottom border-b border-slate-200"
                >
                  <button
                    type="button"
                    onClick={() => handleSort('currentRank')}
                    className="w-full py-3 px-1.5 xl:px-2 flex items-center justify-center gap-0.5 uppercase tracking-tight xl:tracking-wider font-bold text-xs leading-tight text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <span>Hạng</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-600 shrink-0" />
                  </button>
                </th>

                <th
                  scope="col"
                  aria-sort={sortField === 'name' ? (sortAsc ? 'ascending' : 'descending') : 'none'}
                  className="bg-slate-50 p-0 text-left align-bottom border-b border-slate-200"
                >
                  <button
                    type="button"
                    onClick={() => handleSort('name')}
                    className="w-full py-3 px-2.5 xl:px-3 flex items-center gap-1 uppercase tracking-tight xl:tracking-wider font-bold text-xs leading-tight text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer text-left"
                  >
                    <span>Nhân viên</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-600 shrink-0" />
                  </button>
                </th>

                <th
                  scope="col"
                  aria-sort={sortField === 'region' ? (sortAsc ? 'ascending' : 'descending') : 'none'}
                  className="bg-slate-50 p-0 text-left align-bottom border-b border-slate-200"
                >
                  <button
                    type="button"
                    onClick={() => handleSort('region')}
                    className="w-full py-3 px-2 xl:px-2.5 flex items-center gap-1 uppercase tracking-tight xl:tracking-wider font-bold text-xs leading-tight text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer text-left"
                  >
                    <span>Khu vực</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-600 shrink-0" />
                  </button>
                </th>

                <th
                  scope="col"
                  aria-sort={sortField === 'targetTotal' ? (sortAsc ? 'ascending' : 'descending') : 'none'}
                  className="bg-slate-50 p-0 text-center align-bottom border-b border-slate-200"
                  title="Chỉ tiêu Target tổng mở mới"
                >
                  <button
                    type="button"
                    onClick={() => handleSort('targetTotal')}
                    className="w-full py-3 px-1 xl:px-2 flex items-center justify-center uppercase tracking-tight xl:tracking-wider font-bold text-xs leading-tight text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer text-center"
                  >
                    <span>Target</span>
                  </button>
                </th>

                <th
                  scope="col"
                  aria-sort={sortField === 'openNew' ? (sortAsc ? 'ascending' : 'descending') : 'none'}
                  className="bg-slate-50 p-0 text-center align-bottom border-b border-slate-200"
                  title={isD2 ? 'Số khách hàng Mở mới & tỷ lệ hoàn thành' : 'Thực hiện Mở mới điểm bán'}
                >
                  <button
                    type="button"
                    onClick={() => handleSort('openNew')}
                    className="w-full py-3 px-1.5 xl:px-2 flex items-center justify-center gap-0.5 uppercase tracking-tight xl:tracking-wider font-bold text-xs leading-tight text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer text-center"
                  >
                    <span>{isD2 ? 'KH Mở mới' : 'Mở mới'}</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-600 shrink-0" />
                  </button>
                </th>

                <th
                  scope="col"
                  aria-sort={sortField === 'reCover' ? (sortAsc ? 'ascending' : 'descending') : 'none'}
                  className="bg-slate-50 p-0 text-center align-bottom border-b border-slate-200"
                  title={isD2 ? 'Số khách hàng Tái phủ' : 'Thực hiện Tái phủ điểm bán cũ'}
                >
                  <button
                    type="button"
                    onClick={() => handleSort('reCover')}
                    className="w-full py-3 px-1 xl:px-2 flex items-center justify-center uppercase tracking-tight xl:tracking-wider font-bold text-xs leading-tight text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer text-center"
                  >
                    <span>Tái phủ</span>
                  </button>
                </th>

                <th
                  scope="col"
                  className="bg-slate-50 py-3 px-1.5 xl:px-2 text-center align-bottom leading-tight border-b border-slate-200"
                  title={isD2 ? 'Số lượng SKU Mở mới / SKU Tái phủ' : 'Cơ cấu phân bổ SKU (1 SKU / 2-4 SKU / >4 SKU)'}
                >
                  {isD2 ? (
                    <>
                      SKU <span className="whitespace-nowrap">(MM/TP)</span>
                    </>
                  ) : (
                    <>
                      SKU <span className="whitespace-nowrap">(1/2-4/&gt;4)</span>
                    </>
                  )}
                </th>

                <th
                  scope="col"
                  aria-sort={sortField === 'revenue' ? (sortAsc ? 'ascending' : 'descending') : 'none'}
                  className="bg-slate-50 p-0 text-right align-bottom border-b border-slate-200"
                  title={isD2 ? 'Tổng Doanh số = DS Mở mới + DS Tái phủ' : 'Doanh số thực hiện'}
                >
                  <button
                    type="button"
                    onClick={() => handleSort('revenue')}
                    className="w-full py-3 px-2 xl:px-3 flex items-center justify-end gap-0.5 uppercase tracking-tight xl:tracking-wider font-bold text-xs leading-tight text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer text-right"
                  >
                    <span>Doanh số</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-600 shrink-0" />
                  </button>
                </th>

                <th
                  scope="col"
                  aria-sort={sortField === 'totalScore' ? (sortAsc ? 'ascending' : 'descending') : 'none'}
                  className="bg-slate-50 p-0 text-right align-bottom border-b border-slate-200"
                  title={
                    isD2
                      ? 'Tổng điểm = Điểm Doanh số + Điểm Độ phủ + Điểm SKU'
                      : 'ĐIỂM THI ĐUA TỔNG = TC1 (60%) + TC2 (30%) + TC3 (10%)'
                  }
                >
                  <button
                    type="button"
                    onClick={() => handleSort('totalScore')}
                    className="w-full py-3 px-2 xl:px-3 flex items-center justify-end gap-0.5 uppercase tracking-tight xl:tracking-wider font-extrabold text-xs leading-tight text-red-700 hover:bg-slate-100 transition-colors cursor-pointer text-right"
                  >
                    <span>Tổng điểm</span>
                    <ArrowUpDown className="w-3 h-3 text-red-700 shrink-0" />
                  </button>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-600 text-sm">
                    Không tìm thấy nhân sự phù hợp với điều kiện lọc.
                  </td>
                </tr>
              ) : (
                filteredData.map((rep) => {
                  const isTop5 = rep.currentRank <= 5;
                  const isBlankRep = isUnassignedRep(rep);
                  const displayName = getDisplayRepName(rep.name);
                  const displayTerritory = getDisplayTerritory(rep.territory);
                  const isExpanded = expandedRepId === rep.id;
                  const isSelected = isExpanded || activeRepId === rep.id;
                  const completionRate =
                    rep.targetTotal > 0 ? Math.round((rep.openNew / rep.targetTotal) * 100) : 0;

                  return (
                    <React.Fragment key={rep.id}>
                      <tr
                        onClick={() => toggleExpand(rep.id)}
                        onKeyDown={(e) => {
                          if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            toggleExpand(rep.id);
                          }
                        }}
                        tabIndex={0}
                        aria-expanded={isExpanded}
                        aria-selected={isSelected}
                        className={`group transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-red-50/80 hover:bg-red-50'
                            : isTop5
                            ? 'bg-amber-50/25 hover:bg-slate-50'
                            : 'bg-white hover:bg-slate-50'
                        } ${isBlankRep ? 'opacity-65 italic' : ''}`}
                      >
                        {/* Rank */}
                        <td className="py-3 px-1.5 xl:px-2 text-center border-b border-slate-100 align-middle">
                          <div className="flex flex-col items-center justify-center gap-0.5">
                            {getRankBadge(rep.currentRank)}
                            {getRankDelta(rep)}
                          </div>
                        </td>

                        {/* Sales Rep Name + Territory */}
                        <td className="py-3 px-2.5 xl:px-3 border-b border-slate-100 align-middle">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {isBlankRep ? (
                              <span
                                className="font-bold text-sm xl:text-[15px] text-slate-600 break-words leading-snug"
                                title="Địa bàn chưa phân công nhân sự"
                              >
                                {displayName}
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveRepId(rep.id);
                                  onViewRep(rep);
                                }}
                                className={`font-bold text-sm xl:text-[15px] text-left transition-colors cursor-pointer underline-offset-4 hover:underline break-words leading-snug ${
                                  isSelected
                                    ? 'text-red-800 underline'
                                    : 'text-slate-900 group-hover:text-red-700'
                                }`}
                                title={`Xem chi tiết hồ sơ điểm thi đua của ${displayName}`}
                              >
                                {displayName}
                              </button>
                            )}
                            {rep.currentRank === 1 && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-xs font-bold bg-amber-100 text-amber-950 border border-amber-300">
                                Top 1
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-600 font-medium mt-0.5 whitespace-normal break-words leading-snug">
                            {displayTerritory}
                          </div>
                        </td>

                        {/* Region */}
                        <td className="py-3 px-2 xl:px-2.5 border-b border-slate-100 align-middle">
                          <span className="inline-block px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 leading-snug break-words">
                            {rep.region}
                          </span>
                        </td>

                        {/* Target */}
                        <td className="py-3 px-1 xl:px-2 text-center font-mono tabular-nums font-semibold text-slate-700 border-b border-slate-100 align-middle">
                          {rep.targetTotal}
                        </td>

                        {/* Open New + Completion Rate */}
                        <td className="py-3 px-1.5 xl:px-2 text-center font-mono tabular-nums border-b border-slate-100 align-middle">
                          <div className="flex flex-col items-center gap-1">
                            <span className="font-bold text-slate-900">{rep.openNew}</span>
                            {renderTargetBadge(rep, completionRate)}
                          </div>
                        </td>

                        {/* Re-cover */}
                        <td className="py-3 px-1 xl:px-2 text-center font-mono tabular-nums font-medium text-slate-700 border-b border-slate-100 align-middle">
                          {rep.reCover}
                        </td>

                        {/* SKU Column */}
                        <td className="py-3 px-1.5 xl:px-2 text-center font-mono tabular-nums border-b border-slate-100 align-middle">
                          {isD2 ? (
                            <div>
                              <div className="font-semibold text-slate-900">
                                {rep.skuOpenNew ?? 0}/{rep.skuReCover ?? 0}
                              </div>
                              <div className="text-xs text-slate-600 mt-0.5">
                                TB{' '}
                                {rep.openNew + rep.reCover > 0
                                  ? (((rep.skuOpenNew ?? 0) + (rep.skuReCover ?? 0)) / (rep.openNew + rep.reCover)).toFixed(1)
                                  : '0.0'}
                              </div>
                            </div>
                          ) : (
                            <span className="font-semibold text-slate-900 whitespace-normal">
                              {rep.sku1}/{rep.sku2_4}/{rep.skuGt4}
                            </span>
                          )}
                        </td>

                        {/* Revenue */}
                        <td className="py-3 px-2 xl:px-3 text-right font-mono tabular-nums border-b border-slate-100 align-middle">
                          <div className="font-bold text-slate-900 leading-snug">
                            {formatVND(rep.revenue, isPrivateMode)}
                          </div>
                          {isD2 && ((rep.revenueOpenNew ?? 0) > 0 || (rep.revenueReCover ?? 0) > 0) && (
                            <div className="text-xs text-slate-600 mt-0.5 leading-snug flex flex-wrap justify-end gap-x-1.5">
                              <span className="whitespace-nowrap">
                                MM {isPrivateMode ? '***' : `${((rep.revenueOpenNew ?? 0) / 1000000).toFixed(1)}tr`}
                              </span>
                              <span className="hidden xl:inline" aria-hidden="true">·</span>
                              <span className="whitespace-nowrap">
                                TP {isPrivateMode ? '***' : `${((rep.revenueReCover ?? 0) / 1000000).toFixed(1)}tr`}
                              </span>
                            </div>
                          )}
                        </td>

                        {/* Total Competition Score */}
                        <td className="py-3 px-2 xl:px-3 text-right font-mono tabular-nums border-b border-slate-100 align-middle">
                          <span
                            className={`inline-block px-2 py-1 rounded-lg font-extrabold text-[13px] xl:text-sm transition-colors whitespace-nowrap ${
                              isSelected && rep.totalScore > 0
                                ? 'bg-red-700 text-white'
                                : rep.totalScore > 0
                                ? 'bg-red-50 text-red-800 border border-red-200'
                                : 'text-slate-600 font-semibold'
                            }`}
                          >
                            {rep.totalScore > 0 ? `${rep.totalScore.toFixed(4)} đ` : '0.0000'}
                          </span>
                        </td>
                      </tr>

                      {/* Inline Expanded Detail Drawer (Clean flat structure, no nested cards) */}
                      {isExpanded && (
                        <tr className="bg-slate-50 border-b border-slate-200">
                          <td colSpan={9} className="p-5">
                            <div className="space-y-4">
                              <div className="flex items-center justify-between border-b border-slate-200 pb-3 gap-3">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-extrabold text-slate-900 text-base">
                                    {isD2 ? `Chi tiết điểm thi đua: ${displayName}` : `Chi tiết 3 tiêu chí: ${displayName}`}
                                  </span>
                                  <span className="text-xs font-medium text-slate-600">
                                    ({displayTerritory} · {rep.region})
                                  </span>
                                </div>

                                {!isBlankRep && (
                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onViewRep(rep);
                                      }}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold transition-colors cursor-pointer"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      <span>Hồ sơ chi tiết</span>
                                    </button>

                                    {onShareRep && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onShareRep(rep);
                                        }}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-bold transition-colors cursor-pointer"
                                      >
                                        <Share2 className="w-3.5 h-3.5" />
                                        <span>Chia sẻ</span>
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>

                              {isD2 ? (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                                  <div className="bg-white p-4 rounded-xl border border-emerald-200 space-y-2">
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-emerald-900">1. Điểm Doanh số (TC1)</span>
                                      <span className="font-mono tabular-nums font-extrabold text-emerald-800">
                                        {rep.scoreTC1.toFixed(4)} đ
                                      </span>
                                    </div>
                                    <div className="text-slate-700 space-y-1 font-mono tabular-nums">
                                      <div>
                                        DS Mở mới: <strong className="text-slate-900">{formatVND(rep.revenueOpenNew ?? 0, isPrivateMode)}</strong>
                                      </div>
                                      <div>
                                        DS Tái phủ: <strong className="text-slate-900">{formatVND(rep.revenueReCover ?? 0, isPrivateMode)}</strong>
                                      </div>
                                      <div className="pt-1 border-t border-slate-100">
                                        Tổng DS: <strong className="text-emerald-800">{formatVND(rep.revenue, isPrivateMode)}</strong>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="bg-white p-4 rounded-xl border border-red-200 space-y-2">
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-red-900">2. Điểm Độ phủ (TC2)</span>
                                      <span className="font-mono tabular-nums font-extrabold text-red-800">
                                        {rep.scoreTC2.toFixed(4)} đ
                                      </span>
                                    </div>
                                    <div className="text-slate-700 tabular-nums">
                                      KH Mở mới: <strong className="text-slate-900">{rep.openNew}</strong> / {rep.targetTotal} · KH Tái phủ:{' '}
                                      <strong className="text-slate-900">{rep.reCover}</strong>
                                    </div>
                                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                                      <div
                                        className="bg-red-700 h-full rounded-full"
                                        style={{ width: `${Math.min(completionRate, 100)}%` }}
                                      />
                                    </div>
                                    <div className="text-slate-600 flex justify-between tabular-nums">
                                      <span>T11: {rep.targetT11 ?? rep.targetTotal} · T12: {rep.targetT12 ?? 0}</span>
                                      <strong className="text-slate-900">Đạt {completionRate}%</strong>
                                    </div>
                                  </div>

                                  <div className="bg-white p-4 rounded-xl border border-blue-200 space-y-2">
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-blue-900">3. Điểm SKU (TC3)</span>
                                      <span className="font-mono tabular-nums font-extrabold text-blue-800">
                                        {rep.scoreTC3.toFixed(4)} đ
                                      </span>
                                    </div>
                                    <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums text-xs">
                                      <div className="bg-slate-50 py-1.5 rounded-lg text-slate-800">
                                        <span className="text-slate-600 block">SKU MM</span>
                                        <strong>{rep.skuOpenNew ?? 0}</strong>
                                      </div>
                                      <div className="bg-slate-50 py-1.5 rounded-lg text-slate-800">
                                        <span className="text-slate-600 block">SKU TP</span>
                                        <strong>{rep.skuReCover ?? 0}</strong>
                                      </div>
                                      <div className="bg-slate-50 py-1.5 rounded-lg text-blue-900">
                                        <span className="text-slate-600 block">TB/KH</span>
                                        <strong>
                                          {rep.openNew + rep.reCover > 0
                                            ? (((rep.skuOpenNew ?? 0) + (rep.skuReCover ?? 0)) / (rep.openNew + rep.reCover)).toFixed(2)
                                            : '0.00'}
                                        </strong>
                                      </div>
                                    </div>
                                    <div className="text-slate-600 text-right">
                                      Trần tối đa Điểm SKU: 0.1200 đ
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                                  <div className="bg-white p-4 rounded-xl border border-red-200 space-y-2">
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-red-900">TC1: Mở Mới (60%)</span>
                                      <span className="font-mono tabular-nums font-extrabold text-red-800">
                                        {rep.scoreTC1.toFixed(4)} đ
                                      </span>
                                    </div>
                                    <div className="text-slate-700 tabular-nums">
                                      Mở mới: <strong className="text-slate-900">{rep.openNew}</strong> / {rep.targetTotal} điểm ({completionRate}%)
                                    </div>
                                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                                      <div
                                        className="bg-red-700 h-full rounded-full"
                                        style={{ width: `${Math.min(completionRate, 100)}%` }}
                                      />
                                    </div>
                                  </div>

                                  <div className="bg-white p-4 rounded-xl border border-blue-200 space-y-2">
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-blue-900">TC2: Cơ Cấu SKU (30%)</span>
                                      <span className="font-mono tabular-nums font-extrabold text-blue-800">
                                        {rep.scoreTC2.toFixed(4)} đ
                                      </span>
                                    </div>
                                    <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
                                      <div className="bg-slate-50 py-1.5 rounded-lg text-slate-800">
                                        <span className="text-slate-600 block">1 SKU</span>
                                        <strong>{rep.sku1}</strong>
                                      </div>
                                      <div className="bg-slate-50 py-1.5 rounded-lg text-slate-800">
                                        <span className="text-slate-600 block">2-4 SKU</span>
                                        <strong>{rep.sku2_4}</strong>
                                      </div>
                                      <div className="bg-slate-50 py-1.5 rounded-lg text-slate-800">
                                        <span className="text-slate-600 block">&gt;4 SKU</span>
                                        <strong>{rep.skuGt4}</strong>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="bg-white p-4 rounded-xl border border-emerald-200 space-y-2">
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-emerald-900">TC3: Doanh Số (10%)</span>
                                      <span className="font-mono tabular-nums font-extrabold text-emerald-800">
                                        {rep.scoreTC3.toFixed(4)} đ
                                      </span>
                                    </div>
                                    <div className="text-slate-700 font-mono tabular-nums">
                                      Doanh số: <strong className="text-slate-900">{formatVND(rep.revenue, isPrivateMode)}</strong>
                                    </div>
                                    <div className="text-slate-700 font-mono tabular-nums">
                                      Tái phủ: <strong className="text-slate-900">{rep.reCover}</strong> điểm bán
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
    </section>
  );
};
