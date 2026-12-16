import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  TrendingUp,
  TrendingDown,
  Lock,
  LogOut,
  BookmarkCheck,
  History,
  Filter,
} from 'lucide-react';
import { CampaignType, NebiolinaRep, SalesRep } from '../types';
import {
  HistoricalSnapshotItem,
  formatVietnamDateDisplay,
} from '../utils/rankingHistoryHelpers';

interface RankingHistoryPanelProps {
  isOpen: boolean;
  onClose: () => void;
  activeCampaign: CampaignType;
  onSwitchCampaign: (campaign: CampaignType) => void;
  // Nebiolina
  nebiolinaReps: NebiolinaRep[];
  nebBaselineLabel: string;
  nebBaselinePeriod: string;
  nebSnapshots: HistoricalSnapshotItem[];
  selectedNebSnapshotId: string;
  onSelectNebSnapshot: (id: string) => void;
  onlyMoversNeb: boolean;
  onToggleOnlyMoversNeb: () => void;
  // D2
  salesRepsD2: SalesRep[];
  d2BaselineLabel: string;
  d2BaselinePeriod: string;
  d2Snapshots: HistoricalSnapshotItem[];
  selectedD2SnapshotId: string;
  onSelectD2Snapshot: (id: string) => void;
  onlyMoversD2: boolean;
  onToggleOnlyMoversD2: () => void;
  // Admin auth & lock
  isAdmin: boolean;
  isLockingBaseline: boolean;
  onAdminSignIn: () => void;
  onAdminSignOut: () => void;
  onLockBaseline: (campaignId: 'nebiolina' | 'general_d2') => void;
}

function computeStats(reps: Array<{ hasBaseline?: boolean; previousRank?: number | null; rankDelta?: number | null }>) {
  let hasBaseline = false;
  let climbed = 0;
  let dropped = 0;
  let newEntries = 0;
  for (const r of reps) {
    if (r.hasBaseline) {
      hasBaseline = true;
      if (r.previousRank === null) newEntries++;
      else if ((r.rankDelta ?? 0) > 0) climbed++;
      else if ((r.rankDelta ?? 0) < 0) dropped++;
    }
  }
  return { hasBaseline, climbed, dropped, newEntries, totalMovers: climbed + dropped + newEntries };
}

export const RankingHistoryPanel: React.FC<RankingHistoryPanelProps> = ({
  isOpen,
  onClose,
  activeCampaign,
  onSwitchCampaign,
  nebiolinaReps,
  nebBaselineLabel,
  nebBaselinePeriod,
  nebSnapshots,
  selectedNebSnapshotId,
  onSelectNebSnapshot,
  onlyMoversNeb,
  onToggleOnlyMoversNeb,
  salesRepsD2,
  d2BaselineLabel,
  d2BaselinePeriod,
  d2Snapshots,
  selectedD2SnapshotId,
  onSelectD2Snapshot,
  onlyMoversD2,
  onToggleOnlyMoversD2,
  isAdmin,
  isLockingBaseline,
  onAdminSignIn,
  onAdminSignOut,
  onLockBaseline,
}) => {
  const [tab, setTab] = useState<'nebiolina' | 'general_d2'>(
    activeCampaign === 'nebiolina' ? 'nebiolina' : 'general_d2'
  );

  useEffect(() => {
    if (isOpen) {
      setTab(activeCampaign === 'nebiolina' ? 'nebiolina' : 'general_d2');
    }
  }, [isOpen, activeCampaign]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const nebStats = useMemo(() => computeStats(nebiolinaReps), [nebiolinaReps]);
  const d2Stats = useMemo(() => computeStats(salesRepsD2), [salesRepsD2]);

  if (!isOpen) return null;

  const isNebTab = tab === 'nebiolina';
  const baselineLabel = isNebTab ? nebBaselineLabel : d2BaselineLabel;
  const baselinePeriod = isNebTab ? nebBaselinePeriod : d2BaselinePeriod;
  const snapshots = isNebTab ? nebSnapshots : d2Snapshots;
  const selectedSnapshotId = isNebTab ? selectedNebSnapshotId : selectedD2SnapshotId;
  const onSelectSnapshot = isNebTab ? onSelectNebSnapshot : onSelectD2Snapshot;
  const stats = isNebTab ? nebStats : d2Stats;
  const onlyMovers = isNebTab ? onlyMoversNeb : onlyMoversD2;

  const handleApplyMoversFilter = () => {
    if (isNebTab) {
      if (activeCampaign !== 'nebiolina') onSwitchCampaign('nebiolina');
      onToggleOnlyMoversNeb();
    } else {
      if (activeCampaign !== 'general_d2') onSwitchCampaign('general_d2');
      onToggleOnlyMoversD2();
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Theo dõi biến động bảng xếp hạng"
    >
      <div
        className="bg-white rounded-t-2xl sm:rounded-2xl max-w-lg w-full border-t sm:border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[88dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden flex justify-center pt-1.5 pb-0.5 bg-white shrink-0">
          <div className="w-9 h-1 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="px-3.5 py-2.5 sm:px-5 sm:py-4 border-b border-slate-200 flex items-start sm:items-center justify-between gap-2.5 sm:gap-3 shrink-0 bg-white">
          <div className="flex items-start sm:items-center gap-2 sm:gap-2.5 flex-1 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
              <History className="w-4 h-4 text-emerald-700" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-black text-slate-900 leading-snug flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>Theo dõi biến động</span>
                {baselineLabel && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-normal">
                    {baselineLabel}
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-600 leading-snug mt-0.5 break-words">
                {baselinePeriod || 'Chưa có mốc chốt'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer shrink-0"
            aria-label="Đóng"
          >
            <X className="w-5 h-5 sm:w-4 sm:h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto bg-slate-50/70">
          {/* Campaign Tabs */}
          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setTab('nebiolina')}
              className={`min-h-[44px] sm:min-h-[38px] py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                isNebTab
                  ? 'bg-white text-amber-900 shadow-2xs border border-amber-200/80'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              Nebiolina
            </button>
            <button
              type="button"
              onClick={() => setTab('general_d2')}
              className={`min-h-[44px] sm:min-h-[38px] py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                !isNebTab
                  ? 'bg-white text-red-700 shadow-2xs border border-red-200/80'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              Mở Mới Đợt 2
            </button>
          </div>

          {/* Movement summary */}
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-800">Tổng quan biến động</span>
              <span className="text-xs font-semibold text-slate-600">{baselineLabel}</span>
            </div>

            {stats.hasBaseline && stats.totalMovers > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {stats.climbed > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      <TrendingUp className="w-3.5 h-3.5" /> {stats.climbed} tăng hạng
                    </span>
                  )}
                  {stats.dropped > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-red-50 text-red-700 border border-red-200">
                      <TrendingDown className="w-3.5 h-3.5" /> {stats.dropped} giảm hạng
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleApplyMoversFilter}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    onlyMovers
                      ? 'bg-red-700 text-white border-red-700'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                  }`}
                >
                  <Filter className="w-3.5 h-3.5" />
                  <span>{onlyMovers ? 'Bỏ lọc biến động' : `Lọc biến động (${stats.totalMovers})`}</span>
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-600">
                Chưa có thay đổi thứ hạng so với mốc <strong>{baselineLabel}</strong>.
              </p>
            )}
          </div>

          {/* Historical Snapshot Selector */}
          {snapshots.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2">
              <label
                htmlFor="history-snapshot-select"
                className="block text-xs font-bold text-slate-700"
              >
                Chọn mốc lịch sử để so sánh
              </label>
              <select
                id="history-snapshot-select"
                value={selectedSnapshotId}
                onChange={(e) => onSelectSnapshot(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-600 cursor-pointer"
              >
                <option value="auto">Mốc tự động gần nhất ({baselineLabel})</option>
                {snapshots.map((snap) => (
                  <option key={snap.id} value={snap.id}>
                    Ngày {formatVietnamDateDisplay(snap.snapshotDate)} — {snap.periodLabel}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Admin Controls */}
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800">Quản trị mốc lịch sử (Firebase)</span>
              {isAdmin && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-700" />
                  Đang bật tự động lưu
                </span>
              )}
            </div>

            {isAdmin ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onLockBaseline(tab)}
                  disabled={isLockingBaseline}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-xl text-xs font-extrabold bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white transition-colors cursor-pointer"
                >
                  <BookmarkCheck className="w-4 h-4 shrink-0" />
                  <span>
                    {isLockingBaseline
                      ? 'Đang chốt mốc...'
                      : `Chốt mốc ${isNebTab ? 'Nebiolina' : 'Đợt 2'} ngay`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onAdminSignOut}
                  className="inline-flex items-center justify-center gap-1 min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                  title="Đăng xuất quyền quản trị"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onAdminSignIn}
                className="w-full inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition-colors cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>Đăng nhập quản trị mốc (Google)</span>
              </button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-5 sm:py-3.5 bg-white border-t border-slate-200 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] sm:min-h-[38px] px-5 py-2 rounded-xl text-xs font-extrabold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
