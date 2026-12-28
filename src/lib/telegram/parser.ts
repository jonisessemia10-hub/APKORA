import * as cheerio from 'cheerio';
import { type CatalogSection, type PendingDiscovery, PendingDiscoverySchema } from '../schema.js';
import { buildGooglePlaySearchUrl, normalizeAppName, slugify } from '../utils.js';

export class TelegramStructureError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TelegramStructureError';
  }
}

export interface RawTelegramPost {
  messageId: string;
  sourceUrl: string | null;
  publishedAt: string | null;
  rawText: string;
}

const PROMO_PATTERNS = [
  /advertising\s+(manager|bot)/i,
  /@BuyPaidAds/i,
  /paid\s+promotion/i,
  /join\s+our\s+(channel|backup)/i,
  /^pinned\s+message$/i,
];

const ARCH_PATTERNS: Array<{ pattern: RegExp; value: string }> = [
  { pattern: /\barm64-v8a\b/i, value: 'arm64-v8a' },
  { pattern: /\barmeabi-v7a\b/i, value: 'armeabi-v7a' },
  { pattern: /\bx86_64\b/i, value: 'x86_64' },
  { pattern: /\bx86\b/i, value: 'x86' },
  { pattern: /\buniversal\b/i, value: 'universal' },
];

export function parseTelegramHtml(html: string): RawTelegramPost[] {
  if (!html || typeof html !== 'string' || html.trim().length < 50) {
    throw new TelegramStructureError('Empty or invalid HTML response from Telegram preview.');
  }

  const $ = cheerio.load(html);
  const messageNodes = $('.tgme_widget_message');

  if (messageNodes.length === 0) {
    throw new TelegramStructureError(
      'Telegram HTML structure changed or channel unavailable: no .tgme_widget_message elements found.'
    );
  }

  const posts: RawTelegramPost[] = [];

  messageNodes.each((_, el) => {
    const node = $(el);
    const dataPost = node.attr('data-post') || '';
    const messageId = dataPost.includes('/') ? dataPost.split('/').pop() || '' : dataPost;

    if (!messageId) return;

    const textEl = node.find('.tgme_widget_message_text');
    // Preserve line breaks from <br> tags
    textEl.find('br').replaceWith('\n');
    const rawText = textEl.text().replace(/\r\n/g, '\n').trim();

    if (!rawText) return;

    const timeEl = node.find('time[datetime]').first();
    const publishedAt = timeEl.attr('datetime') || null;
    const dateLink = node.find('a.tgme_widget_message_date').attr('href') || null;

    posts.push({
      messageId,
      sourceUrl: dateLink,
      publishedAt,
      rawText,
    });
  });

  return posts;
}

export function extractMentionedVersion(text: string): string | null {
  const match = text.match(/\bv?(\d+\.\d+(?:\.\d+){0,2}(?:[-._]?[a-z0-9]+)?)\b/i);
  if (!match) return null;
  const candidate = match[1];
  // Avoid matching Android version numbers like "Android 7.0"
  const beforeIndex = match.index ?? 0;
  const prefix = text.slice(Math.max(0, beforeIndex - 15), beforeIndex).toLowerCase();
  if (prefix.includes('android')) {
    // Try finding another version earlier in the text (e.g. title line)
    const firstLine = text.split('\n')[0] || '';
    const firstMatch = firstLine.match(/\bv?(\d+\.\d+(?:\.\d+){0,2})\b/i);
    return firstMatch ? firstMatch[1] : null;
  }
  return candidate;
}

export function extractAndroidRequirement(text: string): string | null {
  const match = text.match(
    /(?:requires?\s+android|android(?:\s+os)?(?:\s+req(?:uired)?)?[:\s]+)\s*(\d+(?:\.\d+)?)\s*(?:\+|and\s+up|or\s+higher)?/i
  );
  if (!match) return null;
  const ver = match[1].includes('.') ? match[1] : `${match[1]}.0`;
  return `${ver}+`;
}

export function extractArchitectures(text: string): string[] {
  const found: string[] = [];
  for (const { pattern, value } of ARCH_PATTERNS) {
    if (pattern.test(text) && !found.includes(value)) {
      found.push(value);
    }
  }
  return found;
}

export function extractFileSize(text: string): string | null {
  const match = text.match(/\b(\d+(?:\.\d+)?\s?(?:MB|GB|KB))\b/i);
  return match ? match[1].replace(/\s+/, ' ').toUpperCase() : null;
}

export function inferCategoryAndSection(text: string): {
  category: string;
  section: CatalogSection;
} {
  const lower = text.toLowerCase();
  if (/\b(game|rpg|roguelike|dungeon|strategy|arcade|puzzle|shooter|racing)\b/.test(lower)) {
    return {
      category: /\b(rpg|roguelike|dungeon)\b/.test(lower) ? 'roguelike-rpg' : 'strategy-games',
      section: 'games',
    };
  }
  if (/\b(vpn|password|authenticator|firewall|encrypt|privacy|security)\b/.test(lower)) {
    return { category: 'security-privacy', section: 'apps' };
  }
  if (/\b(video|player|music|audio|gallery|photo|camera|editor|stream)\b/.test(lower)) {
    return { category: 'media-video', section: 'apps' };
  }
  if (/\b(alarm|note|calendar|task|todo|office|pdf|document|productivity)\b/.test(lower)) {
    return { category: 'productivity', section: 'apps' };
  }
  if (/\b(browser|web|download|torrent|network)\b/.test(lower)) {
    return { category: 'browsers-internet', section: 'apps' };
  }
  if (/\b(map|gps|navigation|weather|travel)\b/.test(lower)) {
    return { category: 'navigation-maps', section: 'apps' };
  }
  if (/\b(learn|language|study|dictionary|course|education)\b/.test(lower)) {
    return { category: 'education', section: 'apps' };
  }
  return { category: 'utilities', section: 'apps' };
}

export function parseAnnouncementText(
  rawText: string,
  messageId: string | null = null,
  publishedAt: string | null = null,
  sourceUrl: string | null = null,
  source = 'Getmodpcs'
): PendingDiscovery | null {
  if (!rawText || rawText.trim().length < 4) return null;

  for (const pattern of PROMO_PATTERNS) {
    if (pattern.test(rawText)) return null;
  }

  const lines = rawText
    .split('\n')
    .map((l) => l.replace(/[\u{1F300}-\u{1FAFF}]/gu, '').trim())
    .filter(Boolean);

  if (lines.length === 0) return null;

  const firstLine = lines[0]
    .replace(/^#+\s*/, '')
    .replace(/\s*[•|·]\s*.*$/, '')
    .trim();

  const normalizedName = normalizeAppName(firstLine);
  if (!normalizedName || normalizedName.length < 2) return null;

  const slug = slugify(normalizedName);
  if (!slug || slug.length < 2) return null;

  const mentionedVersion = extractMentionedVersion(rawText);
  const androidRequirement = extractAndroidRequirement(rawText);
  const architecture = extractArchitectures(rawText);
  const fileSize = extractFileSize(rawText);
  const { category, section } = inferCategoryAndSection(rawText);

  const discovery = PendingDiscoverySchema.parse({
    id: messageId ? `${source.toLowerCase()}-${messageId}` : `${source.toLowerCase()}-${slug}`,
    name: normalizedName,
    normalizedName,
    slug,
    mentionedVersion,
    androidRequirement,
    architecture,
    fileSize,
    inferredCategory: category,
    inferredSection: section,
    source,
    sourceMessageId: messageId,
    sourceUrl,
    publishedAt,
    rawExcerpt: rawText.slice(0, 400),
    googlePlaySearchUrl: buildGooglePlaySearchUrl(normalizedName),
    verificationStatus: 'pending',
    publicationStatus: 'pending',
    discoveredAt: new Date().toISOString(),
    notes: 'Untrusted Telegram discovery awaiting official source verification.',
  });

  return discovery;
}
