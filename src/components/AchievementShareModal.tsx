import React, { useEffect, useState } from 'react';
import { X, Share2, Download } from 'lucide-react';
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

export const AchievementShareModal: React.FC<AchievementShareModalProps> = ({
  target,
  isOpen,
  onClose,
  onNotify,
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    if (!isOpen || !target) {
      setPreviewUrl('');
      return;
    }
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
      onNotify?.('Đã lưu ảnh thẻ thành tích (PNG) về máy!');
    } catch {
      onNotify?.('Không thể lưu ảnh thẻ thành tích. Vui lòng thử lại.');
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
      onNotify?.('Đã lưu ảnh thẻ thành tích (PNG) về máy để bạn chia sẻ.');
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        onNotify?.('Không thể chia sẻ trực tiếp. Vui lòng dùng nút Lưu Ảnh.');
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
        <div className="sm:hidden flex justify-center pt-2 pb-1 bg-white shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
              <Share2 className={`w-4 h-4 ${isNebiolina ? 'text-amber-600' : 'text-red-600'}`} />
              <span>Thẻ Thành Tích</span>
            </h3>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">
              {target.rep.name} · Hạng #{target.rep.currentRank}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 inline-flex items-center justify-center cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Preview Body */}
        <div className="flex-1 overflow-y-auto p-3.5 bg-slate-100/80 flex flex-col items-center gap-2.5">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt={`Thẻ thành tích ${target.rep.name}`}
              className="w-full max-w-[340px] rounded-xl shadow-md border border-slate-200/80 bg-white"
            />
          ) : (
            <div className="w-full max-w-[340px] aspect-[1080/1220] rounded-xl bg-slate-200/70 animate-pulse border border-slate-200/80" />
          )}
        </div>

        {/* Action Buttons: Save or Share Image Only */}
        <div className="p-3.5 bg-white border-t border-slate-200 grid grid-cols-2 gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isProcessing}
            onClick={handleDownload}
            className="min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-extrabold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Lưu Ảnh</span>
          </button>

          <button
            type="button"
            disabled={isProcessing}
            onClick={handleShareImage}
            className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-extrabold text-white flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-all cursor-pointer ${
              isNebiolina
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-red-600 hover:bg-red-700'
            }`}
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span>{isProcessing ? 'Đang tạo...' : 'Chia Sẻ Ảnh'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
