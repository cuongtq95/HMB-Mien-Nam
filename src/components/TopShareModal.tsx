import React, { useEffect, useMemo, useState } from 'react';
import { X, Share2, Download, Trophy, MapPin, Globe, Award } from 'lucide-react';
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
  { id: 'Hồ Chí Minh 1', label: 'TP.HCM 1' },
  { id: 'Hồ Chí Minh 2', label: 'TP.HCM 2' },
  { id: 'Miền Trung', label: 'Miền Trung' },
  { id: 'Miền Tây', label: 'Miền Tây' },
  { id: 'Nam Miền Trung Tây Nguyên', label: 'Nam MT & TN' },
];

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
      onNotify?.(
        isHonoreesActive
          ? 'Đã lưu ảnh vinh danh Top 4 Nebiolina (PNG) về máy!'
          : 'Đã lưu ảnh bảng xếp hạng Top (PNG) về máy!'
      );
    } catch {
      onNotify?.('Không thể lưu ảnh. Vui lòng thử lại.');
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
      onNotify?.('Đã lưu ảnh (PNG) về máy để bạn chia sẻ.');
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        onNotify?.('Không thể chia sẻ trực tiếp. Vui lòng dùng nút Lưu Ảnh.');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const accentBtn = isNebiolina
    ? 'bg-amber-600 text-white shadow-2xs'
    : 'bg-red-600 text-white shadow-2xs';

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
        <div className="sm:hidden flex justify-center pt-2 pb-1 bg-white shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="px-4 py-2.5 sm:py-3 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
              <Trophy className={`w-4 h-4 ${isNebiolina ? 'text-amber-600' : 'text-red-600'}`} />
              <span>
                {isHonoreesActive
                  ? 'Chia Sẻ Các TDV Được Vinh Danh'
                  : 'Chia Sẻ Bảng Xếp Hạng Top'}
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">
              {campaignMeta.programName} · {campaignMeta.programDuration}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 inline-flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Controls: Honorees (Nebiolina) / Overall / Region + Top 3/5/10 */}
        <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center bg-white p-0.5 rounded-xl border border-slate-200 text-[11px] font-bold">
              {isNebiolina && (
                <button
                  type="button"
                  onClick={() => {
                    setHonoreesMode(true);
                    setScopeRegion('ALL');
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    isHonoreesActive ? accentBtn : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>TDV Vinh Danh</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setHonoreesMode(false);
                  setScopeRegion('ALL');
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  isOverall ? accentBtn : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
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
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  isRegional ? accentBtn : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Theo Khu Vực</span>
              </button>
            </div>

            {isHonoreesActive ? (
              <span className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg whitespace-nowrap">
                Hạng 1 · Hạng 2 · Đồng hạng 3
              </span>
            ) : (
              <div className="inline-flex items-center bg-white p-0.5 rounded-xl border border-slate-200 text-[11px] font-bold">
                {([3, 5, 10] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setTopCount(n)}
                    className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                      topCount === n ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Top {n}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Row 2: Region Selector Pills (shown when Theo Khu Vực is active) */}
          {isRegional && regionOptions.regions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {regionOptions.regions.map((reg) => {
                const active = scopeRegion === reg.id;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => setScopeRegion(reg.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
                      active
                        ? isNebiolina
                          ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                          : 'bg-red-600 text-white border-red-600 shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {reg.label}{' '}
                    <span className={active ? 'text-white/80' : 'text-slate-400'}>
                      ({reg.count})
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Image Preview */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-3.5 bg-slate-100/80 flex flex-col items-center">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Xem trước ảnh bảng xếp hạng Top"
              className="w-full max-w-[380px] rounded-xl shadow-md border border-slate-200/80 bg-white"
            />
          ) : (
            <div className="w-full max-w-[380px] aspect-[1080/1340] rounded-xl bg-slate-200/70 animate-pulse border border-slate-200/80" />
          )}
        </div>

        {/* Footer Actions: Save or Share Image Only */}
        <div className="p-3 sm:p-3.5 bg-white border-t border-slate-200 grid grid-cols-2 gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isProcessing}
            onClick={handleDownload}
            className="min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-extrabold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Lưu Ảnh</span>
          </button>

          <button
            type="button"
            disabled={isProcessing}
            onClick={handleShareImage}
            className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-extrabold text-white flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-all cursor-pointer ${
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
