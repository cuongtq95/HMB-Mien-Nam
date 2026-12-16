import React, { useState, useMemo } from 'react';
import { GiftInventoryItem, INITIAL_GIFT_INVENTORY } from '../data/giftInventoryData';
import {
  Gift,
  X,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  XCircle,
  Search,
  Printer,
  Filter,
  Info,
  PackageCheck,
  Eye
} from 'lucide-react';

interface GiftListModalProps {
  isOpen: boolean;
  onClose: () => void;
  salesReps?: any[];
  initialSelectedRepId?: string;
  isPrivateMode?: boolean;
  giftInventory?: GiftInventoryItem[];
  lastSyncTime?: Date | null;
  campaignLabel?: string;
}

export type StockStatusType = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK_SOON' | 'OUT_OF_STOCK';

export function getGiftStockStatus(stockQty: number): {
  status: StockStatusType;
  label: string;
  badgeClass: string;
  dotColor: string;
  iconName: 'check' | 'alert-circle' | 'alert-triangle' | 'x-circle';
} {
  if (stockQty < 10) {
    return {
      status: 'OUT_OF_STOCK',
      label: 'Hết hàng',
      badgeClass: 'bg-rose-100 border-rose-300 text-rose-800 font-extrabold',
      dotColor: 'bg-rose-600',
      iconName: 'x-circle',
    };
  }
  if (stockQty < 50) {
    return {
      status: 'OUT_OF_STOCK_SOON',
      label: 'Sắp hết',
      badgeClass: 'bg-rose-50 border-rose-200 text-rose-700 font-extrabold',
      dotColor: 'bg-rose-500',
      iconName: 'alert-triangle',
    };
  }
  if (stockQty < 100) {
    return {
      status: 'LOW_STOCK',
      label: 'Còn ít',
      badgeClass: 'bg-amber-50 border-amber-300 text-amber-800 font-extrabold',
      dotColor: 'bg-amber-500',
      iconName: 'alert-circle',
    };
  }
  return {
    status: 'IN_STOCK',
    label: 'Còn hàng',
    badgeClass: 'bg-emerald-50 border-emerald-200 text-emerald-800 font-extrabold',
    dotColor: 'bg-emerald-500',
    iconName: 'check',
  };
}

export const GiftListModal: React.FC<GiftListModalProps> = ({
  isOpen,
  onClose,
  giftInventory = INITIAL_GIFT_INVENTORY,
  lastSyncTime,
  campaignLabel = 'T8 - T10',
}) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK_SOON' | 'OUT_OF_STOCK'>('ALL');
  const [previewImage, setPreviewImage] = useState<{ name: string; url: string } | null>(null);

  // Filtered inventory list
  const filteredInventory = useMemo(() => {
    return giftInventory.filter((item) => {
      const matchSearch = item.productName
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

      if (!matchSearch) return false;

      const statusInfo = getGiftStockStatus(item.stockQty);
      if (statusFilter !== 'ALL' && statusInfo.status !== statusFilter) {
        return false;
      }

      return true;
    });
  }, [giftInventory, searchTerm, statusFilter]);

  if (!isOpen) return null;

  return (
    <>
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
        id="gift-list-modal"
      >
        <div className="bg-white rounded-2xl max-w-4xl w-full border border-slate-200 shadow-2xl overflow-hidden my-auto max-h-[96vh] sm:max-h-[92vh] flex flex-col transform transition-all">
          {/* Header Bar */}
          <div className="bg-red-600 text-white p-3.5 sm:p-5 flex items-center justify-between shrink-0 border-b border-red-700">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="p-2 sm:p-2.5 rounded-xl bg-white/20 backdrop-blur-xs text-white shadow-inner shrink-0">
                <Gift className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="min-w-0">
                <h3 className="font-black text-sm sm:text-lg md:text-xl tracking-tight text-white flex items-center gap-2 leading-tight">
                  Danh Sách Quà Tặng ({campaignLabel})
                </h3>
                <p className="text-[11px] sm:text-xs text-red-100 mt-0.5 flex items-center gap-1.5 flex-wrap leading-tight">
                  <span>Tồn kho quà tặng &amp; POSM • HMB Miền Nam</span>
                  {lastSyncTime && (
                    <span className="text-[10px] sm:text-[11px] text-white/90 bg-red-800/60 px-1.5 py-0.2 rounded font-medium">
                      Cập nhật: {lastSyncTime.toLocaleTimeString('vi-VN')}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <button
                onClick={onClose}
                className="p-1.5 sm:p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/20 transition-colors cursor-pointer"
                title="Đóng danh sách quà tặng"
                aria-label="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Subheader */}
          <div className="bg-slate-100 px-3.5 sm:px-6 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-1.5 shrink-0">
            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-700 font-bold">
              <PackageCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-600 shrink-0" />
              <span>Danh mục vật phẩm ({giftInventory.length} mặt hàng)</span>
            </div>
            <div className="text-[11px] sm:text-xs text-slate-500 font-medium">
              Hiển thị <strong>{filteredInventory.length}</strong> / {giftInventory.length}
            </div>
          </div>

          {/* Modal Body */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-6 bg-slate-50 space-y-3 sm:space-y-4">
            {/* Search & Filter Controls */}
            <div className="bg-white p-3 sm:p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2.5 sm:space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3">
                {/* Search Box */}
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Tìm tên quà tặng..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-red-500 font-medium"
                  />
                </div>
              </div>

              {/* Status Filter Buttons */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                <span className="text-[11px] sm:text-xs text-slate-500 font-bold flex items-center gap-1 mr-1">
                  <Filter className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  <span>Trạng thái:</span>
                </span>
                <button
                  onClick={() => setStatusFilter('ALL')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                    statusFilter === 'ALL'
                      ? 'bg-slate-800 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Tất cả
                </button>
                <button
                  onClick={() => setStatusFilter('IN_STOCK')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    statusFilter === 'IN_STOCK'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                  <span>Còn hàng</span>
                </button>
                <button
                  onClick={() => setStatusFilter('LOW_STOCK')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    statusFilter === 'LOW_STOCK'
                      ? 'bg-amber-600 text-white shadow-2xs'
                      : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
                  <span>Còn ít</span>
                </button>
                <button
                  onClick={() => setStatusFilter('OUT_OF_STOCK_SOON')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    statusFilter === 'OUT_OF_STOCK_SOON'
                      ? 'bg-rose-600 text-white shadow-2xs'
                      : 'bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" />
                  <span>Sắp hết</span>
                </button>
                <button
                  onClick={() => setStatusFilter('OUT_OF_STOCK')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    statusFilter === 'OUT_OF_STOCK'
                      ? 'bg-rose-700 text-white shadow-2xs'
                      : 'bg-rose-100 text-rose-800 border border-rose-300 hover:bg-rose-200'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-rose-600 inline-block" />
                  <span>Hết hàng</span>
                </button>
              </div>
            </div>

            {/* Mobile Card List View (Visible on small screens) */}
            <div className="block md:hidden space-y-2.5">
              {filteredInventory.map((item) => {
                const statusInfo = getGiftStockStatus(item.stockQty);
                const previewUrl = item.image || (item.driveId ? `https://lh3.googleusercontent.com/d/${item.driveId}` : '');

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-xl border border-slate-200 p-3 shadow-2xs space-y-2.5"
                  >
                    <div className="flex items-start gap-3">
                      {/* Image Thumbnail */}
                      <div
                        onClick={() => {
                          if (previewUrl) {
                            setPreviewImage({
                              name: item.productName,
                              url: previewUrl,
                            });
                          }
                        }}
                        className={`w-14 h-14 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden relative ${
                          previewUrl ? 'cursor-pointer active:scale-95' : ''
                        }`}
                      >
                        {item.image ? (
                          <>
                            <img
                              src={item.image}
                              alt={item.productName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain p-0.5"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                                const parent = (e.target as HTMLElement).parentElement;
                                if (parent) {
                                  const fallback = parent.querySelector('.fallback-icon') as HTMLElement;
                                  if (fallback) fallback.style.display = 'flex';
                                }
                              }}
                            />
                            <div className="fallback-icon hidden w-full h-full items-center justify-center text-xl">
                              {item.icon || '🎁'}
                            </div>
                            <div className="absolute inset-0 bg-black/20 flex items-center justify-center text-white">
                              <Eye className="w-4 h-4 opacity-80" />
                            </div>
                          </>
                        ) : (
                          <span className="text-2xl">{item.icon || '🎁'}</span>
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="font-mono text-[10px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                            #{item.stt}
                          </span>
                          <span className="text-[10px] font-medium text-slate-500">
                            ĐVT: <strong>{item.unit || 'Cái'}</strong>
                          </span>
                        </div>

                        <h4 className="font-bold text-slate-900 text-xs sm:text-sm leading-snug">
                          {item.productName}
                        </h4>
                      </div>
                    </div>

                    {/* Card Actions & Status Footer */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusInfo.badgeClass}`}
                        >
                          {statusInfo.iconName === 'x-circle' && (
                            <XCircle className="w-3 h-3 text-rose-700 shrink-0" />
                          )}
                          {statusInfo.iconName === 'alert-triangle' && (
                            <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
                          )}
                          {statusInfo.iconName === 'alert-circle' && (
                            <AlertCircle className="w-3 h-3 text-amber-600 shrink-0" />
                          )}
                          {statusInfo.iconName === 'check' && (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                          )}
                          <span>{statusInfo.label}</span>
                        </span>
                      </div>

                      {previewUrl && (
                        <button
                          onClick={() => {
                            setPreviewImage({
                              name: item.productName,
                              url: previewUrl,
                            });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-red-50 text-red-700 border border-red-200 active:scale-95 transition-transform shrink-0"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Xem Ảnh</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {filteredInventory.length === 0 && (
                <div className="p-6 text-center text-slate-400 text-xs font-medium bg-white rounded-xl border border-slate-200">
                  Không tìm thấy quà tặng phù hợp.
                </div>
              )}
            </div>

            {/* Desktop Table View (Hidden on mobile, visible on md+) */}
            <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 text-xs font-extrabold uppercase tracking-wider border-b border-slate-200">
                      <th className="py-3 px-4 text-center w-14">STT</th>
                      <th className="py-3 px-4">Tên Sản Phẩm / Quà Tặng</th>
                      <th className="py-3 px-4 text-center w-24">ĐVT</th>
                      <th className="py-3 px-4 text-center w-32">Hình Ảnh</th>
                      <th className="py-3 px-4 text-center w-40">Trạng Thái Tồn Kho</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredInventory.map((item) => {
                      const statusInfo = getGiftStockStatus(item.stockQty);
                      const previewUrl = item.image || (item.driveId ? `https://lh3.googleusercontent.com/d/${item.driveId}` : '');
                      
                      return (
                        <tr key={item.id} className="hover:bg-red-50/40 transition-colors">
                          <td className="py-3 px-4 text-center font-bold text-slate-500">
                            {item.stt}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              {/* Thumbnail preview / Icon */}
                              <div 
                                onClick={() => {
                                  if (previewUrl) {
                                    setPreviewImage({
                                      name: item.productName,
                                      url: previewUrl,
                                    });
                                  }
                                }}
                                className={`w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden relative group ${
                                  previewUrl ? 'cursor-pointer hover:border-red-400 hover:shadow-xs' : ''
                                }`}
                                title={previewUrl ? 'Nhấp để xem ảnh lớn' : ''}
                              >
                                {item.image ? (
                                  <>
                                    <img
                                      src={item.image}
                                      alt={item.productName}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-contain p-0.5 group-hover:scale-105 transition-transform"
                                      onError={(e) => {
                                        (e.target as HTMLImageElement).style.display = 'none';
                                        const parent = (e.target as HTMLElement).parentElement;
                                        if (parent) {
                                          const fallback = parent.querySelector('.fallback-icon') as HTMLElement;
                                          if (fallback) fallback.style.display = 'flex';
                                        }
                                      }}
                                    />
                                    <div className="fallback-icon hidden w-full h-full items-center justify-center text-xl">
                                      {item.icon || '🎁'}
                                    </div>
                                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white">
                                      <Eye className="w-4 h-4" />
                                    </div>
                                  </>
                                ) : (
                                  <span className="text-2xl">{item.icon || '🎁'}</span>
                                )}
                              </div>

                              <div>
                                <span className="font-extrabold text-slate-900 text-sm block">
                                  {item.productName}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center font-bold text-slate-700">
                            {item.unit || 'Cái'}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {previewUrl ? (
                              <button
                                onClick={() => {
                                  setPreviewImage({
                                    name: item.productName,
                                    url: previewUrl,
                                  });
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 transition-colors cursor-pointer shadow-2xs"
                                title="Xem hình ảnh vật phẩm"
                              >
                                <Eye className="w-3.5 h-3.5 text-slate-600" />
                                <span>Xem Ảnh</span>
                              </button>
                            ) : (
                              <span className="text-slate-400 text-xs italic">--</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center">
                              <span
                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs border ${statusInfo.badgeClass}`}
                              >
                                {statusInfo.iconName === 'x-circle' && (
                                  <XCircle className="w-3.5 h-3.5 text-rose-700 shrink-0" />
                                )}
                                {statusInfo.iconName === 'alert-triangle' && (
                                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                )}
                                {statusInfo.iconName === 'alert-circle' && (
                                  <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                )}
                                {statusInfo.iconName === 'check' && (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                )}
                                <span>{statusInfo.label}</span>
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {filteredInventory.length === 0 && (
                <div className="p-8 text-center text-slate-400 text-xs font-medium">
                  Không tìm thấy sản phẩm quà tặng phù hợp với bộ lọc hiện tại.
                </div>
              )}
            </div>

            {/* Status Explanation Card */}
            <div className="bg-slate-100 border border-slate-200 rounded-xl p-3 sm:p-4 text-xs text-slate-700 space-y-2">
              <div className="flex items-center gap-2 font-black text-slate-900 text-xs sm:text-sm">
                <Info className="w-4 h-4 text-red-600 shrink-0" />
                <span>Quy Chuẩn Định Danh Trạng Thái Tồn Kho:</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 shrink-0" />
                  <div>
                    <strong className="text-emerald-800 block">Còn hàng:</strong>
                    <span className="text-slate-500">Sẵn sàng cấp phát</span>
                  </div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-amber-500 shrink-0" />
                  <div>
                    <strong className="text-amber-800 block">Còn ít:</strong>
                    <span className="text-slate-500">Số lượng có hạn</span>
                  </div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-500 shrink-0" />
                  <div>
                    <strong className="text-rose-800 block">Sắp hết:</strong>
                    <span className="text-slate-500">Ưu tiên duyệt đơn</span>
                  </div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-600 shrink-0" />
                  <div>
                    <strong className="text-rose-900 block">Hết hàng:</strong>
                    <span className="text-slate-500">Tạm ngưng cấp phát</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-slate-50 p-3 sm:p-4 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
            <div className="text-[11px] sm:text-xs text-slate-500 truncate">
              <span>HMB Miền Nam • {campaignLabel}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => {
                  window.print();
                }}
                className="hidden sm:inline-flex px-3.5 py-1.5 text-xs font-bold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>In Danh Sách</span>
              </button>
              <button
                onClick={onClose}
                className="px-4 sm:px-5 py-1.5 sm:py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors cursor-pointer shadow-xs active:scale-95"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox Image Preview Modal */}
      {previewImage && (
        <div 
          className="fixed inset-0 z-60 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm"
          onClick={() => setPreviewImage(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl p-3.5 sm:p-4 flex flex-col gap-3 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 truncate">
                {previewImage.name}
              </h4>
              <button
                onClick={() => setPreviewImage(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative bg-slate-50 rounded-xl overflow-hidden min-h-[220px] max-h-[380px] sm:max-h-[420px] flex items-center justify-center border border-slate-200">
              <img
                src={previewImage.url}
                alt={previewImage.name}
                referrerPolicy="no-referrer"
                className="max-h-[360px] sm:max-h-[400px] w-auto max-w-full object-contain rounded-lg shadow-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                onClick={() => setPreviewImage(null)}
                className="px-4 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer active:scale-95"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
