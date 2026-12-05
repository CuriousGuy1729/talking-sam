import React from 'react';

type IconProps = { className?: string };

export const BombIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <circle cx="14" cy="18" r="10" fill="url(#bombGrad)" />
    <ellipse cx="10.5" cy="14" rx="3" ry="2" transform="rotate(-30 10.5 14)" fill="#ffffff" fillOpacity="0.28" />
    <rect x="12" y="6.5" width="4" height="3" rx="1" fill="#D4AF37" />
    <path d="M14 6.5C14 4 17 3 20 4.5" stroke="#E5C07B" strokeWidth="2" strokeLinecap="round" />
    <path d="M23 4L25 2M24 7L27 7M22 9L24 11" stroke="#FF9F1C" strokeWidth="2" strokeLinecap="round" />
    <circle cx="21.5" cy="5.5" r="2.2" fill="#FFE066" />
    <defs>
      <radialGradient id="bombGrad" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(11 14) rotate(45) scale(14)">
        <stop stopColor="#4A5568" />
        <stop offset="1" stopColor="#111827" />
      </radialGradient>
    </defs>
  </svg>
);

export const SlingshotIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M16 28V17M16 17L9 7M16 17L23 7" stroke="#B45309" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9 8L16 14L23 8" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="16" cy="14" r="3" fill="#EF4444" />
  </svg>
);

export const HammerIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M16 14L8 27" stroke="#D97706" strokeWidth="3.5" strokeLinecap="round" />
    <rect x="11" y="4" width="16" height="10" rx="3" transform="rotate(28 11 4)" fill="#EF4444" />
    <rect x="11" y="4" width="3.5" height="10" rx="1.2" transform="rotate(28 11 4)" fill="#FACC15" />
    <rect x="22.5" y="10.1" width="3.5" height="10" rx="1.2" transform="rotate(28 22.5 10.1)" fill="#FACC15" />
  </svg>
);

export const PaintIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M16 4C11 10 7 15.5 7 20A9 9 0 0 0 25 20C25 15.5 21 10 16 4Z" fill="url(#paintGrad)" />
    <circle cx="12.5" cy="19" r="2.2" fill="#FFFFFF" fillOpacity="0.4" />
    <defs>
      <linearGradient id="paintGrad" x1="8" y1="6" x2="24" y2="28" gradientUnits="userSpaceOnUse">
        <stop stopColor="#EC4899" />
        <stop offset="0.5" stopColor="#8B5CF6" />
        <stop offset="1" stopColor="#06B6D4" />
      </linearGradient>
    </defs>
  </svg>
);

export const PunchIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M5 17H11M6 13L10 15M6 21L10 19" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
    <rect x="11" y="9" width="16" height="14" rx="6" fill="#EF4444" />
    <path d="M15 13H22" stroke="#FCA5A5" strokeWidth="2" strokeLinecap="round" />
    <rect x="9" y="12" width="4" height="8" rx="1.5" fill="#F8FAFC" />
  </svg>
);

export const FreezeIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M16 4V28M5.6 10L26.4 22M26.4 10L5.6 22" stroke="#67E8F9" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M13 7L16 10L19 7M13 25L16 22L19 25" stroke="#CFFAFE" strokeWidth="2" strokeLinecap="round" />
    <circle cx="16" cy="16" r="3" fill="#22D3EE" />
  </svg>
);

export const ZapIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M18 3L7 18H15L13 29L25 14H17L18 3Z" fill="url(#zapGrad)" stroke="#FEF08A" strokeWidth="1" strokeLinejoin="round" />
    <defs>
      <linearGradient id="zapGrad" x1="10" y1="3" x2="22" y2="29" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FDE047" />
        <stop offset="1" stopColor="#F59E0B" />
      </linearGradient>
    </defs>
  </svg>
);

export const TouchIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M15 6V16M15 6C15 4.8 17 4.8 17 6V15M17 11C17 9.8 19.5 9.8 19.5 11V16M19.5 12.5C19.5 11.3 22 11.3 22 12.5V19C22 23.5 19 27 15 27C11.5 27 9 24.5 9 20.5V15.5C9 14.3 11 14.3 11 15.5V17" fill="#FDBA74" stroke="#FB923C" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const TickleIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M7 25C10 15 16 8 25 6C24 14 19 21 10 24" fill="#F472B6" fillOpacity="0.85" stroke="#FBCFE8" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M6 26L19 13" stroke="#FDF2F8" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const FaceIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <circle cx="16" cy="16" r="11" fill="#FBBF24" />
    <circle cx="12" cy="13" r="1.7" fill="#1E293B" />
    <circle cx="20" cy="13" r="1.7" fill="#1E293B" />
    <path d="M11 19C12.5 22 19.5 22 21 19" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const MirrorIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <ellipse cx="16" cy="14" rx="8" ry="10" fill="#67E8F9" fillOpacity="0.35" stroke="#22D3EE" strokeWidth="2.2" />
    <path d="M12 10L17 15M13 15L16 18" stroke="#ECFEFF" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M16 24V29M12 29H20" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const GravityIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <circle cx="16" cy="16" r="6" fill="url(#planetGrad)" />
    <ellipse cx="16" cy="16" rx="12" ry="4" transform="rotate(-22 16 16)" stroke="#C084FC" strokeWidth="2" />
    <defs>
      <linearGradient id="planetGrad" x1="10" y1="10" x2="22" y2="22" gradientUnits="userSpaceOnUse">
        <stop stopColor="#A855F7" />
        <stop offset="1" stopColor="#6366F1" />
      </linearGradient>
    </defs>
  </svg>
);

export const BubbleIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <circle cx="12" cy="18" r="7.5" fill="#38BDF8" fillOpacity="0.28" stroke="#7DD3FC" strokeWidth="1.8" />
    <circle cx="9.5" cy="15.5" r="1.8" fill="#FFFFFF" fillOpacity="0.7" />
    <circle cx="22" cy="11" r="5" fill="#F472B6" fillOpacity="0.28" stroke="#F9A8D4" strokeWidth="1.6" />
    <circle cx="20.5" cy="9.5" r="1.2" fill="#FFFFFF" fillOpacity="0.7" />
  </svg>
);

export const WindIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M5 12H20C22.5 12 24 10 23 8C22 6 19.5 6.5 19 8.5M4 17H24C26.5 17 28 19 27 21C26 23 23.5 22.5 23 20.5M6 22H16" stroke="#7DD3FC" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

export const WaterIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M16 4C11 11 7 15.8 7 20.2A9 9 0 0 0 25 20.2C25 15.8 21 11 16 4Z" fill="url(#waterGrad)" />
    <path d="M12 20C12 22.2 13.8 24 16 24" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round" />
    <defs>
      <linearGradient id="waterGrad" x1="16" y1="4" x2="16" y2="29" gradientUnits="userSpaceOnUse">
        <stop stopColor="#38BDF8" />
        <stop offset="1" stopColor="#0284C7" />
      </linearGradient>
    </defs>
  </svg>
);

export const FanIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <circle cx="16" cy="14" r="10" stroke="#5EEAD4" strokeWidth="2" />
    <path d="M16 14C16 9 19 7 20 9C21 11 18 14 16 14ZM16 14C21 14 23 17 21 18C19 19 16 16 16 14ZM16 14C16 19 13 21 12 19C11 17 14 14 16 14ZM16 14C11 14 9 11 11 10C13 9 16 12 16 14Z" fill="#2DD4BF" />
    <path d="M16 24V29M11 29H21" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const MusicIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M12 23V8L25 5V20" stroke="#F472B6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="9.5" cy="23.5" r="3.5" fill="#EC4899" />
    <circle cx="22.5" cy="20.5" r="3.5" fill="#A855F7" />
  </svg>
);

export const CameraIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <rect x="4" y="9" width="24" height="17" rx="4" fill="#34D399" />
    <path d="M11 9L13 6H19L21 9" fill="#10B981" />
    <circle cx="16" cy="17.5" r="4.8" fill="#064E3B" stroke="#ECFDF5" strokeWidth="1.8" />
    <circle cx="23.5" cy="13" r="1.3" fill="#FEF08A" />
  </svg>
);

export const DressIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M5 22L8 10L13 15L16 8L19 15L24 10L27 22H5Z" fill="url(#crownGrad)" stroke="#FEF08A" strokeWidth="1.2" strokeLinejoin="round" />
    <defs>
      <linearGradient id="crownGrad" x1="5" y1="8" x2="27" y2="22" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FACC15" />
        <stop offset="1" stopColor="#EA580C" />
      </linearGradient>
    </defs>
  </svg>
);

export const FoodIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M16 5L27 24C21 27 11 27 5 24L16 5Z" fill="#FACC15" />
    <path d="M5 24C11 27 21 27 27 24" stroke="#D97706" strokeWidth="3.5" strokeLinecap="round" />
    <circle cx="16" cy="14" r="2" fill="#EF4444" />
    <circle cx="13" cy="20" r="1.8" fill="#EF4444" />
    <circle cx="19" cy="19" r="1.8" fill="#EF4444" />
  </svg>
);

export const BoopIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <ellipse cx="16" cy="18" rx="9" ry="7" fill="#FB7185" />
    <ellipse cx="13" cy="15.5" rx="2.2" ry="1.2" fill="#FFE4E6" fillOpacity="0.6" />
    <circle cx="12.5" cy="18.5" r="1.5" fill="#881337" />
    <circle cx="19.5" cy="18.5" r="1.5" fill="#881337" />
    <path d="M16 5V9M11 7L13 10M21 7L19 10" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const DonutIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <circle cx="16" cy="16" r="11" fill="#F59E0B" />
    <path d="M6.5 14C7.5 8.5 12 5 16 5C21.5 5 26 9.5 26 15C24 17 22 14.5 20 16C18 17.5 16 14 14 16C12 18 9 15 6.5 14Z" fill="#EC4899" />
    <circle cx="16" cy="16" r="3.6" fill="#0F172A" />
    <path d="M12 9L14 10M19 8.5L21 10M22 13L20.5 14.5" stroke="#FEF08A" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const ChiliIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M22 8C24 15 20 25 9 26C7 26 6 24 8 22C13 20 15 15 16 9C16.5 6.5 21 6.5 22 8Z" fill="#EF4444" />
    <path d="M18 7C19 4.5 21.5 4 23 5" stroke="#22C55E" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M18.5 12C18.5 16 16 19.5 13 21.5" stroke="#FCA5A5" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const GelatoIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M11 16L16 28L21 16H11Z" fill="#F59E0B" />
    <circle cx="13" cy="13" r="4.5" fill="#F472B6" />
    <circle cx="19" cy="13" r="4.5" fill="#67E8F9" />
    <circle cx="16" cy="9.5" r="4.5" fill="#FEF08A" />
  </svg>
);

export const AppleIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M16 9C12 7 7 10 7 16C7 22.5 11.5 27 14.5 27C15.5 27 16 26.5 16 26.5C16 26.5 16.5 27 17.5 27C20.5 27 25 22.5 25 16C25 10 20 7 16 9Z" fill="#EF4444" />
    <path d="M16 9V5.5" stroke="#92400E" strokeWidth="2" strokeLinecap="round" />
    <path d="M16 6.5C18.5 4.5 21 5 22 7C19.5 8 17.5 7.5 16 6.5Z" fill="#22C55E" />
    <ellipse cx="11.5" cy="14" rx="1.6" ry="2.8" transform="rotate(-18 11.5 14)" fill="#FFFFFF" fillOpacity="0.35" />
  </svg>
);

export const WizardIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M16 4L23 22H9L16 4Z" fill="#6366F1" />
    <ellipse cx="16" cy="23" rx="11" ry="3.2" fill="#4338CA" />
    <path d="M16 10L17 12.2L19.4 12.5L17.6 14.1L18.1 16.5L16 15.3L13.9 16.5L14.4 14.1L12.6 12.5L15 12.2L16 10Z" fill="#FDE047" />
  </svg>
);

export const PropellerCapIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M7 20C7 14.5 11 11 16 11C21 11 25 14.5 25 20H7Z" fill="#3B82F6" />
    <path d="M16 11C18.5 11 20.5 14.5 20.5 20H11.5C11.5 14.5 13.5 11 16 11Z" fill="#EF4444" />
    <path d="M7 20H27C28.5 20 28.5 22.5 26 22.5H7V20Z" fill="#FACC15" />
    <path d="M16 11V8M10 8H22" stroke="#FDE047" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

export const ShadesIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <rect x="4" y="11" width="10.5" height="8" rx="3" fill="#0F172A" stroke="#94A3B8" strokeWidth="1.8" />
    <rect x="17.5" y="11" width="10.5" height="8" rx="3" fill="#0F172A" stroke="#94A3B8" strokeWidth="1.8" />
    <path d="M14.5 14H17.5" stroke="#94A3B8" strokeWidth="2" />
    <path d="M6.5 13.5L9.5 16.5M20 13.5L23 16.5" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const SpecsIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <circle cx="10" cy="16" r="5.5" fill="#E0F2FE" fillOpacity="0.25" stroke="#F59E0B" strokeWidth="2.2" />
    <circle cx="22" cy="16" r="5.5" fill="#E0F2FE" fillOpacity="0.25" stroke="#F59E0B" strokeWidth="2.2" />
    <path d="M15.5 16H16.5" stroke="#F59E0B" strokeWidth="2.2" />
  </svg>
);

export const BowtieIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M5 10L16 16L5 22V10Z" fill="#EC4899" />
    <path d="M27 10L16 16L27 22V10Z" fill="#EC4899" />
    <circle cx="16" cy="16" r="3" fill="#F472B6" stroke="#FDF2F8" strokeWidth="1.2" />
  </svg>
);

export const CapeIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M11 7H21L26 25C20 27 12 27 6 25L11 7Z" fill="#DC2626" />
    <path d="M11 7C13 9 19 9 21 7" stroke="#FACC15" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

export const DiscoIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M16 3V7" stroke="#CBD5E1" strokeWidth="2" />
    <circle cx="16" cy="17" r="9.5" fill="url(#discoGrad)" stroke="#E2E8F0" strokeWidth="1.4" />
    <path d="M7 17H25M16 7.5V26.5M9.5 11.5H22.5M9.5 22.5H22.5" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
    <defs>
      <radialGradient id="discoGrad" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(13 13) rotate(45) scale(14)">
        <stop stopColor="#F0ABFC" />
        <stop offset="1" stopColor="#6366F1" />
      </radialGradient>
    </defs>
  </svg>
);

export const HipHopIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <rect x="4" y="10" width="24" height="14" rx="3.5" fill="#334155" stroke="#94A3B8" strokeWidth="1.5" />
    <circle cx="10.5" cy="17" r="4" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.8" />
    <circle cx="21.5" cy="17" r="4" fill="#0F172A" stroke="#F472B6" strokeWidth="1.8" />
    <path d="M12 10V7H20V10" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const BalletIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <path d="M16 5L18.5 12L26 12L20 16.5L22 24L16 19.5L10 24L12 16.5L6 12L13.5 12L16 5Z" fill="#F9A8D4" stroke="#FDF2F8" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);

export const BreakdanceIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" className={className} fill="none">
    <circle cx="16" cy="16" r="11" fill="#F97316" fillOpacity="0.22" stroke="#FB923C" strokeWidth="2" />
    <path d="M17 7L11 17H16L14 25L21 15H16L17 7Z" fill="#FDE047" />
  </svg>
);

