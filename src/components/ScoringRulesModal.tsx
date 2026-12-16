import React from 'react';
import {
  BookOpen,
  X,
  Target,
  Layers,
  Coins,
  Trophy,
  Calculator,
  Scale,
  ArrowRight,
  Info,
  Award,
  ShieldCheck,
  Building2,
  Calendar,
  Users,
  Sparkles,
  Clock,
} from 'lucide-react';

interface ScoringRulesModalProps {
  isOpen: boolean;
  onClose: () => void;
  isD2?: boolean;
}

export const ScoringRulesModal: React.FC<ScoringRulesModalProps> = ({
  isOpen,
  onClose,
  isD2 = false,
}) => {
  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
      id="scoring-rules-modal"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-4xl w-full border border-slate-200 shadow-2xl overflow-hidden my-6 transform transition-all max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white border-b-4 border-red-600 text-slate-900 p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-red-600 text-white shadow-xs">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-xl tracking-tight text-slate-900 flex items-center gap-2">
                {isD2
                  ? 'Thông Báo Chính Thức: "Top Mở Mới Miền Nam" – Đợt 2'
                  : 'Quy Chuẩn Đầu Mục & Cơ Cấu Tính Điểm Thi Đua'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isD2
                  ? 'Ban hành ngày 01/11/2026 • Áp dụng từ 01/11/2026 đến 31/12/2026 • Công ty TNHH HMB Miền Nam'
                  : 'Chương trình thi đua bán hàng Chiến dịch T8 - T10 • HMB Miền Nam'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            title="Đóng quy chế"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-slate-700 text-xs sm:text-sm">
          {isD2 ? (
            <>
              {/* 1 & 2. Đối tượng & Thời gian áp dụng */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 flex items-start gap-2.5">
                  <div className="p-2 rounded-lg bg-red-100 text-red-700 shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      1. Đối tượng áp dụng
                    </div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      Toàn thể Trình dược viên (TDV) / Nhân viên kinh doanh khu vực Miền Nam.
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 flex items-start gap-2.5">
                  <div className="p-2 rounded-lg bg-red-100 text-red-700 shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      2. Thời gian áp dụng
                    </div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      Từ ngày <span className="text-red-700">01/11/2026</span> đến ngày{' '}
                      <span className="text-red-700">31/12/2026</span>.
                    </div>
                  </div>
                </div>
              </div>

              {/* 3.1 & 3.2 Điều kiện bắt buộc & Tiêu chí ghi nhận */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl p-4 border-2 border-red-200 shadow-2xs space-y-2.5">
                  <h4 className="font-bold text-red-900 text-sm flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-red-600 shrink-0" />
                    3.1. Điều Kiện Bắt Buộc
                  </h4>
                  <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                    <li className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-600 mt-1.5 shrink-0" />
                      <span>
                        Doanh số <strong>Quý 4/2026 của khu vực</strong> (mà TDV trực thuộc) phải đạt tối thiểu từ{' '}
                        <strong className="text-red-700">85% chỉ tiêu</strong>.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-600 mt-1.5 shrink-0" />
                      <span>
                        TDV tham gia chương trình phải hoàn thành từ{' '}
                        <strong className="text-emerald-700">100% chỉ tiêu mở mới được giao trở lên</strong>.
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="bg-white rounded-xl p-4 border-2 border-emerald-200 shadow-2xs space-y-2.5">
                  <h4 className="font-bold text-emerald-900 text-sm flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    3.2. Tiêu Chí Ghi Nhận Mở Mới &amp; Tái Phủ
                  </h4>
                  <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                    <li className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                      <span>
                        <strong>Mở mới:</strong> Tính theo đơn hàng đầu tiên được duyệt trên hệ thống sau khi mở mã (code) khách hàng mới.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                      <div>
                        <strong>Tái phủ:</strong> Khách hàng cũ quay lại có đơn được duyệt trên hệ thống sau thời gian ngưng mua liên tục:
                        <div className="mt-1 pl-2 border-l-2 border-emerald-200 space-y-0.5 text-[11px]">
                          <div>• Nhà thuốc / Phòng khám: Ngưng mua <strong>≥ 3 tháng</strong>.</div>
                          <div>• Đại lý / Shop Mẹ &amp; Bé: Ngưng mua <strong>≥ 6 tháng</strong>.</div>
                        </div>
                      </div>
                    </li>
                  </ul>
                </div>
              </div>

              {/* 4. Cơ cấu tỷ trọng & Công thức Tổng điểm D2 */}
              <div className="bg-red-50/70 rounded-xl p-4 sm:p-5 border-2 border-red-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-red-700 flex items-center gap-1.5">
                    <Scale className="w-4 h-4 text-red-600" />
                    4. Tiêu Chí &amp; Công Thức Tính Điểm Thi Đua (Tổng 100%)
                  </div>
                </div>
                <div className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                  Điểm thi đua = Điểm Doanh số + Điểm Độ phủ + Điểm SKU
                </div>

                {/* Weight bar: 40% / 50% / 10% */}
                <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden flex shadow-inner mt-3">
                  <div className="bg-emerald-600 h-full text-center text-[9px] font-bold text-white leading-3" style={{ width: '40%' }}>
                    40%
                  </div>
                  <div className="bg-red-600 h-full text-center text-[9px] font-bold text-white leading-3" style={{ width: '50%' }}>
                    50%
                  </div>
                  <div className="bg-blue-600 h-full text-center text-[9px] font-bold text-white leading-3" style={{ width: '10%' }}>
                    10%
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                  <div className="bg-white p-2.5 rounded-lg border border-emerald-200 shadow-2xs">
                    <span className="block font-bold text-emerald-700 text-xs sm:text-sm">1. Điểm Doanh số</span>
                    <span className="text-[11px] text-slate-500">Tỷ trọng 40%</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-red-200 shadow-2xs">
                    <span className="block font-bold text-red-700 text-xs sm:text-sm">2. Điểm Độ phủ</span>
                    <span className="text-[11px] text-slate-500">Tỷ trọng 50% (MM 60% · TP 40%)</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-blue-200 shadow-2xs">
                    <span className="block font-bold text-blue-700 text-xs sm:text-sm">3. Điểm SKU</span>
                    <span className="text-[11px] text-slate-500">Tỷ trọng 10% (Tối đa 120%)</span>
                  </div>
                </div>
              </div>

              {/* D2 Detailed 3 Criteria */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* D2 TC1: Điểm Doanh số */}
                <div className="bg-white rounded-xl p-4 border-2 border-emerald-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-emerald-800 text-sm flex items-center gap-1.5">
                        <Coins className="w-4 h-4 text-emerald-600" />
                        1. Điểm Doanh số
                      </span>
                      <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                        40%
                      </span>
                    </div>
                    <p className="text-slate-600 text-xs mb-3">
                      Tính theo tổng doanh số Mở mới &amp; Tái phủ so với chuẩn 2,5 triệu đ / 1 chỉ tiêu mở mới.
                    </p>
                    <div className="bg-emerald-50 text-emerald-950 p-3 rounded-lg font-mono text-[11px] leading-relaxed border border-emerald-200">
                      Điểm Doanh số = <br />
                      (Doanh số Thực tế / (CT Mở mới × 2.500.000 đ)) × 40%
                    </div>
                  </div>
                </div>

                {/* D2 TC2: Điểm Độ phủ */}
                <div className="bg-white rounded-xl p-4 border-2 border-red-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-red-800 text-sm flex items-center gap-1.5">
                        <Target className="w-4 h-4 text-red-600" />
                        2. Điểm Độ phủ
                      </span>
                      <span className="bg-red-100 text-red-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                        50%
                      </span>
                    </div>
                    <p className="text-slate-600 text-xs mb-3">
                      Đánh giá độ phủ Mở mới (60%) kết hợp Tái phủ (40%) trên tổng tỷ trọng 50%.
                    </p>
                    <div className="bg-red-50 text-red-950 p-3 rounded-lg font-mono text-[11px] leading-relaxed border border-red-200">
                      Điểm Độ phủ = <br />
                      [(Điểm MM / CT MM × 60%) + (Điểm TP / CT MM × 40%)] × 50%
                    </div>
                  </div>
                </div>

                {/* D2 TC3: Điểm SKU */}
                <div className="bg-white rounded-xl p-4 border-2 border-blue-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-blue-800 text-sm flex items-center gap-1.5">
                        <Layers className="w-4 h-4 text-blue-600" />
                        3. Điểm SKU
                      </span>
                      <span className="bg-blue-100 text-blue-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                        10% · Max 120%
                      </span>
                    </div>
                    <p className="text-slate-600 text-xs mb-3">
                      Tính theo SKU bình quân trên mỗi điểm MM&amp;TP so với chuẩn 2 SKU/điểm (tối đa 120% = 0,12 điểm).
                    </p>
                    <div className="bg-blue-50 text-blue-950 p-3 rounded-lg font-mono text-[11px] leading-relaxed border border-blue-200">
                      SKU BQ = Tổng SKU (MM&amp;TP) / Số điểm (MM&amp;TP)<br />
                      Điểm SKU = min(SKU BQ / 2, 120%) × 10%
                    </div>
                  </div>
                </div>
              </div>

              {/* Official Worked Example: Nguyễn Văn A */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-red-600" />
                    Ví Dụ Minh Họa Chính Thức (NVKD Nguyễn Văn A – Tuyến Tỉnh)
                  </h4>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Chỉ tiêu mở mới 2 tháng: <strong>12 KH</strong> (DS quy đổi = 12 × 2.500.000đ = <strong>30.000.000đ</strong>). Thực hiện 2 tháng: <strong>12 KH Mở mới</strong>, <strong>6 KH Tái phủ</strong>, Tổng DS MM&amp;TP = <strong>36.000.000đ</strong>, Tổng SKU của 18 điểm = <strong>45 SKU</strong> (Bình quân = 45 ÷ 18 = <strong>2,50 SKU/điểm</strong>):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px]">
                  <div className="bg-white p-2.5 rounded-lg border border-emerald-200">
                    <div className="text-emerald-700 font-bold">Điểm Doanh số (40%)</div>
                    <div className="text-slate-600 mt-0.5">(36tr / 30tr) × 40% = <strong className="text-slate-900">0,48 đ</strong></div>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-red-200">
                    <div className="text-red-700 font-bold">Điểm Độ phủ (50%)</div>
                    <div className="text-slate-600 mt-0.5">[(12/12×60%) + (6/12×40%)] × 50% = <strong className="text-slate-900">0,40 đ</strong></div>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-blue-200">
                    <div className="text-blue-700 font-bold">Điểm SKU (10%)</div>
                    <div className="text-slate-600 mt-0.5">2,50/2 = 125% → lấy max 120% × 10% = <strong className="text-slate-900">0,12 đ</strong></div>
                  </div>
                </div>
                <div className="text-xs font-bold text-red-700 text-right font-mono">
                  ⇒ ĐIỂM THI ĐUA = 0,48 + 0,40 + 0,12 = <span className="text-sm font-black">1,00 điểm</span>
                </div>
              </div>

              {/* Tie-breaker rules */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 space-y-2">
                <div className="font-bold text-xs sm:text-sm flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Nguyên Tắc Xét Duyệt Khi Bằng Điểm</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="bg-white px-2 py-0.5 rounded border border-amber-300 font-semibold">
                    1. Doanh số MM &amp; TP cao nhất
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span className="bg-white px-2 py-0.5 rounded border border-amber-300 font-semibold">
                    2. Số điểm MM &amp; TP nhiều nhất
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span className="bg-white px-2 py-0.5 rounded border border-amber-300 font-semibold">
                    3. SKU bình quân/đơn cao nhất
                  </span>
                </div>
              </div>
            </>
          ) : (
            <>
          {/* Summary Weights Bar */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
              <span className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-red-600" />
                Cơ Cấu Tỷ Trọng Điểm Thi Đua (Tổng 100%)
              </span>
              <span className="text-xs text-slate-500 font-medium">
                Điểm Thi Đua = TC1 (60%) + TC2 (30%) + TC3 (10%)
              </span>
            </div>

            {/* Segmented Weight Progress Bar */}
            <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden flex shadow-inner">
              <div className="bg-emerald-600 h-full text-center text-[9px] font-bold text-white leading-3" style={{ width: '60%' }} title="TC1: 60%">
                60%
              </div>
              <div className="bg-blue-600 h-full text-center text-[9px] font-bold text-white leading-3" style={{ width: '30%' }} title="TC2: 30%">
                30%
              </div>
              <div className="bg-red-600 h-full text-center text-[9px] font-bold text-white leading-3" style={{ width: '10%' }} title="TC3: 10%">
                10%
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-3 text-center">
              <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                <span className="block font-bold text-emerald-700 text-xs sm:text-sm">TC1: 60%</span>
                <span className="text-[11px] text-slate-500">Tỷ lệ hoàn thành Mở mới</span>
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                <span className="block font-bold text-blue-700 text-xs sm:text-sm">TC2: 30%</span>
                <span className="text-[11px] text-slate-500">Số lượng SKUs vào điểm mở mới</span>
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                <span className="block font-bold text-red-700 text-xs sm:text-sm">TC3: 10%</span>
                <span className="text-[11px] text-slate-500">Doanh số mở mới (1.4tr/điểm)</span>
              </div>
            </div>
          </div>

          {/* Section 1: Detailed 3 Criteria Formula */}
          <div>
            <h4 className="font-bold text-slate-900 text-sm sm:text-base mb-3 flex items-center gap-2">
              <Calculator className="w-4 h-4 text-red-600" />
              Chi Tiết 3 Tiêu Chí & Công Thức Tính Toán
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* TC1 Card */}
              <div className="bg-white rounded-xl p-4 border-2 border-emerald-200 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-emerald-800 text-sm flex items-center gap-1.5">
                      <Target className="w-4 h-4 text-emerald-600" />
                      1. ĐIỂM TC1 (60%)
                    </span>
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                      Tỷ trọng 60%
                    </span>
                  </div>
                  <p className="text-slate-600 text-xs mb-3">
                    Đánh giá khả năng đạt chỉ tiêu số lượng cửa hàng mới của nhân viên.
                  </p>
                  <div className="bg-emerald-50 text-emerald-950 p-3 rounded-lg font-mono text-xs leading-relaxed border border-emerald-200">
                    ĐIỂM TC1 = <br />
                    (MỞ MỚI / TARGET TỔNG) * 60%
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-emerald-100 text-[11px] text-slate-500 italic">
                  * Ví dụ: Đạt 6/6 Target = (6/6) * 0.6 = <strong>0.600 điểm</strong>
                </div>
              </div>

              {/* TC2 Card */}
              <div className="bg-white rounded-xl p-4 border-2 border-blue-200 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-blue-800 text-sm flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-blue-600" />
                      2. ĐIỂM TC2 (30%)
                    </span>
                    <span className="bg-blue-100 text-blue-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                      Tỷ trọng 30%
                    </span>
                  </div>
                  <p className="text-slate-600 text-xs mb-2">
                    Khuyến khích bán nhiều mã sản phẩm (SKU) khác nhau vào một cửa hàng mới.
                  </p>
                  <div className="bg-blue-50 text-blue-950 p-3 rounded-lg font-mono text-[11px] leading-relaxed border border-blue-200">
                    <span className="text-blue-700 font-semibold">Bước 1: Hệ số SKU =</span><br />
                    (1 SKU * 1) + (2-4 SKU * 1.1) + (&gt;4 SKU * 1.2)<br />
                    <span className="text-blue-700 font-semibold">Bước 2: ĐIỂM TC2 =</span><br />
                    (Hệ số SKU / MỞ MỚI) * 30%
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-blue-100 text-[11px] text-slate-500 italic">
                  * Ví dụ: 3 điểm 1 SKU + 3 điểm 2-4 SKU =&gt; Hệ số 6.3 / 6 * 30% = <strong>0.315 điểm</strong>
                </div>
              </div>

              {/* TC3 Card */}
              <div className="bg-white rounded-xl p-4 border-2 border-red-200 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-red-800 text-sm flex items-center gap-1.5">
                      <Coins className="w-4 h-4 text-red-600" />
                      3. ĐIỂM TC3 (10%)
                    </span>
                    <span className="bg-red-100 text-red-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                      Tỷ trọng 10%
                    </span>
                  </div>
                  <p className="text-slate-600 text-xs mb-2">
                    Đánh giá hiệu quả doanh thu mang về từ các khách hàng mới.
                  </p>
                  <div className="bg-red-50 text-red-950 p-3 rounded-lg font-mono text-[11px] leading-relaxed border border-red-200">
                    <span className="text-red-700 font-semibold">Quy chuẩn: 1 Target = 1.400.000 đ</span><br />
                    ĐIỂM TC3 = <br />
                    (DOANH SỐ / (TARGET TỔNG * 1.400.000)) * 10%
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-red-100 text-[11px] text-slate-500 italic">
                  * Ví dụ: Target 6 (8.4 tr), Doanh số 25.4tr =&gt; (25.4tr / 8.4tr) * 10% = <strong>0.3026 điểm</strong>
                </div>
              </div>
            </div>

            {/* Tie-breaking & Ranking Rules Box */}
            <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
              <div className="flex items-start gap-2.5">
                <Trophy className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h5 className="font-bold text-xs sm:text-sm text-amber-950">
                    4. Tổng Điểm Thi Đua & Quy Tắc Xét Ưu Tiên Khi Bằng Điểm:
                  </h5>
                  <p className="text-xs mt-1 text-amber-800 font-mono">
                    ĐIỂM THI ĐUA = ĐIỂM TC1 + ĐIỂM TC2 + ĐIỂM TC3
                  </p>
                  <div className="mt-2 text-xs text-amber-900 flex flex-wrap items-center gap-2">
                    <span className="font-bold">Thứ tự ưu tiên khi bằng điểm:</span>
                    <span className="bg-white px-2 py-0.5 rounded border border-amber-300 font-medium">
                      1. Số lượng mở mới nhiều nhất
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-amber-600" />
                    <span className="bg-white px-2 py-0.5 rounded border border-amber-300 font-medium">
                      2. Số lượng/Hệ số SKU bán nhiều nhất
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-amber-600" />
                    <span className="bg-white px-2 py-0.5 rounded border border-amber-300 font-medium">
                      3. Doanh số mở mới cao nhất
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: 4 Groups of Header Items */}
          <div>
            <h4 className="font-bold text-slate-900 text-sm sm:text-base mb-3 flex items-center gap-2">
              <Info className="w-4 h-4 text-blue-600" />
              Giải Nghĩa 4 Nhóm Đầu Mục Thông Tin Trên Bảng Dữ Liệu
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Group 1 */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <h5 className="font-bold text-xs sm:text-sm text-slate-800 mb-2 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-600"></span>
                  1. Nhóm Thông Tin Chung
                </h5>
                <ul className="space-y-2 text-xs text-slate-600">
                  <li>
                    <strong className="text-slate-800">THỨ HẠNG:</strong> Vị trí xếp hạng của nhân viên trong chương trình thi đua (Hạng 1, Hạng 2,...), được sắp xếp từ cao xuống thấp dựa trên tổng điểm thi đua cuối cùng.
                  </li>
                  <li>
                    <strong className="text-slate-800">NHÂN VIÊN BÁN HÀNG:</strong> Tên của nhân viên kinh doanh (Sales Rep) trực tiếp thị trường.
                  </li>
                  <li>
                    <strong className="text-slate-800">ĐỊA BÀN:</strong> Tuyến bán hàng hoặc khu vực nhỏ cụ thể phụ trách (ví dụ: Bình Dương, Gia Lai 2, Quận 1).
                  </li>
                  <li>
                    <strong className="text-slate-800">KHU VỰC:</strong> Vùng quản lý cấp cao hơn bao trùm nhiều địa bàn (Miền Trung, Đông Nam Bộ, Tây Nam Bộ, Hồ Chí Minh 1, Hồ Chí Minh 2).
                  </li>
                </ul>
              </div>

              {/* Group 2 */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <h5 className="font-bold text-xs sm:text-sm text-slate-800 mb-2 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                  2. Nhóm Chỉ Tiêu Được Giao (Target)
                </h5>
                <ul className="space-y-2 text-xs text-slate-600">
                  <li>
                    <strong className="text-slate-800">TARGET TỔNG:</strong> Tổng mục tiêu (chỉ tiêu) mà nhân viên cần phải hoàn thành trong toàn bộ thời gian diễn ra chương trình thi đua (đo bằng số lượng cửa hàng mở mới).
                  </li>
                  <li>
                    <strong className="text-slate-800">TARGET THÁNG 8 / THÁNG 9 / THÁNG 10:</strong> Chỉ tiêu tổng được chia nhỏ và giao cụ thể xuống từng tháng tương ứng.
                  </li>
                </ul>
              </div>

              {/* Group 3 */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <h5 className="font-bold text-xs sm:text-sm text-slate-800 mb-2 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                  3. Nhóm Kết Quả Triển Khai Thực Tế (Thực Hiện)
                </h5>
                <ul className="space-y-2 text-xs text-slate-600">
                  <li>
                    <strong className="text-slate-800">THỰC HIỆN MỞ MỚI:</strong> Số lượng điểm bán/khách hàng mới hoàn toàn (chưa từng mua hàng trước đây) đã chào hàng và bán thành công.
                  </li>
                  <li>
                    <strong className="text-slate-800">THỰC HIỆN TÁI PHỦ:</strong> Số lượng điểm bán/khách hàng cũ được chăm sóc và thuyết phục nhập hàng trở lại.
                  </li>
                  <li>
                    <strong className="text-slate-800">THỰC HIỆN 1 SKU:</strong> Số lượng điểm bán chỉ nhập đúng 1 mã sản phẩm (Hệ số x1.0).
                  </li>
                  <li>
                    <strong className="text-slate-800">THỰC HIỆN 2-4 SKU:</strong> Số lượng điểm bán nhập từ 2 đến 4 mã sản phẩm khác nhau (Hệ số x1.1).
                  </li>
                  <li>
                    <strong className="text-slate-800">THỰC HIỆN &gt;4 SKU:</strong> Số lượng điểm bán nhập nhiều hơn 4 mã sản phẩm (Hệ số x1.2).
                  </li>
                  <li>
                    <strong className="text-slate-800">DOANH SỐ THỰC HIỆN:</strong> Tổng giá trị tiền hàng (VNĐ) thực tế bán ra được.
                  </li>
                </ul>
              </div>

              {/* Group 4 */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <h5 className="font-bold text-xs sm:text-sm text-slate-800 mb-2 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-600"></span>
                  4. Nhóm Điểm Số & Xếp Hạng
                </h5>
                <ul className="space-y-2 text-xs text-slate-600">
                  <li>
                    <strong className="text-slate-800">ĐIỂM TC1:</strong> Điểm quy đổi tiêu chí Mở mới & Độ phủ (Tỷ trọng 60%).
                  </li>
                  <li>
                    <strong className="text-slate-800">ĐIỂM TC2:</strong> Điểm quy đổi tiêu chí Cơ cấu và thực hiện SKU (Tỷ trọng 30%).
                  </li>
                  <li>
                    <strong className="text-slate-800">ĐIỂM TC3:</strong> Điểm quy đổi tiêu chí Doanh số đạt được (Tỷ trọng 10%).
                  </li>
                  <li>
                    <strong className="text-slate-800">ĐIỂM THI ĐUA:</strong> Tổng điểm cuối cùng (TC1 + TC2 + TC3) làm căn cứ xếp hạng và xét thưởng.
                  </li>
                </ul>
              </div>
            </div>
          </div>
            </>
          )}

        </div>

        {/* Footer */}
        <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-500">
            Số liệu &amp; điểm số đồng bộ trực tiếp từ Google Sheets HMB Miền Nam
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors cursor-pointer shadow-xs"
          >
            Đã Hiểu Quy Chuẩn
          </button>
        </div>
      </div>
    </div>
  );
};
