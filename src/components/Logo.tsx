import React, { useState } from 'react';

interface LogoProps {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showSubtitle?: boolean;
  variant?: 'full' | 'imageOnly';
}

// Local HMB Miền Nam logo asset (fast, reliable) with Google Drive fallback
const LOCAL_LOGO_URL = '/assets/aistudio/hmb_mien_nam_3d90667d.png';
const GOOGLE_DRIVE_LOGO_URL = 'https://lh3.googleusercontent.com/d/1GVOByFRZ2PITt41qQ6SONqVZGIDyZL5I';
const GOOGLE_DRIVE_LOGO_FALLBACK = 'https://drive.google.com/thumbnail?id=1GVOByFRZ2PITt41qQ6SONqVZGIDyZL5I&sz=w1000';

export const Logo: React.FC<LogoProps> = ({
  className = '',
  size = 'md',
  showSubtitle = true,
  variant = 'full',
}) => {
  const [imageError, setImageError] = useState(false);
  const [imageSrc, setImageSrc] = useState(LOCAL_LOGO_URL);

  const iconSizes = {
    xs: 'h-6 min-w-[24px]',
    sm: 'h-8 min-w-[32px]',
    md: 'h-10 min-w-[40px]',
    lg: 'h-14 min-w-[56px]',
    xl: 'h-20 min-w-[80px]',
  };

  const imageDimensions = {
    xs: 'h-6 max-h-6 max-w-[96px]',
    sm: 'h-8 max-h-8 max-w-[120px]',
    md: 'h-10 max-h-10 max-w-[150px]',
    lg: 'h-14 max-h-14 max-w-[200px]',
    xl: 'h-20 max-h-20 max-w-[260px]',
  };

  const textSizes = {
    xs: 'text-base',
    sm: 'text-xl',
    md: 'text-2xl',
    lg: 'text-4xl',
    xl: 'text-5xl',
  };

  const subTextSizes = {
    xs: 'text-[8px] tracking-[0.2em]',
    sm: 'text-[9px] tracking-[0.25em]',
    md: 'text-[11px] tracking-[0.3em]',
    lg: 'text-[15px] tracking-[0.35em]',
    xl: 'text-[18px] tracking-[0.4em]',
  };

  const handleImageError = () => {
    if (imageSrc === LOCAL_LOGO_URL) {
      setImageSrc(GOOGLE_DRIVE_LOGO_URL);
    } else if (imageSrc === GOOGLE_DRIVE_LOGO_URL) {
      setImageSrc(GOOGLE_DRIVE_LOGO_FALLBACK);
    } else {
      setImageError(true);
    }
  };

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`} id="hmb-brand-logo">
      {/* Authentic HMB Logo Image from Google Drive */}
      <div className={`relative flex items-center justify-center shrink-0 ${iconSizes[size]}`}>
        {!imageError ? (
          <img
            src={imageSrc}
            alt="Logo HMB Miền Nam"
            referrerPolicy="no-referrer"
            onError={handleImageError}
            className={`${imageDimensions[size]} w-auto object-contain rounded-md drop-shadow-xs transition-transform duration-200 hover:scale-105`}
            loading="eager"
          />
        ) : (
          /* SVG Geometric Fallback Emblem in Red #B8141B if image cannot load */
          <svg
            viewBox="0 0 100 100"
            className="w-full h-full drop-shadow-sm"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M 50 8 L 92 50 L 50 92 L 8 50 Z"
              fill="#B8141B"
            />
            <circle cx="50" cy="30" r="13" fill="#B8141B" />
            <path
              d="M 28 50 C 35 68 65 68 72 50 C 60 40 40 40 28 50 Z"
              fill="#FFFFFF"
            />
          </svg>
        )}
      </div>

      {/* Typography if variant is full and image is not already full width */}
      {variant === 'full' && (
        <div className="flex flex-col justify-center">
          <span
            className={`font-black uppercase text-[#B8141B] leading-none tracking-tight font-sans ${textSizes[size]}`}
            style={{ letterSpacing: '-0.02em' }}
          >
            HMB
          </span>
          {showSubtitle && (
            <span
              className={`font-bold uppercase text-slate-800 leading-tight font-sans ${subTextSizes[size]}`}
            >
              MIỀN NAM
            </span>
          )}
        </div>
      )}
    </div>
  );
};
