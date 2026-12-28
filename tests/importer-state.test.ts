import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  loadImportState,
  loadPendingDiscoveries,
  loadSectionRecords,
  saveAppRecord,
} from '../src/lib/catalog.js';
import { runTelegramImport } from '../src/lib/telegram/importer.js';

const tempDirs: string[] = [];

function createTempWorkspace(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'apkora-test-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'data', 'apps'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'data', 'games'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'data', 'mods'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'data', 'pending-review.json'), '[]');
  fs.writeFileSync(path.join(dir, 'data', 'rejected.json'), '[]');
  fs.writeFileSync(path.join(dir, 'data', 'import-logs.json'), '[]');
  fs.writeFileSync(
    path.join(dir, 'data', 'import-state.json'),
    JSON.stringify({
      source: 'Getmodpcs',
      channelUrl: 'https://t.me/s/Getmodpcs',
      lastMessageId: null,
      processedMessageIds: [],
      lastSuccessfulRun: null,
      lastAttemptedRun: null,
      consecutiveFailures: 0,
      totalDiscovered: 0,
      totalUpdated: 0,
    })
  );
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('Telegram Importer, Matching, Deduplication & State', () => {
  it('matches existing apps, keeps verifiedVersion separate from mentionedVersion, and queues unknown apps', async () => {
    const dir = createTempWorkspace();

    saveAppRecord(
      {
        id: 'droom.sleepIfUCan',
        slug: 'alarmy',
        packageName: 'droom.sleepIfUCan',
        name: 'Alarmy',
        developer: 'Delight Room Co., Ltd.',
        section: 'apps',
        category: 'productivity',
        distributionType: 'official',
        description:
          'Alarmy is a mission-based alarm clock application for Android with math and photo wake-up challenges.',
        shortSummary: 'Mission-based alarm clock for Android.',
        features: ['Photo mission', 'Math mission', 'Loud ringtones'],
        verifiedVersion: '27.01.3',
        mentionedVersion: null,
        versionHistory: [],
        androidRequirement: '7.0+',
        architecture: ['arm64-v8a'],
        fileSize: '74 MB',
        icon: '/icons/apps/alarmy.svg',
        screenshots: [],
        officialWebsite: 'https://alar.my/',
        googlePlayUrl: 'https://play.google.com/store/apps/details?id=droom.sleepIfUCan',
        repositoryUrl: null,
        downloadUrl: 'https://play.google.com/store/apps/details?id=droom.sleepIfUCan',
        downloadLabel: 'Google Play',
        officialSource: 'Google Play Store',
        license: 'Proprietary',
        whatsNew: '',
        installationSteps: ['Open Google Play', 'Tap Install'],
        faqs: [],
        relatedSlugs: [],
        alternativeSlugs: [],
        featured: true,
        trending: false,
        editorialPick: false,
        sourceAttribution: 'Google Play',
        sourceMessageId: null,
        verificationStatus: 'verified',
        publicationStatus: 'published',
        lastVerifiedDate: '2026-12-27',
        createdDate: '2026-12-27',
        updatedDate: '2026-12-27',
        seo: {
          title: 'Alarmy APK for Android – Official Download | APKORA',
          description: 'Explore Alarmy for Android, its features and official download.',
          keywords: ['Alarmy'],
          canonicalPath: '/apps/alarmy/',
          noindex: false,
        },
      },
      dir
    );

    const html = `
      <html><body>
        <div class="tgme_widget_message" data-post="Getmodpcs/5001">
          <div class="tgme_widget_message_text">Alarmy v27.02.0 — Premium Unlocked<br>Requires Android 7 and up</div>
          <a class="tgme_widget_message_date" href="https://t.me/Getmodpcs/5001"><time datetime="2026-12-27T12:00:00Z"></time></a>
        </div>
        <div class="tgme_widget_message" data-post="Getmodpcs/5002">
          <div class="tgme_widget_message_text">BrandNewTool v1.4.2 Pro<br>Requires Android 9.0+<br>arm64-v8a</div>
          <a class="tgme_widget_message_date" href="https://t.me/Getmodpcs/5002"><time datetime="2026-12-27T12:05:00Z"></time></a>
        </div>
      </body></html>
    `;

    const firstRun = await runTelegramImport({ rootDir: dir, htmlOverride: html });
    expect(firstRun.ok).toBe(true);
    expect(firstRun.updatedRecords).toBe(1);
    expect(firstRun.newDiscoveries).toBe(1);

    const apps = loadSectionRecords('apps', dir, false);
    expect(apps[0].verifiedVersion).toBe('27.01.3');
    expect(apps[0].mentionedVersion).toBe('27.02.0');

    const pending = loadPendingDiscoveries(dir);
    expect(pending).toHaveLength(1);
    expect(pending[0].slug).toBe('brandnewtool');

    // Second run with same HTML should deduplicate both messages
    const secondRun = await runTelegramImport({ rootDir: dir, htmlOverride: html });
    expect(secondRun.duplicatesSkipped).toBe(2);
    expect(secondRun.newDiscoveries).toBe(0);
    expect(secondRun.updatedRecords).toBe(0);

    const state = loadImportState(dir);
    expect(state.lastMessageId).toBe('5002');
    expect(state.consecutiveFailures).toBe(0);
  });

  it('fails safely on invalid HTML or network errors while preserving existing records', async () => {
    const dir = createTempWorkspace();
    const res = await runTelegramImport({
      rootDir: dir,
      htmlOverride: '<html><body>Broken layout</body></html>',
    });
    expect(res.ok).toBe(false);
    expect(res.errors.length).toBeGreaterThan(0);

    const state = loadImportState(dir);
    expect(state.consecutiveFailures).toBe(1);

    // Network failure test against unreachable local port
    const netRes = await runTelegramImport({
      rootDir: dir,
      channelUrl: 'http://127.0.0.1:1/unreachable',
      maxRetries: 0,
      baseDelayMs: 1,
    });
    expect(netRes.ok).toBe(false);
    expect(netRes.errors[0]).toContain('Network fetch failed');
  });
});
