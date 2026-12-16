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
  l1DateRange = 'Từ ngày: 01-10-2026 đến ngày 26-10-2026',
}) => {
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);
  const qualifiedPct =
    totalParticipants > 0 ? Math.round((qualifiedCount / totalParticipants) * 100) : 0;

  return (
    <div className="bg-white rounded-3xl text-slate-900 shadow-xs border border-amber-200/90 p-3.5 sm:p-6 overflow-hidden relative transition-all duration-200">

      {/* Mobile-only header button */}
      <div className="sm:hidden relative z-10">
        <button
          type="button"
          onClick={() => setIsMobileExpanded((prev) => !prev)}
          className="w-full flex items-center justify-between text-left gap-3 focus:outline-none cursor-pointer select-none"
          aria-expanded={isMobileExpanded}
        >
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 mb-0.5">
              <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
              <span>Đã hoàn thành • 01/10 – 30/11/2026</span>
            </span>
            <h2 className="text-base font-black tracking-tight text-slate-900 leading-snug">
              Chương Trình Thi Đua Mở Mới Nhóm Hàng Nebiolina
            </h2>
          </div>
          <span className="p-1 rounded-lg bg-amber-100 text-amber-900 shrink-0 border border-amber-200/80 shadow-2xs">
            {isMobileExpanded ? (
              <ChevronUp className="w-4 h-4 text-amber-800" />
            ) : (
              <ChevronDown className="w-4 h-4 text-amber-800" />
            )}
          </span>
        </button>
      </div>

      <div
        className={`relative z-10 flex-col lg:flex-row lg:items-center justify-between gap-6 ${
          isMobileExpanded ? 'flex pt-3 sm:pt-0' : 'hidden sm:flex'
        }`}
      >
        {/* Left: Program Title & Overview */}
        <div className="space-y-3 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            {/* L1 cell from sheet Nebiolina */}
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs">
              <Calendar className="w-3.5 h-3.5 text-amber-700" />
              <span>{l1DateRange}</span>
            </span>

            {period && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-stone-100 text-stone-700 border border-stone-200">
                <span>🌾</span>
                <span>{period}</span>
              </span>
            )}

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Đã hoàn thành</span>
            </span>
          </div>

          <div>
            <h2 className="hidden sm:flex text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-slate-900 items-center gap-2">
              Chương Trình Thi Đua Mở Mới Nhóm Hàng Nebiolina
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium leading-relaxed">
              Dành riêng cho nhóm khách hàng mở mới chưa từng phát sinh doanh số Nebiolina trong 9 tháng đầu năm 2026.
            </p>
          </div>

          {/* Quick Conditions Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <div className="bg-white rounded-2xl p-3 border border-slate-200/90 shadow-2xs flex items-start gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 shrink-0 border border-emerald-100">
                <Target className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <div className="font-bold text-slate-900 flex items-center gap-1">
                  <span>Điều kiện 1: Mở mới</span>
                  <span className="text-emerald-700 font-black">≥ 5 điểm bán</span>
                </div>
                <div className="text-slate-500 text-[11px] mt-0.5">
                  Chưa phát sinh doanh số Nebiolina trong 9 tháng đầu năm 2026
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-3 border border-slate-200/90 shadow-2xs flex items-start gap-2.5">
              <div className="p-2 rounded-xl bg-amber-50 text-amber-700 shrink-0 border border-amber-100">
                <Target className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <div className="font-bold text-slate-900 flex items-center gap-1">
                  <span>Điều kiện 2: Doanh số mở mới</span>
                  <span className="text-amber-800 font-black">≥ 20.000.000 đ</span>
                </div>
                <div className="text-slate-500 text-[11px] mt-0.5">
                  Chỉ tính nhóm khách hàng mở mới nhãn hàng Nebiolina
                </div>
              </div>
            </div>
          </div>

          {/* Dual requirement notice & Formula */}
          <div className="flex flex-wrap items-center gap-2 text-xs pt-0.5 max-w-full">
            <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-900 px-2.5 py-1 rounded-xl border border-amber-200 font-semibold text-[10px] sm:text-[11px] max-w-full">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>Cần đạt <strong>ĐỒNG THỜI</strong> cả 2 điều kiện</span>
            </span>

            <span className="inline-flex items-center gap-1.5 bg-slate-50 text-slate-700 px-2.5 py-1 rounded-xl border border-slate-200 font-mono text-[10px] sm:text-[11px] max-w-full">
              <Calculator className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span className="break-words">Tổng điểm = (Mở mới/5)*60% + (DS/20tr)*40%</span>
            </span>
          </div>
        </div>

        {/* Right: Qualification Progress & Rules Action */}
        <div className="flex flex-col justify-between gap-3 shrink-0 lg:min-w-[280px]">
          <div className="bg-white border border-amber-200/90 rounded-2xl p-4 space-y-2.5 shadow-2xs">
            <div className="text-xs font-black text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-amber-600" />
              <span>Tiến Độ Đạt Chuẩn</span>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-black text-slate-900 font-mono tabular-nums">
                {qualifiedCount}
                <span className="text-sm font-bold text-slate-400"> / {totalParticipants}</span>
              </span>
              <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full tabular-nums">
                {qualifiedPct}% nhân sự
              </span>
            </div>

            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, qualifiedPct)}%` }}
              />
            </div>

            <div className="text-[11px] text-slate-500">
              Đạt đồng thời <strong className="text-slate-700">≥ 5 điểm mở mới</strong> &amp;{' '}
              <strong className="text-slate-700">DS ≥ 20tr VNĐ</strong>.
            </div>
          </div>

          <button
            onClick={onOpenRulesModal}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-slate-950 bg-amber-400 hover:bg-amber-300 transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-slate-950" />
            <span>Xem Thể Lệ & Quy Định Đầy Đủ</span>
          </button>
        </div>
      </div>
    </div>
  );
};
