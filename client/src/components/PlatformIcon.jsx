import { Facebook, Instagram, Linkedin } from 'lucide-react';

export const PLATFORM_META = {
  twitter: {
    id: 'twitter',
    label: 'X',
    fullName: 'Twitter / X',
    description: 'Post tweets, threads, and media',
    charLimit: 280,
    badge: 'bg-ink text-white',
  },
  linkedin: {
    id: 'linkedin',
    label: 'LinkedIn',
    fullName: 'LinkedIn',
    description: 'Share updates and grow your professional network',
    charLimit: 3000,
    badge: 'bg-[#0A66C2] text-white',
  },
  facebook: {
    id: 'facebook',
    label: 'Facebook',
    fullName: 'Facebook',
    description: 'Manage your pages and profile',
    charLimit: 63206,
    badge: 'bg-[#1877F2] text-white',
  },
  instagram: {
    id: 'instagram',
    label: 'Instagram',
    fullName: 'Instagram',
    description: 'Share photos, reels and stories',
    charLimit: 2200,
    badge: 'bg-gradient-to-br from-[#F9A03F] via-[#E1306C] to-[#833AB4] text-white',
  },
};

export const PLATFORM_ORDER = ['twitter', 'linkedin', 'facebook', 'instagram'];

function XLogo({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24h-6.657l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644Z" />
    </svg>
  );
}

const ICONS = {
  twitter: XLogo,
  linkedin: Linkedin,
  facebook: Facebook,
  instagram: Instagram,
};

const SIZES = {
  xs: { box: 'h-6 w-6 rounded-md', icon: 'h-3 w-3' },
  sm: { box: 'h-7 w-7 rounded-lg', icon: 'h-3.5 w-3.5' },
  md: { box: 'h-9 w-9 rounded-[10px]', icon: 'h-[18px] w-[18px]' },
  lg: { box: 'h-12 w-12 rounded-xl', icon: 'h-6 w-6' },
  xl: { box: 'h-14 w-14 rounded-2xl', icon: 'h-7 w-7' },
};

export function PlatformIcon({ platform, size = 'md', className = '' }) {
  const meta = PLATFORM_META[platform];
  const s = SIZES[size] || SIZES.md;
  const Icon = ICONS[platform];
  if (!meta || !Icon) return null;
  return (
    <span
      title={meta.fullName}
      className={`inline-grid shrink-0 place-items-center shadow-sm ${s.box} ${meta.badge} ${className}`}
    >
      <Icon className={s.icon} strokeWidth={2} aria-hidden="true" />
    </span>
  );
}

export function PlatformStack({ platforms = [], size = 'sm', max = 4, className = '' }) {
  const list = (platforms || []).filter((p) => PLATFORM_META[p]).slice(0, max);
  if (!list.length) return null;
  return (
    <span className={`inline-flex items-center ${className}`}>
      {list.map((platform, index) => (
        <span key={platform} className={index === 0 ? '' : '-ml-1.5'} style={{ zIndex: list.length - index }}>
          <PlatformIcon platform={platform} size={size} className="ring-2 ring-white" />
        </span>
      ))}
    </span>
  );
}
