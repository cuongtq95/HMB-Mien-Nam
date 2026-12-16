import React, { useState, useMemo, useEffect } from 'react';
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
  Eye,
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
      badgeClass: 'bg-rose-100 border-rose-300 text-rose-900 font-extrabold',
      dotColor: 'bg-rose-700',
      iconName: 'x-circle',
    };
  }
  if (stockQty < 50) {
    return {
      status: 'OUT_OF_STOCK_SOON',
      label: 'Sắp hết',
      badgeClass: 'bg-rose-50 border-rose-200 text-rose-800 font-extrabold',
      dotColor: 'bg-rose-600',
      iconName: 'alert-triangle',
    };
  }
  if (stockQty < 100) {
    return {
      status: 'LOW_STOCK',
      label: 'Còn ít',
      badgeClass: 'bg-amber-50 border-amber-300 text-amber-950 font-extrabold',
      dotColor: 'bg-amber-600',
      iconName: 'alert-circle',
    };
  }
  return {
    status: 'IN_STOCK',
    label: 'Còn hàng',
    badgeClass: 'bg-emerald-50 border-emerald-200 text-emerald-900 font-extrabold',
    dotColor: 'bg-emerald-700',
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
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK_SOON' | 'OUT_OF_STOCK'
  >('ALL');
  const [previewImage, setPreviewImage] = useState<{ name: string; url: string } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewImage) setPreviewImage(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, previewImage]);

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
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs"
        id="gift-list-modal"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="gift-list-modal-title"
      >
        <div
          className="bg-white rounded-t-2xl sm:rounded-2xl max-w-4xl w-full border-t sm:border border-slate-200 shadow-2xl overflow-hidden max-h-[94dvh] sm:max-h-[92vh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header Bar */}
          <div className="bg-red-700 text-white px-3.5 py-2.5 sm:p-5 flex items-start sm:items-center justify-between gap-2.5 sm:gap-3 shrink-0 border-b border-red-800">
            <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
              <div className="p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl bg-white/15 text-white shrink-0">
                <Gift className="w-4 h-4 sm:w-6 sm:h-6" />
              </div>
              <div className="min-w-0">
                <h2
                  id="gift-list-modal-title"
                  className="font-black text-base sm:text-xl tracking-tight text-white leading-snug break-words"
                >
                  Danh Sách Quà Tặng ({campaignLabel})
                </h2>
                <p className="text-xs text-red-50 mt-0.5 flex items-center gap-1.5 flex-wrap leading-snug">
                  <span>Tồn kho quà tặng &amp; POSM · HMB Miền Nam</span>
                  {lastSyncTime && (
                    <span className="text-xs text-white bg-red-900/70 px-1.5 sm:px-2 py-0.5 rounded font-medium">
                      Cập nhật: {lastSyncTime.toLocaleTimeString('vi-VN')}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] rounded-xl text-white hover:bg-white/20 transition-colors cursor-pointer shrink-0"
              title="Đóng danh sách quà tặng"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Subheader */}
          <div className="bg-slate-100 px-3.5 sm:px-6 py-2 sm:py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 text-xs text-slate-800 font-bold">
              <PackageCheck className="w-4 h-4 text-red-700 shrink-0" />
              <span>Danh mục vật phẩm ({giftInventory.length} mặt hàng)</span>
            </div>
            <div className="text-xs text-slate-600 font-medium tabular-nums">
              Hiển thị <strong className="text-slate-900">{filteredInventory.length}</strong> / {giftInventory.length}
            </div>
          </div>

          {/* Modal Body */}
          <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-6 bg-slate-50 space-y-4">
            {/* Search & Filter Controls */}
            <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Tìm tên quà tặng..."
                  aria-label="Tìm tên quà tặng"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm bg-slate-50 text-slate-900 placeholder:text-slate-600 border border-slate-300 rounded-xl focus:border-slate-900 font-medium"
                />
              </div>

              {/* Status Filter Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-700 font-bold flex items-center gap-1 mr-1">
                  <Filter className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                  <span>Trạng thái:</span>
                </span>
                <button
                  type="button"
                  onClick={() => setStatusFilter('ALL')}
                  className={`min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    statusFilter === 'ALL'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  Tất cả
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('IN_STOCK')}
                  className={`min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                    statusFilter === 'IN_STOCK'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-emerald-50 text-emerald-900 border border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full inline-block ${statusFilter === 'IN_STOCK' ? 'bg-white' : 'bg-emerald-700'}`} />
                  <span>Còn hàng</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('LOW_STOCK')}
                  className={`min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                    statusFilter === 'LOW_STOCK'
                      ? 'bg-amber-800 text-white'
                      : 'bg-amber-50 text-amber-950 border border-amber-300 hover:bg-amber-100'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full inline-block ${statusFilter === 'LOW_STOCK' ? 'bg-white' : 'bg-amber-600'}`} />
                  <span>Còn ít</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('OUT_OF_STOCK_SOON')}
                  className={`min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                    statusFilter === 'OUT_OF_STOCK_SOON'
                      ? 'bg-rose-700 text-white'
                      : 'bg-rose-50 text-rose-900 border border-rose-200 hover:bg-rose-100'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full inline-block ${statusFilter === 'OUT_OF_STOCK_SOON' ? 'bg-white' : 'bg-rose-600'}`} />
                  <span>Sắp hết</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('OUT_OF_STOCK')}
                  className={`min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                    statusFilter === 'OUT_OF_STOCK'
                      ? 'bg-rose-800 text-white'
                      : 'bg-rose-100 text-rose-900 border border-rose-300 hover:bg-rose-200'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full inline-block ${statusFilter === 'OUT_OF_STOCK' ? 'bg-white' : 'bg-rose-700'}`} />
                  <span>Hết hàng</span>
                </button>
              </div>
            </div>

            {/* Mobile Card List View */}
            <div className="block md:hidden space-y-2.5">
              {filteredInventory.map((item) => {
                const statusInfo = getGiftStockStatus(item.stockQty);
                const previewUrl =
                  item.image ||
                  (item.driveId ? `https://lh3.googleusercontent.com/d/${item.driveId}` : '');

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        disabled={!previewUrl}
                        onClick={() => {
                          if (previewUrl) {
                            setPreviewImage({
                              name: item.productName,
                              url: previewUrl,
                            });
                          }
                        }}
                        className={`w-14 h-14 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden relative ${
                          previewUrl ? 'cursor-pointer active:scale-95' : 'cursor-default'
                        }`}
                        aria-label={previewUrl ? `Xem ảnh ${item.productName}` : item.productName}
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
                              <Eye className="w-4 h-4 opacity-90" />
                            </div>
                          </>
                        ) : (
                          <span className="text-2xl">{item.icon || '🎁'}</span>
                        )}
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded tabular-nums">
                            #{item.stt}
                          </span>
                          <span className="text-xs font-medium text-slate-600">
                            ĐVT: <strong className="text-slate-900">{item.unit || 'Cái'}</strong>
                          </span>
                        </div>

                        <h3 className="font-bold text-slate-900 text-sm leading-snug whitespace-normal break-words">
                          {item.productName}
                        </h3>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${statusInfo.badgeClass}`}
                      >
                        {statusInfo.iconName === 'x-circle' && (
                          <XCircle className="w-3.5 h-3.5 text-rose-800 shrink-0" />
                        )}
                        {statusInfo.iconName === 'alert-triangle' && (
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-700 shrink-0" />
                        )}
                        {statusInfo.iconName === 'alert-circle' && (
                          <AlertCircle className="w-3.5 h-3.5 text-amber-800 shrink-0" />
                        )}
                        {statusInfo.iconName === 'check' && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        )}
                        <span>{statusInfo.label}</span>
                      </span>

                      {previewUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewImage({
                              name: item.productName,
                              url: previewUrl,
                            });
                          }}
                          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold bg-red-50 text-red-800 border border-red-200 active:scale-95 transition-transform shrink-0 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 shrink-0" />
                          <span>Xem Ảnh</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {filteredInventory.length === 0 && (
                <div className="p-6 text-center text-slate-600 text-sm font-medium bg-white rounded-xl border border-slate-200">
                  Không tìm thấy quà tặng phù hợp.
                </div>
              )}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 text-xs font-extrabold uppercase tracking-wider border-b border-slate-200">
                      <th scope="col" className="py-3 px-4 text-center w-14">STT</th>
                      <th scope="col" className="py-3 px-4">Tên Sản Phẩm / Quà Tặng</th>
                      <th scope="col" className="py-3 px-4 text-center w-24">ĐVT</th>
                      <th scope="col" className="py-3 px-4 text-center w-32">Hình Ảnh</th>
                      <th scope="col" className="py-3 px-4 text-center w-40">Trạng Thái Tồn Kho</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredInventory.map((item) => {
                      const statusInfo = getGiftStockStatus(item.stockQty);
                      const previewUrl =
                        item.image ||
                        (item.driveId ? `https://lh3.googleusercontent.com/d/${item.driveId}` : '');

                      return (
                        <tr key={item.id} className="hover:bg-red-50/40 transition-colors">
                          <td className="py-3 px-4 text-center font-bold text-slate-700 font-mono tabular-nums">
                            {item.stt}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                disabled={!previewUrl}
                                onClick={() => {
                                  if (previewUrl) {
                                    setPreviewImage({
                                      name: item.productName,
                                      url: previewUrl,
                                    });
                                  }
                                }}
                                className={`w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden relative group ${
                                  previewUrl ? 'cursor-pointer hover:border-red-400' : 'cursor-default'
                                }`}
                                title={previewUrl ? 'Nhấp để xem ảnh lớn' : ''}
                                aria-label={previewUrl ? `Xem ảnh ${item.productName}` : item.productName}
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
                              </button>

                              <span className="font-extrabold text-slate-900 text-sm whitespace-normal break-words">
                                {item.productName}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center font-bold text-slate-700 text-xs">
                            {item.unit || 'Cái'}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {previewUrl ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setPreviewImage({
                                    name: item.productName,
                                    url: previewUrl,
                                  });
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200 hover:bg-slate-200 transition-colors cursor-pointer"
                                title="Xem hình ảnh vật phẩm"
                              >
                                <Eye className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                                <span>Xem Ảnh</span>
                              </button>
                            ) : (
                              <span className="text-slate-600 text-xs">--</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center">
                              <span
                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs border ${statusInfo.badgeClass}`}
                              >
                                {statusInfo.iconName === 'x-circle' && (
                                  <XCircle className="w-3.5 h-3.5 text-rose-800 shrink-0" />
                                )}
                                {statusInfo.iconName === 'alert-triangle' && (
                                  <AlertTriangle className="w-3.5 h-3.5 text-rose-700 shrink-0" />
                                )}
                                {statusInfo.iconName === 'alert-circle' && (
                                  <AlertCircle className="w-3.5 h-3.5 text-amber-800 shrink-0" />
                                )}
                                {statusInfo.iconName === 'check' && (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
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
                <div className="p-8 text-center text-slate-600 text-sm font-medium">
                  Không tìm thấy sản phẩm quà tặng phù hợp với bộ lọc hiện tại.
                </div>
              )}
            </div>

            {/* Status Explanation Card */}
            <div className="bg-slate-100 border border-slate-200 rounded-xl p-3.5 sm:p-4 text-xs text-slate-700 space-y-2.5">
              <div className="flex items-center gap-2 font-black text-slate-900 text-xs sm:text-sm">
                <Info className="w-4 h-4 text-red-700 shrink-0" />
                <span>Quy Chuẩn Định Danh Trạng Thái Tồn Kho:</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-700 shrink-0" />
                  <div>
                    <strong className="text-emerald-900 block">Còn hàng:</strong>
                    <span className="text-slate-600">Sẵn sàng cấp phát</span>
                  </div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-amber-600 shrink-0" />
                  <div>
                    <strong className="text-amber-900 block">Còn ít:</strong>
                    <span className="text-slate-600">Số lượng có hạn</span>
                  </div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-600 shrink-0" />
                  <div>
                    <strong className="text-rose-800 block">Sắp hết:</strong>
                    <span className="text-slate-600">Ưu tiên duyệt đơn</span>
                  </div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-700 shrink-0" />
                  <div>
                    <strong className="text-rose-900 block">Hết hàng:</strong>
                    <span className="text-slate-600">Tạm ngưng cấp phát</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:p-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="text-xs text-slate-600 whitespace-normal break-words">
              <span>HMB Miền Nam · {campaignLabel}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  window.print();
                }}
                className="hidden sm:inline-flex min-h-[40px] px-3.5 py-1.5 text-xs font-bold text-slate-800 bg-white border border-slate-300 rounded-xl hover:bg-slate-100 items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>In Danh Sách</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] sm:min-h-[40px] px-5 py-2 text-xs sm:text-sm font-bold text-white bg-red-700 hover:bg-red-800 rounded-xl transition-colors cursor-pointer active:scale-95"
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
          role="dialog"
          aria-modal="true"
          aria-label={`Xem hình ảnh ${previewImage.name}`}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl p-4 flex flex-col gap-3 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-200">
              <h3 className="font-extrabold text-sm text-slate-900 whitespace-normal break-words leading-snug">
                {previewImage.name}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-xl text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer shrink-0"
                aria-label="Đóng xem ảnh"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative bg-slate-50 rounded-xl overflow-hidden min-h-[220px] max-h-[380px] sm:max-h-[420px] flex items-center justify-center border border-slate-200">
              <img
                src={previewImage.url}
                alt={previewImage.name}
                referrerPolicy="no-referrer"
                className="max-h-[360px] sm:max-h-[400px] w-auto max-w-full object-contain rounded-lg"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="min-h-[44px] sm:min-h-[38px] px-4 py-2 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer active:scale-95"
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
