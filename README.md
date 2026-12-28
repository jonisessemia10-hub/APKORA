# APKORA

APKORA is a production-ready, automated Android APK discovery, verification, and static directory platform built with **Astro**, **TypeScript**, **Tailwind CSS**, **Zod**, **Cheerio**, **Firebase Hosting**, and **GitHub Actions**.

## Key Features

- **Automated Telegram Discovery**: Parses `https://t.me/s/Getmodpcs` as an untrusted discovery feed, extracting app names, mentioned versions, Android requirements, CPU architectures, and file sizes.
- **Zero-Trust Verification Pipeline**: Never trusts mod claims or redistributes unauthorized APKs. Matches discoveries against existing catalog records or quarantines unknown apps in `data/pending-review.json` with official Google Play search links.
- **Official Source Enrichment**: Checks F-Droid and GitHub Releases APIs for verified release versions and maintains separate `verifiedVersion` vs. `mentionedVersion` fields.
- **Optional Free-Tier AI Enrichment**: Supports `GEMINI_API_KEY` for grounded summaries and meta descriptions, while remaining 100% functional without any AI key.
- **Technical SEO System**: Static HTML, canonical URLs, Open Graph, Twitter Cards, `SoftwareApplication` / `WebSite` / `Organization` / `BreadcrumbList` / `ItemList` JSON-LD, XML sitemaps, `robots.txt`, and `noindex` on search/404 pages.
- **Fast Client-Side Search**: Fuzzy matching, autocomplete dropdown, category/Android/distribution filters, and sorting via `/search-index.json`.

## Project Structure

```text
APKORA/
├── .github/workflows/update-and-deploy.yml
├── data/                   # Persistent JSON catalog & private import state/logs
│   ├── apps/
│   ├── games/
│   ├── mods/
│   ├── version-history/
│   ├── categories.json
│   ├── sources.json
│   ├── import-state.json
│   ├── import-logs.json
│   ├── pending-review.json
│   └── rejected.json
├── public/                 # Static icons, favicon, robots.txt, search-index.json
├── scripts/                # CLI automation scripts (import, enrich, validate, search)
├── src/
│   ├── components/
│   ├── layouts/
│   ├── lib/                # Schemas, catalog, telegram parser, enrichment, QC, SEO
│   └── pages/
└── tests/                  # Vitest automated test suite
```

## Quick Commands

```bash
npm install
npm run pipeline    # Run Telegram import + enrichment + QC + search index
npm test            # Run all automated tests
npm run build       # Type-check and build static site into dist/
npm run dev         # Start local Astro dev server
```
