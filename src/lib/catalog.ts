import fs from 'node:fs';
import path from 'node:path';
import {
  AppRecordSchema,
  CategorySchema,
  ImportLogEntrySchema,
  ImportStateSchema,
  PendingDiscoverySchema,
  type AppRecord,
  type CatalogSection,
  type Category,
  type ImportLogEntry,
  type ImportState,
  type PendingDiscovery,
} from './schema.js';

export function getDataDir(rootDir = process.cwd()): string {
  return path.join(rootDir, 'data');
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  if (!fs.existsSync(filePath)) return fallback;
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw) as T;
}

function writeJsonFile(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf-8');
}

export function loadSectionRecords(
  section: CatalogSection,
  rootDir = process.cwd(),
  onlyPublished = true
): AppRecord[] {
  const dir = path.join(getDataDir(rootDir), section);
  if (!fs.existsSync(dir)) return [];

  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
  const records: AppRecord[] = [];

  for (const file of files) {
    const raw = readJsonFile<unknown>(path.join(dir, file), null);
    if (!raw) continue;
    const parsed = AppRecordSchema.safeParse(raw);
    if (!parsed.success) {
      console.warn(`Invalid catalog record in ${section}/${file}:`, parsed.error.issues);
      continue;
    }
    if (onlyPublished) {
      if (
        parsed.data.publicationStatus === 'published' &&
        parsed.data.verificationStatus === 'verified'
      ) {
        records.push(parsed.data);
      }
    } else {
      records.push(parsed.data);
    }
  }

  return records;
}

export function loadAllPublishedApps(rootDir = process.cwd()): AppRecord[] {
  return [
    ...loadSectionRecords('apps', rootDir, true),
    ...loadSectionRecords('games', rootDir, true),
    ...loadSectionRecords('mods', rootDir, true),
  ].sort((a, b) => new Date(b.updatedDate).getTime() - new Date(a.updatedDate).getTime());
}

export function loadAllCatalogRecords(rootDir = process.cwd()): AppRecord[] {
  return [
    ...loadSectionRecords('apps', rootDir, false),
    ...loadSectionRecords('games', rootDir, false),
    ...loadSectionRecords('mods', rootDir, false),
  ];
}

export function saveAppRecord(record: AppRecord, rootDir = process.cwd()): void {
  const validated = AppRecordSchema.parse(record);
  const filePath = path.join(getDataDir(rootDir), validated.section, `${validated.slug}.json`);
  writeJsonFile(filePath, validated);

  if (validated.versionHistory.length > 0) {
    const historyPath = path.join(
      getDataDir(rootDir),
      'version-history',
      `${validated.slug}.json`
    );
    writeJsonFile(historyPath, {
      slug: validated.slug,
      packageName: validated.packageName,
      versions: validated.versionHistory,
    });
  }
}

export function loadCategories(rootDir = process.cwd()): Category[] {
  const filePath = path.join(getDataDir(rootDir), 'categories.json');
  const raw = readJsonFile<unknown[]>(filePath, []);
  return raw
    .map((item) => CategorySchema.safeParse(item))
    .filter((res): res is { success: true; data: Category } => res.success)
    .map((res) => res.data);
}

export function loadPendingDiscoveries(rootDir = process.cwd()): PendingDiscovery[] {
  const filePath = path.join(getDataDir(rootDir), 'pending-review.json');
  const raw = readJsonFile<unknown[]>(filePath, []);
  return raw
    .map((item) => PendingDiscoverySchema.safeParse(item))
    .filter((res): res is { success: true; data: PendingDiscovery } => res.success)
    .map((res) => res.data);
}

export function savePendingDiscoveries(
  items: PendingDiscovery[],
  rootDir = process.cwd()
): void {
  const validated = items.map((item) => PendingDiscoverySchema.parse(item));
  writeJsonFile(path.join(getDataDir(rootDir), 'pending-review.json'), validated);
}

export function loadRejectedRecords(rootDir = process.cwd()): Array<Record<string, unknown>> {
  return readJsonFile<Array<Record<string, unknown>>>(
    path.join(getDataDir(rootDir), 'rejected.json'),
    []
  );
}

export function saveRejectedRecords(
  items: Array<Record<string, unknown>>,
  rootDir = process.cwd()
): void {
  writeJsonFile(path.join(getDataDir(rootDir), 'rejected.json'), items);
}

export function loadImportState(rootDir = process.cwd()): ImportState {
  const filePath = path.join(getDataDir(rootDir), 'import-state.json');
  const raw = readJsonFile<unknown>(filePath, {
    source: 'Getmodpcs',
    channelUrl: 'https://t.me/s/Getmodpcs',
    lastMessageId: null,
    processedMessageIds: [],
    lastSuccessfulRun: null,
    lastAttemptedRun: null,
    consecutiveFailures: 0,
    totalDiscovered: 0,
    totalUpdated: 0,
  });
  return ImportStateSchema.parse(raw);
}

export function saveImportState(state: ImportState, rootDir = process.cwd()): void {
  const validated = ImportStateSchema.parse(state);
  writeJsonFile(path.join(getDataDir(rootDir), 'import-state.json'), validated);
}

export function appendImportLog(entry: ImportLogEntry, rootDir = process.cwd()): void {
  const validated = ImportLogEntrySchema.parse(entry);
  const filePath = path.join(getDataDir(rootDir), 'import-logs.json');
  const existing = readJsonFile<ImportLogEntry[]>(filePath, []);
  const updated = [validated, ...existing].slice(0, 100);
  writeJsonFile(filePath, updated);
}

export function getAppBySlug(slug: string, rootDir = process.cwd()): AppRecord | undefined {
  return loadAllPublishedApps(rootDir).find((app) => app.slug === slug);
}

export function getAppsByCategory(categorySlug: string, rootDir = process.cwd()): AppRecord[] {
  return loadAllPublishedApps(rootDir).filter((app) => app.category === categorySlug);
}
