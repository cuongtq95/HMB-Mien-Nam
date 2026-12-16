import React, { useState, useMemo } from 'react';
import { SalesRep } from '../types';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LabelList,
} from 'recharts';
import {
  BarChart3,
  Target,
  Layers,
  Trophy,
  ArrowRightLeft,
  ExternalLink,
} from 'lucide-react';
import { formatVND } from '../utils/scoreCalculator';

interface VisualChartsProps {
  salesReps: SalesRep[];
  isPrivateMode: boolean;
  onOpenCompareModal?: (repAId?: string, repBId?: string) => void;
  isD2?: boolean;
}

type ChartTab = 'topScores' | 'targetProgress' | 'skuBreakdown' | 'compare';

// Custom label inside stacked bar segments (only shows when segment is tall enough to avoid overlap)
const renderInsideSegmentLabel = (decimals = 0) => (props: any) => {
  const { x, y, width, height, value } = props;
  const num = Number(value);
  if (!num || num <= 0 || height < 20 || width < 24) return null;
  const formatted = decimals > 0 ? num.toFixed(decimals) : String(num);
  return (
    <text
      x={x + width / 2}
      y={y + height / 2}
      fill="#FFFFFF"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={12}
      fontWeight={700}
      className="tabular-nums pointer-events-none"
    >
      {formatted}
    </text>
  );
};

// Custom total label on top of stacked bars via invisible Line
const renderStackTopTotalLabel = (decimals = 0, suffix = '') => (props: any) => {
  const { x, y, value } = props;
  const num = Number(value);
  if (value == null || Number.isNaN(num)) return null;
  const formatted = decimals > 0 ? num.toFixed(decimals) : String(Math.round(num));
  return (
    <text
      x={x}
      y={y - 8}
      fill="#0F172A"
      textAnchor="middle"
      fontSize={12}
      fontWeight={800}
      className="tabular-nums pointer-events-none"
    >
      {formatted}{suffix}
    </text>
  );
};

// Custom label above grouped bars
const renderGroupedBarTopLabel = (color: string, decimals = 0, hideZero = true) => (props: any) => {
  const { x, y, width, value } = props;
  const num = Number(value);
  if (value == null || Number.isNaN(num)) return null;
  if (hideZero && num <= 0) return null;
  const formatted = decimals > 0 ? num.toFixed(decimals) : String(num);
  return (
    <text
      x={x + width / 2}
      y={y - 6}
      fill={color}
      textAnchor="middle"
      fontSize={12}
      fontWeight={700}
      className="tabular-nums pointer-events-none"
    >
      {formatted}
    </text>
  );
};

export const VisualCharts: React.FC<VisualChartsProps> = ({
  salesReps,
  isPrivateMode,
  onOpenCompareModal,
  isD2 = false,
}) => {
  const [activeTab, setActiveTab] = useState<ChartTab>('topScores');
  const [skuViewMode, setSkuViewMode] = useState<'byRep' | 'pie'>('byRep');

  // Sorted reps for comparison dropdowns
  const sortedReps = useMemo(
    () => [...salesReps].sort((a, b) => a.currentRank - b.currentRank),
    [salesReps]
  );
  const [inlineRepAId, setInlineRepAId] = useState<string>(sortedReps[0]?.id || '');
  const [inlineRepBId, setInlineRepBId] = useState<string>(
    sortedReps[1]?.id || sortedReps[0]?.id || ''
  );
  const [compareSubView, setCompareSubView] = useState<'scores' | 'volume' | 'sku'>('scores');

  const tc1Key = isD2 ? 'Điểm Doanh số (TC1)' : 'Điểm TC1 (Mở mới 60%)';
  const tc2Key = isD2 ? 'Điểm Độ phủ (TC2)' : 'Điểm TC2 (SKU 30%)';
  const tc3Key = isD2 ? 'Điểm SKU (TC3)' : 'Điểm TC3 (Doanh số 10%)';

  // 1. Data for Top 10 Stacked Scores (full unclipped employee names, following Google Sheet rank)
  const top10Data = useMemo(
    () =>
      [...salesReps]
        .sort((a, b) => a.currentRank - b.currentRank)
        .slice(0, 10)
        .map((r) => {
          const heSoSKU = r.sku1 * 1.0 + r.sku2_4 * 1.1 + r.skuGt4 * 1.2;
          const completionRate =
            r.targetTotal > 0 ? Math.round((r.openNew / r.targetTotal) * 100) : 0;
          const tc1 = Number(r.scoreTC1.toFixed(4));
          const tc2 = Number(r.scoreTC2.toFixed(4));
          const tc3 = Number(r.scoreTC3.toFixed(4));
          const skuOpenNew = r.skuOpenNew ?? 0;
          const skuReCover = r.skuReCover ?? 0;
          const totalShops = r.openNew + r.reCover;
          const avgSkuPerShop =
            totalShops > 0 ? Number(((skuOpenNew + skuReCover) / totalShops).toFixed(2)) : 0;

          return {
            id: r.id,
            fullName: r.name,
            territory: r.territory,
            region: r.region,
            currentRank: r.currentRank,
            targetTotal: r.targetTotal,
            openNew: r.openNew,
            reCover: r.reCover,
            sku1: r.sku1,
            sku2_4: r.sku2_4,
            skuGt4: r.skuGt4,
            skuOpenNew,
            skuReCover,
            avgSkuPerShop,
            revenueOpenNew: r.revenueOpenNew ?? 0,
            revenueReCover: r.revenueReCover ?? 0,
            heSoSKU: Number(heSoSKU.toFixed(2)),
            completionRate,
            [tc1Key]: tc1,
            [tc2Key]: tc2,
            [tc3Key]: tc3,
            'Tổng Điểm': Number(r.totalScore.toFixed(4)),
            stackTopTotal: Number(r.totalScore.toFixed(4)),
            revenue: r.revenue,
          };
        }),
    [salesReps, tc1Key, tc2Key, tc3Key]
  );

  // 2. Data for SKU Tiers / D2 SKU Breakdown
  const totalSku1 = salesReps.reduce((s, r) => s + r.sku1, 0);
  const totalSku2_4 = salesReps.reduce((s, r) => s + r.sku2_4, 0);
  const totalSkuGt4 = salesReps.reduce((s, r) => s + r.skuGt4, 0);
  const totalSkuOpenNew = salesReps.reduce((s, r) => s + (r.skuOpenNew ?? 0), 0);
  const totalSkuReCover = salesReps.reduce((s, r) => s + (r.skuReCover ?? 0), 0);
  const totalAllSku = isD2
    ? totalSkuOpenNew + totalSkuReCover
    : totalSku1 + totalSku2_4 + totalSkuGt4;

  const topSku1Reps = [...salesReps].sort((a, b) => b.sku1 - a.sku1).slice(0, 3);
  const topSku2_4Reps = [...salesReps].sort((a, b) => b.sku2_4 - a.sku2_4).slice(0, 3);
  const topSkuGt4Reps = [...salesReps].sort((a, b) => b.skuGt4 - a.skuGt4).slice(0, 3);
  const topSkuOpenNewReps = [...salesReps]
    .sort((a, b) => (b.skuOpenNew ?? 0) - (a.skuOpenNew ?? 0))
    .slice(0, 3);
  const topSkuReCoverReps = [...salesReps]
    .sort((a, b) => (b.skuReCover ?? 0) - (a.skuReCover ?? 0))
    .slice(0, 3);

  const skuDistributionData = isD2
    ? [
        {
          name: 'SKU Mở mới',
          value: totalSkuOpenNew,
          color: '#DC2626',
          points: 'Khách hàng mở mới',
          tierKey: 'skuOpenNew',
          percentage: totalAllSku > 0 ? Math.round((totalSkuOpenNew / totalAllSku) * 100) : 0,
          topPerformers: topSkuOpenNewReps.map((r) => ({
            name: r.name,
            territory: r.territory,
            count: r.skuOpenNew ?? 0,
            rank: r.currentRank,
          })),
        },
        {
          name: 'SKU Tái phủ',
          value: totalSkuReCover,
          color: '#EA580C',
          points: 'Khách hàng tái phủ',
          tierKey: 'skuReCover',
          percentage: totalAllSku > 0 ? Math.round((totalSkuReCover / totalAllSku) * 100) : 0,
          topPerformers: topSkuReCoverReps.map((r) => ({
            name: r.name,
            territory: r.territory,
            count: r.skuReCover ?? 0,
            rank: r.currentRank,
          })),
        },
      ]
    : [
        {
          name: '1 SKU (Cơ bản)',
          value: totalSku1,
          color: '#94A3B8',
          points: 'x1.0 hệ số',
          tierKey: 'sku1',
          percentage: totalAllSku > 0 ? Math.round((totalSku1 / totalAllSku) * 100) : 0,
          topPerformers: topSku1Reps.map((r) => ({
            name: r.name,
            territory: r.territory,
            count: r.sku1,
            rank: r.currentRank,
          })),
        },
        {
          name: '2-4 SKU (Tiêu chuẩn)',
          value: totalSku2_4,
          color: '#EA580C',
          points: 'x1.1 hệ số',
          tierKey: 'sku2_4',
          percentage: totalAllSku > 0 ? Math.round((totalSku2_4 / totalAllSku) * 100) : 0,
          topPerformers: topSku2_4Reps.map((r) => ({
            name: r.name,
            territory: r.territory,
            count: r.sku2_4,
            rank: r.currentRank,
          })),
        },
        {
          name: '>4 SKU (Nâng cao)',
          value: totalSkuGt4,
          color: '#DC2626',
          points: 'x1.2 hệ số',
          tierKey: 'skuGt4',
          percentage: totalAllSku > 0 ? Math.round((totalSkuGt4 / totalAllSku) * 100) : 0,
          topPerformers: topSkuGt4Reps.map((r) => ({
            name: r.name,
            territory: r.territory,
            count: r.skuGt4,
            rank: r.currentRank,
          })),
        },
      ];

  // Reps with highest SKU performance for Stacked SKU Bar Chart (full names)
  const repSkuData = useMemo(
    () =>
      [...salesReps]
        .filter((r) =>
          isD2
            ? (r.skuOpenNew ?? 0) + (r.skuReCover ?? 0) > 0 || r.openNew > 0
            : r.sku1 + r.sku2_4 + r.skuGt4 > 0 || r.openNew > 0
        )
        .sort((a, b) => {
          const aTotal = isD2
            ? (a.skuOpenNew ?? 0) + (a.skuReCover ?? 0)
            : a.sku1 + a.sku2_4 + a.skuGt4;
          const bTotal = isD2
            ? (b.skuOpenNew ?? 0) + (b.skuReCover ?? 0)
            : b.sku1 + b.sku2_4 + b.skuGt4;
          return bTotal - aTotal;
        })
        .slice(0, 12)
        .map((r) => {
          const skuOpenNew = r.skuOpenNew ?? 0;
          const skuReCover = r.skuReCover ?? 0;
          const totalShops = r.openNew + r.reCover;
          const avgSkuPerShop =
            totalShops > 0 ? Number(((skuOpenNew + skuReCover) / totalShops).toFixed(2)) : 0;

          return {
            id: r.id,
            fullName: r.name,
            territory: r.territory,
            region: r.region,
            currentRank: r.currentRank,
            '1 SKU': r.sku1,
            '2-4 SKU': r.sku2_4,
            '>4 SKU': r.skuGt4,
            'SKU Mở mới': skuOpenNew,
            'SKU Tái phủ': skuReCover,
            totalSkuShops: isD2 ? skuOpenNew + skuReCover : r.sku1 + r.sku2_4 + r.skuGt4,
            avgSkuPerShop,
            heSoSKU: Number((r.sku1 * 1.0 + r.sku2_4 * 1.1 + r.skuGt4 * 1.2).toFixed(2)),
            scoreTC2: Number(r.scoreTC2.toFixed(4)),
            scoreTC3: Number(r.scoreTC3.toFixed(4)),
            openNew: r.openNew,
            reCover: r.reCover,
            targetTotal: r.targetTotal,
            revenue: r.revenue,
            totalScore: Number(r.totalScore.toFixed(4)),
          };
        }),
    [salesReps, isD2]
  );

  // 3. Data for Target vs Open New (full names)
  const targetVsOpenData = useMemo(
    () =>
      [...salesReps]
        .filter((r) => r.targetTotal > 0 || r.openNew > 0)
        .sort((a, b) => b.openNew - a.openNew)
        .slice(0, 12)
        .map((r) => {
          const completionRate =
            r.targetTotal > 0 ? Math.round((r.openNew / r.targetTotal) * 100) : 0;
          const heSoSKU = r.sku1 * 1.0 + r.sku2_4 * 1.1 + r.skuGt4 * 1.2;

          return {
            id: r.id,
            fullName: r.name,
            territory: r.territory,
            region: r.region,
            currentRank: r.currentRank,
            'Thực Hiện Mở Mới': r.openNew,
            'Chỉ Tiêu Target': r.targetTotal,
            'Tái Phủ': r.reCover,
            completionRate,
            sku1: r.sku1,
            sku2_4: r.sku2_4,
            skuGt4: r.skuGt4,
            skuOpenNew: r.skuOpenNew ?? 0,
            skuReCover: r.skuReCover ?? 0,
            revenueOpenNew: r.revenueOpenNew ?? 0,
            revenueReCover: r.revenueReCover ?? 0,
            heSoSKU: Number(heSoSKU.toFixed(2)),
            revenue: r.revenue,
            scoreTC1: Number(r.scoreTC1.toFixed(4)),
            scoreTC2: Number(r.scoreTC2.toFixed(4)),
            scoreTC3: Number(r.scoreTC3.toFixed(4)),
            totalScore: Number(r.totalScore.toFixed(4)),
          };
        }),
    [salesReps]
  );

  const chartTabs: Array<{
    id: ChartTab;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'topScores',
      label: 'Top 10 Điểm & 3 Tiêu Chí',
      subtitle: 'Xếp hạng theo tổng điểm',
      icon: <Trophy className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'targetProgress',
      label: 'Tiến Độ Target',
      subtitle: 'Mở mới · Target · Tái phủ',
      icon: <Target className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'skuBreakdown',
      label: 'Cơ Cấu SKU',
      subtitle: isD2 ? 'SKU Mở mới · SKU Tái phủ' : '1 SKU · 2-4 SKU · >4 SKU',
      icon: <Layers className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'compare',
      label: 'So Sánh 2 Nhân Sự',
      subtitle: 'Đối chiếu trực tiếp A và B',
      icon: <ArrowRightLeft className="w-4 h-4 shrink-0" />,
    },
  ];

  return (
    <section
      className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6"
      id="visual-charts-section"
      aria-labelledby="visual-charts-title"
    >
      {/* Top Title Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 sm:pb-4 border-b border-slate-200">
        <div>
          <h2
            id="visual-charts-title"
            className="text-[17px] sm:text-2xl font-bold sm:font-extrabold text-slate-900 flex items-center gap-2 sm:gap-2.5 tracking-tight leading-snug"
          >
            <BarChart3 className="w-4 h-4 sm:w-5 sm:h-5 text-red-700 shrink-0" aria-hidden="true" />
            <span>Biểu Đồ Phân Tích Chỉ Số Thi Đua</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5 sm:mt-1 leading-relaxed">
            Theo dõi Top điểm 3 tiêu chí, tiến độ target, cơ cấu SKU và đối chiếu trực tiếp giữa 2 nhân sự.
          </p>
        </div>

        <div className="text-xs text-slate-600 font-medium shrink-0">
          Hiển thị: <strong className="text-slate-900 font-bold tabular-nums">{salesReps.length} nhân sự</strong>
        </div>
      </div>

      {/* Dedicated Full-Width Chart Display Selector Bar */}
      <div
        className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-2 p-1.5 bg-slate-100 rounded-xl border border-slate-200"
        role="tablist"
        aria-label="Lựa chọn biểu đồ hiển thị"
      >
        {chartTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2.5 rounded-lg text-left transition-colors flex items-center gap-2.5 cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white'
                  : 'bg-transparent text-slate-800 hover:bg-white hover:text-slate-950'
              }`}
            >
              <span
                className={`p-1.5 rounded-md shrink-0 ${
                  isActive ? 'bg-slate-800 text-white' : 'bg-white text-red-700 border border-slate-200'
                }`}
              >
                {tab.icon}
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold whitespace-normal break-words leading-snug">
                  {tab.label}
                </span>
                <span
                  className={`block text-xs whitespace-normal break-words leading-snug mt-0.5 ${
                    isActive ? 'text-slate-200' : 'text-slate-600'
                  }`}
                >
                  {tab.subtitle}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Chart Canvas Area */}
      <div className="mt-6 min-h-[380px]">
        {/* ======================================================== */}
        {/* 1. TOP SCORES STACKED BAR CHART                          */}
        {/* ======================================================== */}
        {activeTab === 'topScores' && (
          <div>
            <div className="flex items-center justify-between text-xs text-slate-600 mb-3">
              <span className="flex items-center gap-1.5 text-slate-800 font-semibold">
                <Trophy className="w-4 h-4 text-red-700" />
                {isD2
                  ? 'Top 10 Nhân Viên Dẫn Đầu (Tổng điểm = Điểm Doanh số + Điểm Độ phủ + Điểm SKU)'
                  : 'Top 10 Nhân Viên Dẫn Đầu (TC1 Mở mới 60%, TC2 SKU 30%, TC3 Doanh số 10%)'}
              </span>
              <span className="font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md text-xs tabular-nums">
                Đơn vị: Điểm thi đua
              </span>
            </div>
            <div className="h-[420px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={top10Data}
                  margin={{ top: 16, right: 28, left: 56, bottom: 12 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="fullName"
                    tick={{ fontSize: 12, fill: '#0F172A', fontWeight: 600 }}
                    interval={0}
                    angle={-28}
                    textAnchor="end"
                    height={96}
                    tickLine={false}
                    axisLine={{ stroke: '#CBD5E1' }}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#475569' }}
                    domain={[0, (dataMax: number) => Number((dataMax * 1.16).toFixed(2)) || 1]}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-white text-slate-800 p-4 rounded-xl shadow-xl border border-slate-200 text-xs min-w-[280px] max-w-xs z-50">
                            <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2.5">
                              <div>
                                <div className="font-bold text-sm text-slate-900">
                                  {data.fullName}
                                </div>
                                <div className="text-xs text-slate-500">
                                  {data.territory} • {data.region}
                                </div>
                              </div>
                              <span className="px-2 py-0.5 rounded-full text-xs font-black bg-red-700 text-white shadow-xs">
                                Hạng #{data.currentRank}
                              </span>
                            </div>

                            <div className="bg-red-50 rounded-lg p-2.5 mb-2.5 border border-red-200">
                              <div className="flex items-center justify-between text-red-700 font-mono">
                                <span className="text-xs uppercase font-bold text-red-900">
                                  Tổng Điểm Thi Đua:
                                </span>
                                <span className="text-base font-black">
                                  {data['Tổng Điểm'].toFixed(4)} đ
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-xs text-slate-600 mt-1">
                                <span>Doanh số thực tế:</span>
                                <span className="font-mono font-bold text-slate-900">
                                  {formatVND(data.revenue, isPrivateMode)}
                                </span>
                              </div>
                            </div>

                            {isD2 ? (
                              <div className="space-y-2 font-mono text-xs">
                                <div className="bg-emerald-50/70 p-2 rounded border border-emerald-200">
                                  <div className="flex justify-between text-slate-900 font-bold">
                                    <span>1. Điểm Doanh số (TC1):</span>
                                    <span className="text-emerald-700">
                                      {Number(data[tc1Key] ?? 0).toFixed(4)} đ
                                    </span>
                                  </div>
                                  <div className="text-xs text-slate-600 mt-0.5 flex justify-between">
                                    <span>DS MM / DS TP:</span>
                                    <span className="font-bold text-slate-800">
                                      {formatVND(data.revenueOpenNew, isPrivateMode)} /{' '}
                                      {formatVND(data.revenueReCover, isPrivateMode)}
                                    </span>
                                  </div>
                                </div>

                                <div className="bg-red-50/60 p-2 rounded border border-red-200">
                                  <div className="flex justify-between text-slate-900 font-bold">
                                    <span>2. Điểm Độ phủ (TC2):</span>
                                    <span className="text-red-600">
                                      {Number(data[tc2Key] ?? 0).toFixed(4)} đ
                                    </span>
                                  </div>
                                  <div className="text-xs text-slate-600 mt-0.5 flex justify-between">
                                    <span>KH Mở mới / Target • Tái phủ:</span>
                                    <span className="font-bold text-slate-800">
                                      {data.openNew}/{data.targetTotal} • TP: {data.reCover}
                                    </span>
                                  </div>
                                </div>

                                <div className="bg-blue-50/70 p-2 rounded border border-blue-200">
                                  <div className="flex justify-between text-slate-900 font-bold">
                                    <span>3. Điểm SKU (TC3):</span>
                                    <span className="text-blue-700">
                                      {Number(data[tc3Key] ?? 0).toFixed(4)} đ
                                    </span>
                                  </div>
                                  <div className="text-xs text-slate-600 mt-0.5 flex justify-between">
                                    <span>SKU MM / TP • TB/KH:</span>
                                    <span className="font-bold text-slate-800">
                                      {data.skuOpenNew}/{data.skuReCover} • {data.avgSkuPerShop} SKU/KH
                                    </span>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-2 font-mono text-xs">
                                <div className="bg-slate-50 p-2 rounded border border-slate-200">
                                  <div className="flex justify-between text-slate-900 font-bold">
                                    <span>TC1 (Mở mới 60%):</span>
                                    <span className="text-red-600">
                                      {Number(data[tc1Key] ?? 0).toFixed(4)} đ
                                    </span>
                                  </div>
                                  <div className="text-xs text-slate-600 mt-0.5 flex justify-between">
                                    <span>Thực hiện / Target:</span>
                                    <span className="font-bold text-slate-800">
                                      {data.openNew}/{data.targetTotal} điểm ({data.completionRate}%)
                                    </span>
                                  </div>
                                </div>

                                <div className="bg-slate-50 p-2 rounded border border-slate-200">
                                  <div className="flex justify-between text-slate-900 font-bold">
                                    <span>TC2 (Cơ cấu SKU 30%):</span>
                                    <span className="text-amber-800">
                                      {Number(data[tc2Key] ?? 0).toFixed(4)} đ
                                    </span>
                                  </div>
                                  <div className="text-xs text-slate-600 mt-1 pt-1 border-t border-slate-200">
                                    <div className="text-slate-500 font-sans font-medium text-xs uppercase tracking-wider mb-1">
                                      Chi tiết SKU phân bổ:
                                    </div>
                                    <div className="grid grid-cols-3 gap-1 text-center font-mono">
                                      <div className="bg-white px-1 py-0.5 rounded border border-slate-200 text-slate-700">
                                        1 SKU: <strong>{data.sku1}</strong>
                                      </div>
                                      <div className="bg-white px-1 py-0.5 rounded border border-amber-200 text-amber-700">
                                        2-4 SKU: <strong>{data.sku2_4}</strong>
                                      </div>
                                      <div className="bg-white px-1 py-0.5 rounded border border-red-200 text-red-700">
                                        &gt;4 SKU: <strong>{data.skuGt4}</strong>
                                      </div>
                                    </div>
                                    <div className="text-right text-xs text-slate-500 mt-1">
                                      Hệ số SKU: <strong>{data.heSoSKU}</strong>
                                    </div>
                                  </div>
                                </div>

                                <div className="bg-slate-50 p-2 rounded border border-slate-200">
                                  <div className="flex justify-between text-slate-900 font-bold">
                                    <span>TC3 (Doanh số 10%):</span>
                                    <span className="text-slate-700">
                                      {Number(data[tc3Key] ?? 0).toFixed(4)} đ
                                    </span>
                                  </div>
                                  <div className="text-xs text-slate-600 mt-0.5 flex justify-between">
                                    <span>Tái phủ:</span>
                                    <span className="font-bold text-slate-800">
                                      {data.reCover} điểm
                                    </span>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend
                    verticalAlign="top"
                    height={38}
                    wrapperStyle={{ fontSize: '12px', fontWeight: 600 }}
                  />
                  <Bar
                    dataKey={tc1Key}
                    stackId="score"
                    fill={isD2 ? '#047857' : '#B91C1C'}
                    maxBarSize={48}
                  >
                    <LabelList
                      dataKey={tc1Key}
                      content={renderInsideSegmentLabel(2)}
                    />
                  </Bar>
                  <Bar
                    dataKey={tc2Key}
                    stackId="score"
                    fill={isD2 ? '#B91C1C' : '#C2410C'}
                    maxBarSize={48}
                  >
                    <LabelList
                      dataKey={tc2Key}
                      content={renderInsideSegmentLabel(2)}
                    />
                  </Bar>
                  <Bar
                    dataKey={tc3Key}
                    stackId="score"
                    fill={isD2 ? '#1D4ED8' : '#475569'}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={48}
                  >
                    <LabelList
                      dataKey={tc3Key}
                      content={renderInsideSegmentLabel(2)}
                    />
                  </Bar>
                  <Line
                    type="monotone"
                    dataKey="stackTopTotal"
                    stroke="none"
                    dot={false}
                    activeDot={false}
                    legendType="none"
                    tooltipType="none"
                    isAnimationActive={false}
                  >
                    <LabelList
                      dataKey="Tổng Điểm"
                      content={renderStackTopTotalLabel(3)}
                    />
                  </Line>
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* 2. TARGET PROGRESS                                       */}
        {/* ======================================================== */}
        {activeTab === 'targetProgress' && (
          <div>
            <div className="flex items-center justify-between text-xs text-slate-600 mb-3">
              <span className="flex items-center gap-1.5 text-slate-800 font-semibold">
                <Target className="w-4 h-4 text-red-700" />
                Tiến Độ Thực Hiện Mở Mới So Với Chỉ Tiêu Target (12 nhân sự dẫn đầu)
              </span>
              <span className="font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md text-xs tabular-nums">
                Đơn vị: Số điểm bán
              </span>
            </div>
            <div className="h-[420px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={targetVsOpenData}
                  margin={{ top: 16, right: 28, left: 56, bottom: 12 }}
                  barGap={3}
                  barCategoryGap="18%"
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="fullName"
                    tick={{ fontSize: 12, fill: '#0F172A', fontWeight: 600 }}
                    interval={0}
                    angle={-28}
                    textAnchor="end"
                    height={96}
                    tickLine={false}
                    axisLine={{ stroke: '#CBD5E1' }}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#475569' }}
                    domain={[0, (dataMax: number) => Math.ceil(dataMax * 1.18) || 10]}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-white text-slate-800 p-4 rounded-xl shadow-xl border border-slate-200 text-xs min-w-[280px] max-w-xs z-50">
                            <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2.5">
                              <div>
                                <div className="font-bold text-sm text-slate-900">{d.fullName}</div>
                                <div className="text-xs text-slate-500">
                                  {d.territory} • {d.region}
                                </div>
                              </div>
                              <span className="px-2 py-0.5 rounded-full text-xs font-black bg-red-700 text-white">
                                Hạng #{d.currentRank}
                              </span>
                            </div>

                            <div className="bg-red-50/70 p-2.5 rounded-lg border border-red-200 mb-2.5 font-mono">
                              <div className="flex items-center justify-between text-xs font-bold text-red-900">
                                <span>Thực hiện mở mới:</span>
                                <span className="text-red-600">
                                  {d['Thực Hiện Mở Mới']} / {d['Chỉ Tiêu Target']} điểm
                                </span>
                              </div>
                              <div className="w-full bg-slate-200 h-2 rounded-full my-1.5 overflow-hidden">
                                <div
                                  className="bg-red-600 h-full rounded-full"
                                  style={{ width: `${Math.min(d.completionRate, 100)}%` }}
                                />
                              </div>
                              <div className="flex items-center justify-between text-xs text-slate-600">
                                <span>Tiến độ hoàn thành:</span>
                                <span className="font-bold text-slate-900">{d.completionRate}%</span>
                              </div>
                            </div>

                            <div className="bg-slate-50 p-2 rounded border border-slate-200 mb-2.5 font-mono text-xs">
                              <div className="text-xs text-slate-500 font-sans font-bold uppercase tracking-wider mb-1 flex justify-between">
                                <span>Cơ cấu SKU:</span>
                                <span>Tái phủ: {d['Tái Phủ']}</span>
                              </div>
                              {isD2 ? (
                                <div className="grid grid-cols-2 gap-1.5 text-center">
                                  <div className="bg-white px-1.5 py-1 rounded border border-red-200 text-red-700">
                                    SKU Mở mới: <strong>{d.skuOpenNew}</strong>
                                  </div>
                                  <div className="bg-white px-1.5 py-1 rounded border border-amber-200 text-amber-700">
                                    SKU Tái phủ: <strong>{d.skuReCover}</strong>
                                  </div>
                                </div>
                              ) : (
                                <div className="grid grid-cols-3 gap-1 text-center">
                                  <div className="bg-white px-1 py-1 rounded border border-slate-200 text-slate-700">
                                    1 SKU: <strong>{d.sku1}</strong>
                                  </div>
                                  <div className="bg-white px-1 py-1 rounded border border-amber-200 text-amber-700">
                                    2-4 SKU: <strong>{d.sku2_4}</strong>
                                  </div>
                                  <div className="bg-white px-1 py-1 rounded border border-red-200 text-red-700">
                                    &gt;4 SKU: <strong>{d.skuGt4}</strong>
                                  </div>
                                </div>
                              )}
                            </div>

                            <div className="space-y-1 font-mono text-xs">
                              <div className="flex justify-between text-slate-600">
                                <span>Doanh số:</span>
                                <span className="font-bold text-slate-900">
                                  {formatVND(d.revenue, isPrivateMode)}
                                </span>
                              </div>
                              <div className="flex justify-between text-red-600 font-bold pt-1 border-t border-slate-200">
                                <span>Tổng Điểm Thi Đua:</span>
                                <span>{d.totalScore.toFixed(4)} đ</span>
                              </div>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend
                    verticalAlign="top"
                    height={38}
                    wrapperStyle={{ fontSize: '12px', fontWeight: 600 }}
                  />
                  <Bar
                    dataKey="Thực Hiện Mở Mới"
                    fill="#DC2626"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                  >
                    <LabelList
                      dataKey="Thực Hiện Mở Mới"
                      content={renderGroupedBarTopLabel('#B91C1C', 0, false)}
                    />
                  </Bar>
                  <Bar
                    dataKey="Chỉ Tiêu Target"
                    fill="#94A3B8"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                  >
                    <LabelList
                      dataKey="Chỉ Tiêu Target"
                      content={renderGroupedBarTopLabel('#475569', 0, false)}
                    />
                  </Bar>
                  <Bar
                    dataKey="Tái Phủ"
                    fill="#EA580C"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                  >
                    <LabelList
                      dataKey="Tái Phủ"
                      content={renderGroupedBarTopLabel('#C2410C', 0, true)}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* 3. SKU TIERS DISTRIBUTION                                */}
        {/* ======================================================== */}
        {activeTab === 'skuBreakdown' && (
          <div className="space-y-5">
            {/* View switcher: By Rep Stacked Bar vs Overall Tiers Pie */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="text-xs text-slate-600 flex flex-wrap items-center gap-2">
                <span>Chế độ xem SKU:</span>
                <div className="inline-flex flex-wrap bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setSkuViewMode('byRep')}
                    className={`min-h-[38px] px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                      skuViewMode === 'byRep'
                        ? 'bg-red-700 text-white shadow-2xs'
                        : 'text-slate-700 hover:text-slate-900'
                    }`}
                  >
                    Chi tiết theo Nhân viên
                  </button>
                  <button
                    type="button"
                    onClick={() => setSkuViewMode('pie')}
                    className={`min-h-[38px] px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                      skuViewMode === 'pie'
                        ? 'bg-red-700 text-white shadow-2xs'
                        : 'text-slate-700 hover:text-slate-900'
                    }`}
                  >
                    Tỷ trọng tổng quan
                  </button>
                </div>
              </div>

              <span className="text-xs font-bold text-red-700 bg-red-50 px-2.5 py-1 rounded-lg border border-red-200 tabular-nums">
                {isD2 ? `Tổng SKU: ${totalAllSku} SKU` : `Tổng SKU Đã Bán: ${totalAllSku} điểm`}
              </span>
            </div>

            {skuViewMode === 'byRep' ? (
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span>
                    {isD2
                      ? 'Phân bổ chi tiết SKU Mở mới và SKU Tái phủ của 12 nhân sự hàng đầu'
                      : 'Phân bổ chi tiết số lượng điểm bán theo từng nhóm SKU của 12 nhân sự hàng đầu'}
                  </span>
                  <span className="font-semibold text-red-700">
                    {isD2
                      ? 'Điểm SKU = min(SKU BQ / 2, 120%) × 10% (max 0.12đ)'
                      : '1 SKU (x1.0) • 2-4 SKU (x1.1) • >4 SKU (x1.2)'}
                  </span>
                </div>
                <div className="h-[420px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={repSkuData}
                      margin={{ top: 16, right: 28, left: 56, bottom: 12 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                      <XAxis
                        dataKey="fullName"
                        tick={{ fontSize: 12, fill: '#0F172A', fontWeight: 600 }}
                        interval={0}
                        angle={-28}
                        textAnchor="end"
                        height={96}
                        tickLine={false}
                        axisLine={{ stroke: '#CBD5E1' }}
                      />
                      <YAxis
                        tick={{ fontSize: 12, fill: '#475569' }}
                        domain={[0, (dataMax: number) => Math.ceil(dataMax * 1.16) || 10]}
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const d = payload[0].payload;
                            return (
                              <div className="bg-white text-slate-800 p-4 rounded-xl shadow-xl border border-slate-200 text-xs min-w-[290px] max-w-xs z-50">
                                <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2.5">
                                  <div>
                                    <div className="font-bold text-sm text-slate-900">
                                      {d.fullName}
                                    </div>
                                    <div className="text-xs text-slate-500">
                                      {d.territory} • {d.region}
                                    </div>
                                  </div>
                                  <span className="px-2 py-0.5 rounded-full text-xs font-black bg-red-700 text-white">
                                    Hạng #{d.currentRank}
                                  </span>
                                </div>

                                {isD2 ? (
                                  <>
                                    <div className="space-y-1.5 mb-3 font-mono">
                                      <div className="text-xs text-slate-500 uppercase font-sans font-bold tracking-wider mb-1">
                                        Chi tiết thành tích SKU:
                                      </div>
                                      <div className="flex items-center justify-between bg-red-50 px-2.5 py-1.5 rounded border border-red-200 text-red-700">
                                        <span>SKU Mở mới:</span>
                                        <span className="font-bold text-red-900">
                                          {d['SKU Mở mới']} SKU
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between bg-amber-50 px-2.5 py-1.5 rounded border border-amber-200 text-amber-800">
                                        <span>SKU Tái phủ:</span>
                                        <span className="font-bold text-amber-900">
                                          {d['SKU Tái phủ']} SKU
                                        </span>
                                      </div>
                                    </div>

                                    <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-1 font-mono text-xs">
                                      <div className="flex justify-between text-blue-700 font-bold">
                                        <span>SKU TB/KH • Điểm SKU (TC3):</span>
                                        <span>
                                          {d.avgSkuPerShop} ({d.scoreTC3.toFixed(4)} đ)
                                        </span>
                                      </div>
                                      <div className="flex justify-between text-slate-600 pt-1 border-t border-slate-200">
                                        <span>KH Mở mới / Tái phủ:</span>
                                        <span>
                                          {d.openNew} MM / {d.reCover} TP
                                        </span>
                                      </div>
                                      <div className="flex justify-between text-slate-900 font-bold pt-1 border-t border-slate-200">
                                        <span>Tổng điểm thi đua:</span>
                                        <span>{d.totalScore.toFixed(4)} đ</span>
                                      </div>
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    <div className="space-y-1.5 mb-3 font-mono">
                                      <div className="text-xs text-slate-500 uppercase font-sans font-bold tracking-wider mb-1">
                                        Chi tiết thành tích SKU:
                                      </div>
                                      <div className="flex items-center justify-between bg-slate-50 px-2.5 py-1.5 rounded border border-slate-200 text-slate-700">
                                        <span>1 SKU (x1.0):</span>
                                        <span className="font-bold text-slate-900">
                                          {d['1 SKU']} điểm bán
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between bg-amber-50 px-2.5 py-1.5 rounded border border-amber-200 text-amber-800">
                                        <span>2-4 SKU (x1.1):</span>
                                        <span className="font-bold text-amber-900">
                                          {d['2-4 SKU']} điểm bán
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between bg-red-50 px-2.5 py-1.5 rounded border border-red-200 text-red-700">
                                        <span>&gt;4 SKU (x1.2):</span>
                                        <span className="font-bold text-red-900">
                                          {d['>4 SKU']} điểm bán
                                        </span>
                                      </div>
                                    </div>

                                    <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-1 font-mono text-xs">
                                      <div className="flex justify-between text-red-700 font-bold">
                                        <span>Hệ số SKU / Điểm TC2:</span>
                                        <span>
                                          {d.heSoSKU} hs ({d.scoreTC2.toFixed(4)} đ)
                                        </span>
                                      </div>
                                      <div className="flex justify-between text-slate-600 pt-1 border-t border-slate-200">
                                        <span>Mở mới / Target:</span>
                                        <span>
                                          {d.openNew}/{d.targetTotal}
                                        </span>
                                      </div>
                                      <div className="flex justify-between text-slate-900 font-bold pt-1 border-t border-slate-200">
                                        <span>Tổng điểm thi đua:</span>
                                        <span>{d.totalScore.toFixed(4)} đ</span>
                                      </div>
                                    </div>
                                  </>
                                )}
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Legend
                        verticalAlign="top"
                        height={38}
                        wrapperStyle={{ fontSize: '12px', fontWeight: 600 }}
                      />
                      {isD2 ? (
                        <>
                          <Bar dataKey="SKU Mở mới" stackId="sku" fill="#DC2626" maxBarSize={44}>
                            <LabelList dataKey="SKU Mở mới" content={renderInsideSegmentLabel(0)} />
                          </Bar>
                          <Bar
                            dataKey="SKU Tái phủ"
                            stackId="sku"
                            fill="#EA580C"
                            radius={[4, 4, 0, 0]}
                            maxBarSize={44}
                          >
                            <LabelList dataKey="SKU Tái phủ" content={renderInsideSegmentLabel(0)} />
                          </Bar>
                        </>
                      ) : (
                        <>
                          <Bar dataKey="1 SKU" stackId="sku" fill="#64748B" maxBarSize={44}>
                            <LabelList dataKey="1 SKU" content={renderInsideSegmentLabel(0)} />
                          </Bar>
                          <Bar dataKey="2-4 SKU" stackId="sku" fill="#EA580C" maxBarSize={44}>
                            <LabelList dataKey="2-4 SKU" content={renderInsideSegmentLabel(0)} />
                          </Bar>
                          <Bar
                            dataKey=">4 SKU"
                            stackId="sku"
                            fill="#DC2626"
                            radius={[4, 4, 0, 0]}
                            maxBarSize={44}
                          >
                            <LabelList dataKey=">4 SKU" content={renderInsideSegmentLabel(0)} />
                          </Bar>
                        </>
                      )}
                      <Line
                        type="monotone"
                        dataKey="totalSkuShops"
                        stroke="none"
                        dot={false}
                        activeDot={false}
                        legendType="none"
                        tooltipType="none"
                        isAnimationActive={false}
                      >
                        <LabelList
                          dataKey="totalSkuShops"
                          content={renderStackTopTotalLabel(0)}
                        />
                      </Line>
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ) : (
              /* Pie chart view with explicit slice data labels */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div className="h-84 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={skuDistributionData}
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={86}
                        paddingAngle={4}
                        dataKey="value"
                        labelLine={{ stroke: '#94A3B8', strokeWidth: 1 }}
                        label={({ payload }: any) =>
                          payload && payload.value > 0
                            ? `${payload.value} ${isD2 ? 'SKU' : 'ĐB'} (${payload.percentage}%)`
                            : ''
                        }
                      >
                        {skuDistributionData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-white text-slate-800 p-3.5 rounded-xl shadow-xl border border-slate-200 text-xs min-w-[260px] z-50">
                                <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2">
                                  <span className="font-bold text-sm" style={{ color: data.color }}>
                                    {data.name}
                                  </span>
                                  <span className="bg-slate-100 px-2 py-0.5 rounded text-xs text-slate-700 font-mono">
                                    {data.points}
                                  </span>
                                </div>
                                <div className="text-slate-600 mb-2 font-mono">
                                  Số lượng:{' '}
                                  <strong className="text-slate-900 text-sm">
                                    {data.value} {isD2 ? 'SKU' : 'điểm'}
                                  </strong>{' '}
                                  ({data.percentage}% tổng SKU)
                                </div>

                                <div className="space-y-1 border-t border-slate-200 pt-2">
                                  <div className="text-xs text-slate-500 font-bold uppercase tracking-wider">
                                    Top nhân sự đạt nhiều nhất:
                                  </div>
                                  {data.topPerformers.map((p: any, idx: number) => (
                                    <div
                                      key={idx}
                                      className="flex items-center justify-between bg-slate-50 px-2 py-1 rounded border border-slate-100 text-slate-700 font-mono text-xs"
                                    >
                                      <span>
                                        #{p.rank} {p.name}
                                      </span>
                                      <strong className="text-red-600">
                                        {p.count} {isD2 ? 'SKU' : 'điểm'}
                                      </strong>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-red-700" />
                    {isD2
                      ? 'Phân Bổ SKU Mở Mới & Tái Phủ Toàn Vùng'
                      : 'Phân Bổ Cơ Cấu Thực Hiện SKU Toàn Vùng'}
                  </h3>
                  {skuDistributionData.map((tier, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl border border-slate-200 bg-white flex items-center justify-between hover:border-red-200 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs"
                          style={{ backgroundColor: tier.color }}
                        />
                        <div>
                          <div className="text-xs font-bold text-slate-800">{tier.name}</div>
                          <div className="text-xs text-slate-500">
                            {isD2 ? tier.points : `Quy đổi điểm thi đua: ${tier.points}`}
                          </div>
                        </div>
                      </div>
                      <div className="text-right tabular-nums">
                        <div className="font-mono font-bold text-slate-900 text-sm">
                          {tier.value} {isD2 ? 'SKU' : 'điểm'}
                        </div>
                        <div className="text-xs text-slate-500 font-semibold">
                          {tier.percentage}% tổng số
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* 4. DIRECT HEAD-TO-HEAD COMPARISON VIEW                   */}
        {/* ======================================================== */}
        {activeTab === 'compare' &&
          (() => {
            const repA = salesReps.find((r) => r.id === inlineRepAId) || sortedReps[0];
            const repB =
              salesReps.find((r) => r.id === inlineRepBId) || sortedReps[1] || sortedReps[0];

            if (!repA || !repB) return null;

            const repACompletion =
              repA.targetTotal > 0 ? Math.round((repA.openNew / repA.targetTotal) * 100) : 0;
            const repBCompletion =
              repB.targetTotal > 0 ? Math.round((repB.openNew / repB.targetTotal) * 100) : 0;

            const repALabel = `${repA.name} (#${repA.currentRank})`;
            const repBLabel = `${repB.name} (#${repB.currentRank})`;

            const scoresData = isD2
              ? [
                  {
                    metric: 'Điểm Doanh số (TC1)',
                    repAValue: Number(repA.scoreTC1.toFixed(4)),
                    repBValue: Number(repB.scoreTC1.toFixed(4)),
                  },
                  {
                    metric: 'Điểm Độ phủ (TC2)',
                    repAValue: Number(repA.scoreTC2.toFixed(4)),
                    repBValue: Number(repB.scoreTC2.toFixed(4)),
                  },
                  {
                    metric: 'Điểm SKU (TC3)',
                    repAValue: Number(repA.scoreTC3.toFixed(4)),
                    repBValue: Number(repB.scoreTC3.toFixed(4)),
                  },
                  {
                    metric: 'Tổng Điểm Thi Đua',
                    repAValue: Number(repA.totalScore.toFixed(4)),
                    repBValue: Number(repB.totalScore.toFixed(4)),
                  },
                ]
              : [
                  {
                    metric: 'TC1 Mở Mới (60%)',
                    repAValue: Number(repA.scoreTC1.toFixed(4)),
                    repBValue: Number(repB.scoreTC1.toFixed(4)),
                  },
                  {
                    metric: 'TC2 Cơ Cấu SKU (30%)',
                    repAValue: Number(repA.scoreTC2.toFixed(4)),
                    repBValue: Number(repB.scoreTC2.toFixed(4)),
                  },
                  {
                    metric: 'TC3 Doanh Số (10%)',
                    repAValue: Number(repA.scoreTC3.toFixed(4)),
                    repBValue: Number(repB.scoreTC3.toFixed(4)),
                  },
                  {
                    metric: 'Tổng Điểm Thi Đua',
                    repAValue: Number(repA.totalScore.toFixed(4)),
                    repBValue: Number(repB.totalScore.toFixed(4)),
                  },
                ];

            const volumeData = [
              {
                metric: 'Chỉ Tiêu Target',
                repAValue: repA.targetTotal,
                repBValue: repB.targetTotal,
              },
              {
                metric: 'Thực Hiện Mở Mới',
                repAValue: repA.openNew,
                repBValue: repB.openNew,
              },
              {
                metric: 'Tái Phủ Điểm Bán',
                repAValue: repA.reCover,
                repBValue: repB.reCover,
              },
            ];

            const skuData = isD2
              ? [
                  {
                    metric: 'SKU Mở mới',
                    repAValue: repA.skuOpenNew ?? 0,
                    repBValue: repB.skuOpenNew ?? 0,
                  },
                  {
                    metric: 'SKU Tái phủ',
                    repAValue: repA.skuReCover ?? 0,
                    repBValue: repB.skuReCover ?? 0,
                  },
                ]
              : [
                  {
                    metric: '1 SKU (x1.0)',
                    repAValue: repA.sku1,
                    repBValue: repB.sku1,
                  },
                  {
                    metric: '2-4 SKU (x1.1)',
                    repAValue: repA.sku2_4,
                    repBValue: repB.sku2_4,
                  },
                  {
                    metric: '>4 SKU (x1.2)',
                    repAValue: repA.skuGt4,
                    repBValue: repB.skuGt4,
                  },
                ];

            const currentChartData =
              compareSubView === 'scores'
                ? scoresData
                : compareSubView === 'volume'
                ? volumeData
                : skuData;

            const isScores = compareSubView === 'scores';

            return (
              <div className="space-y-4">
                {/* Selectors Bar */}
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3">
                    {/* Select A */}
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-red-700 flex items-center gap-1.5 uppercase">
                        <span className="w-2.5 h-2.5 rounded-full bg-red-700 inline-block"></span>
                        Nhân Viên A (Màu Đỏ):
                      </label>
                      <select
                        value={repA.id}
                        onChange={(e) => setInlineRepAId(e.target.value)}
                        className="w-full bg-white border border-red-200 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-700/20 cursor-pointer"
                      >
                        {sortedReps.map((r) => (
                          <option key={`inline-a-${r.id}`} value={r.id}>
                            #{r.currentRank} - {r.name} ({r.territory}) - {r.totalScore.toFixed(4)} đ
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Swap Button */}
                    <div className="flex justify-center pt-2 sm:pt-4">
                      <button
                        type="button"
                        onClick={() => {
                          const temp = repA.id;
                          setInlineRepAId(repB.id);
                          setInlineRepBId(temp);
                        }}
                        className="p-2 rounded-lg bg-white hover:bg-slate-200 text-slate-700 border border-slate-200 transition-all active:scale-95 shadow-2xs cursor-pointer"
                        title="Đổi chỗ A và B"
                      >
                        <ArrowRightLeft className="w-4 h-4 text-slate-600" />
                      </button>
                    </div>

                    {/* Select B */}
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-blue-700 flex items-center gap-1.5 uppercase">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-700 inline-block"></span>
                        Nhân Viên B (Màu Xanh):
                      </label>
                      <select
                        value={repB.id}
                        onChange={(e) => setInlineRepBId(e.target.value)}
                        className="w-full bg-white border border-blue-200 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
                      >
                        {sortedReps.map((r) => (
                          <option key={`inline-b-${r.id}`} value={r.id}>
                            #{r.currentRank} - {r.name} ({r.territory}) - {r.totalScore.toFixed(4)} đ
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Side-by-Side Mini Profile Summary */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="bg-red-50/40 p-3.5 rounded-xl border border-red-200 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-red-700 text-white font-black text-xs flex items-center justify-center shrink-0">
                        #{repA.currentRank}
                      </span>
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{repA.name}</div>
                        <div className="text-xs text-slate-500">
                          {repA.territory} • {repA.region}
                        </div>
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-sm font-black font-mono text-red-700">
                        {repA.totalScore.toFixed(4)} đ
                      </div>
                      <div className="text-xs text-slate-500">
                        {repA.openNew}/{repA.targetTotal} Mở mới ({repACompletion}%)
                      </div>
                    </div>
                  </div>

                  <div className="bg-blue-50/40 p-3.5 rounded-xl border border-blue-200 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-blue-600 text-white font-black text-xs flex items-center justify-center">
                        #{repB.currentRank}
                      </span>
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{repB.name}</div>
                        <div className="text-xs text-slate-500">
                          {repB.territory} • {repB.region}
                        </div>
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-sm font-black font-mono text-blue-700">
                        {repB.totalScore.toFixed(4)} đ
                      </div>
                      <div className="text-xs text-slate-500">
                        {repB.openNew}/{repB.targetTotal} Mở mới ({repBCompletion}%)
                      </div>
                    </div>
                  </div>
                </div>

                {/* Chart Sub-Controls & Full Modal Trigger */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setCompareSubView('scores')}
                      className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                        compareSubView === 'scores'
                          ? 'bg-white text-slate-900 shadow-2xs font-bold'
                          : 'text-slate-600'
                      }`}
                    >
                      Điểm 3 Tiêu Chí &amp; Tổng
                    </button>
                    <button
                      type="button"
                      onClick={() => setCompareSubView('volume')}
                      className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                        compareSubView === 'volume'
                          ? 'bg-white text-slate-900 shadow-2xs font-bold'
                          : 'text-slate-600'
                      }`}
                    >
                      Mở Mới &amp; Target
                    </button>
                    <button
                      type="button"
                      onClick={() => setCompareSubView('sku')}
                      className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                        compareSubView === 'sku'
                          ? 'bg-white text-slate-900 shadow-2xs font-bold'
                          : 'text-slate-600'
                      }`}
                    >
                      Cơ Cấu SKU
                    </button>
                  </div>

                  {onOpenCompareModal && (
                    <button
                      type="button"
                      onClick={() => onOpenCompareModal(repA.id, repB.id)}
                      className="text-xs font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer self-end sm:self-auto"
                    >
                      <span>Mở Bảng So Sánh Chi Tiết Toàn Diện</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Grouped Bar Chart Side-by-Side */}
                <div className="h-84 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={currentChartData}
                      margin={{ top: 20, right: 24, left: 8, bottom: 20 }}
                      barGap={6}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                      <XAxis
                        dataKey="metric"
                        tick={{ fontSize: 12, fill: '#0F172A', fontWeight: 600 }}
                        interval={0}
                      />
                      <YAxis
                        tick={{ fontSize: 12, fill: '#475569' }}
                        domain={[
                          0,
                          (dataMax: number) =>
                            isScores
                              ? Number((dataMax * 1.18).toFixed(2)) || 1
                              : Math.ceil(dataMax * 1.18) || 10,
                        ]}
                      />
                      <Tooltip
                        formatter={(value: any, name: any) => [
                          isScores
                            ? `${Number(value).toFixed(4)} đ`
                            : compareSubView === 'sku' && isD2
                            ? `${value} SKU`
                            : `${value} điểm bán`,
                          String(name),
                        ]}
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #CBD5E1',
                          fontSize: '12px',
                        }}
                      />
                      <Legend
                        verticalAlign="top"
                        height={36}
                        wrapperStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                      />
                      <Bar
                        dataKey="repAValue"
                        name={repALabel}
                        fill="#B91C1C"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={48}
                      >
                        <LabelList
                          dataKey="repAValue"
                          content={renderGroupedBarTopLabel('#991B1B', isScores ? 3 : 0, false)}
                        />
                      </Bar>
                      <Bar
                        dataKey="repBValue"
                        name={repBLabel}
                        fill="#1D4ED8"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={48}
                      >
                        <LabelList
                          dataKey="repBValue"
                          content={renderGroupedBarTopLabel('#1E40AF', isScores ? 3 : 0, false)}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            );
          })()}
      </div>
    </section>
  );
};
