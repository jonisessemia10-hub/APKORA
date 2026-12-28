# APKORA Local & Cloud Setup Guide

## Prerequisites

- **Node.js 22+** (tested on Node v26.15.0)
- **Git**
- **Firebase Account** (free Spark plan — no credit card required for standard Hosting)
- **GitHub Account** (for automated 15-minute cloud sync & deployment)

> **Windows PowerShell Note:** If `npm` is blocked by Windows PowerShell execution policy (`npm.ps1 cannot be loaded`), run `npm.cmd` and `npx.cmd` instead.

## 1. Local Setup

```powershell
cd APKORA
npm.cmd install
copy .env.example .env
```

Run the full automation pipeline and build locally:

```powershell
npm.cmd run pipeline
npm.cmd test
npm.cmd run build
```

Preview the production build locally:

```powershell
npm.cmd run preview
```

## 2. Environment Variables (`.env` / GitHub Variables & Secrets)

| Variable | Where to Set | Required | Description |
|---|---|---|---|
| `PUBLIC_SITE_URL` | GitHub Var / `.env` | Yes | Canonical URL (e.g., `https://apkora.web.app`) |
| `PUBLIC_GA_MEASUREMENT_ID` | GitHub Var / `.env` | Optional | Google Analytics 4 ID (`G-XXXXXXXXXX`) |
| `PUBLIC_GSC_VERIFICATION` | GitHub Var / `.env` | Optional | Google Search Console verification token |
| `TELEGRAM_CHANNEL_URL` | GitHub Var / `.env` | Optional | Defaults to `https://t.me/s/Getmodpcs` |
| `GEMINI_API_KEY` | GitHub Secret / `.env` | Optional | Free-tier Gemini API key for grounded summaries |
| `FIREBASE_SERVICE_ACCOUNT_APKORA` | GitHub Secret | For CI Deploy | Firebase service account JSON |
