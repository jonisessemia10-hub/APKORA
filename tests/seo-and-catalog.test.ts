import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadAllCatalogRecords, loadAllPublishedApps, loadCategories } from '../src/lib/catalog.js';
import { validateAppQuality } from '../src/lib/quality/validator.js';
import { buildSoftwareApplicationJsonLd } from '../src/lib/seo/metadata.js';
import { buildSearchIndex } from '../scripts/generate-search-index.js';

describe('Catalog Quality Control, SEO, and Search Index', () => {
  it('validates all catalog records pass quality control checks', () => {
    const records = loadAllCatalogRecords();
    const categories = loadCategories();
    expect(records.length).toBeGreaterThanOrEqual(10);

    for (const app of records) {
      const qc = validateAppQuality(app, categories, records);
      expect(qc.errors, `QC errors for ${app.slug}: ${qc.errors.join(', ')}`).toEqual([]);
      expect(qc.passed).toBe(true);
    }
  });

  it('generates SoftwareApplication JSON-LD without fake ratings or reviews', () => {
    const apps = loadAllPublishedApps();
    const alarmy = apps.find((a) => a.slug === 'alarmy');
    expect(alarmy).toBeDefined();
    const jsonLd = buildSoftwareApplicationJsonLd(alarmy!);
    expect(jsonLd['@type']).toBe('SoftwareApplication');
    expect(jsonLd.softwareVersion).toBe(alarmy!.verifiedVersion);
    expect('aggregateRating' in jsonLd).toBe(false);
    expect('review' in jsonLd).toBe(false);
  });

  it('builds a valid client-side search index for all published apps', () => {
    const index = buildSearchIndex();
    const published = loadAllPublishedApps();
    expect(index.length).toBe(published.length);
    for (const item of index) {
      expect(item.url.startsWith('/')).toBe(true);
      expect(item.verifiedVersion.length).toBeGreaterThan(0);
    }
  });

  it('verifies production dist/ output when built (sitemap, robots, canonicals, viewport)', () => {
    const distDir = path.join(process.cwd(), 'dist');
    if (!fs.existsSync(distDir)) {
      return; // Dist check runs after build
    }
    expect(fs.existsSync(path.join(distDir, 'index.html'))).toBe(true);
    expect(fs.existsSync(path.join(distDir, 'robots.txt'))).toBe(true);
    expect(fs.existsSync(path.join(distDir, 'sitemap-index.xml'))).toBe(true);
    expect(fs.existsSync(path.join(distDir, 'search-index.json'))).toBe(true);
    expect(fs.existsSync(path.join(distDir, '404.html'))).toBe(true);

    const homeHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
    expect(homeHtml).toContain('rel="canonical"');
    expect(homeHtml).toContain('name="viewport"');
    expect(homeHtml).toContain('application/ld+json');

    const searchHtml = fs.readFileSync(path.join(distDir, 'search', 'index.html'), 'utf-8');
    expect(searchHtml).toContain('noindex, follow');
  });
});
