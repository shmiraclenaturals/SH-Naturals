import React from 'react';
import { SiteConfig } from '../data/siteConfig';

export type SocialPlatform = 'tiktok' | 'instagram' | 'facebook';

const DEFAULT_PLATFORM_URLS: Record<SocialPlatform, string> = {
  tiktok: 'https://www.tiktok.com',
  instagram: 'https://www.instagram.com',
  facebook: 'https://www.facebook.com',
};

export function sanitizeRawSocialInput(raw?: string): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) return '';
  return trimmed.slice(0, 300);
}

export function normalizeSocialUrl(raw?: string, platform: SocialPlatform = 'facebook'): string {
  const cleaned = sanitizeRawSocialInput(raw);
  if (!cleaned) return DEFAULT_PLATFORM_URLS[platform];

  // If visitor/admin typed @username or bare handle (no dots/slashes)
  if (cleaned.startsWith('@') || (!cleaned.includes('.') && !cleaned.includes('/'))) {
    const handle = cleaned.replace(/^@+/, '').replace(/\s+/g, '');
    if (!handle) return DEFAULT_PLATFORM_URLS[platform];
    if (platform === 'tiktok') return `https://www.tiktok.com/@${handle}`;
    if (platform === 'instagram') return `https://www.instagram.com/${handle}`;
    return `https://www.facebook.com/${handle}`;
  }

  if (/^https?:\/\//i.test(cleaned)) {
    return cleaned;
  }

  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(cleaned)) {
    return `https://${cleaned}`;
  }

  return DEFAULT_PLATFORM_URLS[platform];
}

export interface SocialProfileItem {
  id: SocialPlatform;
  labelEn: string;
  labelUr: string;
  rawUrl: string;
  href: string;
  isConfigured: boolean;
  badgeClass: string;
  btnClass: string;
}

export function getSocialProfiles(siteConfig?: Partial<SiteConfig>): SocialProfileItem[] {
  const rawTikTok = sanitizeRawSocialInput(siteConfig?.tiktokUrl);
  const rawInstagram = sanitizeRawSocialInput(siteConfig?.instagramUrl);
  const rawFacebook = sanitizeRawSocialInput(siteConfig?.facebookUrl);

  return [
    {
      id: 'tiktok',
      labelEn: 'TikTok',
      labelUr: 'ٹک ٹاک',
      rawUrl: rawTikTok,
      href: normalizeSocialUrl(rawTikTok, 'tiktok'),
      isConfigured: Boolean(rawTikTok),
      badgeClass: 'bg-[#111827] text-white',
      btnClass:
        'bg-[#111827] hover:bg-black text-white border border-slate-700',
    },
    {
      id: 'instagram',
      labelEn: 'Instagram',
      labelUr: 'انسٹاگرام',
      rawUrl: rawInstagram,
      href: normalizeSocialUrl(rawInstagram, 'instagram'),
      isConfigured: Boolean(rawInstagram),
      badgeClass: 'bg-gradient-to-tr from-[#9D174D] via-[#BE185D] to-[#C2410C] text-white',
      btnClass:
        'bg-gradient-to-r from-[#9D174D] via-[#BE185D] to-[#C2410C] hover:brightness-110 text-white border border-pink-700/40',
    },
    {
      id: 'facebook',
      labelEn: 'Facebook',
      labelUr: 'فیس بک',
      rawUrl: rawFacebook,
      href: normalizeSocialUrl(rawFacebook, 'facebook'),
      isConfigured: Boolean(rawFacebook),
      badgeClass: 'bg-[#1558B0] text-white',
      btnClass:
        'bg-[#1558B0] hover:bg-[#104791] text-white border border-[#1558B0]',
    },
  ];
}

export const TikTokIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07Z" />
  </svg>
);

export const InstagramIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

export const FacebookIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95Z" />
  </svg>
);

export const SocialPlatformIcon: React.FC<{ platform: SocialPlatform; className?: string }> = ({
  platform,
  className = 'w-4 h-4',
}) => {
  if (platform === 'tiktok') return <TikTokIcon className={className} />;
  if (platform === 'instagram') return <InstagramIcon className={className} />;
  return <FacebookIcon className={className} />;
};
