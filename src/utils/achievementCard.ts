import { SalesRep, NebiolinaRep } from '../types';
import { formatVND } from './scoreCalculator';
import hmbLogoUrl from '../assets/hmb-mien-nam-logo.png';

let cachedLogoPromise: Promise<HTMLImageElement | null> | null = null;

const loadHmbLogo = (): Promise<HTMLImageElement | null> => {
  if (cachedLogoPromise) return cachedLogoPromise;
  cachedLogoPromise = new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      cachedLogoPromise = null;
      resolve(null);
    };
    img.src = hmbLogoUrl;
  });
  return cachedLogoPromise;
};

export type ShareCardTarget =
  | {
      kind: 'general';
      rep: SalesRep;
      isD2: boolean;
      periodLabel: string;
      programDuration?: string;
      isPrivateMode: boolean;
    }
  | {
      kind: 'nebiolina';
      rep: NebiolinaRep;
      periodLabel: string;
      programDuration?: string;
      isPrivateMode: boolean;
    };

export const getCampaignShareMeta = (
  campaign: 'nebiolina' | 'general_d2' | 'general',
  customDuration?: string
): { programName: string; programDuration: string } => {
  if (campaign === 'nebiolina') {
    return {
      programName: 'Chương Trình Thi Đua Mở Mới Nhóm Hàng Nebiolina',
      programDuration: customDuration || '01/10/2026 – 30/11/2026',
    };
  }
  if (campaign === 'general_d2') {
    return {
      programName: 'Chương Trình Thi Đua "Top Mở Mới Miền Nam" – Đợt 2',
      programDuration: customDuration || '01/11/2026 – 31/12/2026',
    };
  }
  return {
    programName: 'Chương Trình Thi Đua Mở Mới HMB Miền Nam – Đợt 1',
    programDuration: customDuration || '01/08/2026 – 31/10/2026',
  };
};

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
};

const fitText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  baseSize: number,
  minSize: number,
  fontWeight: string,
  fontFamily: string
): number => {
  let size = baseSize;
  while (size > minSize) {
    ctx.font = `${fontWeight} ${size}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  return size;
};

const drawHmbLogoBadge = (
  ctx: CanvasRenderingContext2D,
  width: number,
  logoImg: HTMLImageElement | null,
  badgeY = 44
) => {
  if (!logoImg || logoImg.naturalWidth <= 0 || logoImg.naturalHeight <= 0) return;

  const logoBadgeW = 264;
  const logoBadgeH = 94;
  const logoBadgeX = width - 64 - logoBadgeW;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, logoBadgeX, badgeY, logoBadgeW, logoBadgeH, 20);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, logoBadgeX, badgeY, logoBadgeW, logoBadgeH, 20);
  ctx.stroke();

  const isOriginalCanvas = logoImg.naturalWidth === 1667 && logoImg.naturalHeight === 1042;
  const sx = isOriginalCanvas ? 152 : 0;
  const sy = isOriginalCanvas ? 287 : 0;
  const sw = isOriginalCanvas ? 1362 : logoImg.naturalWidth;
  const sh = isOriginalCanvas ? 468 : logoImg.naturalHeight;

  const maxDrawW = logoBadgeW - 44;
  const maxDrawH = logoBadgeH - 24;
  const scale = Math.min(maxDrawW / sw, maxDrawH / sh);
  const drawW = sw * scale;
  const drawH = sh * scale;
  const drawX = logoBadgeX + (logoBadgeW - drawW) / 2;
  const drawY = badgeY + (logoBadgeH - drawH) / 2;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(logoImg, sx, sy, sw, sh, drawX, drawY, drawW, drawH);
  ctx.restore();
};

const PREVIEW_SCALE = 1.5;
const EXPORT_SCALE = 2.5;
const MAX_CANVAS_DIM = 4096;
const MAX_CANVAS_AREA = 14_500_000;

const computeSafeScale = (logicalW: number, logicalH: number, desiredScale: number): number => {
  const maxByDim = Math.min(MAX_CANVAS_DIM / logicalW, MAX_CANVAS_DIM / logicalH);
  const maxByArea = Math.sqrt(MAX_CANVAS_AREA / (logicalW * logicalH));
  return Math.max(1, Math.min(desiredScale, maxByDim, maxByArea));
};

const ensureFontsReady = async (): Promise<void> => {
  try {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      await document.fonts.ready;
    }
  } catch {
    // ignore font readiness errors
  }
};

const renderAchievementCanvas = (
  target: ShareCardTarget,
  logoImg: HTMLImageElement | null,
  desiredScale = PREVIEW_SCALE
): HTMLCanvasElement => {
  const width = 1080;
  const cardShiftY = 44;
  const height = 1220 + cardShiftY;
  const scale = computeSafeScale(width, height, desiredScale);

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const fontSans = '"Be Vietnam Pro", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const fontMono = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

  const isNeb = target.kind === 'nebiolina';
  const isD2 = target.kind === 'general' && target.isD2;
  const campaignKey: 'nebiolina' | 'general_d2' | 'general' = isNeb
    ? 'nebiolina'
    : isD2
    ? 'general_d2'
    : 'general';
  const meta = getCampaignShareMeta(campaignKey, target.programDuration);

  // Background
  ctx.fillStyle = isNeb ? '#fffbeb' : '#f8fafc';
  ctx.fillRect(0, 0, width, height);

  // Top hero banner (clean solid brand fill + crisp accent stripe)
  ctx.fillStyle = isNeb ? '#b45309' : '#b91c1c';
  ctx.fillRect(0, 0, width, 445);
  ctx.fillStyle = isNeb ? '#f59e0b' : '#dc2626';
  ctx.fillRect(0, 439, width, 6);

  // Subtle decorative geometry
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(width - 90, 95, 200, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(90, 370, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Brand tag top-left
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  drawRoundedRect(ctx, 64, 62, 376, 48, 24);
  ctx.fill();

  ctx.fillStyle = '#fef3c7';
  ctx.font = `800 21px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BẢNG THÀNH TÍCH CÁ NHÂN', 64 + 188, 87);
  ctx.textAlign = 'left';

  // Official HMB Miền Nam logo badge in top-right corner
  drawHmbLogoBadge(ctx, width, logoImg, 44);

  // Official Program Name
  const campaignTitle = meta.programName.toUpperCase();
  const titleFontSize = fitText(ctx, campaignTitle, width - 128, 34, 22, '900', fontSans);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${titleFontSize}px ${fontSans}`;
  ctx.fillText(campaignTitle, 64, 174);

  // Program Duration frosted bar
  const durationBarText = `Thời gian diễn ra: ${meta.programDuration}`;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  drawRoundedRect(ctx, 64, 204, width - 128, 42, 12);
  ctx.fill();
  const durSize = fitText(ctx, durationBarText, width - 160, 21, 16, '800', fontSans);
  ctx.fillStyle = '#fef3c7';
  ctx.font = `800 ${durSize}px ${fontSans}`;
  ctx.fillText(durationBarText, 82, 226);

  // Data update range line
  const cleanPeriod = target.periodLabel.trim();
  if (cleanPeriod) {
    const updateLine = `Cập nhật số liệu: ${cleanPeriod}`;
    const updSize = fitText(ctx, updateLine, width - 128, 20, 15, '600', fontSans);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = `600 ${updSize}px ${fontSans}`;
    ctx.fillText(updateLine, 64, 272);
  }

  // Shift floating card & footer down cleanly to accommodate program name + duration
  ctx.save();
  ctx.translate(0, cardShiftY);

  // Main floating white card
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, 56, 264, width - 112, 836, 36);
  ctx.fill();
  ctx.restore();

  // Rank circle / badge on right of card header
  const repName = target.rep.name;
  const repTerritory = target.rep.territory;
  const repRegion = target.rep.region;
  const rank = target.rep.currentRank;

  const badgeX = width - 260;
  const badgeY = 304;
  ctx.fillStyle =
    rank === 1 ? '#fef3c7' : rank === 2 ? '#f1f5f9' : rank === 3 ? '#ffedd5' : '#f8fafc';
  drawRoundedRect(ctx, badgeX, badgeY, 168, 128, 24);
  ctx.fill();
  ctx.strokeStyle =
    rank === 1 ? '#f59e0b' : rank === 2 ? '#94a3b8' : rank === 3 ? '#f97316' : '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = `800 20px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.fillText('THỨ HẠNG', badgeX + 84, badgeY + 36);

  ctx.fillStyle =
    rank === 1 ? '#b45309' : rank === 2 ? '#334155' : rank === 3 ? '#c2410c' : '#0f172a';
  ctx.font = `900 54px ${fontMono}`;
  ctx.fillText(`#${rank}`, badgeX + 84, badgeY + 88);

  // Rep name & territory on left of card header
  ctx.textAlign = 'left';
  ctx.fillStyle = isNeb ? '#b45309' : '#dc2626';
  ctx.font = `800 22px ${fontSans}`;
  ctx.fillText('TRÌNH DƯỢC VIÊN', 100, 326);

  const nameFontSize = fitText(ctx, repName, 620, 52, 32, '900', fontSans);
  ctx.fillStyle = '#0f172a';
  ctx.font = `900 ${nameFontSize}px ${fontSans}`;
  ctx.fillText(repName, 100, 384);

  ctx.fillStyle = '#475569';
  ctx.font = `700 26px ${fontSans}`;
  ctx.fillText(`${repTerritory}  •  ${repRegion}`, 100, 438);

  // Divider line
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(100, 476);
  ctx.lineTo(width - 100, 476);
  ctx.stroke();

  // Spotlight Total Score Box
  ctx.fillStyle = isNeb ? '#fffbeb' : '#fef2f2';
  drawRoundedRect(ctx, 100, 506, width - 200, 172, 24);
  ctx.fill();
  ctx.strokeStyle = isNeb ? '#fcd34d' : '#fecaca';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = isNeb ? '#92400e' : '#991b1b';
  ctx.font = `800 24px ${fontSans}`;
  ctx.fillText('TỔNG ĐIỂM THI ĐUA HIỆN TẠI', 136, 554);

  const scoreText = isNeb
    ? `${target.rep.totalScore.toFixed(3)} điểm`
    : `${target.rep.totalScore.toFixed(4)} điểm`;
  ctx.fillStyle = isNeb ? '#78350f' : '#dc2626';
  ctx.font = `900 72px ${fontMono}`;
  ctx.fillText(scoreText, 136, 628);

  // Delta pill if available
  const rankDelta = target.rep.rankDelta;
  if (target.rep.hasBaseline && typeof rankDelta === 'number' && rankDelta !== 0) {
    const isUp = rankDelta > 0;
    const pillText = isUp ? `▲ Tăng ${rankDelta} bậc` : `▼ Giảm ${Math.abs(rankDelta)} bậc`;
    ctx.fillStyle = isUp ? '#d1fae5' : '#fee2e2';
    drawRoundedRect(ctx, width - 360, 560, 224, 58, 29);
    ctx.fill();
    ctx.fillStyle = isUp ? '#065f46' : '#991b1b';
    ctx.font = `800 24px ${fontSans}`;
    ctx.textAlign = 'center';
    ctx.fillText(pillText, width - 248, 590);
    ctx.textAlign = 'left';
  }

  // Metric Tiles
  const drawMetricTile = (
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    mainValue: string,
    subValue: string,
    accentHex: string
  ) => {
    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, x, y, w, h, 22);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Top accent bar
    ctx.fillStyle = accentHex;
    drawRoundedRect(ctx, x + 22, y + 20, 44, 6, 3);
    ctx.fill();

    ctx.fillStyle = '#64748b';
    ctx.font = `800 21px ${fontSans}`;
    ctx.fillText(label, x + 22, y + 58);

    const valSize = fitText(ctx, mainValue, w - 44, 40, 24, '900', fontMono);
    ctx.fillStyle = '#0f172a';
    ctx.font = `900 ${valSize}px ${fontMono}`;
    ctx.fillText(mainValue, x + 22, y + 114);

    ctx.fillStyle = '#475569';
    ctx.font = `700 21px ${fontSans}`;
    ctx.fillText(subValue, x + 22, y + 162);
  };

  if (target.kind === 'nebiolina') {
    const { rep, isPrivateMode } = target;
    const revStr = isPrivateMode
      ? '****** đ'
      : rep.newRevenue >= 1_000_000
      ? `${(rep.newRevenue / 1_000_000).toFixed(2)} tr`
      : `${rep.newRevenue.toLocaleString('vi-VN')} đ`;

    const tileW = (width - 200 - 24) / 2;
    drawMetricTile(
      100,
      710,
      tileW,
      204,
      'ĐIỂM BÁN MỞ MỚI (60%)',
      `${rep.openNewCount} / 5 điểm`,
      `Đạt ${(rep.openNewRatio * 100).toFixed(0)}% • +${rep.openNewScore.toFixed(3)} đ`,
      '#059669'
    );
    drawMetricTile(
      100 + tileW + 24,
      710,
      tileW,
      204,
      'DOANH SỐ MỞ MỚI (40%)',
      revStr,
      `Đạt ${(rep.revenueRatio * 100).toFixed(0)}% • +${rep.revenueScore.toFixed(3)} đ`,
      '#d97706'
    );

    // Qualification strip
    ctx.fillStyle = rep.isQualified ? '#ecfdf5' : '#fffbeb';
    drawRoundedRect(ctx, 100, 944, width - 200, 104, 20);
    ctx.fill();
    ctx.strokeStyle = rep.isQualified ? '#6ee7b7' : '#fcd34d';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = rep.isQualified ? '#065f46' : '#92400e';
    ctx.font = `900 26px ${fontSans}`;
    ctx.fillText(
      rep.isQualified ? '✓  ĐỦ ĐIỀU KIỆN CHƯƠNG TRÌNH NEBIOLINA' : '⏳  TIẾP TỤC BỨT PHÁ ĐỂ ĐẠT CHUẨN',
      132,
      984
    );
    ctx.fillStyle = '#475569';
    ctx.font = `600 22px ${fontSans}`;
    ctx.fillText(
      rep.isQualified
        ? 'Hoàn thành đồng thời ≥ 5 điểm bán mở mới & doanh số ≥ 20 triệu VNĐ'
        : `Cần bổ sung: ${rep.unmetConditions.join(' • ')}`,
      132,
      1020
    );
  } else {
    const { rep, isD2: d2, isPrivateMode } = target;
    const revStr = isPrivateMode
      ? '****** đ'
      : rep.revenue >= 1_000_000
      ? `${(rep.revenue / 1_000_000).toFixed(2)} tr`
      : formatVND(rep.revenue, false);
    const pct = rep.targetTotal > 0 ? Math.round((rep.openNew / rep.targetTotal) * 100) : 0;

    const tileW = (width - 200 - 36) / 3;

    if (d2) {
      const totalSku = (rep.skuOpenNew ?? 0) + (rep.skuReCover ?? 0);
      drawMetricTile(
        100,
        710,
        tileW,
        204,
        'ĐIỂM DOANH SỐ',
        revStr,
        `+${rep.scoreTC1.toFixed(4)} đ`,
        '#059669'
      );
      drawMetricTile(
        100 + tileW + 18,
        710,
        tileW,
        204,
        'KH MỞ MỚI / TP',
        `${rep.openNew}/${rep.targetTotal} MM`,
        `TP: ${rep.reCover} • +${rep.scoreTC2.toFixed(4)} đ`,
        '#dc2626'
      );
      drawMetricTile(
        100 + (tileW + 18) * 2,
        710,
        tileW,
        204,
        'THỰC HIỆN SKU',
        `${totalSku} SKU`,
        `+${rep.scoreTC3.toFixed(4)} đ`,
        '#2563eb'
      );
    } else {
      drawMetricTile(
        100,
        710,
        tileW,
        204,
        'MỞ MỚI (60%)',
        `${rep.openNew}/${rep.targetTotal} đb`,
        `${pct}% CT • +${rep.scoreTC1.toFixed(3)} đ`,
        '#dc2626'
      );
      drawMetricTile(
        100 + tileW + 18,
        710,
        tileW,
        204,
        'CƠ CẤU SKU (30%)',
        `${rep.sku1}/${rep.sku2_4}/${rep.skuGt4}`,
        `+${rep.scoreTC2.toFixed(3)} đ`,
        '#2563eb'
      );
      drawMetricTile(
        100 + (tileW + 18) * 2,
        710,
        tileW,
        204,
        'DOANH SỐ (10%)',
        revStr,
        `TP: ${rep.reCover} • +${rep.scoreTC3.toFixed(3)} đ`,
        '#059669'
      );
    }

    // Progress bar footer inside card
    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, 100, 944, width - 200, 104, 20);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.font = `800 23px ${fontSans}`;
    ctx.fillText(`TIẾN ĐỘ CHỈ TIÊU MỞ MỚI: ${pct}%`, 132, 978);

    const barX = 132;
    const barY = 1004;
    const barW = width - 264;
    ctx.fillStyle = '#e2e8f0';
    drawRoundedRect(ctx, barX, barY, barW, 20, 10);
    ctx.fill();

    const fillW = Math.max(pct > 0 ? 24 : 0, Math.min(barW, (barW * Math.min(pct, 100)) / 100));
    if (fillW > 0) {
      ctx.fillStyle = pct >= 100 ? '#059669' : '#dc2626';
      drawRoundedRect(ctx, barX, barY, fillW, 20, 10);
      ctx.fill();
    }
  }

  // Bottom footer stamp
  const now = new Date();
  const stamp = `${now.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  })} · ${now.toLocaleDateString('vi-VN')}`;

  ctx.fillStyle = '#64748b';
  ctx.font = `700 22px ${fontSans}`;
  ctx.textAlign = 'left';
  ctx.fillText('HMB Miền Nam • Lưu hành nội bộ', 64, 1160);

  ctx.textAlign = 'right';
  ctx.fillText(`Xuất thẻ lúc ${stamp}`, width - 64, 1160);
  ctx.textAlign = 'left';
  ctx.restore();

  return canvas;
};

export const renderAchievementCardDataUrl = async (
  target: ShareCardTarget
): Promise<string> => {
  const [logoImg] = await Promise.all([loadHmbLogo(), ensureFontsReady()]);
  const canvas = renderAchievementCanvas(target, logoImg, PREVIEW_SCALE);
  return canvas.toDataURL('image/png');
};

export const renderAchievementCardBlob = async (target: ShareCardTarget): Promise<Blob> => {
  const [logoImg] = await Promise.all([loadHmbLogo(), ensureFontsReady()]);
  return new Promise((resolve, reject) => {
    const canvas = renderAchievementCanvas(target, logoImg, EXPORT_SCALE);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Không thể tạo ảnh thẻ thành tích'));
        }
      },
      'image/png',
      1.0
    );
  });
};

export const buildAchievementFilename = (target: ShareCardTarget): string => {
  const safeName = target.rep.name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const prefix =
    target.kind === 'nebiolina' ? 'Nebiolina' : target.isD2 ? 'MoMoi_D2' : 'MoMoi_D1';
  return `ThanhTich_${prefix}_Hang${target.rep.currentRank}_${safeName}.png`;
};

export const downloadBlob = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// =========================================================================
// TOP LEADERBOARD SHARE CARD (THEO TỔNG & THEO KHU VỰC)
// =========================================================================

export interface TopShareTarget {
  campaign: 'nebiolina' | 'general_d2' | 'general';
  scopeRegion: string; // 'ALL' or exact region name
  topCount: 3 | 5 | 10;
  honoreesMode?: boolean; // Nebiolina: Top 4 qualified honorees (Hạng 1, Hạng 2, Đồng hạng 3 x2)
  periodLabel: string;
  programDuration?: string;
  isPrivateMode: boolean;
  salesReps?: SalesRep[];
  nebiolinaReps?: NebiolinaRep[];
}

interface NormalizedTopRow {
  id: string;
  overallRank: number;
  displayRank: number; // e.g., 1, 2, 3, 3 for Nebiolina honorees
  name: string;
  territory: string;
  region: string;
  score: number;
  scoreDecimals: number;
  metricsLine: string;
  badgeText?: string;
  badgeTone?: 'emerald' | 'amber' | 'slate' | 'orange';
}

const formatCompactMoney = (val: number, isPrivateMode: boolean): string => {
  if (isPrivateMode) return '****** đ';
  if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(2)} tỷ`;
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)} tr`;
  return formatVND(val, false);
};

const getRegionDisplayName = (region: string): string => {
  if (region === 'ALL') return 'Toàn Miền Nam';
  if (region === 'Hồ Chí Minh 1') return 'TP.HCM 1';
  if (region === 'Hồ Chí Minh 2') return 'TP.HCM 2';
  return region;
};

const renderTopRankingCanvas = (
  target: TopShareTarget,
  logoImg: HTMLImageElement | null,
  desiredScale = PREVIEW_SCALE
): HTMLCanvasElement => {
  const isNeb = target.campaign === 'nebiolina';
  const isD2 = target.campaign === 'general_d2';
  const isNebHonorees = Boolean(isNeb && target.honoreesMode);
  const isOverall = isNebHonorees || target.scopeRegion === 'ALL';

  let scopeParticipantCount = 0;
  let scopeTotalOpenNew = 0;
  let scopeTotalRevenue = 0;
  let rows: NormalizedTopRow[] = [];

  if (isNeb) {
    const valid = (target.nebiolinaReps ?? []).filter(
      (r) => r.name && r.name.trim() !== '' && r.name.trim() !== '(Trống)'
    );

    if (isNebHonorees) {
      const qualified = [...valid]
        .filter((r) => r.isQualified)
        .sort((a, b) => b.totalScore - a.totalScore || b.newRevenue - a.newRevenue);
      const topHonorees = qualified.slice(0, 4);

      scopeParticipantCount = qualified.length;
      scopeTotalOpenNew = topHonorees.reduce((s, r) => s + r.openNewCount, 0);
      scopeTotalRevenue = topHonorees.reduce((s, r) => s + r.newRevenue, 0);

      rows = topHonorees.map((r, idx) => {
        const displayRank = idx === 0 ? 1 : idx === 1 ? 2 : 3;
        const tierLabel = idx === 0 ? 'Hạng 1' : idx === 1 ? 'Hạng 2' : 'Đồng hạng 3';
        const tierTone: 'amber' | 'slate' | 'orange' =
          idx === 0 ? 'amber' : idx === 1 ? 'slate' : 'orange';
        return {
          id: r.id,
          overallRank: r.currentRank,
          displayRank,
          name: r.name,
          territory: r.territory,
          region: r.region,
          score: r.totalScore,
          scoreDecimals: 3,
          metricsLine: `Mở mới: ${r.openNewCount}/5 điểm  •  DS: ${formatCompactMoney(r.newRevenue, target.isPrivateMode)}`,
          badgeText: tierLabel,
          badgeTone: tierTone,
        };
      });
    } else {
      const scoped = isOverall
        ? valid
        : valid.filter((r) => r.region === target.scopeRegion);
      const sorted = [...scoped].sort(
        (a, b) => a.currentRank - b.currentRank || b.totalScore - a.totalScore
      );

      scopeParticipantCount = sorted.length;
      scopeTotalOpenNew = sorted.reduce((s, r) => s + r.openNewCount, 0);
      scopeTotalRevenue = sorted.reduce((s, r) => s + r.newRevenue, 0);

      rows = sorted.slice(0, target.topCount).map((r, idx) => ({
        id: r.id,
        overallRank: r.currentRank,
        displayRank: idx + 1,
        name: r.name,
        territory: r.territory,
        region: r.region,
        score: r.totalScore,
        scoreDecimals: 3,
        metricsLine: `Mở mới: ${r.openNewCount}/5 điểm  •  DS: ${formatCompactMoney(r.newRevenue, target.isPrivateMode)}`,
        badgeText: r.isQualified ? 'Đạt chuẩn' : undefined,
        badgeTone: 'emerald',
      }));
    }
  } else {
    const valid = (target.salesReps ?? []).filter(
      (r) => r.name && r.name.trim() !== '' && !r.name.toLowerCase().includes('trống')
    );
    const scoped = isOverall
      ? valid
      : valid.filter((r) => r.region === target.scopeRegion);
    const sorted = [...scoped].sort(
      (a, b) => a.currentRank - b.currentRank || b.totalScore - a.totalScore
    );

    scopeParticipantCount = sorted.length;
    scopeTotalOpenNew = sorted.reduce((s, r) => s + r.openNew, 0);
    scopeTotalRevenue = sorted.reduce((s, r) => s + r.revenue, 0);

    rows = sorted.slice(0, target.topCount).map((r, idx) => {
      const pct = r.targetTotal > 0 ? Math.round((r.openNew / r.targetTotal) * 100) : 0;
      const totalSku = isD2
        ? (r.skuOpenNew ?? 0) + (r.skuReCover ?? 0)
        : r.sku1 + r.sku2_4 + r.skuGt4;
      return {
        id: r.id,
        overallRank: r.currentRank,
        displayRank: idx + 1,
        name: r.name,
        territory: r.territory,
        region: r.region,
        score: r.totalScore,
        scoreDecimals: 4,
        metricsLine: isD2
          ? `MM: ${r.openNew}/${r.targetTotal} (${pct}%)  •  TP: ${r.reCover}  •  SKU: ${totalSku}  •  DS: ${formatCompactMoney(r.revenue, target.isPrivateMode)}`
          : `MM: ${r.openNew}/${r.targetTotal} (${pct}%)  •  SKU: ${r.sku1}/${r.sku2_4}/${r.skuGt4}  •  DS: ${formatCompactMoney(r.revenue, target.isPrivateMode)}`,
        badgeText: isD2 && r.targetTotal > 0 && r.openNew >= r.targetTotal ? 'Đạt CT' : undefined,
        badgeTone: 'emerald',
      };
    });
  }

  const rowHeight = rows.length > 5 ? 116 : 134;
  const rowGap = rows.length > 5 ? 14 : 18;
  const cardTop = 314;
  const summaryHeight = 114;
  const rowsStartY = cardTop + 34 + summaryHeight + 28;
  const listTotalH =
    rows.length > 0 ? rows.length * rowHeight + (rows.length - 1) * rowGap : 140;
  const cardHeight = 34 + summaryHeight + 28 + listTotalH + 36;
  const width = 1080;
  const height = cardTop + cardHeight + 96;
  const scale = computeSafeScale(width, height, desiredScale);

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const fontSans =
    '"Be Vietnam Pro", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const fontMono = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
  const meta = getCampaignShareMeta(target.campaign, target.programDuration);

  // Background
  ctx.fillStyle = isNeb ? '#fffbeb' : '#f8fafc';
  ctx.fillRect(0, 0, width, height);

  // Top hero banner (clean solid brand fill + crisp accent stripe)
  ctx.fillStyle = isNeb ? '#b45309' : '#b91c1c';
  ctx.fillRect(0, 0, width, 435);
  ctx.fillStyle = isNeb ? '#f59e0b' : '#dc2626';
  ctx.fillRect(0, 429, width, 6);

  // Subtle decorative geometry
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(width - 90, 95, 200, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(90, 365, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Scope tag top-left
  const scopePillText = isNebHonorees
    ? 'VINH DANH CÁC TDV ĐẠT GIẢI'
    : isOverall
    ? 'BẢNG XẾP HẠNG TOÀN MIỀN NAM'
    : 'BẢNG XẾP HẠNG THEO KHU VỰC';
  const pillW = isNebHonorees ? 390 : isOverall ? 410 : 396;
  ctx.fillStyle = 'rgba(255,255,255,0.17)';
  drawRoundedRect(ctx, 64, 62, pillW, 48, 24);
  ctx.fill();

  ctx.fillStyle = '#fef3c7';
  ctx.font = `800 20px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(scopePillText, 64 + pillW / 2, 87);
  ctx.textAlign = 'left';

  // Official HMB Miền Nam logo top-right
  drawHmbLogoBadge(ctx, width, logoImg, 44);

  // Main Headline
  const shownCount = rows.length || target.topCount;
  const regionLabel = getRegionDisplayName(target.scopeRegion).toUpperCase();
  const mainHeadline = isNebHonorees
    ? 'VINH DANH TOP 4 ĐỦ ĐIỀU KIỆN ĐẠT GIẢI'
    : isOverall
    ? `TOP ${shownCount} DẪN ĐẦU TOÀN MIỀN NAM`
    : `TOP ${shownCount} KHU VỰC ${regionLabel}`;
  const headlineSize = fitText(ctx, mainHeadline, width - 128, 42, 26, '900', fontSans);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${headlineSize}px ${fontSans}`;
  ctx.fillText(mainHeadline, 64, 172);

  // Official Program Name (highlighted in warm gold)
  const progSize = fitText(ctx, meta.programName, width - 128, 26, 18, '800', fontSans);
  ctx.fillStyle = '#fef3c7';
  ctx.font = `800 ${progSize}px ${fontSans}`;
  ctx.fillText(meta.programName, 64, 218);

  // Program Duration + Data Period frosted strip
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  drawRoundedRect(ctx, 64, 246, width - 128, 46, 14);
  ctx.fill();

  const cleanPeriod = target.periodLabel.trim();
  const durationLine = cleanPeriod
    ? `Thời gian diễn ra: ${meta.programDuration}   •   Số liệu: ${cleanPeriod}`
    : `Thời gian diễn ra chương trình: ${meta.programDuration}`;
  const durLineSize = fitText(ctx, durationLine, width - 164, 20, 14, '700', fontSans);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${durLineSize}px ${fontSans}`;
  ctx.fillText(durationLine, 82, 270);

  // Main floating white card
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, 56, cardTop, width - 112, cardHeight, 34);
  ctx.fill();
  ctx.restore();

  // 3-column Scope Summary Bar inside top of white card
  const innerX = 90;
  const innerW = width - 180;
  const sumY = cardTop + 34;
  const tileGap = 16;
  const tileW = (innerW - tileGap * 2) / 3;

  const summaryItems = isNebHonorees
    ? [
        {
          label: 'TDV ĐƯỢC VINH DANH',
          value: `${rows.length} TDV`,
          accent: '#334155',
        },
        {
          label: 'TỔNG ĐIỂM MỞ MỚI TOP 4',
          value: `${scopeTotalOpenNew} điểm`,
          accent: '#b45309',
        },
        {
          label: 'TỔNG DOANH SỐ TOP 4',
          value: formatCompactMoney(scopeTotalRevenue, target.isPrivateMode),
          accent: '#047857',
        },
      ]
    : [
        {
          label: isOverall ? 'NHÂN SỰ TOÀN MIỀN' : `NHÂN SỰ ${regionLabel}`,
          value: `${scopeParticipantCount} TDV`,
          accent: '#334155',
        },
        {
          label: isNeb ? 'TỔNG ĐIỂM MỞ MỚI' : 'TỔNG KH MỞ MỚI',
          value: `${scopeTotalOpenNew} ${isNeb ? 'điểm' : 'KH'}`,
          accent: isNeb ? '#b45309' : '#dc2626',
        },
        {
          label: 'TỔNG DOANH SỐ',
          value: formatCompactMoney(scopeTotalRevenue, target.isPrivateMode),
          accent: '#047857',
        },
      ];

  summaryItems.forEach((item, i) => {
    const tx = innerX + i * (tileW + tileGap);
    ctx.fillStyle = isNeb ? '#fffbeb' : '#f8fafc';
    drawRoundedRect(ctx, tx, sumY, tileW, summaryHeight, 20);
    ctx.fill();
    ctx.strokeStyle = isNeb ? '#fde68a' : '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    const lblSize = fitText(ctx, item.label, tileW - 32, 17, 13, '800', fontSans);
    ctx.font = `800 ${lblSize}px ${fontSans}`;
    ctx.fillText(item.label, tx + 20, sumY + 34);

    ctx.fillStyle = item.accent;
    const valSize = fitText(ctx, item.value, tileW - 32, 34, 22, '900', fontMono);
    ctx.font = `900 ${valSize}px ${fontMono}`;
    ctx.fillText(item.value, tx + 20, sumY + 78);
  });

  // Ranked Rows
  const maxScore = Math.max(...rows.map((r) => r.score), 0.0001);

  if (rows.length === 0) {
    ctx.fillStyle = '#64748b';
    ctx.font = `700 26px ${fontSans}`;
    ctx.textAlign = 'center';
    ctx.fillText('Chưa có dữ liệu nhân sự trong khu vực này', width / 2, rowsStartY + 60);
    ctx.textAlign = 'left';
  } else {
    rows.forEach((row, idx) => {
      const localRank = row.displayRank;
      const ry = rowsStartY + idx * (rowHeight + rowGap);

      // Row card tone
      let rowBg = '#ffffff';
      let rowBorder = '#e2e8f0';
      let rankBg = '#f1f5f9';
      let rankBorder = '#cbd5e1';
      let rankText = '#334155';
      let accentBar = '';

      if (localRank === 1) {
        rowBg = isNeb ? '#fffbeb' : '#fef2f2';
        rowBorder = isNeb ? '#f59e0b' : '#fca5a5';
        rankBg = '#fef3c7';
        rankBorder = '#f59e0b';
        rankText = '#b45309';
        accentBar = isNeb ? '#d97706' : '#dc2626';
      } else if (localRank === 2) {
        rowBg = '#f8fafc';
        rowBorder = '#cbd5e1';
        rankBg = '#e2e8f0';
        rankBorder = '#94a3b8';
        rankText = '#334155';
        accentBar = '#64748b';
      } else if (localRank === 3) {
        rowBg = '#fff7ed';
        rowBorder = '#fdba74';
        rankBg = '#ffedd5';
        rankBorder = '#f97316';
        rankText = '#c2410c';
        accentBar = '#ea580c';
      }

      ctx.fillStyle = rowBg;
      drawRoundedRect(ctx, innerX, ry, innerW, rowHeight, 22);
      ctx.fill();
      ctx.strokeStyle = rowBorder;
      ctx.lineWidth = localRank <= 3 ? 2.5 : 1.75;
      ctx.stroke();

      // Left highlight bar for Top 3 (including tied #3)
      if (accentBar) {
        ctx.fillStyle = accentBar;
        drawRoundedRect(ctx, innerX + 8, ry + 18, 7, rowHeight - 36, 4);
        ctx.fill();
      }

      // Rank Square Badge
      const badgeSize = rows.length > 5 ? 64 : 74;
      const badgeX = innerX + 28;
      const badgeY = ry + (rowHeight - badgeSize) / 2;

      ctx.fillStyle = rankBg;
      drawRoundedRect(ctx, badgeX, badgeY, badgeSize, badgeSize, 18);
      ctx.fill();
      ctx.strokeStyle = rankBorder;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = rankText;
      ctx.font = `900 ${rows.length > 5 ? 28 : 32}px ${fontMono}`;
      ctx.textAlign = 'center';
      ctx.fillText(`#${localRank}`, badgeX + badgeSize / 2, badgeY + badgeSize / 2 + 1);
      ctx.textAlign = 'left';

      // Right Score Column
      const scoreColW = 216;
      const scoreRightX = innerX + innerW - 26;
      const scoreText = `${row.score.toFixed(row.scoreDecimals)} đ`;
      ctx.textAlign = 'right';
      ctx.fillStyle =
        localRank === 1 ? (isNeb ? '#b45309' : '#dc2626') : '#0f172a';
      ctx.font = `900 ${rows.length > 5 ? 30 : 34}px ${fontMono}`;
      ctx.fillText(scoreText, scoreRightX, ry + (rows.length > 5 ? 44 : 50));

      // Mini relative score bar below score
      const barW = 166;
      const barH = 10;
      const barX = scoreRightX - barW;
      const barY = ry + (rows.length > 5 ? 72 : 82);
      ctx.fillStyle = '#e2e8f0';
      drawRoundedRect(ctx, barX, barY, barW, barH, 5);
      ctx.fill();

      const fillPct = Math.max(row.score > 0 ? 0.08 : 0, Math.min(1, row.score / maxScore));
      if (fillPct > 0) {
        ctx.fillStyle =
          localRank === 1
            ? isNeb
              ? '#d97706'
              : '#dc2626'
            : localRank === 2
            ? '#475569'
            : localRank === 3
            ? '#ea580c'
            : '#94a3b8';
        drawRoundedRect(ctx, barX, barY, barW * fillPct, barH, 5);
        ctx.fill();
      }
      ctx.textAlign = 'left';

      // Middle Content (Name + Territory/Region + Metrics)
      const textX = badgeX + badgeSize + 22;
      const maxTextW = innerW - (textX - innerX) - scoreColW - 14;
      const tagW = row.badgeText ? (row.badgeText.length > 9 ? 132 : 104) : 0;

      // Name
      const nameSize = fitText(
        ctx,
        row.name,
        maxTextW - (tagW ? tagW + 16 : 0),
        rows.length > 5 ? 27 : 31,
        20,
        '900',
        fontSans
      );
      ctx.fillStyle = '#0f172a';
      ctx.font = `900 ${nameSize}px ${fontSans}`;
      const nameY = ry + (rows.length > 5 ? 32 : 37);
      ctx.fillText(row.name, textX, nameY);

      // Optional tier / qualified badge next to name
      if (row.badgeText && tagW > 0) {
        const measuredNameW = ctx.measureText(row.name).width;
        const tagX = textX + measuredNameW + 12;
        const tagH = 26;
        if (tagX + tagW < scoreRightX - scoreColW + 14) {
          const badgeBg =
            row.badgeTone === 'amber'
              ? '#fef3c7'
              : row.badgeTone === 'slate'
              ? '#e2e8f0'
              : row.badgeTone === 'orange'
              ? '#ffedd5'
              : '#dcfce7';
          const badgeFg =
            row.badgeTone === 'amber'
              ? '#b45309'
              : row.badgeTone === 'slate'
              ? '#334155'
              : row.badgeTone === 'orange'
              ? '#c2410c'
              : '#15803d';
          ctx.fillStyle = badgeBg;
          drawRoundedRect(ctx, tagX, nameY - tagH / 2, tagW, tagH, 13);
          ctx.fill();
          ctx.fillStyle = badgeFg;
          ctx.font = `800 14px ${fontSans}`;
          ctx.textAlign = 'center';
          ctx.fillText(row.badgeText, tagX + tagW / 2, nameY + 1);
          ctx.textAlign = 'left';
        }
      }

      // Location + Overall rank when filtering by region
      const locLine = isOverall
        ? `${row.territory}  •  ${getRegionDisplayName(row.region)}`
        : `${row.territory}  •  Hạng toàn miền #${row.overallRank}`;
      const locSize = fitText(ctx, locLine, maxTextW, rows.length > 5 ? 19 : 21, 15, '700', fontSans);
      ctx.fillStyle = '#475569';
      ctx.font = `700 ${locSize}px ${fontSans}`;
      ctx.fillText(locLine, textX, ry + (rows.length > 5 ? 64 : 74));

      // Metrics line
      const metSize = fitText(
        ctx,
        row.metricsLine,
        maxTextW,
        rows.length > 5 ? 17 : 19,
        14,
        '600',
        fontMono
      );
      ctx.fillStyle = '#64748b';
      ctx.font = `600 ${metSize}px ${fontMono}`;
      ctx.fillText(row.metricsLine, textX, ry + (rows.length > 5 ? 92 : 106));
    });
  }

  // Bottom footer stamp
  const now = new Date();
  const stamp = `${now.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  })} · ${now.toLocaleDateString('vi-VN')}`;

  const footerY = height - 44;
  ctx.fillStyle = '#64748b';
  ctx.font = `700 22px ${fontSans}`;
  ctx.textAlign = 'left';
  ctx.fillText('HMB Miền Nam • Lưu hành nội bộ', 64, footerY);

  ctx.textAlign = 'right';
  ctx.fillText(`Xuất bảng lúc ${stamp}`, width - 64, footerY);
  ctx.textAlign = 'left';

  return canvas;
};

export const renderTopRankingCardDataUrl = async (
  target: TopShareTarget
): Promise<string> => {
  const [logoImg] = await Promise.all([loadHmbLogo(), ensureFontsReady()]);
  const canvas = renderTopRankingCanvas(target, logoImg, PREVIEW_SCALE);
  return canvas.toDataURL('image/png');
};

export const renderTopRankingCardBlob = async (
  target: TopShareTarget
): Promise<Blob> => {
  const [logoImg] = await Promise.all([loadHmbLogo(), ensureFontsReady()]);
  return new Promise((resolve, reject) => {
    const canvas = renderTopRankingCanvas(target, logoImg, EXPORT_SCALE);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Không thể tạo ảnh bảng xếp hạng Top'));
        }
      },
      'image/png',
      1.0
    );
  });
};

export const buildTopRankingFilename = (target: TopShareTarget): string => {
  if (target.campaign === 'nebiolina' && target.honoreesMode) {
    return 'VinhDanh_Top4_Nebiolina.png';
  }
  const prefix =
    target.campaign === 'nebiolina'
      ? 'Nebiolina'
      : target.campaign === 'general_d2'
      ? 'MoMoi_D2'
      : 'MoMoi_T8T10';
  const scopeSlug =
    target.scopeRegion === 'ALL'
      ? 'ToanMienNam'
      : target.scopeRegion
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-zA-Z0-9]+/g, '_')
          .replace(/^_|_$/g, '');
  return `Top${target.topCount}_${scopeSlug}_${prefix}.png`;
};
