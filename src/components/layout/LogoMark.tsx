import React from 'react';

interface LogoMarkProps {
  size?: number;
  className?: string;
}

export const LogoMark: React.FC<LogoMarkProps> = ({ size = 32, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 512 512"
    className={className}
    aria-label="VC-Dashboard Maker Logo"
  >
    <defs>
      <linearGradient id="vcBg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#0F172A" />
        <stop offset="100%" stopColor="#1E1B4B" />
      </linearGradient>
      <linearGradient id="vcAc" x1="0%" y1="100%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#06B6D4" />
        <stop offset="50%" stopColor="#6366F1" />
        <stop offset="100%" stopColor="#A855F7" />
      </linearGradient>
    </defs>
    <rect x="24" y="24" width="464" height="464" rx="104" fill="url(#vcBg)" stroke="url(#vcAc)" strokeWidth="14" />
    <rect x="116" y="292" width="48" height="96" rx="12" fill="#0EA5E9" />
    <rect x="184" y="232" width="48" height="156" rx="12" fill="#6366F1" />
    <rect x="252" y="164" width="48" height="224" rx="12" fill="#A855F7" />
    <path
      d="M 104 268 L 196 196 L 268 236 L 396 116"
      fill="none"
      stroke="#22D3EE"
      strokeWidth="18"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="396" cy="116" r="18" fill="#F8FAFC" stroke="#22D3EE" strokeWidth="8" />
    <rect x="316" y="292" width="112" height="96" rx="22" fill="#0F172A" stroke="url(#vcAc)" strokeWidth="6" />
    <text
      x="372"
      y="356"
      fontFamily="Segoe UI, Arial, sans-serif"
      fontWeight="800"
      fontSize="48"
      fill="#F8FAFC"
      textAnchor="middle"
    >
      VC
    </text>
  </svg>
);
