import React, { useState, useMemo, useEffect } from 'react';
import { NebiolinaRep } from '../../types';
import { formatVND, formatScore } from '../../utils/scoreCalculator';
import { formatUnmetConditions } from '../../utils/csvExport';
import { buildRepSearchIndex, matchesNormalizedSearch } from '../../utils/normalizeSearch';
import { computeRegionalRankMap, getDisplayTerritory } from '../../utils/validateSalesData';
import {
  Search,
  CheckCircle2,
  AlertTriangle,
  Download,
  Store,
  DollarSign,
  Calculator,
  Sparkles,
  Info,
  Share2,
  TrendingUp,
  TrendingDown,
  Minus,
  Filter,
} from 'lucide-react';

interface NebiolinaLeaderboardProps {
  reps: NebiolinaRep[];
  isPrivateMode: boolean;
  selectedRepId?: string | null;
  baselineLabel?: string;
  onlyMovers?: boolean;
  onClearOnlyMovers?: () => void;
  onSelectRep: (rep: NebiolinaRep) => void;
  onShareRep?: (rep: NebiolinaRep) => void;
  onShareTop?: (initialRegion?: string) => void;
  onOpenRules: () => void;
  onExportCSV: () => void;
}

export const NebiolinaLeaderboard: React.FC<NebiolinaLeaderboardProps> = ({
  reps,
  isPrivateMode,
  selectedRepId = null,
  baselineLabel = 'Mốc chốt',
  onlyMovers = false,
  onClearOnlyMovers,
  onSelectRep,
  onShareRep,
  onShareTop,
  onOpenRules,
  onExportCSV,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<
    'ALL' | 'ACTIVE' | 'TOP5' | 'TOP10' | 'ZERO' | 'QUALIFIED'
  >('ALL');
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

  const qualifiedCount = useMemo(() => reps.filter((r) => r.isQualified).length, [reps]);

  const searchIndexMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof buildRepSearchIndex>>();
    for (const rep of reps) {
      map.set(
        rep.id,
        buildRepSearchIndex({
          name: rep.name,
          territory: rep.territory,
          region: rep.region,
        })
      );
    }
    return map;
  }, [reps]);

  const regionalRankMap = useMemo(
    () => computeRegionalRankMap(reps, selectedRegion),
    [reps, selectedRegion]
  );

  const filteredReps = useMemo(() => {
    const hasQuery = Boolean(searchTerm.trim());
    return reps.filter((rep) => {
      if (hasQuery) {
        const indexed = searchIndexMap.get(rep.id);
        if (indexed && !matchesNormalizedSearch(indexed, searchTerm)) {
          return false;
        }
      }

      if (selectedRegion !== 'ALL' && rep.region !== selectedRegion) {
        return false;
      }

      if (selectedStatus === 'ACTIVE' && !(rep.totalScore > 0 || rep.newRevenue > 0)) {
        return false;
      }
      if (selectedStatus === 'ZERO' && !(rep.totalScore === 0 && rep.newRevenue === 0)) {
        return false;
      }
      if (selectedStatus === 'TOP5') {
        const effectiveRank =
          selectedRegion === 'ALL' ? rep.currentRank : (regionalRankMap.get(rep.id) ?? Infinity);
        if (effectiveRank > 5) return false;
      }
      if (selectedStatus === 'TOP10') {
        const effectiveRank =
          selectedRegion === 'ALL' ? rep.currentRank : (regionalRankMap.get(rep.id) ?? Infinity);
        if (effectiveRank > 10) return false;
      }
      if (selectedStatus === 'QUALIFIED' && !rep.isQualified) {
        return false;
      }

      if (onlyMovers) {
        return Boolean(rep.hasBaseline && (rep.previousRank === null || (rep.rankDelta ?? 0) !== 0));
      }

      return true;
    });
  }, [reps, searchIndexMap, regionalRankMap, searchTerm, selectedRegion, selectedStatus, onlyMovers]);

  const renderRankDelta = (rep: NebiolinaRep) => {
    if (!rep.hasBaseline) return null;
    if (rep.previousRank === null) {
      return (
        <span
          className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200 mt-0.5"
          title={`Nhân sự mới so với ${baselineLabel}`}
        >
          Mới
        </span>
      );
    }
    const delta = rep.rankDelta ?? 0;
    if (delta > 0) {
      return (
        <span
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 mt-0.5 tabular-nums"
          title={`Tăng ${delta} bậc so với ${baselineLabel} (#${rep.previousRank} → #${rep.currentRank})`}
        >
          <TrendingUp className="w-3 h-3 shrink-0" />+{delta}
        </span>
      );
    }
    if (delta < 0) {
      return (
        <span
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-xs font-bold bg-red-50 text-red-700 border border-red-200 mt-0.5 tabular-nums"
          title={`Giảm ${Math.abs(delta)} bậc so với ${baselineLabel} (#${rep.previousRank} → #${rep.currentRank})`}
        >
          <TrendingDown className="w-3 h-3 shrink-0" />
          {delta}
        </span>
      );
    }
    return (
      <span
        className="inline-flex items-center text-xs text-slate-600 mt-0.5"
        title={`Giữ nguyên hạng #${rep.currentRank} so với ${baselineLabel}`}
        aria-label="Giữ nguyên hạng"
      >
        <Minus className="w-3.5 h-3.5" />
      </span>
    );
  };

  const formatCurrency = (val: number) => formatVND(val, isPrivateMode);

  return (
    <section
      className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
      aria-labelledby="nebiolina-leaderboard-title"
    >
      {/* Header Bar */}
      <div className="p-3 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 bg-slate-50/70">
        <div>
          <h2
            id="nebiolina-leaderboard-title"
            className="text-[17px] sm:text-2xl font-bold sm:font-extrabold text-slate-900 tracking-tight flex items-center gap-2 leading-snug"
          >
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-800 shrink-0" aria-hidden="true" />
            <span>Bảng Xếp Hạng Thi Đua Nebiolina</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5 sm:mt-1 font-medium flex items-start sm:items-center gap-1.5 leading-relaxed">
            <Info className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-800 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <span>Nhấn vào <strong>tên nhân viên</strong> để xem chi tiết · Mở mới ≥ 5 điểm &amp; DS ≥ 20tr VNĐ.</span>
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
          {onShareTop && (
            <button
              type="button"
              onClick={() => onShareTop(selectedRegion)}
              className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-amber-800 hover:bg-amber-900 transition-colors active:scale-95 cursor-pointer whitespace-normal text-center"
              title="Chia sẻ ảnh các TDV được vinh danh hoặc bảng xếp hạng theo khu vực"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Chia sẻ vinh danh</span>
            </button>
          )}

          <button
            type="button"
            onClick={onExportCSV}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 transition-colors cursor-pointer whitespace-normal text-center"
            title="Xuất kết quả Nebiolina ra file CSV"
          >
            <Download className="w-3.5 h-3.5 text-slate-600 shrink-0" aria-hidden="true" />
            <span>Xuất CSV</span>
          </button>

          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold text-amber-950 bg-amber-50 hover:bg-amber-100 border border-amber-300 transition-colors cursor-pointer whitespace-normal text-center"
          >
            <Calculator className="w-3.5 h-3.5 text-amber-800 shrink-0" aria-hidden="true" />
            <span>Thể lệ</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3 sm:p-6 border-b border-slate-200 bg-white space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="w-4 h-4 text-slate-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo tên hoặc địa bàn..."
              aria-label="Tìm nhân sự Nebiolina"
              className="w-full min-h-[44px] pl-9 pr-3 py-2 text-sm bg-slate-50 hover:bg-white text-slate-900 placeholder:text-slate-600 border border-slate-300 rounded-xl focus:border-slate-900 transition-colors font-medium"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
            <span className="text-xs font-bold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg tabular-nums">
              Hiển thị {filteredReps.length}/{reps.length} nhân sự
            </span>
            {(searchTerm || selectedRegion !== 'ALL' || selectedStatus !== 'ALL' || onlyMovers) && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedRegion('ALL');
                  setSelectedStatus('ALL');
                  onClearOnlyMovers?.();
                }}
                className="text-xs font-bold text-amber-900 hover:underline cursor-pointer"
              >
                Đặt lại bộ lọc
              </button>
            )}
          </div>
        </div>

        {onlyMovers && (
          <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-xs">
            <span className="font-bold text-amber-950">
              Đang lọc các nhân sự có biến động thứ hạng ({baselineLabel})
            </span>
            {onClearOnlyMovers && (
              <button
                type="button"
                onClick={onClearOnlyMovers}
                className="font-bold text-amber-900 hover:underline cursor-pointer"
              >
                Bỏ lọc
              </button>
            )}
          </div>
        )}

        {/* Filter Controls */}
        <div className="flex flex-col gap-3">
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
                      ? 'bg-amber-800 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                  }`}
                >
                  {reg.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSelectedStatus((prev) => (prev === 'QUALIFIED' ? 'ALL' : 'QUALIFIED'))
                }
                className={`w-full sm:w-auto min-h-[44px] sm:min-h-[36px] px-3 py-2 sm:py-1.5 text-xs font-bold rounded-lg border flex items-center justify-center gap-1.5 whitespace-normal text-center transition-colors cursor-pointer ${
                  selectedStatus === 'QUALIFIED'
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-300'
                }`}
              >
                <CheckCircle2
                  className={`w-3.5 h-3.5 shrink-0 ${
                    selectedStatus === 'QUALIFIED' ? 'text-white' : 'text-emerald-700'
                  }`}
                />
                <span>Đủ ĐK xét giải ({qualifiedCount})</span>
              </button>
            </div>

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
      {/* 1. MOBILE & TABLET CARD VIEW (< lg)                      */}
      {/* ======================================================== */}
      <div className="block lg:hidden divide-y divide-slate-200">
        {filteredReps.length === 0 ? (
          <div className="p-8 text-center text-slate-600 text-sm">
            <p className="font-semibold">Không tìm thấy nhân sự phù hợp điều kiện lọc</p>
            <p className="mt-1 text-xs">Vui lòng thử tìm kiếm với từ khóa khác hoặc xóa bộ lọc.</p>
          </div>
        ) : (
          filteredReps.map((rep) => {
            const isSelected = activeRepId === rep.id;

            const handlePickMobileRep = () => {
              setActiveRepId(rep.id);
              onSelectRep(rep);
            };

            return (
              <div
                key={rep.id}
                aria-selected={isSelected}
                className={`p-3.5 transition-colors ${
                  isSelected
                    ? 'bg-amber-50'
                    : rep.currentRank <= 4
                    ? 'bg-amber-50/30'
                    : 'bg-white'
                }`}
              >
                {/* Top Row + Quick Metrics inside semantic button */}
                <button
                  type="button"
                  onClick={handlePickMobileRep}
                  className="w-full text-left block cursor-pointer select-none rounded-xl space-y-3"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 flex-1 min-w-0">
                      <div className="shrink-0 flex flex-col items-center">
                        <span
                          className={`inline-flex items-center justify-center w-8 h-8 rounded-lg font-mono font-extrabold text-xs tabular-nums ${
                            rep.currentRank === 1
                              ? 'bg-amber-300 text-slate-950 border border-amber-400'
                              : rep.currentRank === 2
                              ? 'bg-slate-700 text-white border border-slate-800'
                              : rep.currentRank === 3 || rep.currentRank === 4
                              ? 'bg-orange-900 text-white border border-orange-950'
                              : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}
                        >
                          #{rep.currentRank}
                        </span>
                        {renderRankDelta(rep)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="font-extrabold text-[15px] text-slate-900 leading-snug break-words">
                          {rep.name}
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5 whitespace-normal break-words leading-relaxed font-medium">
                          <span className="text-slate-800 font-semibold">{getDisplayTerritory(rep.territory)}</span>
                          <span className="mx-1">·</span>
                          <span>{rep.region}</span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div
                        className={`inline-block px-2.5 py-1 rounded-lg border font-mono tabular-nums font-extrabold text-sm ${
                          isSelected
                            ? 'bg-amber-800 text-white border-amber-800'
                            : 'bg-amber-50 text-amber-950 border-amber-300'
                        }`}
                      >
                        {formatScore(rep.totalScore, 3)}
                      </div>
                      <div className="text-xs text-slate-600 font-semibold mt-0.5 tabular-nums">
                        {(rep.totalScore * 100).toFixed(0)}% điểm
                      </div>
                    </div>
                  </div>

                  {/* Quick Metrics Strip */}
                  <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5 bg-slate-50 p-3 rounded-xl text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-slate-600 font-semibold">
                        <Store className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>Mở mới (60%)</span>
                      </div>
                      <div className="mt-1 flex items-baseline gap-1 font-mono tabular-nums flex-wrap">
                        <span className="text-sm font-extrabold text-slate-900">{rep.openNewCount}</span>
                        <span className="text-slate-600">/ 5</span>
                        <span className="font-bold text-emerald-700 ml-auto">
                          {(rep.openNewRatio * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>

                    <div className="min-w-0 min-[380px]:text-right">
                      <div className="flex items-center min-[380px]:justify-end gap-1 text-slate-600 font-semibold">
                        <DollarSign className="w-3.5 h-3.5 text-amber-800 shrink-0" />
                        <span>Doanh số (40%)</span>
                      </div>
                      <div className="mt-1 font-mono tabular-nums font-extrabold text-slate-900 text-sm whitespace-normal break-words">
                        {formatCurrency(rep.newRevenue)}
                      </div>
                    </div>
                  </div>
                </button>

                {/* Bottom Status & Action */}
                <div className="mt-3 flex flex-col gap-2.5 text-xs">
                  {rep.isQualified ? (
                    <span className="inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-900 border border-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span>Đủ ĐK xét giải</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-start gap-1.5 self-start px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-950 border border-amber-300 whitespace-normal break-words leading-snug">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-800 shrink-0 mt-0.5" />
                      <span>Chưa đạt ({formatUnmetConditions(rep.unmetConditions, isPrivateMode).join('; ')})</span>
                    </span>
                  )}

                  <div className={`grid ${onShareRep ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                    <button
                      type="button"
                      onClick={handlePickMobileRep}
                      className="inline-flex items-center justify-center gap-1 min-h-[44px] px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 text-xs font-bold cursor-pointer"
                    >
                      <span>Xem chi tiết</span>
                    </button>
                    {onShareRep && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onShareRep(rep);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-lg bg-amber-800 hover:bg-amber-900 text-white text-xs font-bold cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Chia sẻ</span>
                      </button>
                    )}
                  </div>
                </div>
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
          <table className="w-full table-fixed text-left border-separate border-spacing-0 text-[13px] xl:text-sm text-slate-700">
            <colgroup>
              <col className="w-[7%]" />
              <col className="w-[19%]" />
              <col className="w-[19%]" />
              <col className="w-[13%]" />
              <col className="w-[15.5%]" />
              <col className="w-[10.5%]" />
              <col className="w-[16%]" />
            </colgroup>
            <thead className="sticky top-0 z-10 bg-slate-50 text-slate-700 font-bold uppercase tracking-tight xl:tracking-wider text-xs">
              <tr>
                <th scope="col" className="bg-slate-50 py-3 px-1.5 xl:px-2.5 text-center align-bottom leading-tight border-b border-slate-200">
                  Hạng
                </th>
                <th scope="col" className="bg-slate-50 py-3 px-2.5 xl:px-3 text-left align-bottom leading-tight border-b border-slate-200">
                  Nhân viên
                </th>
                <th scope="col" className="bg-slate-50 py-3 px-2.5 xl:px-3 text-left align-bottom leading-tight border-b border-slate-200">
                  Khu vực / Địa bàn
                </th>
                <th scope="col" className="bg-slate-50 py-3 px-2 xl:px-3 text-center align-bottom leading-tight border-b border-slate-200">
                  Điểm bán mới (60%)
                </th>
                <th scope="col" className="bg-slate-50 py-3 px-2 xl:px-3 text-right align-bottom leading-tight border-b border-slate-200">
                  Doanh số mở mới (40%)
                </th>
                <th scope="col" className="bg-slate-50 py-3 px-2 xl:px-3 text-right align-bottom leading-tight border-b border-slate-200">
                  Tổng điểm
                </th>
                <th scope="col" className="bg-slate-50 py-3 px-2 xl:px-3 text-center align-bottom leading-tight border-b border-slate-200">
                  Điều kiện xét giải
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredReps.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-600 text-sm">
                    Không tìm thấy nhân sự phù hợp điều kiện lọc.
                  </td>
                </tr>
              ) : (
                filteredReps.map((rep) => {
                  const isSelected = activeRepId === rep.id;
                  const rowBg = isSelected
                    ? 'bg-amber-50/90'
                    : rep.currentRank <= 4
                    ? 'bg-amber-50/25 hover:bg-slate-50'
                    : 'bg-white hover:bg-slate-50';

                  return (
                    <tr
                      key={rep.id}
                      onClick={() => setActiveRepId((prev) => (prev === rep.id ? null : rep.id))}
                      onKeyDown={(e) => {
                        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                          e.preventDefault();
                          setActiveRepId(rep.id);
                          onSelectRep(rep);
                        }
                      }}
                      tabIndex={0}
                      aria-selected={isSelected}
                      className={`group transition-colors cursor-pointer ${rowBg}`}
                    >
                      {/* Rank */}
                      <td className="py-3 px-1.5 xl:px-2.5 text-center border-b border-slate-100 align-middle">
                        <div className="flex flex-col items-center justify-center gap-0.5">
                          <span
                            className={`inline-flex items-center justify-center w-8 h-8 rounded-lg font-mono font-extrabold text-xs tabular-nums ${
                              rep.currentRank === 1
                                ? 'bg-amber-300 text-slate-950 border border-amber-400'
                                : rep.currentRank === 2
                                ? 'bg-slate-700 text-white border border-slate-800'
                                : rep.currentRank === 3 || rep.currentRank === 4
                                ? 'bg-orange-900 text-white border border-orange-950'
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            #{rep.currentRank}
                          </span>
                          {renderRankDelta(rep)}
                        </div>
                      </td>

                      {/* Sales Rep Name */}
                      <td className="py-3 px-2.5 xl:px-3 border-b border-slate-100 align-middle">
                        <div className="flex flex-col items-start min-w-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveRepId(rep.id);
                              onSelectRep(rep);
                            }}
                            className="font-bold text-sm xl:text-[15px] text-left text-slate-900 hover:text-amber-900 hover:underline underline-offset-4 transition-colors cursor-pointer break-words leading-snug"
                            title="Nhấn để xem bảng dữ liệu chi tiết"
                          >
                            {rep.name}
                          </button>
                          {rep.note && (
                            <span className="text-xs text-slate-600 italic mt-0.5 whitespace-normal break-words leading-snug">
                              {rep.note}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Region / Territory */}
                      <td className="py-3 px-2.5 xl:px-3 border-b border-slate-100 align-middle">
                        <div className="text-slate-900 font-semibold whitespace-normal break-words leading-snug">{getDisplayTerritory(rep.territory)}</div>
                        <div className="text-xs text-slate-600 whitespace-normal break-words leading-snug mt-0.5">{rep.region}</div>
                      </td>

                      {/* Open New */}
                      <td className="py-3 px-2 xl:px-3 text-center border-b border-slate-100 font-mono tabular-nums align-middle">
                        <div className="font-bold text-slate-900 leading-snug">
                          {rep.openNewCount}
                          <span className="text-slate-600 font-normal">/5</span>
                          <span className="ml-1 text-xs font-bold text-emerald-700">
                            ({(rep.openNewRatio * 100).toFixed(0)}%)
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5">
                          Điểm: <strong className="text-emerald-700">{rep.openNewScore.toFixed(3)}</strong>
                        </div>
                      </td>

                      {/* New Revenue */}
                      <td className="py-3 px-2 xl:px-3 text-right border-b border-slate-100 font-mono tabular-nums align-middle">
                        <div className="font-bold text-slate-900 leading-snug">
                          {formatCurrency(rep.newRevenue)}
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5 leading-snug">
                          {(rep.revenueRatio * 100).toFixed(0)}% ·{' '}
                          <strong className="text-amber-900">{rep.revenueScore.toFixed(3)}</strong>
                        </div>
                      </td>

                      {/* Total Score */}
                      <td className="py-3 px-2 xl:px-3 text-right border-b border-slate-100 font-mono tabular-nums align-middle">
                        <span
                          className={`inline-block text-[13px] xl:text-sm font-extrabold px-2 py-1 rounded-lg whitespace-nowrap ${
                            isSelected
                              ? 'bg-amber-800 text-white'
                              : 'bg-amber-50 text-amber-950 border border-amber-200'
                          }`}
                        >
                          {rep.totalScore.toFixed(3)}
                        </span>
                        <div className="text-xs text-slate-600 font-medium mt-0.5">
                          {(rep.totalScore * 100).toFixed(1)}%
                        </div>
                      </td>

                      {/* Qualification Status */}
                      <td className="py-3 px-2 xl:px-3 text-center border-b border-slate-100 align-middle">
                        {rep.isQualified ? (
                          <span className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-900 border border-emerald-200 leading-tight">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                            <span>Đủ ĐK xét giải</span>
                          </span>
                        ) : (
                          <div className="flex flex-col items-center gap-1">
                            <span className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-950 border border-amber-300 leading-tight">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-800 shrink-0" />
                              <span>Chưa đạt 2 ĐK</span>
                            </span>
                            <span className="text-xs text-slate-600 leading-snug whitespace-normal break-words">
                              {formatUnmetConditions(rep.unmetConditions, isPrivateMode).join(', ')}
                            </span>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer Summary */}
      <div className="px-4 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-600 flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>
          Hiển thị <strong className="text-slate-900">{filteredReps.length}</strong> /{' '}
          <strong className="text-slate-900">{reps.length}</strong> nhân sự tham gia thi đua Nebiolina
        </span>
        <div className="flex items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5 text-emerald-800 font-bold">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
            Đạt chuẩn: {reps.filter((r) => r.isQualified).length}
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-900 font-bold">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-800" />
            Chưa đạt: {reps.filter((r) => !r.isQualified).length}
          </span>
        </div>
      </div>
    </section>
  );
};
