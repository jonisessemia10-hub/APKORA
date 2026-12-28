# APKORA SEO & Google Search Console Guide

## 1. Built-In Technical SEO Features

- **Static HTML (SSG):** Every app, game, mod, and category page is pre-rendered to static HTML.
- **Canonical URLs & Metadata:** Unique `<title>`, `<meta name="description">`, `<link rel="canonical">`, Open Graph, and Twitter Card tags on every route.
- **Structured Data (JSON-LD):**
  - `Organization` & `WebSite` (with `SearchAction`) on all pages
  - `BreadcrumbList` on all inner pages
  - `SoftwareApplication` on app/game/mod detail pages (intentionally omitting fake `aggregateRating`)
  - `ItemList` on directory and category pages
- **Indexing Hygiene:** `/search/` and `/404.html` carry `<meta name="robots" content="noindex, follow">` and are excluded from `sitemap-index.xml`.

## 2. Google Search Console Verification & Sitemap Submission

1. Open [Google Search Console](https://search.google.com/search-console) and add your property (`https://apkora.web.app`).
2. Choose **HTML tag** verification and copy the `content="..."` token.
3. Set `PUBLIC_GSC_VERIFICATION` to that token in GitHub Repository Variables (or `.env`) and redeploy.
4. Click **Verify** in Google Search Console.
5. Navigate to **Sitemaps** in Search Console and submit:
   ```text
   https://apkora.web.app/sitemap-index.xml
   ```
6. Verify `https://apkora.web.app/robots.txt` is reachable and allows crawling.
