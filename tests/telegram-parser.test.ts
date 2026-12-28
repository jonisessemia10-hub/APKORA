import { describe, expect, it } from 'vitest';
import {
  extractAndroidRequirement,
  extractArchitectures,
  extractFileSize,
  extractMentionedVersion,
  parseAnnouncementText,
  parseTelegramHtml,
  TelegramStructureError,
} from '../src/lib/telegram/parser.js';

describe('Telegram Parser', () => {
  it('parses the Alarmy example announcement into a pending discovery', () => {
    const sample = `
Alarmy v27.01.3 — Premium Unlocked

Mod Info
No ads or trackers
CPU arch: arm64-v8a
Requires Android 7 and up
Size: 74.2 MB
    `.trim();

    const result = parseAnnouncementText(sample, '9981', '2026-12-27T10:00:00Z');
    expect(result).not.toBeNull();
    expect(result?.name).toBe('Alarmy');
    expect(result?.slug).toBe('alarmy');
    expect(result?.mentionedVersion).toBe('27.01.3');
    expect(result?.androidRequirement).toBe('7.0+');
    expect(result?.architecture).toEqual(['arm64-v8a']);
    expect(result?.fileSize).toBe('74.2 MB');
    expect(result?.source).toBe('Getmodpcs');
    expect(result?.sourceMessageId).toBe('9981');
    expect(result?.verificationStatus).toBe('pending');
    expect(result?.publicationStatus).toBe('pending');
  });

  it('skips promotional channel messages', () => {
    const promo = 'Advertising Manager: @BuyPaidAds\nOfficial Website: Getmodpc.com';
    expect(parseAnnouncementText(promo, '100')).toBeNull();
  });

  it('extracts architectures, Android requirements, versions, and file sizes', () => {
    expect(extractMentionedVersion('Proton VPN v5.7.92.0 Mod')).toBe('5.7.92.0');
    expect(extractAndroidRequirement('Requires Android 8.0 and up')).toBe('8.0+');
    expect(extractArchitectures('arm64-v8a, armeabi-v7a')).toEqual(['arm64-v8a', 'armeabi-v7a']);
    expect(extractFileSize('File size: 48.5 mb')).toBe('48.5 MB');
  });

  it('throws TelegramStructureError when HTML structure is invalid or changed', () => {
    expect(() => parseTelegramHtml('<html><body><div>No messages here</div></body></html>')).toThrow(
      TelegramStructureError
    );
    expect(() => parseTelegramHtml('')).toThrow(TelegramStructureError);
  });

  it('parses valid Telegram preview HTML widget blocks', () => {
    const html = `
      <html><body>
        <div class="tgme_widget_message" data-post="Getmodpcs/4242">
          <div class="tgme_widget_message_text">VLC Media Player v3.6.3<br>Requires Android 5.0+<br>arm64-v8a</div>
          <a class="tgme_widget_message_date" href="https://t.me/Getmodpcs/4242">
            <time datetime="2026-12-27T12:00:00+00:00"></time>
          </a>
        </div>
      </body></html>
    `;
    const posts = parseTelegramHtml(html);
    expect(posts).toHaveLength(1);
    expect(posts[0].messageId).toBe('4242');
    expect(posts[0].rawText).toContain('VLC Media Player v3.6.3');
    expect(posts[0].publishedAt).toBe('2026-12-27T12:00:00+00:00');
  });
});
