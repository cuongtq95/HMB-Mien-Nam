import React, { useEffect, useMemo, useState } from 'react';
import { X, Share2, Download, Trophy, MapPin, Globe, Award, Info } from 'lucide-react';
import { SalesRep, NebiolinaRep } from '../types';
import {
  TopShareTarget,
  getCampaignShareMeta,
  renderTopRankingCardDataUrl,
  renderTopRankingCardBlob,
  buildTopRankingFilename,
  downloadBlob,
} from '../utils/achievementCard';

interface TopShareModalProps {
  isOpen: boolean;
  campaign: 'nebiolina' | 'general_d2' | 'general';
  initialRegion?: string;
  initialHonoreesMode?: boolean;
  periodLabel: string;
  isPrivateMode: boolean;
  salesReps?: SalesRep[];
  nebiolinaReps?: NebiolinaRep[];
  onClose: () => void;
  onNotify?: (msg: string) => void;
}

const STANDARD_REGIONS: { id: string; label: string }[] = [
  { id: 'Hồ Chí Minh 1', label: 'Hồ Chí Minh 1' },
  { id: 'Hồ Chí Minh 2', label: 'Hồ Chí Minh 2' },
  { id: 'Miền Trung', label: 'Miền Trung' },
  { id: 'Miền Tây', label: 'Miền Tây' },
  { id: 'Nam Miền Trung Tây Nguyên', label: 'Nam Miền Trung Tây Nguyên' },
];

const isInAppWebView = (): boolean =>
  typeof navigator !== 'undefined' && /Zalo|FBAN|FBAV|Line|Instagram/i.test(navigator.userAgent);

export const TopShareModal: React.FC<TopShareModalProps> = ({
  isOpen,
  campaign,
  initialRegion = 'ALL',
  initialHonoreesMode = false,
  periodLabel,
  isPrivateMode,
  salesReps,
  nebiolinaReps,
  onClose,
  onNotify,
}) => {
  const isNebiolina = campaign === 'nebiolina';
  const [honoreesMode, setHonoreesMode] = useState<boolean>(
    Boolean(isNebiolina && initialHonoreesMode)
  );
  const [scopeRegion, setScopeRegion] = useState<string>(initialRegion || 'ALL');
  const [topCount, setTopCount] = useState<3 | 5 | 10>(5);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [showSaveHint, setShowSaveHint] = useState<boolean>(() => isInAppWebView());

  // Compute available regions with rep counts from live campaign data
  const regionOptions = useMemo(() => {
    const rawList: { name: string; region: string }[] = isNebiolina
      ? (nebiolinaReps ?? []).filter((r) => r.name && r.name.trim() !== '' && r.name.trim() !== '(Trống)')
      : (salesReps ?? []).filter((r) => r.name && r.name.trim() !== '' && !r.name.toLowerCase().includes('trống'));

    const counts = new Map<string, number>();
    rawList.forEach((r) => {
      if (r.region) {
        counts.set(r.region, (counts.get(r.region) ?? 0) + 1);
      }
    });

    const ordered: { id: string; label: string; count: number }[] = [];
    STANDARD_REGIONS.forEach((reg) => {
      const c = counts.get(reg.id) ?? 0;
      if (c > 0) {
        ordered.push({ id: reg.id, label: reg.label, count: c });
        counts.delete(reg.id);
      }
    });
    counts.forEach((c, id) => {
      if (c > 0) ordered.push({ id, label: id, count: c });
    });

    return {
      totalCount: rawList.length,
      regions: ordered,
    };
  }, [isNebiolina, nebiolinaReps, salesReps]);

  // Sync mode & initialRegion whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setShowSaveHint(isInAppWebView());
    if (isNebiolina && initialHonoreesMode && (!initialRegion || initialRegion === 'ALL')) {
      setHonoreesMode(true);
      setScopeRegion('ALL');
      return;
    }
    setHonoreesMode(false);
    if (
      initialRegion &&
      initialRegion !== 'ALL' &&
      regionOptions.regions.some((r) => r.id === initialRegion)
    ) {
      setScopeRegion(initialRegion);
    } else {
      setScopeRegion('ALL');
    }
  }, [isOpen, isNebiolina, initialHonoreesMode, initialRegion, regionOptions.regions]);

  const shareTarget: TopShareTarget = useMemo(
    () => ({
      campaign,
      scopeRegion: honoreesMode ? 'ALL' : scopeRegion,
      topCount,
      honoreesMode: isNebiolina && honoreesMode,
      periodLabel,
      isPrivateMode,
      salesReps,
      nebiolinaReps,
    }),
    [
      campaign,
      scopeRegion,
      topCount,
      isNebiolina,
      honoreesMode,
      periodLabel,
      isPrivateMode,
      salesReps,
      nebiolinaReps,
    ]
  );

  // Render PNG preview whenever options change
  useEffect(() => {
    if (!isOpen) {
      setPreviewUrl('');
      return;
    }
    let cancelled = false;
    renderTopRankingCardDataUrl(shareTarget)
      .then((url) => {
        if (!cancelled) setPreviewUrl(url);
      })
      .catch(() => {
        if (!cancelled) setPreviewUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, shareTarget]);

  // Lock body scroll & Escape key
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

  const isHonoreesActive = isNebiolina && honoreesMode;
  const isOverall = !isHonoreesActive && scopeRegion === 'ALL';
  const isRegional = !isHonoreesActive && scopeRegion !== 'ALL';
  const campaignMeta = getCampaignShareMeta(campaign);

  const handleDownload = async () => {
    try {
      setIsProcessing(true);
      const blob = await renderTopRankingCardBlob(shareTarget);
      downloadBlob(blob, buildTopRankingFilename(shareTarget));
      if (isInAppWebView()) {
        setShowSaveHint(true);
        onNotify?.('Nếu Zalo/trình duyệt không tự tải, hãy nhấn giữ trực tiếp vào ảnh để lưu về máy.');
      } else {
        onNotify?.(
          isHonoreesActive
            ? 'Đã lưu ảnh vinh danh Top 4 Nebiolina (PNG) về máy!'
            : 'Đã lưu ảnh bảng xếp hạng Top (PNG) về máy!'
        );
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
      const blob = await renderTopRankingCardBlob(shareTarget);
      const filename = buildTopRankingFilename(shareTarget);
      const file = new File([blob], filename, { type: 'image/png' });

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: isHonoreesActive
            ? 'Vinh Danh Top 4 TDV Đạt Giải Nebiolina'
            : isOverall
            ? `Top ${topCount} Toàn Miền Nam`
            : `Top ${topCount} Khu vực ${scopeRegion}`,
        });
        onNotify?.('Đã chia sẻ ảnh thành công!');
        return;
      }

      downloadBlob(blob, filename);
      setShowSaveHint(true);
      onNotify?.('Đã lưu ảnh (PNG) về máy. Nếu dùng Zalo/iPhone, bạn cũng có thể nhấn giữ trực tiếp vào ảnh để lưu.');
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setShowSaveHint(true);
        onNotify?.('Không thể chia sẻ trực tiếp. Hãy nhấn giữ trực tiếp vào ảnh hoặc dùng nút Lưu Ảnh.');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const accentBtn = isNebiolina
    ? 'bg-amber-800 text-white shadow-2xs'
    : 'bg-red-700 text-white shadow-2xs';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={
        isHonoreesActive
          ? 'Chia sẻ các TDV được vinh danh'
          : 'Chia sẻ bảng xếp hạng Top theo tổng và theo khu vực'
      }
    >
      <div
        className="bg-white rounded-t-2xl sm:rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden max-h-[94dvh] flex flex-col border-t sm:border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle */}
        <div className="sm:hidden flex justify-center pt-1.5 pb-0.5 bg-white shrink-0">
          <div className="w-9 h-1 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="px-3.5 py-2 sm:px-4 sm:py-3 border-b border-slate-200 flex items-start sm:items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-black text-slate-900 leading-snug flex items-center gap-1.5 whitespace-normal break-words">
              <Trophy className={`w-4 h-4 shrink-0 ${isNebiolina ? 'text-amber-800' : 'text-red-700'}`} aria-hidden="true" />
              <span>
                {isHonoreesActive
                  ? 'Chia Sẻ Các TDV Được Vinh Danh'
                  : 'Chia Sẻ Bảng Xếp Hạng Top'}
              </span>
            </h2>
            <p className="text-xs text-slate-600 whitespace-normal break-words leading-snug mt-0.5">
              {campaignMeta.programName} · {campaignMeta.programDuration}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 inline-flex items-center justify-center cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            aria-label="Đóng hộp thoại chia sẻ bảng xếp hạng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Controls: Honorees (Nebiolina) / Overall / Region + Top 3/5/10 */}
        <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex flex-wrap items-center bg-white p-1 rounded-xl border border-slate-200 text-xs font-bold w-full sm:w-auto gap-1">
              {isNebiolina && (
                <button
                  type="button"
                  onClick={() => {
                    setHonoreesMode(true);
                    setScopeRegion('ALL');
                  }}
                  className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    isHonoreesActive ? accentBtn : 'text-slate-700 hover:text-slate-950'
                  }`}
                >
                  <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Vinh Danh</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setHonoreesMode(false);
                  setScopeRegion('ALL');
                }}
                className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  isOverall ? accentBtn : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Theo Tổng</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setHonoreesMode(false);
                  if (scopeRegion === 'ALL' && regionOptions.regions.length > 0) {
                    setScopeRegion(regionOptions.regions[0].id);
                  }
                }}
                disabled={regionOptions.regions.length === 0}
                className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
                  isRegional ? accentBtn : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Khu Vực</span>
              </button>
            </div>

            {isHonoreesActive ? (
              <span className="text-xs font-bold text-amber-900 bg-amber-50 border border-amber-300 px-2.5 py-1.5 rounded-lg whitespace-normal break-words">
                Hạng 1 · Hạng 2 · Đồng hạng 3
              </span>
            ) : (
              <div className="inline-flex items-center bg-white p-1 rounded-xl border border-slate-200 text-xs font-bold gap-1">
                {([3, 5, 10] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setTopCount(n)}
                    className={`min-h-[40px] px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      topCount === n ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-700 hover:text-slate-950'
                    }`}
                  >
                    Top {n}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Row 2: Region Selector (shown when Theo Khu Vực is active) */}
          {isRegional && regionOptions.regions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {regionOptions.regions.map((reg) => {
                const active = scopeRegion === reg.id;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => setScopeRegion(reg.id)}
                    className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border text-left whitespace-normal break-words ${
                      active
                        ? isNebiolina
                          ? 'bg-amber-800 text-white border-amber-800 shadow-2xs'
                          : 'bg-red-700 text-white border-red-700 shadow-2xs'
                        : 'bg-white text-slate-800 border-slate-300 hover:border-slate-400'
                    }`}
                  >
                    {reg.label}{' '}
                    <span className={active ? 'text-white/90' : 'text-slate-600'}>
                      ({reg.count})
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Image Preview */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-3.5 bg-slate-100/80 flex flex-col items-center gap-2.5">
          {previewUrl ? (
            <>
              <img
                src={previewUrl}
                alt="Xem trước ảnh bảng xếp hạng Top"
                className="w-full max-w-[380px] rounded-xl shadow-md border border-slate-200/80 bg-white select-auto"
              />
              <div
                className={`w-full max-w-[380px] rounded-xl border px-3 py-2 text-xs leading-relaxed flex items-start gap-2 ${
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
            <div className="w-full max-w-[380px] aspect-[1080/1340] rounded-xl bg-slate-200/80 border border-slate-300 flex items-center justify-center p-4 text-center">
              <span className="text-xs font-semibold text-slate-700">Đang tạo ảnh PNG...</span>
            </div>
          )}
        </div>

        {/* Footer Actions: Save or Share Image Only */}
        <div className="px-3.5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] bg-white border-t border-slate-200 grid grid-cols-2 gap-2.5 shrink-0">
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
