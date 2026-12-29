export const SITE_CONFIG = {
  name: import.meta.env?.PUBLIC_SITE_NAME || 'APKORA',
  url: (import.meta.env?.PUBLIC_SITE_URL || 'https://apkora-1edec.web.app').replace(/\/+$/, ''),
  description:
    'Discover verified Android applications, official downloads, open-source alternatives, and authorized modifications with transparent version tracking.',
  gaMeasurementId: import.meta.env?.PUBLIC_GA_MEASUREMENT_ID || '',
  gscVerification: import.meta.env?.PUBLIC_GSC_VERIFICATION || '',
  telegramSourceUrl: 'https://t.me/s/Getmodpcs',
};

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

export function normalizeAppName(name: string): string {
  return name
    .replace(/\s*[-–—|:]\s*(mod|premium|pro|unlocked|vip|plus|full|apk|patched).*$/i, '')
    .replace(/\s+v?\d+(?:\.\d+)+.*$/i, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function buildGooglePlaySearchUrl(appName: string): string {
  return `https://play.google.com/store/search?q=${encodeURIComponent(appName)}&c=apps`;
}

export function getDistributionLabel(type: 'official' | 'authorized-mod' | 'open-source'): string {
  switch (type) {
    case 'official':
      return 'Official Release';
    case 'open-source':
      return 'Open Source';
    case 'authorized-mod':
      return 'Authorized Fork';
  }
}
