import React from 'react';
import { CampaignType } from '../types';
import { CAMPAIGN_CONFIG, resolveCampaignLifecycle } from '../config/campaigns';
import { Trophy, Sparkles, Award, CalendarRange, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

interface CampaignSwitcherProps {
  activeCampaign: CampaignType;
  onChangeCampaign: (campaign: CampaignType) => void;
  nebiolinaQualifiedCount?: number;
}

const CAMPAIGNS: Array<{
  id: CampaignType;
  desktopLabel: string;
  mobileLabel: string;
  activeBg: string;
  activeText: string;
  inactiveText: string;
  mobileActiveStyle: string;
  bottomActiveText: string;
  bottomActiveBar: string;
  icon: (isActive: boolean, variant?: 'top' | 'bottom') => React.ReactNode;
}> = [
  {
    id: 'general_d2',
    desktopLabel: CAMPAIGN_CONFIG.general_d2.desktopTabLabel,
    mobileLabel: CAMPAIGN_CONFIG.general_d2.mobileTabLabel,
    activeBg: 'bg-red-700',
    activeText: 'text-white font-bold',
    inactiveText: 'text-slate-700 hover:text-slate-950',
    mobileActiveStyle: 'text-red-800 bg-red-50/70 font-extrabold',
    bottomActiveText: 'text-red-700',
    bottomActiveBar: 'bg-red-700',
    icon: (isActive, variant = 'top') => (
      <CalendarRange
        className={`w-4 h-4 shrink-0 transition-colors duration-150 ${
          variant === 'bottom'
            ? isActive
              ? 'text-red-700'
              : 'text-slate-600'
            : isActive
            ? 'text-white'
            : 'text-red-700'
        }`}
      />
    ),
  },
  {
    id: 'nebiolina',
    desktopLabel: CAMPAIGN_CONFIG.nebiolina.desktopTabLabel,
    mobileLabel: CAMPAIGN_CONFIG.nebiolina.mobileTabLabel,
    activeBg: 'bg-amber-800',
    activeText: 'text-white font-bold',
    inactiveText: 'text-slate-700 hover:text-slate-950',
    mobileActiveStyle: 'text-amber-900 bg-amber-50/80 font-extrabold',
    bottomActiveText: 'text-amber-800',
    bottomActiveBar: 'bg-amber-800',
    icon: (isActive, variant = 'top') => (
      <Sparkles
        className={`w-4 h-4 shrink-0 transition-colors duration-150 ${
          variant === 'bottom'
            ? isActive
              ? 'text-amber-800'
              : 'text-slate-600'
            : isActive
            ? 'text-amber-200'
            : 'text-amber-700'
        }`}
      />
    ),
  },
  {
    id: 'general',
    desktopLabel: CAMPAIGN_CONFIG.general.desktopTabLabel,
    mobileLabel: CAMPAIGN_CONFIG.general.mobileTabLabel,
    activeBg: 'bg-slate-900',
    activeText: 'text-white font-bold',
    inactiveText: 'text-slate-700 hover:text-slate-950',
    mobileActiveStyle: 'text-slate-950 bg-slate-100/90 font-extrabold',
    bottomActiveText: 'text-slate-900',
    bottomActiveBar: 'bg-slate-900',
    icon: (isActive, variant = 'top') => (
      <Trophy
        className={`w-4 h-4 shrink-0 transition-colors duration-150 ${
          variant === 'bottom'
            ? isActive
              ? 'text-slate-900'
              : 'text-slate-600'
            : isActive
            ? 'text-amber-300'
            : 'text-slate-600'
        }`}
      />
    ),
  },
];

export const CampaignSwitcher: React.FC<CampaignSwitcherProps> = ({
  activeCampaign,
  onChangeCampaign,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const activeLifecycle = resolveCampaignLifecycle(activeCampaign);

  return (
    <div className="bg-white border-b border-slate-200" id="campaign-switcher">
      {/* Mobile: Flat, zero-nested-card 44-48px navigation bar */}
      <div
        className="grid grid-cols-3 md:hidden w-full max-w-full divide-x divide-slate-200/80"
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
              className={`relative min-h-[44px] h-auto px-1.5 py-2 transition-colors duration-150 cursor-pointer select-none flex items-center justify-center text-center ${
                isActive ? c.mobileActiveStyle : 'text-slate-700 hover:text-slate-950 font-semibold'
              }`}
            >
              <span className="text-xs leading-[1.25] whitespace-normal break-words">
                {c.mobileLabel}
              </span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className={`absolute bottom-0 left-0 right-0 h-[2.5px] ${c.bottomActiveBar}`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Desktop / Tablet: Full-label horizontal segmented control (preserved) */}
      <div className="hidden md:block max-w-7xl mx-auto px-6 lg:px-8 py-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2">
          <div
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200 relative"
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
                  className={`relative shrink-0 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors duration-150 cursor-pointer select-none whitespace-nowrap ${
                    isActive ? c.activeText : c.inactiveText
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="campaign-active-pill"
                      className={`absolute inset-0 ${c.activeBg} rounded-lg`}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0.01 }
                          : { type: 'spring', stiffness: 450, damping: 35 }
                      }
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

          {/* Quick Context Status */}
          <div className="hidden lg:flex items-center justify-end gap-2 text-xs min-h-[32px]">
            <AnimatePresence mode="wait">
              {activeCampaign === 'general_d2' ? (
                <motion.span
                  key="info-general-d2"
                  initial={{ opacity: 0, y: prefersReducedMotion ? 0 : -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: prefersReducedMotion ? 0 : 4 }}
                  transition={{ duration: prefersReducedMotion ? 0.01 : 0.18 }}
                  className="inline-flex items-center gap-1.5 bg-red-50 text-red-800 border border-red-200 px-3 py-1 rounded-lg font-semibold text-xs"
                >
                  <Award className="w-4 h-4 text-red-700 shrink-0" />
                  <span>
                    {CAMPAIGN_CONFIG.general_d2.shortName} ({activeLifecycle.statusLabel})
                  </span>
                </motion.span>
              ) : activeCampaign === 'nebiolina' ? (
                <motion.div
                  key="info-nebiolina"
                  initial={{ opacity: 0, y: prefersReducedMotion ? 0 : -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: prefersReducedMotion ? 0 : 4 }}
                  transition={{ duration: prefersReducedMotion ? 0.01 : 0.18 }}
                  className="text-slate-700 text-xs font-medium flex items-center gap-2"
                >
                  <span className="inline-flex items-center gap-1 text-emerald-800 font-bold bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>{activeLifecycle.statusLongLabel}</span>
                  </span>
                  <span>
                    {CAMPAIGN_CONFIG.nebiolina.shortName} ({CAMPAIGN_CONFIG.nebiolina.officialShortRange})
                  </span>
                </motion.div>
              ) : (
                <motion.div
                  key="info-general"
                  initial={{ opacity: 0, y: prefersReducedMotion ? 0 : -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: prefersReducedMotion ? 0 : 4 }}
                  transition={{ duration: prefersReducedMotion ? 0.01 : 0.18 }}
                  className="text-slate-700 text-xs font-medium flex items-center gap-2"
                >
                  <span className="inline-flex items-center gap-1 text-emerald-800 font-bold bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>{activeLifecycle.statusLongLabel}</span>
                  </span>
                  <span>Vinh danh Top 5 xuất sắc T8–T10</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

// Fixed Bottom Thumb-Zone Switcher for Mobile Smartphones (< 768px)
export const MobileCampaignBottomBar: React.FC<{
  activeCampaign: CampaignType;
  onChangeCampaign: (campaign: CampaignType) => void;
}> = ({ activeCampaign, onChangeCampaign }) => {
  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_12px_rgba(15,23,42,0.06)] pb-[env(safe-area-inset-bottom)]"
      aria-label="Chuyển nhanh bảng theo dõi trên điện thoại"
    >
      <div className="grid grid-cols-3 min-h-[56px] h-auto max-w-md mx-auto px-1 py-1 gap-0.5">
        {CAMPAIGNS.map((c) => {
          const isActive = activeCampaign === c.id;
          return (
            <button
              key={`mob-bot-${c.id}`}
              type="button"
              onClick={() => onChangeCampaign(c.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 min-h-[48px] h-auto px-1.5 py-1 rounded-lg transition-colors cursor-pointer select-none active:scale-95 text-center ${
                isActive ? c.bottomActiveText : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isActive && (
                <span
                  className={`absolute top-0 left-3 right-3 h-0.5 rounded-b-full ${c.bottomActiveBar}`}
                />
              )}
              {c.icon(isActive, 'bottom')}
              <span
                className={`text-xs whitespace-normal break-words leading-tight ${
                  isActive ? 'font-extrabold' : 'font-semibold'
                }`}
              >
                {c.mobileLabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
