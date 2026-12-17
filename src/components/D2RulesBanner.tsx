import React, { useState } from 'react';
import {
  Target,
  Calculator,
  FileText,
  ShieldCheck,
  Calendar,
  ChevronDown,
  ChevronUp,
  Building2,
  CheckCircle2,
  Activity,
} from 'lucide-react';
import {
  CAMPAIGN_CONFIG,
  parseSheetDataCutoff,
  resolveCampaignLifecycle,
  UNKNOWN_CUTOFF_LABEL,
} from '../config/campaigns';

interface D2RulesBannerProps {
  onOpenRulesModal: () => void;
  qualifiedCount: number;
  totalParticipants: number;
  updatePeriod?: string;
}

export const D2RulesBanner: React.FC<D2RulesBannerProps> = ({
  onOpenRulesModal,
  qualifiedCount,
  totalParticipants,
  updatePeriod = '',
}) => {
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);
  const qualifiedPct =
    totalParticipants > 0 ? Math.round((qualifiedCount / totalParticipants) * 100) : 0;
  const cfg = CAMPAIGN_CONFIG.general_d2;
  const lifecycle = resolveCampaignLifecycle('general_d2');
  const sheetCutoff = parseSheetDataCutoff(updatePeriod);

  return (
    <section
      className="bg-white rounded-xl sm:rounded-2xl text-slate-900 border border-slate-200 px-3 py-1 sm:p-6"
      aria-labelledby="d2-banner-title"
    >
      {/* Mobile-only compact accordion toggle (~52px collapsed) */}
      <div className="sm:hidden">
        <button
          type="button"
          onClick={() => setIsMobileExpanded((prev) => !prev)}
          className="w-full min-h-[44px] py-1 flex items-center justify-between text-left gap-2 cursor-pointer select-none"
          aria-expanded={isMobileExpanded}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <FileText className="w-4 h-4 text-red-700 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 leading-[1.3]">
              <span className="text-sm font-bold text-slate-900 whitespace-normal break-words">
                Thể lệ Đợt 2
              </span>
              <span className="text-xs font-semibold text-emerald-800 tabular-nums whitespace-normal break-words">
                · Đạt {qualifiedCount}/{totalParticipants} ({qualifiedPct}%)
              </span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 shrink-0">
            <span>{isMobileExpanded ? 'Thu gọn' : 'Chi tiết'}</span>
            {isMobileExpanded ? (
              <ChevronUp className="w-4 h-4 text-slate-600" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-600" aria-hidden="true" />
            )}
          </span>
        </button>
      </div>

      {/* Accessible heading kept in DOM across all viewports so aria-labelledby always resolves cleanly */}
      <h2
        id="d2-banner-title"
        className="sr-only"
      >
        Thi Đua &ldquo;Top Mở Mới Miền Nam&rdquo; – Đợt 2
      </h2>

      <div
        className={`flex-col lg:flex-row lg:items-stretch justify-between gap-6 ${
          isMobileExpanded ? 'flex pt-3 pb-3 mt-1.5 border-t border-slate-200 sm:pt-0 sm:pb-0 sm:mt-0 sm:border-t-0' : 'hidden sm:flex'
        }`}
      >
        {/* Left: Official Title, Scope, Conditions & Formula (Flat layout — zero nested cards) */}
        <div className="space-y-4 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-red-50 text-red-800 border border-red-200 tabular-nums">
              <Calendar className="w-3.5 h-3.5 text-red-700 shrink-0" aria-hidden="true" />
              <span>Thời gian CT: {cfg.officialFullRange}</span>
            </span>

            {sheetCutoff.isValid && sheetCutoff.compactRange && sheetCutoff.endDate !== cfg.officialEndDate && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 tabular-nums">
                <span>Số liệu: {sheetCutoff.compactRange}</span>
              </span>
            )}
            {!sheetCutoff.isValid && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                <span>{UNKNOWN_CUTOFF_LABEL}</span>
              </span>
            )}

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
              {lifecycle.isActive ? (
                <Activity className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
              )}
              <span>{lifecycle.statusLabel}</span>
            </span>
          </div>

          <div>
            <p
              aria-hidden="true"
              className="hidden sm:block text-[28px] lg:text-[32px] font-extrabold tracking-tight text-slate-900 leading-tight text-balance"
            >
              Thi Đua &ldquo;Top Mở Mới Miền Nam&rdquo; – Đợt 2
            </p>
            <p className="text-sm text-slate-600 mt-1.5 font-medium leading-relaxed text-pretty">
              Áp dụng toàn thể Trình dược viên (TDV) / NVKD khu vực Miền Nam · Công ty TNHH HMB Miền Nam.
            </p>
          </div>

          {/* 2 Mandatory Eligibility Conditions — clean flat strips, no nested card borders/shadows */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="bg-slate-50 rounded-xl p-3.5 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-red-50 text-red-700 shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div className="text-xs leading-relaxed">
                <div className="font-bold text-slate-900 text-sm">
                  Điều kiện Khu vực:{' '}
                  <span className="text-red-700">≥ 85% DS Quý 4</span>
                </div>
                <div className="text-slate-600 mt-0.5">
                  Doanh số Quý 4/2026 của khu vực TDV trực thuộc đạt tối thiểu 85% chỉ tiêu.
                </div>
              </div>
            </div>

            <div className="bg-slate-50 rounded-xl p-3.5 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700 shrink-0">
                <Target className="w-4 h-4" />
              </div>
              <div className="text-xs leading-relaxed">
                <div className="font-bold text-slate-900 text-sm">
                  Điều kiện Cá nhân:{' '}
                  <span className="text-emerald-700">≥ 100% CT Mở mới</span>
                </div>
                <div className="text-slate-600 mt-0.5">
                  TDV hoàn thành từ 100% chỉ tiêu mở mới được giao trở lên.
                </div>
              </div>
            </div>
          </div>

          {/* Official Formula & Qualification Notice */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-700 pt-1">
            <span className="inline-flex items-center gap-1.5 font-mono font-medium text-slate-800">
              <Calculator className="w-4 h-4 text-red-700 shrink-0" />
              <span>
                Điểm = Doanh số (40%) + Độ phủ (50%) + SKU (10%, trần 120%)
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                Tái phủ: NT/PK ngưng ≥ 3T · ĐL/M&amp;B ngưng ≥ 6T
              </span>
            </span>
          </div>
        </div>

        {/* Right: Divider-separated Progress Column (Zero nested cards) */}
        <div className="flex flex-col justify-between gap-4 shrink-0 lg:w-[290px] pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-slate-200 lg:pl-6">
          <div className="space-y-3">
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>Tiến Độ Đạt Chỉ Tiêu</span>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <span className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums leading-none">
                {qualifiedCount}
                <span className="text-base font-semibold text-slate-600"> / {totalParticipants}</span>
              </span>
              <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg tabular-nums">
                {qualifiedPct}% nhân sự
              </span>
            </div>

            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-700 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, qualifiedPct)}%` }}
              />
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Số nhân sự đã hoàn thành từ <strong className="text-slate-900">100% chỉ tiêu mở mới</strong> trở lên.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenRulesModal}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm text-white bg-red-700 hover:bg-red-800 transition-colors active:scale-95 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-white shrink-0" />
            <span>Xem Thông Báo &amp; Thể Lệ</span>
          </button>
        </div>
      </div>
    </section>
  );
};
