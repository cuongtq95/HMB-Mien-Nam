import React from 'react';
import { Shield, Lock, Unlock, Download, RotateCcw, Info, EyeOff, Eye } from 'lucide-react';

interface SecurityControlsProps {
  isPrivateMode: boolean;
  onTogglePrivateMode: () => void;
  onExportCSV: () => void;
  onResetData: () => void;
}

export const SecurityControls: React.FC<SecurityControlsProps> = ({
  isPrivateMode,
  onTogglePrivateMode,
  onExportCSV,
  onResetData,
}) => {
  return (
    <div className="bg-slate-900 text-white rounded-xl p-6 shadow-sm border border-slate-800 border-l-4 border-l-red-600" id="security-notice-section">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        {/* Security & Confidentiality Policy */}
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-red-500" />
            <h3 className="font-bold text-sm sm:text-base text-white">
              Bảo Mật Dữ Liệu & Quy Chuẩn Hiển Thị HMB Miền Nam
            </h3>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Dữ liệu thi đua được trích xuất trực tiếp từ danh mục chỉ tiêu & kết quả thực hiện của công ty. 
            Khi trình chiếu tại các hội nghị hoặc màn hình Kiosk sảnh chung, bật <strong>Chế Độ Bảo Mật</strong> để ẩn thông tin doanh số thực thu nhạy cảm, chỉ hiển thị điểm số và thứ hạng thi đua.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onTogglePrivateMode}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 shadow-xs cursor-pointer ${
              isPrivateMode
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
            }`}
          >
            {isPrivateMode ? (
              <>
                <EyeOff className="w-4 h-4" />
                <span>Bảo Mật: Đang Ẩn Doanh Số</span>
              </>
            ) : (
              <>
                <Eye className="w-4 h-4 text-slate-400" />
                <span>Bảo Mật: Đang Hiển Thị Đầy Đủ</span>
              </>
            )}
          </button>

          <button
            onClick={onExportCSV}
            className="px-4 py-2 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-700 text-white transition-all flex items-center gap-2 shadow-xs active:scale-95 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Xuất Báo Cáo CSV</span>
          </button>

          <button
            onClick={onResetData}
            className="px-3 py-2 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all flex items-center gap-1.5 border border-slate-700 cursor-pointer"
            title="Khôi phục danh sách gốc ban đầu"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Khôi Phục Gốc</span>
          </button>
        </div>
      </div>
    </div>
  );
};
