import fs from 'node:fs';
import path from 'node:path';
import { loadAllPublishedApps } from '../src/lib/catalog.js';

export interface SearchIndexItem {
  slug: string;
  name: string;
  developer: string;
  section: string;
  category: string;
  distributionType: string;
  verifiedVersion: string;
  androidRequirement: string;
  fileSize: string | null;
  shortSummary: string;
  icon: string;
  url: string;
  updatedDate: string;
}

export function buildSearchIndex(rootDir = process.cwd()): SearchIndexItem[] {
  const apps = loadAllPublishedApps(rootDir);
  return apps.map((app) => ({
    slug: app.slug,
    name: app.name,
    developer: app.developer,
    section: app.section,
    category: app.category,
    distributionType: app.distributionType,
    verifiedVersion: app.verifiedVersion,
    androidRequirement: app.androidRequirement,
    fileSize: app.fileSize,
    shortSummary: app.shortSummary,
    icon: app.icon,
    url: app.seo.canonicalPath,
    updatedDate: app.updatedDate,
  }));
}

function main() {
  const index = buildSearchIndex();
  const outPath = path.join(process.cwd(), 'public', 'search-index.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(index), 'utf-8');
  console.log(`Generated search-index.json with ${index.length} published entries.`);
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('generate-search-index.ts')) {
  main();
}
