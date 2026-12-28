import { loadAllCatalogRecords, loadCategories } from '../src/lib/catalog.js';
import { validateAppQuality } from '../src/lib/quality/validator.js';

function main() {
  const records = loadAllCatalogRecords();
  const categories = loadCategories();
  let failed = 0;

  for (const app of records) {
    const result = validateAppQuality(app, categories, records);
    if (!result.passed) {
      failed += 1;
      console.error(`FAIL [${result.slug}]:`, result.errors.join(' | '));
    } else if (result.warnings.length > 0) {
      console.warn(`WARN [${result.slug}]:`, result.warnings.join(' | '));
    }
  }

  console.log(`Validated ${records.length} records. Failures: ${failed}.`);
  if (failed > 0) {
    process.exit(1);
  }
}

main();
