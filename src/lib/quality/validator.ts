import fs from 'node:fs';
import path from 'node:path';
import type { AppRecord, Category } from '../schema.js';

export interface QualityCheckResult {
  passed: boolean;
  slug: string;
  errors: string[];
  warnings: string[];
}

const DISALLOWED_MOD_DOMAINS = [
  't.me',
  'telegram.me',
  'mediafire.com',
  'mega.nz',
  'zippyshare.com',
  'moddroid',
  'happymod',
  'getmodpc',
];

const PACKAGE_ID_REGEX = /^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$/i;

export function validateAppQuality(
  app: AppRecord,
  categories: Category[],
  allRecords: AppRecord[],
  rootDir = process.cwd()
): QualityCheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 1. Application identity
  if (!PACKAGE_ID_REGEX.test(app.packageName)) {
    errors.push(`Invalid Android package ID format: ${app.packageName}`);
  }

  // 2. Source & download authorization
  const downloadLower = app.downloadUrl.toLowerCase();
  if (DISALLOWED_MOD_DOMAINS.some((d) => downloadLower.includes(d))) {
    errors.push(`Unauthorized or untrusted download domain in downloadUrl: ${app.downloadUrl}`);
  }
  if (!app.downloadUrl.startsWith('https://')) {
    errors.push(`Download URL must use HTTPS: ${app.downloadUrl}`);
  }

  // 3. Duplicate content / slug / package check
  const duplicates = allRecords.filter(
    (other) =>
      other.id !== app.id &&
      (other.slug === app.slug || other.packageName.toLowerCase() === app.packageName.toLowerCase())
  );
  if (duplicates.length > 0) {
    errors.push(`Duplicate slug or packageName detected: ${app.slug} (${app.packageName})`);
  }

  // 4. Image availability (for local icons)
  if (app.icon.startsWith('/')) {
    const iconPath = path.join(rootDir, 'public', app.icon.replace(/^\//, ''));
    if (!fs.existsSync(iconPath)) {
      errors.push(`Missing local icon asset: public${app.icon}`);
    }
  }

  // 5. SEO metadata completeness
  if (app.seo.title.length < 20 || app.seo.title.length > 100) {
    warnings.push(`SEO title length (${app.seo.title.length}) outside recommended 20-100 range.`);
  }
  if (app.seo.description.length < 50 || app.seo.description.length > 170) {
    warnings.push(
      `SEO description length (${app.seo.description.length}) outside recommended 50-170 range.`
    );
  }
  if (!app.seo.canonicalPath.startsWith(`/${app.section}/`)) {
    errors.push(
      `Canonical path ${app.seo.canonicalPath} does not match section /${app.section}/.`
    );
  }

  // 6. Content usefulness
  if (app.description.length < 80) {
    errors.push(`Description too thin (${app.description.length} chars; minimum 80).`);
  }
  if (app.features.length < 3) {
    warnings.push('Fewer than 3 key features listed.');
  }

  // 7. Category accuracy
  if (!categories.some((c) => c.slug === app.category)) {
    errors.push(`Unknown category slug: ${app.category}`);
  }

  // 8. Verification status consistency
  if (app.publicationStatus === 'published' && app.verificationStatus !== 'verified') {
    errors.push('Published app must have verificationStatus === "verified".');
  }

  return {
    passed: errors.length === 0,
    slug: app.slug,
    errors,
    warnings,
  };
}
