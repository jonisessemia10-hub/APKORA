import { runTelegramImport } from '../src/lib/telegram/importer.js';

async function main() {
  console.log('Starting APKORA Telegram discovery import...');
  const result = await runTelegramImport({
    channelUrl: process.env.TELEGRAM_CHANNEL_URL || 'https://t.me/s/Getmodpcs',
  });

  console.log(JSON.stringify(result, null, 2));

  if (!result.ok) {
    console.warn('Telegram import completed with errors (existing records preserved).');
    process.exitCode = 0; // Fail safely without breaking static builds unless strict mode requested
  }
}

main().catch((err) => {
  console.error('Fatal importer error:', err);
  process.exit(1);
});
