import {
  appendImportLog,
  loadAllCatalogRecords,
  loadImportState,
  loadPendingDiscoveries,
  loadRejectedRecords,
  saveAppRecord,
  saveImportState,
  savePendingDiscoveries,
} from '../catalog.js';
import type { AppRecord, PendingDiscovery } from '../schema.js';
import { normalizeAppName, slugify } from '../utils.js';
import {
  parseAnnouncementText,
  parseTelegramHtml,
  TelegramStructureError,
} from './parser.js';

export interface ImportRunOptions {
  rootDir?: string;
  channelUrl?: string;
  htmlOverride?: string;
  maxRetries?: number;
  baseDelayMs?: number;
}

export interface ImportRunResult {
  ok: boolean;
  messagesScanned: number;
  newDiscoveries: number;
  updatedRecords: number;
  duplicatesSkipped: number;
  errors: string[];
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchTelegramChannel(
  url: string,
  maxRetries = 3,
  baseDelayMs = 1000
): Promise<string> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);

      const response = await fetch(url, {
        headers: {
          'User-Agent': 'APKORA-DiscoveryBot/1.0 (+https://apkora.web.app)',
          Accept: 'text/html,application/xhtml+xml',
        },
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }

      return await response.text();
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < maxRetries) {
        const delay = baseDelayMs * Math.pow(2, attempt);
        await sleep(delay);
      }
    }
  }

  throw lastError ?? new Error('Failed to fetch Telegram channel.');
}

export function findMatchingCatalogRecord(
  discovery: PendingDiscovery,
  catalog: AppRecord[]
): AppRecord | undefined {
  const targetSlug = discovery.slug;
  const targetNorm = normalizeAppName(discovery.name).toLowerCase();

  return catalog.find((record) => {
    if (record.slug === targetSlug) return true;
    const recordNorm = normalizeAppName(record.name).toLowerCase();
    if (recordNorm === targetNorm) return true;
    if (slugify(record.name) === targetSlug) return true;
    return false;
  });
}

export async function runTelegramImport(
  options: ImportRunOptions = {}
): Promise<ImportRunResult> {
  const rootDir = options.rootDir ?? process.cwd();
  const state = loadImportState(rootDir);
  const channelUrl = options.channelUrl ?? state.channelUrl;
  const now = new Date().toISOString();

  state.lastAttemptedRun = now;

  const errors: string[] = [];
  let html: string;

  try {
    html =
      options.htmlOverride ??
      (await fetchTelegramChannel(
        channelUrl,
        options.maxRetries ?? 3,
        options.baseDelayMs ?? 1000
      ));
  } catch (err) {
    const msg = `Network fetch failed: ${err instanceof Error ? err.message : String(err)}`;
    errors.push(msg);
    state.consecutiveFailures += 1;
    saveImportState(state, rootDir);
    appendImportLog(
      {
        timestamp: now,
        status: 'failed',
        messagesScanned: 0,
        newDiscoveries: 0,
        updatedRecords: 0,
        duplicatesSkipped: 0,
        errors,
      },
      rootDir
    );
    return {
      ok: false,
      messagesScanned: 0,
      newDiscoveries: 0,
      updatedRecords: 0,
      duplicatesSkipped: 0,
      errors,
    };
  }

  let posts;
  try {
    posts = parseTelegramHtml(html);
  } catch (err) {
    const msg =
      err instanceof TelegramStructureError
        ? err.message
        : `HTML parse failed: ${err instanceof Error ? err.message : String(err)}`;
    errors.push(msg);
    state.consecutiveFailures += 1;
    saveImportState(state, rootDir);
    appendImportLog(
      {
        timestamp: now,
        status: 'failed',
        messagesScanned: 0,
        newDiscoveries: 0,
        updatedRecords: 0,
        duplicatesSkipped: 0,
        errors,
      },
      rootDir
    );
    return {
      ok: false,
      messagesScanned: 0,
      newDiscoveries: 0,
      updatedRecords: 0,
      duplicatesSkipped: 0,
      errors,
    };
  }

  const catalog = loadAllCatalogRecords(rootDir);
  const pending = loadPendingDiscoveries(rootDir);
  const rejected = loadRejectedRecords(rootDir);

  const processedSet = new Set(state.processedMessageIds);
  const rejectedSlugs = new Set(
    rejected.map((r) => (typeof r.slug === 'string' ? r.slug : '')).filter(Boolean)
  );
  const pendingSlugs = new Set(pending.map((p) => p.slug));

  let newDiscoveries = 0;
  let updatedRecords = 0;
  let duplicatesSkipped = 0;

  for (const post of posts) {
    if (processedSet.has(post.messageId)) {
      duplicatesSkipped += 1;
      continue;
    }

    const discovery = parseAnnouncementText(
      post.rawText,
      post.messageId,
      post.publishedAt,
      post.sourceUrl,
      state.source
    );

    processedSet.add(post.messageId);
    state.lastMessageId = post.messageId;

    if (!discovery) {
      continue;
    }

    if (rejectedSlugs.has(discovery.slug)) {
      duplicatesSkipped += 1;
      continue;
    }

    const matched = findMatchingCatalogRecord(discovery, catalog);
    if (matched) {
      let changed = false;
      if (
        discovery.mentionedVersion &&
        matched.mentionedVersion !== discovery.mentionedVersion
      ) {
        matched.mentionedVersion = discovery.mentionedVersion;
        matched.sourceMessageId = discovery.sourceMessageId;
        matched.updatedDate = new Date().toISOString().slice(0, 10);
        changed = true;
      }

      if (changed) {
        saveAppRecord(matched, rootDir);
        updatedRecords += 1;
      } else {
        duplicatesSkipped += 1;
      }
      continue;
    }

    if (pendingSlugs.has(discovery.slug)) {
      // Update existing pending discovery if newer version mentioned
      const existingPending = pending.find((p) => p.slug === discovery.slug);
      if (existingPending && discovery.mentionedVersion) {
        existingPending.mentionedVersion = discovery.mentionedVersion;
        existingPending.sourceMessageId = discovery.sourceMessageId;
        existingPending.discoveredAt = discovery.discoveredAt;
      }
      duplicatesSkipped += 1;
      continue;
    }

    pending.unshift(discovery);
    pendingSlugs.add(discovery.slug);
    newDiscoveries += 1;
  }

  // Keep latest 500 processed message IDs to bound state file size
  state.processedMessageIds = Array.from(processedSet).slice(-500);
  state.lastSuccessfulRun = now;
  state.consecutiveFailures = 0;
  state.totalDiscovered += newDiscoveries;
  state.totalUpdated += updatedRecords;

  savePendingDiscoveries(pending.slice(0, 200), rootDir);
  saveImportState(state, rootDir);

  appendImportLog(
    {
      timestamp: now,
      status: 'success',
      messagesScanned: posts.length,
      newDiscoveries,
      updatedRecords,
      duplicatesSkipped,
      errors,
    },
    rootDir
  );

  return {
    ok: true,
    messagesScanned: posts.length,
    newDiscoveries,
    updatedRecords,
    duplicatesSkipped,
    errors,
  };
}
