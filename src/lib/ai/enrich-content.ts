import type { AppRecord } from '../schema.js';

export interface AiEnrichmentOutput {
  usedAi: boolean;
  summary: string;
  metaDescription: string;
}

/**
 * Optional free-tier AI content enrichment (Gemini API).
 * Website and automation continue working deterministically when no API key is configured.
 */
export async function generateGroundedSummary(
  app: AppRecord,
  apiKey = process.env.GEMINI_API_KEY
): Promise<AiEnrichmentOutput> {
  const deterministicSummary = `${app.name} (${app.verifiedVersion}) by ${app.developer} is a verified ${app.distributionType === 'open-source' ? 'open-source' : app.distributionType === 'authorized-mod' ? 'authorized fork' : 'official'} Android application requiring Android ${app.androidRequirement}.`;
  const deterministicMeta = `Explore ${app.name} for Android, its core features, device compatibility (${app.androidRequirement}), installation instructions, and official download options.`;

  if (!apiKey || apiKey.trim().length < 10) {
    return {
      usedAi: false,
      summary: deterministicSummary,
      metaDescription: deterministicMeta.slice(0, 160),
    };
  }

  try {
    const model = process.env.AI_MODEL || 'gemini-2.0-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const prompt = [
      'Write a concise, factual 2-sentence Android app summary and a 150-character SEO meta description.',
      'Use ONLY the verified facts below. Never invent version numbers, ratings, or security claims.',
      `Name: ${app.name}`,
      `Developer: ${app.developer}`,
      `Verified Version: ${app.verifiedVersion}`,
      `Android Requirement: ${app.androidRequirement}`,
      `Distribution: ${app.distributionType}`,
      `Features: ${app.features.join('; ')}`,
      'Respond in JSON: {"summary": "...", "metaDescription": "..."}',
    ].join('\n');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 250 },
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return { usedAi: false, summary: deterministicSummary, metaDescription: deterministicMeta.slice(0, 160) };
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return { usedAi: false, summary: deterministicSummary, metaDescription: deterministicMeta.slice(0, 160) };
    }
    const parsed = JSON.parse(jsonMatch[0]) as { summary?: string; metaDescription?: string };
    return {
      usedAi: true,
      summary: parsed.summary?.trim() || deterministicSummary,
      metaDescription: (parsed.metaDescription?.trim() || deterministicMeta).slice(0, 160),
    };
  } catch {
    return {
      usedAi: false,
      summary: deterministicSummary,
      metaDescription: deterministicMeta.slice(0, 160),
    };
  }
}
