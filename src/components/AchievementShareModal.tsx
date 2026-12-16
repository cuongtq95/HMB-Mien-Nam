import React, { useEffect, useState } from 'react';
import { X, Share2, Download, Info } from 'lucide-react';
import {
  ShareCardTarget,
  renderAchievementCardDataUrl,
  renderAchievementCardBlob,
  buildAchievementFilename,
  downloadBlob,
} from '../utils/achievementCard';

interface AchievementShareModalProps {
  target: ShareCardTarget | null;
  isOpen: boolean;
  onClose: () => void;
  onNotify?: (msg: string) => void;
}

const isInAppWebView = (): boolean =>
  typeof navigator !== 'undefined' && /Zalo|FBAN|FBAV|Line|Instagram/i.test(navigator.userAgent);

export const AchievementShareModal: React.FC<AchievementShareModalProps> = ({
  target,
  isOpen,
  onClose,
  onNotify,
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [showSaveHint, setShowSaveHint] = useState<boolean>(() => isInAppWebView());

  useEffect(() => {
    if (!isOpen || !target) {
      setPreviewUrl('');
      return;
    }
    setShowSaveHint(isInAppWebView());
    let cancelled = false;
    renderAchievementCardDataUrl(target)
      .then((url) => {
        if (!cancelled) setPreviewUrl(url);
      })
      .catch(() => {
        if (!cancelled) setPreviewUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, target]);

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

  if (!isOpen || !target) return null;

  const isNebiolina = target.kind === 'nebiolina';

  const handleDownload = async () => {
    try {
      setIsProcessing(true);
      const blob = await renderAchievementCardBlob(target);
      downloadBlob(blob, buildAchievementFilename(target));
      if (isInAppWebView()) {
        setShowSaveHint(true);
        onNotify?.('Nếu Zalo/trình duyệt không tự tải, hãy nhấn giữ trực tiếp vào ảnh để lưu về máy.');
      } else {
        onNotify?.('Đã lưu ảnh thẻ thành tích (PNG) về máy!');
      }
    } catch {
      setShowSaveHint(true);
      onNotify?.('Không thể tự động tải ảnh. Bạn có thể nhấn giữ trực tiếp vào ảnh phía trên để lưu về máy.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleShareImage = async () => {
    try {
      setIsProcessing(true);
      const blob = await renderAchievementCardBlob(target);
      const filename = buildAchievementFilename(target);
      const file = new File([blob], filename, { type: 'image/png' });

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: `Thành tích ${target.rep.name}`,
        });
        onNotify?.('Đã chia sẻ ảnh thành tích thành công!');
        return;
      }

      downloadBlob(blob, filename);
      setShowSaveHint(true);
      onNotify?.('Đã lưu ảnh thẻ thành tích (PNG) về máy. Nếu dùng Zalo/iPhone, hãy nhấn giữ vào ảnh để lưu.');
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setShowSaveHint(true);
        onNotify?.('Không thể chia sẻ trực tiếp. Hãy nhấn giữ trực tiếp vào ảnh hoặc dùng nút Lưu Ảnh.');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Chia sẻ thẻ thành tích ${target.rep.name}`}
    >
      <div
        className="bg-white rounded-t-2xl sm:rounded-2xl max-w-md w-full shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col border-t sm:border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle */}
        <div className="sm:hidden flex justify-center pt-1.5 pb-0.5 bg-white shrink-0">
          <div className="w-9 h-1 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="px-3.5 py-2 sm:px-4 sm:py-3 border-b border-slate-200 flex items-start sm:items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-black text-slate-900 leading-snug flex items-center gap-1.5">
              <Share2 className={`w-4 h-4 shrink-0 ${isNebiolina ? 'text-amber-800' : 'text-red-700'}`} aria-hidden="true" />
              <span>Thẻ Thành Tích</span>
            </h2>
            <p className="text-xs text-slate-600 whitespace-normal break-words leading-snug mt-0.5">
              {target.rep.name} · Hạng #{target.rep.currentRank}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 inline-flex items-center justify-center cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            aria-label="Đóng thẻ thành tích"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Preview Body */}
        <div className="flex-1 overflow-y-auto p-3.5 bg-slate-100/80 flex flex-col items-center gap-2.5">
          {previewUrl ? (
            <>
              <img
                src={previewUrl}
                alt={`Thẻ thành tích ${target.rep.name}`}
                className="w-full max-w-[340px] rounded-xl shadow-md border border-slate-200/80 bg-white select-auto"
              />
              <div
                className={`w-full max-w-[340px] rounded-xl border px-3 py-2 text-xs leading-relaxed flex items-start gap-2 ${
                  showSaveHint
                    ? 'bg-amber-50 border-amber-300 text-amber-950 font-semibold'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-800" aria-hidden="true" />
                <span>
                  Mẹo cho Zalo / iPhone: Nhấn giữ trực tiếp vào ảnh phía trên và chọn <strong>Lưu ảnh</strong> nếu trình duyệt không tự tải xuống.
                </span>
              </div>
            </>
          ) : (
            <div className="w-full max-w-[340px] aspect-[1080/1220] rounded-xl bg-slate-200/80 border border-slate-300 flex items-center justify-center p-4 text-center">
              <span className="text-xs font-semibold text-slate-700">Đang tạo ảnh PNG...</span>
            </div>
          )}
        </div>

        {/* Action Buttons: Save or Share Image Only */}
        <div className="px-3.5 pt-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] bg-white border-t border-slate-200 grid grid-cols-2 gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isProcessing}
            onClick={handleDownload}
            className="min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-extrabold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Lưu Ảnh</span>
          </button>

          <button
            type="button"
            disabled={isProcessing}
            onClick={handleShareImage}
            className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-extrabold text-white flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60 ${
              isNebiolina
                ? 'bg-amber-800 hover:bg-amber-900'
                : 'bg-red-700 hover:bg-red-800'
            }`}
          >
            <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isProcessing ? 'Đang tạo...' : 'Chia Sẻ Ảnh'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
