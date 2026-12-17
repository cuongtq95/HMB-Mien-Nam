import React, { useState } from 'react';
import {
  Target,
  Calculator,
  FileText,
  ShieldAlert,
  Calendar,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
} from 'lucide-react';
import {
  CAMPAIGN_CONFIG,
  parseSheetDataCutoff,
  resolveCampaignLifecycle,
  UNKNOWN_CUTOFF_LABEL,
} from '../../config/campaigns';

interface NebiolinaRulesBannerProps {
  onOpenRulesModal: () => void;
  qualifiedCount: number;
  totalParticipants: number;
  period?: string;
  l1DateRange?: string;
}

export const NebiolinaRulesBanner: React.FC<NebiolinaRulesBannerProps> = ({
  onOpenRulesModal,
  qualifiedCount,
  totalParticipants,
  period,
  l1DateRange = '',
}) => {
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);
  const qualifiedPct =
    totalParticipants > 0 ? Math.round((qualifiedCount / totalParticipants) * 100) : 0;
  const cfg = CAMPAIGN_CONFIG.nebiolina;
  const lifecycle = resolveCampaignLifecycle('nebiolina');
  const sheetCutoff = parseSheetDataCutoff(l1DateRange);

  return (
    <section
      className="bg-white rounded-xl sm:rounded-2xl text-slate-900 border border-slate-200 px-3 py-1 sm:p-6"
      aria-labelledby="nebiolina-banner-title"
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
            <FileText className="w-4 h-4 text-amber-800 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 leading-[1.3]">
              <span className="text-sm font-bold text-slate-900 whitespace-normal break-words">
                Thể lệ Nebiolina
              </span>
              <span className="text-xs font-semibold text-emerald-800 tabular-nums whitespace-normal break-words">
                · Đạt chuẩn {qualifiedCount}/{totalParticipants} ({qualifiedPct}%)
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
        id="nebiolina-banner-title"
        className="sr-only"
      >
        Chương Trình Thi Đua Mở Mới Nhóm Hàng Nebiolina
      </h2>

      <div
        className={`flex-col lg:flex-row lg:items-stretch justify-between gap-6 ${
          isMobileExpanded ? 'flex pt-3 pb-3 mt-1.5 border-t border-slate-200 sm:pt-0 sm:pb-0 sm:mt-0 sm:border-t-0' : 'hidden sm:flex'
        }`}
      >
        {/* Left: Program Title & Conditions (Zero nested cards) */}
        <div className="space-y-4 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-950 border border-amber-300 tabular-nums">
              <Calendar className="w-3.5 h-3.5 text-amber-800 shrink-0" aria-hidden="true" />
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

            {period && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                <span>{period}</span>
              </span>
            )}

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>{lifecycle.statusLongLabel}</span>
            </span>
          </div>

          <div>
            <p
              aria-hidden="true"
              className="hidden sm:block text-[28px] lg:text-[32px] font-extrabold tracking-tight text-slate-900 leading-tight text-balance"
            >
              Chương Trình Thi Đua Mở Mới Nhóm Hàng Nebiolina
            </p>
            <p className="text-sm text-slate-600 mt-1.5 font-medium leading-relaxed text-pretty">
              Dành riêng cho nhóm khách hàng mở mới chưa từng phát sinh doanh số Nebiolina trong 9 tháng đầu năm 2026.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="bg-slate-50 rounded-xl p-3.5 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700 shrink-0">
                <Target className="w-4 h-4" />
              </div>
              <div className="text-xs leading-relaxed">
                <div className="font-bold text-slate-900 text-sm">
                  Điều kiện 1: <span className="text-emerald-700">≥ 5 điểm bán</span>
                </div>
                <div className="text-slate-600 mt-0.5">
                  Chưa phát sinh doanh số Nebiolina trong 9 tháng đầu năm 2026.
                </div>
              </div>
            </div>

            <div className="bg-slate-50 rounded-xl p-3.5 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-amber-50 text-amber-800 shrink-0">
                <Target className="w-4 h-4" />
              </div>
              <div className="text-xs leading-relaxed">
                <div className="font-bold text-slate-900 text-sm">
                  Điều kiện 2: <span className="text-amber-900">≥ 20.000.000 đ</span>
                </div>
                <div className="text-slate-600 mt-0.5">
                  Chỉ tính nhóm khách hàng mở mới nhãn hàng Nebiolina.
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs pt-1">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-900">
              <ShieldAlert className="w-4 h-4 text-amber-800 shrink-0" />
              <span>Cần đạt <strong>ĐỒNG THỜI</strong> cả 2 điều kiện</span>
            </span>

            <span className="inline-flex items-center gap-1.5 font-mono font-medium text-slate-800">
              <Calculator className="w-4 h-4 text-amber-800 shrink-0" />
              <span>Tổng điểm = (Mở mới/5)×60% + (DS/20tr)×40%</span>
            </span>
          </div>
        </div>

        {/* Right: Divider-separated Progress Column */}
        <div className="flex flex-col justify-between gap-4 shrink-0 lg:w-[290px] pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-slate-200 lg:pl-6">
          <div className="space-y-3">
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-amber-800 shrink-0" />
              <span>Tiến Độ Đạt Chuẩn</span>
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
                className="h-full bg-amber-600 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, qualifiedPct)}%` }}
              />
            </div>

            <p className="text-xs text-slate-600 leading-relaxed text-pretty">
              Đạt đồng thời <strong className="text-slate-900">≥&nbsp;5&nbsp;điểm mở mới</strong> và{' '}
              <strong className="text-slate-900">doanh số ≥&nbsp;20&nbsp;triệu&nbsp;đồng</strong>.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenRulesModal}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm text-white bg-amber-800 hover:bg-amber-900 transition-colors active:scale-95 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-white shrink-0" />
            <span>Xem Thể Lệ &amp; Quy Định</span>
          </button>
        </div>
      </div>
    </section>
  );
};
