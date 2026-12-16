import React from 'react';
import { X, Award, Target, Calculator, CheckCircle2, AlertTriangle, FileText, Sparkles } from 'lucide-react';

interface NebiolinaRulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NebiolinaRulesModal: React.FC<NebiolinaRulesModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-amber-200 bg-white text-slate-900 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-100 border border-amber-300 rounded-xl text-amber-800">
              <Sparkles className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black tracking-tight leading-tight text-slate-900">
                Quy Chế & Thể Lệ Thi Đua Mở Mới Nebiolina
              </h3>
              <p className="text-xs text-slate-600 font-medium">
                Thông báo chính thức từ Team Trade Marketing
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-5 text-slate-800 text-xs sm:text-sm">
          {/* Section 1: Mục đích & Đối tượng */}
          <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3.5 space-y-1.5">
            <h4 className="font-bold text-emerald-900 uppercase tracking-wider text-xs flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-emerald-600" />
              <span>1. Giới Thiệu Chương Trình</span>
            </h4>
            <p className="text-emerald-950 font-medium leading-relaxed">
              <strong>Team Trade</strong> triển khai chương trình thi đua khen thưởng nhóm hàng <strong>Nebiolina</strong> nhằm thúc đẩy mở rộng mạng lưới điểm bán mới và gia tăng độ phủ thương hiệu mỹ phẩm & chăm sóc hữu cơ cao cấp Nebiolina trên toàn hệ thống.
            </p>
          </div>

          {/* Section 2: Điều kiện đạt giải (đồng thời) */}
          <div className="space-y-2.5">
            <h4 className="font-bold text-slate-900 uppercase tracking-wider text-xs flex items-center gap-1.5">
              <Target className="w-4 h-4 text-red-600" />
              <span>2. Điều Kiện Đạt Giải (Cần Đạt Đồng Thời)</span>
            </h4>
            
            <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-amber-950 space-y-2">
              <div className="flex items-center gap-2 font-black text-amber-900 text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>CHÚ Ý: Nhân sự BẮT BUỘC phải hoàn thành ĐỒNG THỜI cả 2 điều kiện sau mới được xét giải:</span>
              </div>

              <div className="space-y-2 pt-1 pl-2 text-xs">
                <div className="flex items-start gap-2">
                  <span className="font-black text-emerald-700 bg-white px-2 py-0.5 rounded-md border border-emerald-300 shrink-0">
                    ĐK 1
                  </span>
                  <div>
                    <span className="font-bold text-slate-900">Mở mới:</span> Tối thiểu <strong>5 điểm bán</strong> chưa phát sinh doanh số Nebiolina trong 9 tháng đầu năm 2026.
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <span className="font-black text-emerald-700 bg-white px-2 py-0.5 rounded-md border border-emerald-300 shrink-0">
                    ĐK 2
                  </span>
                  <div>
                    <span className="font-bold text-slate-900">Doanh số mở mới:</span> Tối thiểu <strong>20.000.000 VNĐ</strong> (chỉ tính nhóm khách hàng mở mới Nebiolina).
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Công thức tính điểm */}
          <div className="space-y-2">
            <h4 className="font-bold text-slate-900 uppercase tracking-wider text-xs flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-emerald-600" />
              <span>3. Cách Tính Điểm Thi Đua</span>
            </h4>

            <div className="p-3.5 bg-slate-900 text-white rounded-xl space-y-2 font-mono text-xs">
              <div className="text-amber-300 font-bold text-sm text-center">
                Tổng điểm = (Điểm mở mới / 5) * 60% + (Doanh số / 20tr) * 40%
              </div>
              <div className="text-slate-300 text-[11px] font-sans pt-1 border-t border-slate-800 space-y-1">
                <p>• <strong>Điểm mở mới (Tỷ trọng 60%):</strong> Bằng (Số điểm bán mở mới / 5) * 0.6</p>
                <p>• <strong>Điểm doanh số mở mới (Tỷ trọng 40%):</strong> Bằng (Doanh số mở mới / 20.000.000) * 0.4</p>
                <p>• Điểm thi đua càng cao, thứ hạng thi đua càng dẫn đầu.</p>
              </div>
            </div>

            {/* Minh họa ví dụ */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-xs">
              <div className="font-bold text-slate-800">Ví dụ minh họa:</div>
              <p className="text-slate-600">
                Nhân sự mở được <strong>7 điểm bán mới</strong> và đạt <strong>26.000.000 VNĐ</strong> doanh số mở mới:
              </p>
              <div className="bg-white p-2 rounded border border-slate-200 font-mono text-[11px] text-slate-700">
                Điểm mở mới: (7 / 5) * 60% = 0.840 (84%)<br />
                Điểm doanh số: (26.000.000 / 20.000.000) * 40% = 0.520 (52%)<br />
                <span className="text-emerald-700 font-bold">Tổng điểm = 0.840 + 0.520 = 1.360 điểm (136%)</span> • Đạt đủ 2 điều kiện chương trình!
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-all cursor-pointer shadow-xs"
          >
            Đã Hiểu Quy Chế
          </button>
        </div>
      </div>
    </div>
  );
};
