# APKORA Deployment & Automation Guide

## 1. Firebase Hosting Setup (Free Spark Plan)

1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Check project ID availability in your preferred order:
   1. `apkora` (`apkora.web.app`)
   2. `apkzo` (`apkzo.web.app`)
   3. `modzy` (`modzy.web.app`)
   4. `apkfox` (`apkfox.web.app`)
   5. `modhub` (`modhub.web.app`)
   6. `apkvault` (`apkvault.web.app`)
   7. `modapk` (`modapk.web.app`)
   - *Additional short alternatives if needed:* `getapkora`, `apkora-app`, `apklume`, `droidora`.
3. Update `.firebaserc` if you choose a project ID other than `apkora`.
4. Install Firebase CLI locally and authenticate:
   ```powershell
   npm.cmd install -g firebase-tools
   firebase login
   firebase deploy --only hosting
   ```

## 2. GitHub Actions Cloud Automation

1. Push this repository to GitHub (`main` branch).
2. Generate a Firebase Hosting service account for GitHub Actions:
   ```powershell
   firebase init hosting:github
   ```
   Or create a Service Account in Google Cloud IAM with **Firebase Hosting Admin** role and save its JSON key as the GitHub repository secret `FIREBASE_SERVICE_ACCOUNT_APKORA`.
3. Add optional repository variables in **Settings → Secrets and variables → Actions → Variables**:
   - `PUBLIC_SITE_URL` = `https://apkora.web.app`
   - `FIREBASE_PROJECT_ID` = `apkora`
   - `PUBLIC_GA_MEASUREMENT_ID` = `G-...`
   - `PUBLIC_GSC_VERIFICATION` = `...`

## 3. GitHub Actions Free-Tier Usage Calculation

The workflow runs on `7,22,37,52 * * * *` (every 15 minutes = 96 runs/day = **2,880 runs/month**).

- **Public Repository:** Standard Linux runners are **unlimited and free** on GitHub.
- **Private Repository (2,000 free Linux minutes/month):**
  - Average no-change run: ~45 seconds (0.75 min) → `2,880 × 0.75 = ~2,160 min/month` (slightly over 2,000 min).
  - **Recommendation for private repos:** Change the cron in `.github/workflows/update-and-deploy.yml` to every 30 minutes (`7,37 * * * *`, ~1,080 min/month) or hourly (`7 * * * *`, ~540 min/month).

## 4. Connecting a Custom `.com` Domain Later

1. In Firebase Console → **Hosting → Add custom domain**, enter your `.com` domain.
2. Add the TXT verification record and A/AAAA DNS records provided by Firebase.
3. Update `PUBLIC_SITE_URL` in GitHub Variables and `public/robots.txt` to your new canonical domain.
4. Firebase automatically provisions an SSL certificate and redirects `.web.app` or `www` as configured.

## 5. Rollback Instructions

- **Firebase Hosting Rollback:** Open Firebase Console → Hosting → Release History → click **Rollback** on any previous release.
- **Git Rollback:** `git revert <commit-sha> && git push` triggers a clean rebuild and redeploy.
