import React, { useEffect } from 'react';
import { X, Target, Calculator, AlertTriangle, FileText, Sparkles } from 'lucide-react';

interface NebiolinaRulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NebiolinaRulesModal: React.FC<NebiolinaRulesModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nebiolina-rules-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border-t sm:border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[92dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle */}
        <div className="sm:hidden flex justify-center pt-1.5 pb-0.5 bg-white shrink-0">
          <div className="w-9 h-1 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="px-3.5 sm:px-5 py-2.5 sm:py-4 border-b border-amber-200 bg-white text-slate-900 flex items-start sm:items-center justify-between gap-2.5 sm:gap-3 shrink-0">
          <div className="flex items-start sm:items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="p-1.5 sm:p-2 bg-amber-100 border border-amber-300 rounded-lg sm:rounded-xl text-amber-800 shrink-0">
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-800" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="nebiolina-rules-modal-title"
                className="text-base sm:text-lg font-black tracking-tight leading-snug text-slate-900 whitespace-normal break-words"
              >
                Quy Chế & Thể Lệ Thi Đua Mở Mới Nebiolina
              </h2>
              <p className="text-xs text-slate-600 font-medium whitespace-normal break-words mt-0.5">
                Thông báo chính thức từ Team Trade Marketing
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl text-slate-700 bg-slate-100 hover:text-slate-950 hover:bg-slate-200 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            aria-label="Đóng quy chế Nebiolina"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 text-slate-800 text-xs sm:text-sm">
          {/* Section 1: Mục đích & Đối tượng */}
          <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3.5 space-y-1.5">
            <h3 className="font-bold text-emerald-900 uppercase tracking-wider text-xs flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>1. Giới Thiệu Chương Trình</span>
            </h3>
            <p className="text-emerald-950 font-medium leading-relaxed whitespace-normal break-words">
              <strong>Team Trade</strong> triển khai chương trình thi đua khen thưởng nhóm hàng <strong>Nebiolina</strong> nhằm thúc đẩy mở rộng mạng lưới điểm bán mới và gia tăng độ phủ thương hiệu mỹ phẩm & chăm sóc hữu cơ cao cấp Nebiolina trên toàn hệ thống.
            </p>
          </div>

          {/* Section 2: Điều kiện đạt giải (đồng thời) */}
          <div className="space-y-2.5">
            <h3 className="font-bold text-slate-900 uppercase tracking-wider text-xs flex items-center gap-1.5">
              <Target className="w-4 h-4 text-red-700 shrink-0" aria-hidden="true" />
              <span>2. Điều Kiện Đạt Giải (Cần Đạt Đồng Thời)</span>
            </h3>

            <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-xl text-amber-950 space-y-2.5">
              <div className="flex items-start gap-2 font-black text-amber-900 text-xs leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
                <span>CHÚ Ý: Nhân sự BẮT BUỘC phải hoàn thành ĐỒNG THỜI cả 2 điều kiện sau mới được xét giải:</span>
              </div>

              <div className="space-y-2.5 pt-1 text-xs leading-relaxed">
                <div className="flex items-start gap-2">
                  <span className="font-black text-emerald-800 bg-white px-2 py-0.5 rounded-md border border-emerald-300 shrink-0">
                    ĐK 1
                  </span>
                  <div className="min-w-0 whitespace-normal break-words">
                    <span className="font-bold text-slate-900">Mở mới:</span> Tối thiểu <strong>5 điểm bán</strong> chưa phát sinh doanh số Nebiolina trong 9 tháng đầu năm 2026.
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <span className="font-black text-emerald-800 bg-white px-2 py-0.5 rounded-md border border-emerald-300 shrink-0">
                    ĐK 2
                  </span>
                  <div className="min-w-0 whitespace-normal break-words">
                    <span className="font-bold text-slate-900">Doanh số mở mới:</span> Tối thiểu <strong>20.000.000 VNĐ</strong> (chỉ tính nhóm khách hàng mở mới Nebiolina).
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Công thức tính điểm */}
          <div className="space-y-2.5">
            <h3 className="font-bold text-slate-900 uppercase tracking-wider text-xs flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>3. Cách Tính Điểm Thi Đua</span>
            </h3>

            <div className="p-3.5 bg-slate-900 text-white rounded-xl space-y-2 font-mono text-xs">
              <div className="text-amber-300 font-bold text-xs sm:text-sm text-center whitespace-normal break-words leading-relaxed">
                Tổng điểm = (Điểm mở mới / 5) * 60% + (Doanh số / 20tr) * 40%
              </div>
              <div className="text-slate-200 text-xs font-sans pt-2 border-t border-slate-700 space-y-1.5 leading-relaxed">
                <p>• <strong>Điểm mở mới (Tỷ trọng 60%):</strong> Bằng (Số điểm bán mở mới / 5) * 0.6</p>
                <p>• <strong>Điểm doanh số mở mới (Tỷ trọng 40%):</strong> Bằng (Doanh số mở mới / 20.000.000) * 0.4</p>
                <p>• Điểm thi đua càng cao, thứ hạng thi đua càng dẫn đầu.</p>
              </div>
            </div>

            {/* Minh họa ví dụ */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-xs">
              <div className="font-bold text-slate-900">Ví dụ minh họa:</div>
              <p className="text-slate-700 leading-relaxed">
                Nhân sự mở được <strong>7 điểm bán mới</strong> và đạt <strong>26.000.000 VNĐ</strong> doanh số mở mới:
              </p>
              <div className="bg-white p-2.5 rounded-lg border border-slate-200 font-mono text-xs text-slate-800 space-y-1 leading-relaxed whitespace-normal break-words tabular-nums">
                <div>Điểm mở mới: (7 / 5) * 60% = 0.840 (84%)</div>
                <div>Điểm doanh số: (26.000.000 / 20.000.000) * 40% = 0.520 (52%)</div>
                <div className="text-emerald-800 font-bold">
                  Tổng điểm = 0.840 + 0.520 = 1.360 điểm (136%) • Đạt đủ 2 điều kiện chương trình!
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] border-t border-slate-200 bg-slate-50 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-all cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            Đã Hiểu Quy Chế
          </button>
        </div>
      </div>
    </div>
  );
};
