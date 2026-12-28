import type { AppRecord } from '../schema.js';

export interface OfficialEnrichmentResult {
  updated: boolean;
  verifiedVersion?: string;
  releaseDate?: string;
  sourceChecked: string;
  notes: string;
}

export async function fetchFdroidPackageInfo(
  packageName: string
): Promise<{ suggestedVersionCode?: number; packages?: Array<{ versionName: string; added: number }> } | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`https://f-droid.org/api/v1/packages/${encodeURIComponent(packageName)}`, {
      headers: { 'User-Agent': 'APKORA-Enricher/1.0' },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return null;
    return (await res.json()) as {
      suggestedVersionCode?: number;
      packages?: Array<{ versionName: string; added: number }>;
    };
  } catch {
    return null;
  }
}

export async function fetchGithubLatestRelease(
  repositoryUrl: string
): Promise<{ tagName: string; publishedAt: string; body?: string } | null> {
  try {
    const match = repositoryUrl.match(/github\.com\/([^/]+\/[^/]+?)(?:\.git|\/|$)/i);
    if (!match) return null;
    const repoPath = match[1];
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`https://api.github.com/repos/${repoPath}/releases/latest`, {
      headers: {
        'User-Agent': 'APKORA-Enricher/1.0',
        Accept: 'application/vnd.github+json',
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      tag_name?: string;
      published_at?: string;
      body?: string;
    };
    if (!data.tag_name) return null;
    return {
      tagName: data.tag_name.replace(/^v/i, ''),
      publishedAt: (data.published_at || new Date().toISOString()).slice(0, 10),
      body: data.body,
    };
  } catch {
    return null;
  }
}

export async function enrichAppFromOfficialSources(
  app: AppRecord
): Promise<OfficialEnrichmentResult> {
  // 1. Check F-Droid for open-source / F-Droid distributed packages
  if (app.distributionType === 'open-source' || app.officialSource.toLowerCase().includes('f-droid')) {
    const fdroid = await fetchFdroidPackageInfo(app.packageName);
    const latest = fdroid?.packages?.[0];
    if (latest?.versionName) {
      const releaseDate = latest.added
        ? new Date(latest.added).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10);

      const isNewer = latest.versionName !== app.verifiedVersion;
      if (isNewer) {
        app.verifiedVersion = latest.versionName;
        app.lastVerifiedDate = new Date().toISOString().slice(0, 10);
        app.updatedDate = releaseDate;
        if (!app.versionHistory.some((v) => v.version === latest.versionName)) {
          app.versionHistory.unshift({
            version: latest.versionName,
            releaseDate,
            changelog: `Verified official release ${latest.versionName} from F-Droid.`,
            androidRequirement: app.androidRequirement,
            fileSize: app.fileSize ?? undefined,
            source: 'F-Droid Official Repository',
            verified: true,
          });
        }
      }
      return {
        updated: isNewer,
        verifiedVersion: latest.versionName,
        releaseDate,
        sourceChecked: 'F-Droid API',
        notes: isNewer ? 'Updated verifiedVersion from F-Droid.' : 'Verified version is current.',
      };
    }
  }

  // 2. Check GitHub Releases if repositoryUrl is present
  if (app.repositoryUrl && app.repositoryUrl.includes('github.com')) {
    const gh = await fetchGithubLatestRelease(app.repositoryUrl);
    if (gh?.tagName) {
      const isNewer = gh.tagName !== app.verifiedVersion;
      if (isNewer) {
        app.verifiedVersion = gh.tagName;
        app.lastVerifiedDate = new Date().toISOString().slice(0, 10);
        app.updatedDate = gh.publishedAt;
        if (!app.versionHistory.some((v) => v.version === gh.tagName)) {
          app.versionHistory.unshift({
            version: gh.tagName,
            releaseDate: gh.publishedAt,
            changelog: `Official GitHub release ${gh.tagName}.`,
            androidRequirement: app.androidRequirement,
            fileSize: app.fileSize ?? undefined,
            source: 'GitHub Releases',
            verified: true,
          });
        }
      }
      return {
        updated: isNewer,
        verifiedVersion: gh.tagName,
        releaseDate: gh.publishedAt,
        sourceChecked: 'GitHub Releases API',
        notes: isNewer ? 'Updated verifiedVersion from GitHub.' : 'Verified version is current.',
      };
    }
  }

  return {
    updated: false,
    sourceChecked: app.officialSource,
    notes: 'No automated upstream version change detected.',
  };
}
