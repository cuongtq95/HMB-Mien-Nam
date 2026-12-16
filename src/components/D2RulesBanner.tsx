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
} from 'lucide-react';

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
  updatePeriod = 'Từ ngày: 01-11-2026 đến ngày 31-12-2026',
}) => {
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);
  const qualifiedPct =
    totalParticipants > 0 ? Math.round((qualifiedCount / totalParticipants) * 100) : 0;

  return (
    <div className="bg-white rounded-3xl text-slate-900 shadow-xs border border-red-200/90 p-3.5 sm:p-6 overflow-hidden relative transition-all duration-200">

      {/* Mobile-only compact toggle header */}
      <div className="sm:hidden relative z-10">
        <button
          type="button"
          onClick={() => setIsMobileExpanded((prev) => !prev)}
          className="w-full flex items-center justify-between text-left gap-3 focus:outline-none cursor-pointer select-none"
          aria-expanded={isMobileExpanded}
        >
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-red-600 block">
              Thông báo chính thức • HMB Miền Nam
            </span>
            <h2 className="text-base font-black tracking-tight text-slate-900 leading-snug">
              Thi Đua &ldquo;Top Mở Mới Miền Nam&rdquo; – Đợt 2
            </h2>
          </div>
          <span className="p-1 rounded-lg bg-red-100 text-red-800 shrink-0 border border-red-200/80 shadow-2xs">
            {isMobileExpanded ? (
              <ChevronUp className="w-4 h-4 text-red-700" />
            ) : (
              <ChevronDown className="w-4 h-4 text-red-700" />
            )}
          </span>
        </button>
      </div>

      <div
        className={`relative z-10 flex-col lg:flex-row lg:items-center justify-between gap-5 ${
          isMobileExpanded ? 'flex pt-3 sm:pt-0' : 'hidden sm:flex'
        }`}
      >
        {/* Left: Official Title, Scope, Conditions & Formula */}
        <div className="space-y-3 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-red-100 text-red-900 border border-red-300 shadow-2xs">
              <Calendar className="w-3.5 h-3.5 text-red-600" />
              <span>{updatePeriod}</span>
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Đang diễn ra</span>
            </span>
          </div>

          <div>
            <h2 className="hidden sm:block text-xl sm:text-2xl lg:text-[26px] font-black tracking-tight text-slate-900 leading-tight">
              Chương Trình Thi Đua &ldquo;Top Mở Mới Miền Nam&rdquo; – Đợt 2
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium leading-relaxed">
              Áp dụng toàn thể Trình dược viên (TDV) / NVKD khu vực Miền Nam • Công ty TNHH HMB Miền Nam.
            </p>
          </div>

          {/* 2 Mandatory Eligibility Conditions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
            <div className="bg-white rounded-2xl p-3 border border-slate-200/90 shadow-2xs flex items-start gap-2.5">
              <div className="p-2 rounded-xl bg-red-50 text-red-700 shrink-0 border border-red-100">
                <Building2 className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <div className="font-bold text-slate-900">
                  Điều kiện Khu vực:{' '}
                  <span className="text-red-700 font-black">≥ 85% DS Quý 4</span>
                </div>
                <div className="text-slate-500 text-[11px] mt-0.5">
                  Doanh số Quý 4/2026 của khu vực TDV trực thuộc đạt tối thiểu 85% chỉ tiêu
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-3 border border-slate-200/90 shadow-2xs flex items-start gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 shrink-0 border border-emerald-100">
                <Target className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <div className="font-bold text-slate-900">
                  Điều kiện Cá nhân:{' '}
                  <span className="text-emerald-700 font-black">≥ 100% CT Mở mới</span>
                </div>
                <div className="text-slate-500 text-[11px] mt-0.5">
                  TDV hoàn thành từ 100% chỉ tiêu mở mới được giao trở lên
                </div>
              </div>
            </div>
          </div>

          {/* Official Formula & Qualification Notice */}
          <div className="flex flex-wrap items-center gap-2 text-xs pt-0.5 max-w-full">
            <span className="inline-flex items-center gap-1.5 bg-slate-50 text-slate-800 px-2.5 py-1 rounded-xl border border-slate-200 font-mono text-[10px] sm:text-[11px] max-w-full">
              <Calculator className="w-3.5 h-3.5 text-red-600 shrink-0" />
              <span className="break-words">
                Điểm thi đua = Doanh số (40%) + Độ phủ (50%) + SKU (10%, max 120%)
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-900 px-2.5 py-1 rounded-xl border border-emerald-200 font-semibold text-[10px] sm:text-[11px]">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>
                Tái phủ: NT/PK ngưng ≥ 3T · ĐL/M&amp;B ngưng ≥ 6T
              </span>
            </span>
          </div>
        </div>

        {/* Right: Progress Summary & Full Rules Trigger */}
        <div className="flex flex-col justify-between gap-3 shrink-0 lg:min-w-[280px]">
          <div className="bg-white border border-red-200/90 rounded-2xl p-4 space-y-2.5 shadow-2xs">
            <div className="text-xs font-black text-red-900 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-red-600" />
              <span>Tiến Độ Hoàn Thành Chỉ Tiêu</span>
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
                className="h-full bg-red-600 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, qualifiedPct)}%` }}
              />
            </div>

            <div className="text-[11px] text-slate-500">
              Số nhân sự đã hoàn thành từ <strong className="text-slate-700">100% chỉ tiêu mở mới</strong> trở lên.
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenRulesModal}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white bg-red-600 hover:bg-red-700 transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-white" />
            <span>Xem Thông Báo &amp; Thể Lệ Đầy Đủ</span>
          </button>
        </div>
      </div>
    </div>
  );
};
