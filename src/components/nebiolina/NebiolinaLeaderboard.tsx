import React, { useState, useMemo, useEffect } from 'react';
import { NebiolinaRep } from '../../types';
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
    { id: 'ALL', label: 'Toàn Bộ' },
    { id: 'Hồ Chí Minh 1', label: 'TP.HCM 1' },
    { id: 'Hồ Chí Minh 2', label: 'TP.HCM 2' },
    { id: 'Miền Trung', label: 'Miền Trung' },
    { id: 'Miền Tây', label: 'Miền Tây' },
    { id: 'Nam Miền Trung Tây Nguyên', label: 'Nam MT & Tây Nguyên', shortLabel: 'Nam MT & TN' },
  ];

  const qualifiedCount = useMemo(() => reps.filter((r) => r.isQualified).length, [reps]);

  const filteredReps = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return reps.filter((rep) => {
      // Search filter
      if (q) {
        const matchSearch =
          rep.name.toLowerCase().includes(q) ||
          rep.territory.toLowerCase().includes(q) ||
          rep.region.toLowerCase().includes(q);
        if (!matchSearch) return false;
      }

      // Region filter
      if (selectedRegion !== 'ALL' && rep.region !== selectedRegion) {
        return false;
      }

      // Status filter (matching Mở Mới campaign filter)
      if (selectedStatus === 'ACTIVE') {
        return rep.totalScore > 0 || rep.newRevenue > 0;
      }
      if (selectedStatus === 'ZERO') {
        return rep.totalScore === 0 && rep.newRevenue === 0;
      }
      if (selectedStatus === 'TOP5') {
        return rep.currentRank <= 5;
      }
      if (selectedStatus === 'TOP10') {
        return rep.currentRank <= 10;
      }
      if (selectedStatus === 'QUALIFIED') {
        if (!rep.isQualified) return false;
      }

      if (onlyMovers) {
        return Boolean(rep.hasBaseline && (rep.previousRank === null || (rep.rankDelta ?? 0) !== 0));
      }

      return true;
    });
  }, [reps, searchTerm, selectedRegion, selectedStatus, onlyMovers]);

  const renderRankDelta = (rep: NebiolinaRep) => {
    if (!rep.hasBaseline) return null;
    if (rep.previousRank === null) {
      return (
        <span
          className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200 mt-0.5"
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
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 mt-0.5 tabular-nums"
          title={`Tăng ${delta} bậc so với ${baselineLabel} (#${rep.previousRank} → #${rep.currentRank})`}
        >
          <TrendingUp className="w-2.5 h-2.5" />+{delta}
        </span>
      );
    }
    if (delta < 0) {
      return (
        <span
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-red-50 text-red-600 border border-red-200 mt-0.5 tabular-nums"
          title={`Giảm ${Math.abs(delta)} bậc so với ${baselineLabel} (#${rep.previousRank} → #${rep.currentRank})`}
        >
          <TrendingDown className="w-2.5 h-2.5" />{delta}
        </span>
      );
    }
    return (
      <span
        className="inline-flex items-center text-[10px] text-slate-400 mt-0.5"
        title={`Giữ nguyên hạng #${rep.currentRank} so với ${baselineLabel}`}
      >
        <Minus className="w-2.5 h-2.5" />
      </span>
    );
  };

  const formatCurrency = (val: number) => {
    if (isPrivateMode) return '****** đ';
    return `${val.toLocaleString('vi-VN')} đ`;
  };

  return (
    <div className="bg-white rounded-2xl border border-amber-200/80 shadow-xs overflow-hidden">
      {/* Header Bar */}
      <div className="p-4 sm:p-5 border-b border-amber-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-amber-50/40">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-600" />
            <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
              Bảng Xếp Hạng Thi Đua Mở Mới Nebiolina
            </h2>
          </div>
          <p className="text-xs text-slate-600 mt-0.5 font-medium flex items-center gap-1">
            <Info className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>Nhấn vào <strong>tên nhân viên</strong> để xem chi tiết đầy đủ • Mở mới ≥ 5 điểm & DS ≥ 20tr VNĐ</span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {onShareTop && (
            <button
              type="button"
              onClick={() => onShareTop(selectedRegion)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 transition-colors shadow-2xs active:scale-95 cursor-pointer"
              title="Chia sẻ ảnh các TDV được vinh danh hoặc bảng xếp hạng theo khu vực"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Chia sẻ các TDV được vinh danh</span>
            </button>
          )}

          <button
            onClick={onExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition-colors shadow-2xs cursor-pointer"
            title="Xuất kết quả Nebiolina ra file CSV"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span>Xuất CSV</span>
          </button>

          <button
            onClick={onOpenRules}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 transition-colors shadow-2xs cursor-pointer"
          >
            <Calculator className="w-3.5 h-3.5 text-amber-700" />
            <span>Thể Lệ Chương Trình</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar (synced with Mở Mới campaign filters) */}
      <div className="p-4 sm:p-5 border-b border-slate-200 bg-white space-y-3.5">
        {/* Search & Count */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo tên hoặc địa bàn..."
              className="w-full pl-10 pr-3.5 py-2 text-xs bg-slate-50 hover:bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 transition-all font-medium"
            />
          </div>
          <div className="flex items-center justify-between sm:justify-end gap-2">
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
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
                className="text-xs font-bold text-amber-700 hover:text-amber-900 hover:underline cursor-pointer"
              >
                Đặt lại bộ lọc
              </button>
            )}
          </div>
        </div>

        {onlyMovers && (
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs">
            <span className="font-bold text-amber-950">
              Đang lọc các nhân sự có biến động thứ hạng ({baselineLabel})
            </span>
            {onClearOnlyMovers && (
              <button
                type="button"
                onClick={onClearOnlyMovers}
                className="font-bold text-amber-800 hover:underline cursor-pointer"
              >
                Bỏ lọc
              </button>
            )}
          </div>
        )}

        {/* Filter Pills */}
        <div className="flex flex-col gap-2.5 pt-0.5">
          {/* Region Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 flex items-center gap-1 shrink-0 whitespace-nowrap">
              <Filter className="w-3.5 h-3.5 text-slate-400" /> Khu vực:
            </span>
            <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 w-full sm:w-auto">
              {regions.map((reg) => (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => setSelectedRegion(reg.id)}
                  className={`px-2 sm:px-2.5 py-1.5 sm:py-1 min-h-[34px] sm:min-h-0 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap flex items-center justify-center transition-all cursor-pointer ${
                    selectedRegion === reg.id
                      ? 'bg-amber-600 text-white shadow-xs'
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

          {/* Qualified quick toggle + Status Tabs */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSelectedStatus((prev) => (prev === 'QUALIFIED' ? 'ALL' : 'QUALIFIED'))
                }
                className={`px-2.5 py-1.5 sm:py-1 min-h-[34px] sm:min-h-0 text-[11px] sm:text-xs font-bold rounded-lg border flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                  selectedStatus === 'QUALIFIED'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                }`}
              >
                <CheckCircle2
                  className={`w-3.5 h-3.5 shrink-0 ${
                    selectedStatus === 'QUALIFIED' ? 'text-white' : 'text-emerald-600'
                  }`}
                />
                <span>Đủ ĐK xét giải ({qualifiedCount})</span>
              </button>
            </div>

            <div className="grid grid-cols-5 sm:inline-flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 w-full sm:w-auto lg:ml-auto">
              <button
                type="button"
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
                type="button"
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
                type="button"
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
                type="button"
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
                type="button"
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
      <div className="block md:hidden divide-y divide-amber-100/70">
        {filteredReps.length === 0 ? (
          <div className="p-6 text-center text-slate-400 text-xs">
            <p className="font-semibold">Không tìm thấy nhân sự phù hợp điều kiện lọc</p>
            <p className="mt-1">Vui lòng thử tìm kiếm với từ khóa khác hoặc xóa bộ lọc</p>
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
                className={`p-3 border-l-4 transition-all duration-150 ${
                  isSelected
                    ? 'bg-amber-100/75 border-l-amber-600 shadow-[inset_0_0_0_1px_rgba(245,158,11,0.45)]'
                    : rep.currentRank === 1
                    ? 'bg-amber-50/50 border-l-transparent hover:bg-amber-100/50 hover:border-l-amber-400 active:bg-amber-100/70'
                    : rep.currentRank === 2
                    ? 'bg-stone-50/70 border-l-transparent hover:bg-amber-50/80 hover:border-l-amber-400 active:bg-amber-100/70'
                    : rep.currentRank === 3 || rep.currentRank === 4
                    ? 'bg-amber-50/30 border-l-transparent hover:bg-amber-100/50 hover:border-l-amber-400 active:bg-amber-100/70'
                    : 'bg-white border-l-transparent hover:bg-amber-50/75 hover:border-l-amber-400 active:bg-amber-100/70'
                }`}
              >
                {/* Top Row: Rank Badge, Name & Total Score */}
                <div
                  onClick={handlePickMobileRep}
                  className="flex items-start justify-between gap-2 cursor-pointer select-none"
                >
                  <div className="flex items-start gap-2.5 flex-1 min-w-0">
                    <div className="shrink-0 flex flex-col items-center">
                      <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full font-black text-xs ${
                        rep.currentRank === 1 
                          ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-300' 
                          : rep.currentRank === 2 
                          ? 'bg-stone-200 text-stone-900 ring-2 ring-stone-300' 
                          : rep.currentRank === 3 || rep.currentRank === 4
                          ? 'bg-amber-700/20 text-amber-900 ring-1 ring-amber-600/30' 
                          : 'bg-slate-100 text-slate-700 font-semibold'
                      }`}>
                        {rep.currentRank}
                      </span>
                      {renderRankDelta(rep)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`font-extrabold text-sm transition-colors truncate ${
                            isSelected ? 'text-amber-800' : 'text-slate-900 hover:text-amber-700'
                          }`}
                        >
                          {rep.name}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate font-medium">
                        <span className="text-slate-800 font-semibold">{rep.territory}</span>
                        <span className="text-slate-400 mx-1">•</span>
                        <span className="text-slate-500">{rep.region}</span>
                      </div>
                    </div>
                  </div>

                  {/* Total Score Badge */}
                  <div className="shrink-0 text-right">
                    <div
                      className={`inline-block px-2 py-0.5 rounded-lg border font-mono font-black text-xs transition-all ${
                        isSelected
                          ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                          : 'bg-amber-50 text-amber-950 border-amber-300/80'
                      }`}
                    >
                      {rep.totalScore.toFixed(3)}
                    </div>
                    <div className="text-[10px] text-slate-500 font-semibold mt-0.5">
                      {(rep.totalScore * 100).toFixed(0)}% điểm
                    </div>
                  </div>
                </div>

                {/* Mobile Quick Stats Strip: 2 columns (Điểm Mở Mới & Doanh Số) */}
                <div
                  onClick={handlePickMobileRep}
                  className="mt-2.5 grid grid-cols-2 gap-2 bg-amber-50/40 p-2.5 rounded-xl border border-amber-200/60 cursor-pointer text-xs"
                >
                  {/* Điểm bán mới (60%) */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                      <Store className="w-3 h-3 text-emerald-600 shrink-0" />
                      <span>Mở Mới (60%)</span>
                    </div>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="text-sm font-black text-slate-900">{rep.openNewCount}</span>
                      <span className="text-[10px] text-slate-400">/ 5 điểm</span>
                      <span className="text-[10px] font-bold text-emerald-700 ml-auto">
                        {(rep.openNewRatio * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                      Điểm: <strong className="text-emerald-700 font-bold">{rep.openNewScore.toFixed(3)}</strong>
                    </div>
                  </div>

                  {/* Doanh số mở mới (40%) */}
                  <div className="min-w-0 text-right">
                    <div className="flex items-center justify-end gap-1 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                      <DollarSign className="w-3 h-3 text-amber-600 shrink-0" />
                      <span>Doanh Số (40%)</span>
                    </div>
                    <div className="mt-1 font-black text-slate-900 text-xs sm:text-sm truncate">
                      {formatCurrency(rep.newRevenue)}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                      {(rep.revenueRatio * 100).toFixed(0)}% • <strong className="text-amber-800 font-bold">{rep.revenueScore.toFixed(3)}</strong>
                    </div>
                  </div>
                </div>

                {/* Bottom Row: Status Badge & Open Detail Button */}
                <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                  {rep.isQualified ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Đủ ĐK xét giải</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-900 border border-amber-300 truncate max-w-[200px]" title={rep.unmetConditions.join(', ')}>
                      <AlertTriangle className="w-3 h-3 text-amber-700 shrink-0" />
                      <span className="truncate">Chưa đạt ({rep.unmetConditions.join('; ')})</span>
                    </span>
                  )}

                  <div className="flex items-center gap-2 shrink-0">
                    {onShareRep && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onShareRep(rep);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-900 text-[10px] font-bold cursor-pointer"
                        title="Chia sẻ thẻ thành tích"
                      >
                        <Share2 className="w-3 h-3" />
                        <span>Chia sẻ</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handlePickMobileRep}
                      className="text-[11px] font-bold text-amber-800 hover:text-amber-950 hover:underline cursor-pointer flex items-center gap-1 shrink-0"
                    >
                      <span>Xem chi tiết</span>
                      <span>↗</span>
                    </button>
                  </div>
                </div>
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
          <table className="w-full text-left border-separate border-spacing-0 text-xs">
            <thead>
              <tr className="bg-[#fffbeb] text-slate-700 font-bold uppercase tracking-wider text-[11px]">
                <th className="bg-[#fffbeb] py-3 px-4 text-center w-[64px] border-b border-amber-200/70">
                  Hạng
                </th>
                <th className="bg-[#fffbeb] py-3 px-4 border-b border-amber-200/70 min-w-[200px]">
                  Nhân Viên
                </th>
                <th className="py-3 px-3 sm:px-4 border-b border-amber-200/70 whitespace-nowrap">
                  Khu Vực / Địa Bàn
                </th>
                <th className="py-3 px-3 sm:px-4 text-center border-b border-amber-200/70 whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <Store className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Điểm Bán Mới</span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-normal normal-case">
                    (Mục tiêu ≥ 5 điểm • 60%)
                  </span>
                </th>
                <th className="py-3 px-3 sm:px-4 text-right border-b border-amber-200/70 whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-amber-600" />
                    <span>Doanh Số Mở Mới</span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-normal normal-case">
                    (Mục tiêu ≥ 20tr • 40%)
                  </span>
                </th>
                <th className="py-3 px-3 sm:px-4 text-center border-b border-amber-200/70 whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <Calculator className="w-3.5 h-3.5 text-amber-700" />
                    <span>Tổng Điểm</span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-normal normal-case">
                    (Điểm mở + Điểm DS)
                  </span>
                </th>
                <th className="py-3 px-3 sm:px-4 text-center border-b border-amber-200/70 whitespace-nowrap">
                  Điều Kiện Xét Giải
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredReps.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <p className="text-sm font-semibold">Không tìm thấy nhân sự phù hợp điều kiện lọc</p>
                    <p className="text-xs mt-1">Vui lòng thử tìm kiếm với từ khóa khác hoặc xóa bộ lọc</p>
                  </td>
                </tr>
              ) : (
                filteredReps.map((rep) => {
                  const isSelected = activeRepId === rep.id;
                  const stickyBg = isSelected
                    ? 'bg-amber-100 group-hover:bg-amber-100'
                    : rep.currentRank === 1
                    ? 'bg-[#fffbeb] group-hover:bg-amber-100'
                    : rep.currentRank === 2
                    ? 'bg-[#fafaf9] group-hover:bg-amber-50'
                    : rep.currentRank === 3 || rep.currentRank === 4
                    ? 'bg-[#fffdf5] group-hover:bg-amber-100'
                    : 'bg-white group-hover:bg-amber-50';

                  return (
                    <tr 
                      key={rep.id}
                      onClick={() => setActiveRepId((prev) => (prev === rep.id ? null : rep.id))}
                      aria-selected={isSelected}
                      className={`group transition-colors duration-150 cursor-pointer ${stickyBg}`}
                    >
                      {/* Rank */}
                      <td
                        className={`py-3 px-4 text-center whitespace-nowrap border-b border-slate-100 transition-colors ${
                          isSelected ? 'shadow-[inset_4px_0_0_0_#d97706]' : ''
                        }`}
                      >
                        <div className="flex flex-col items-center justify-center">
                          <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full font-black text-xs ${
                            rep.currentRank === 1 
                              ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-300' 
                              : rep.currentRank === 2 
                              ? 'bg-stone-200 text-stone-900 ring-2 ring-stone-300' 
                              : rep.currentRank === 3 || rep.currentRank === 4
                              ? 'bg-amber-700/20 text-amber-900 ring-1 ring-amber-600/30' 
                              : 'bg-slate-100 text-slate-700 font-semibold'
                          }`}>
                            {rep.currentRank}
                          </span>
                          {renderRankDelta(rep)}
                        </div>
                      </td>

                      {/* Sales Rep Name */}
                      <td
                        className="py-3 px-4 border-b border-slate-100 transition-colors"
                      >
                        <div className="flex flex-col items-start min-w-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveRepId(rep.id);
                              onSelectRep(rep);
                            }}
                            className={`inline-flex items-center gap-1.5 text-left font-black text-xs md:text-sm transition-colors cursor-pointer ${
                              isSelected
                                ? 'text-amber-800'
                                : 'text-slate-900 group-hover:text-amber-800'
                            }`}
                            title="Nhấn để xem bảng dữ liệu chi tiết"
                          >
                            <span
                              className={`underline-offset-2 leading-snug ${
                                isSelected ? 'underline decoration-amber-600' : 'group-hover:underline'
                              }`}
                            >
                              {rep.name}
                            </span>
                            <span
                              className={`hidden md:inline-block text-[10px] font-bold px-1.5 py-0.5 rounded-md transition-opacity shrink-0 ${
                                isSelected
                                  ? 'bg-amber-600 text-white opacity-100 shadow-2xs'
                                  : 'text-amber-700 bg-amber-100 opacity-0 group-hover:opacity-100'
                              }`}
                            >
                              Chi tiết ↗
                            </span>
                          </button>
                          <span className="md:hidden text-[10px] text-slate-500 font-semibold mt-0.5 truncate max-w-full">
                            {rep.territory}
                          </span>
                          {rep.note && (
                            <span className="hidden md:inline text-[10px] text-slate-400 italic mt-0.5 line-clamp-1">
                              {rep.note}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Region / Territory */}
                      <td className="py-3 px-3 sm:px-4 whitespace-nowrap border-b border-slate-100">
                        <div className="text-slate-900 font-semibold">{rep.territory}</div>
                        <div className="text-[11px] text-slate-500">{rep.region}</div>
                      </td>

                    {/* Điểm Bán Mở Mới */}
                    <td className="py-3 px-3 sm:px-4 text-center whitespace-nowrap border-b border-slate-100">
                      <div className="inline-flex flex-col items-center">
                        <div className="flex items-baseline gap-1">
                          <span className="text-sm font-black text-slate-900">
                            {rep.openNewCount}
                          </span>
                          <span className="text-slate-400 text-[11px]">/ 5</span>
                          <span className="text-[11px] font-bold text-emerald-700">
                            ({(rep.openNewRatio * 100).toFixed(0)}%)
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                          Điểm 60%: <strong className="text-emerald-700 font-bold">{rep.openNewScore.toFixed(3)}</strong>
                        </div>
                        {rep.totalCustomers !== undefined && rep.totalCustomers > 0 && (
                          <div className="text-[10px] text-slate-400 font-medium mt-0.5">
                            Tổng KH: <span className="text-slate-600 font-bold">{rep.totalCustomers}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Doanh Số Mở Mới */}
                    <td className="py-3 px-3 sm:px-4 text-right whitespace-nowrap border-b border-slate-100">
                      <div className="flex flex-col items-end">
                        <span className="font-black text-slate-900 text-xs sm:text-sm">
                          {formatCurrency(rep.newRevenue)}
                        </span>
                        <div className="flex items-center gap-1 text-[10px] text-slate-500">
                          <span>{(rep.revenueRatio * 100).toFixed(0)}% chỉ tiêu</span>
                          <span>•</span>
                          <span className="font-mono text-amber-700 font-bold">
                            Điểm 40%: {rep.revenueScore.toFixed(3)}
                          </span>
                        </div>
                        {rep.totalSales !== undefined && rep.totalSales > 0 && (
                          <div className="text-[10px] text-slate-400 font-medium mt-0.5">
                            Tổng DS: <span className="text-slate-600 font-bold">{formatCurrency(rep.totalSales)}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Tổng Điểm Thi Đua */}
                    <td className="py-3 px-3 sm:px-4 text-center whitespace-nowrap border-b border-slate-100">
                      <div className="inline-flex flex-col items-center">
                        <span
                          className={`text-base font-black px-2 py-0.5 rounded-lg transition-all ${
                            isSelected
                              ? 'bg-amber-600 text-white shadow-xs'
                              : 'text-amber-900 group-hover:bg-amber-100/80'
                          }`}
                        >
                          {rep.totalScore.toFixed(3)}
                        </span>
                        <span className="text-[10px] text-slate-500 font-semibold mt-0.5">
                          {(rep.totalScore * 100).toFixed(1)}% hoàn thành
                        </span>
                      </div>
                    </td>

                    {/* Trạng Thái Xét Giải */}
                    <td className="py-3 px-3 sm:px-4 text-center whitespace-nowrap border-b border-slate-100">
                      {rep.isQualified ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Đủ điều kiện xét giải</span>
                        </span>
                      ) : (
                        <div className="flex flex-col items-center gap-0.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                            <AlertTriangle className="w-3 h-3 text-amber-600" />
                            <span>Chưa đạt đủ 2 ĐK</span>
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {rep.unmetConditions.join(', ')}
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

      {/* Footer Info */}
      <div className="p-3 bg-amber-50/30 border-t border-amber-200/70 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>
          Hiển thị <strong>{filteredReps.length}</strong> / <strong>{reps.length}</strong> nhân sự tham gia thi đua Nebiolina
        </span>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="flex items-center gap-1 text-emerald-700 font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" />
            Đạt chuẩn: {reps.filter((r) => r.isQualified).length}
          </span>
          <span className="flex items-center gap-1 text-amber-700 font-bold">
            <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
            Chưa đạt: {reps.filter((r) => !r.isQualified).length}
          </span>
        </div>
      </div>
    </div>
  );
};
