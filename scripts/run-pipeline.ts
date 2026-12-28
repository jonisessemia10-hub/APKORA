import { runTelegramImport } from '../src/lib/telegram/importer.js';
import { loadAllCatalogRecords, loadCategories, saveAppRecord } from '../src/lib/catalog.js';
import { enrichAppFromOfficialSources } from '../src/lib/enrichment/official.js';
import { validateAppQuality } from '../src/lib/quality/validator.js';
import { buildSearchIndex } from './generate-search-index.js';
import fs from 'node:fs';
import path from 'node:path';

async function main() {
  console.log('=== APKORA Automation Pipeline ===');

  // 1. Telegram Discovery
  const importResult = await runTelegramImport();
  console.log('1. Telegram Import:', JSON.stringify(importResult));

  // 2. Official Source Enrichment
  const records = loadAllCatalogRecords();
  let enrichedCount = 0;
  for (const app of records) {
    const res = await enrichAppFromOfficialSources(app);
    if (res.updated) {
      saveAppRecord(app);
      enrichedCount += 1;
    }
  }
  console.log(`2. Official Enrichment: checked ${records.length}, updated ${enrichedCount}`);

  // 3. Quality Control Validation
  const categories = loadCategories();
  const updatedRecords = loadAllCatalogRecords();
  let qcFailures = 0;
  for (const app of updatedRecords) {
    const qc = validateAppQuality(app, categories, updatedRecords);
    if (!qc.passed) {
      qcFailures += 1;
      console.error(`   QC FAIL [${app.slug}]: ${qc.errors.join('; ')}`);
    }
  }
  console.log(`3. Quality Control: ${updatedRecords.length - qcFailures}/${updatedRecords.length} passed`);
  if (qcFailures > 0) {
    process.exit(1);
  }

  // 4. Search Index Generation
  const searchIndex = buildSearchIndex();
  const outPath = path.join(process.cwd(), 'public', 'search-index.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(searchIndex), 'utf-8');
  console.log(`4. Search Index: ${searchIndex.length} entries written to public/search-index.json`);
}

main().catch((err) => {
  console.error('Pipeline error:', err);
  process.exit(1);
});
