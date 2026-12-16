import React from 'react';
import { CampaignType } from '../types';
import { Trophy, Sparkles, Award, CalendarRange } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CampaignSwitcherProps {
  activeCampaign: CampaignType;
  onChangeCampaign: (campaign: CampaignType) => void;
  nebiolinaQualifiedCount?: number;
}

const CAMPAIGNS: Array<{
  id: CampaignType;
  desktopLabel: string;
  mobileLabel: string;
  mobileSub: string;
  activeBg: string;
  activeText: string;
  activeSubText: string;
  inactiveText: string;
  bottomActiveText: string;
  bottomActiveBar: string;
  icon: (isActive: boolean, variant?: 'top' | 'bottom') => React.ReactNode;
}> = [
  {
    id: 'general_d2',
    desktopLabel: 'Mở Mới Đợt 2 (1/11–31/12)',
    mobileLabel: 'Mở Mới Đ2',
    mobileSub: '01/11 – 31/12',
    activeBg: 'bg-red-600',
    activeText: 'text-white font-black',
    activeSubText: 'text-red-100',
    inactiveText: 'text-red-800 hover:text-red-950',
    bottomActiveText: 'text-red-600',
    bottomActiveBar: 'bg-red-600',
    icon: (isActive, variant = 'top') => (
      <CalendarRange
        className={`w-4 h-4 shrink-0 transition-colors duration-200 ${
          variant === 'bottom'
            ? isActive
              ? 'text-red-600'
              : 'text-slate-500'
            : isActive
            ? 'text-red-100'
            : 'text-red-600'
        }`}
      />
    ),
  },
  {
    id: 'nebiolina',
    desktopLabel: 'Thi Đua Mở Mới Nebiolina',
    mobileLabel: 'Nebiolina',
    mobileSub: 'T10 – T11',
    activeBg: 'bg-amber-600',
    activeText: 'text-white font-black',
    activeSubText: 'text-amber-100',
    inactiveText: 'text-amber-900 hover:text-amber-950',
    bottomActiveText: 'text-amber-700',
    bottomActiveBar: 'bg-amber-600',
    icon: (isActive, variant = 'top') => (
      <Sparkles
        className={`w-4 h-4 shrink-0 transition-colors duration-200 ${
          variant === 'bottom'
            ? isActive
              ? 'text-amber-600'
              : 'text-slate-500'
            : isActive
            ? 'text-amber-100'
            : 'text-amber-600'
        }`}
      />
    ),
  },
  {
    id: 'general',
    desktopLabel: 'Thi Đua Mở Mới T8-T10',
    mobileLabel: 'Mở Mới Đ1',
    mobileSub: 'T8 – T10',
    activeBg: 'bg-white border border-slate-200/80',
    activeText: 'text-slate-900 font-black',
    activeSubText: 'text-slate-500',
    inactiveText: 'text-slate-600 hover:text-slate-900',
    bottomActiveText: 'text-slate-900',
    bottomActiveBar: 'bg-slate-900',
    icon: (isActive, variant = 'top') => (
      <Trophy
        className={`w-4 h-4 shrink-0 transition-colors duration-200 ${
          variant === 'bottom'
            ? isActive
              ? 'text-amber-500'
              : 'text-slate-500'
            : isActive
            ? 'text-amber-500'
            : 'text-slate-400'
        }`}
      />
    ),
  },
];

export const CampaignSwitcher: React.FC<CampaignSwitcherProps> = ({
  activeCampaign,
  onChangeCampaign,
}) => {
  return (
    <div className="bg-white border-b border-slate-200/90 shadow-2xs">
      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 py-1.5 sm:py-2.5">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2">
          {/* Mobile: 3-column compact grid with zero horizontal overflow */}
          <div
            className="grid grid-cols-3 md:hidden gap-1 p-0.5 bg-slate-100/90 rounded-lg border border-slate-200/80 shadow-inner"
            role="tablist"
            aria-label="Chọn chương trình theo dõi"
          >
            {CAMPAIGNS.map((c) => {
              const isActive = activeCampaign === c.id;
              return (
                <button
                  key={`mob-top-${c.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onChangeCampaign(c.id)}
                  className={`relative min-h-[38px] px-1 py-1 rounded-md transition-colors duration-150 cursor-pointer select-none flex flex-col items-center justify-center text-center ${
                    isActive ? c.activeText : c.inactiveText
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="campaign-mobile-top-pill"
                      className={`absolute inset-0 ${c.activeBg} rounded-md shadow-xs`}
                      transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center justify-center gap-1 leading-tight">
                    <span className="scale-90">{c.icon(isActive, 'top')}</span>
                    <span className="text-[11px] font-bold whitespace-nowrap">
                      {c.mobileLabel}
                    </span>
                  </span>
                  <span
                    className={`relative z-10 text-[9px] font-semibold mt-0.5 whitespace-nowrap ${
                      isActive ? c.activeSubText : 'text-slate-500'
                    }`}
                  >
                    {c.mobileSub}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Desktop / Tablet: Full-label horizontal segmented pill bar */}
          <div
            className="hidden md:flex items-center gap-1 p-1 bg-slate-100/90 rounded-xl border border-slate-200/80 shadow-inner relative"
            role="tablist"
            aria-label="Chọn chương trình theo dõi"
          >
            {CAMPAIGNS.map((c) => {
              const isActive = activeCampaign === c.id;
              return (
                <button
                  key={`desk-${c.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onChangeCampaign(c.id)}
                  className={`relative shrink-0 flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors duration-200 cursor-pointer select-none whitespace-nowrap ${
                    isActive ? c.activeText : c.inactiveText
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="campaign-active-pill"
                      className={`absolute inset-0 ${c.activeBg} rounded-lg shadow-xs`}
                      transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2">
                    {c.icon(isActive, 'top')}
                    <span>{c.desktopLabel}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Quick Info with Smooth Crossfade */}
          <div className="hidden lg:flex items-center justify-end gap-2 text-xs min-h-[30px]">
            <AnimatePresence mode="wait">
              {activeCampaign === 'general_d2' ? (
                <motion.span
                  key="info-general-d2"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.2 }}
                  className="inline-flex items-center gap-1.5 bg-red-50 text-red-900 border border-red-200 px-2.5 py-1 rounded-lg font-semibold text-[11px]"
                >
                  <Award className="w-3.5 h-3.5 text-red-600" />
                  <span>Top Mở Mới Miền Nam – Đợt 2 (Đang diễn ra)</span>
                </motion.span>
              ) : activeCampaign === 'nebiolina' ? (
                <motion.div
                  key="info-nebiolina"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.2 }}
                  className="text-slate-600 text-[11px] font-medium flex items-center gap-1.5"
                >
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                    Đã hoàn thành
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Thi Đua Mở Mới Nhóm Hàng Nebiolina (01/10 – 30/11/2026)</span>
                </motion.div>
              ) : (
                <motion.div
                  key="info-general"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.2 }}
                  className="text-slate-600 text-[11px] font-medium flex items-center gap-1.5"
                >
                  <span className="text-emerald-700 font-bold">Đã hoàn thành</span>
                  <span aria-hidden="true">·</span>
                  <span>Vinh danh Top 5 xuất sắc nhất T8–T10 (TC1 60% · TC2 30% · TC3 10%)</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

// Fixed Bottom Thumb-Zone Sheet Switcher for Mobile Smartphones (< 768px)
export const MobileCampaignBottomBar: React.FC<{
  activeCampaign: CampaignType;
  onChangeCampaign: (campaign: CampaignType) => void;
}> = ({ activeCampaign, onChangeCampaign }) => {
  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_16px_rgba(15,23,42,0.08)]"
      aria-label="Chuyển nhanh bảng theo dõi trên điện thoại"
    >
      <div className="grid grid-cols-3 h-11 max-w-md mx-auto px-1">
        {CAMPAIGNS.map((c) => {
          const isActive = activeCampaign === c.id;
          return (
            <button
              key={`mob-bot-${c.id}`}
              type="button"
              onClick={() => onChangeCampaign(c.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center min-h-[40px] px-1 rounded-lg transition-colors cursor-pointer select-none active:scale-95 ${
                isActive ? c.bottomActiveText : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {isActive && (
                <span
                  className={`absolute top-0 left-4 right-4 h-0.5 rounded-b-full ${c.bottomActiveBar}`}
                />
              )}
              <div className="flex items-center gap-1">
                <span className="scale-90">{c.icon(isActive, 'bottom')}</span>
                <span
                  className={`text-[10.5px] whitespace-nowrap leading-none ${
                    isActive ? 'font-extrabold' : 'font-semibold'
                  }`}
                >
                  {c.mobileLabel}
                </span>
              </div>
              <span
                className={`text-[8.5px] mt-0.5 whitespace-nowrap leading-none ${
                  isActive ? 'font-bold opacity-90' : 'text-slate-400 font-medium'
                }`}
              >
                {c.mobileSub}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
