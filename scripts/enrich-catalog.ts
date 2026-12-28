import { loadAllCatalogRecords, saveAppRecord } from '../src/lib/catalog.js';
import { enrichAppFromOfficialSources } from '../src/lib/enrichment/official.js';
import { generateGroundedSummary } from '../src/lib/ai/enrich-content.js';

async function main() {
  const records = loadAllCatalogRecords();
  let updatedCount = 0;

  for (const app of records) {
    const res = await enrichAppFromOfficialSources(app);
    if (res.updated) {
      const ai = await generateGroundedSummary(app);
      if (ai.usedAi && ai.metaDescription) {
        app.seo.description = ai.metaDescription;
      }
      saveAppRecord(app);
      updatedCount += 1;
      console.log(`Updated ${app.slug} -> ${app.verifiedVersion} (${res.sourceChecked})`);
    }
  }

  console.log(`Enrichment complete. Checked ${records.length} records, updated ${updatedCount}.`);
}

main().catch((err) => {
  console.error('Enrichment failed:', err);
  process.exit(1);
});
