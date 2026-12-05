# SH Miracle Naturals — AI Product Upload Agent & Master Approval Guide

## 1. Overview
This guide documents the **AI Product Upload Agent** and **Master Owner Approval System** integrated inside the **SH Miracle Naturals** Admin Dashboard while preserving 100% of your existing storefront design, branding, colors, 28 existing products & images, WhatsApp ordering, English/Urdu language switcher, Firebase configuration, and Lighthouse performance optimizations.

---

## 2. Installation & Local Run
1. Install Node.js (v20+).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment secrets (never commit `.env` files with live keys):
   - Copy `.env.example` to `.env` or add keys under **AI Studio → Settings → Secrets**.
   - Set `GEMINI_API_KEY` (required for the AI Product Upload Agent and the Customer AI Herbal Consultant).
   - Optionally set `ADMIN_EMAIL` (defaults to `alijang6629@gmail.com`) and `ADMIN_PASSCODE`.
4. Start the full-stack server (port `3000`):
   ```bash
   npm run dev
   ```
5. Build for production:
   ```bash
   npm run build
   npm start
   ```

---

## 3. Firebase Configuration & Security Rules
- Project Config: `firebase-applet-config.json` (Project ID: `sh-miracle-naturals`).
- Authentication Policy:
  - **Store Customers**: May sign in via Google OAuth (`users/{uid}`) or order directly as guests.
  - **Admin Panel**: **Email & Password ONLY** (`sign_in_provider == 'password'`). Google OAuth is strictly blocked for admin login and all `/api/admin/*` endpoints.
- Firestore Collections Added:
  - `/aiDrafts/{draftId}` — Draft, approved, rejected, and archived AI product drafts (password-authenticated Admin/Owner access only).
  - `/aiApprovalLogs/{logId}` — Append-only immutable approval, rejection, cancellation, emergency-stop, and Master Permission switch activity logs (`update, delete: if false`).
- Deploy Rules:
  - Always lint before deploying: `npx eslint firestore.rules`
  - Deploy rules after updates using Firebase rules deployment.

---

## 4. Using the AI Product Upload Agent
Open **Admin Console → AI Product Agent** (`AI پروڈکٹ ایجنٹ`).

### Safety First: Master Permission Switch & Emergency Stop
- **Master Permission Switch (Default: ON)**:
  - **ON**: Owner-controlled mode. Every write, image edit, optimize, WebP conversion, extract, save draft, approve, delete, or publish shows an explicit confirmation modal disclosing:
    1. Exact action to perform
    2. Affected product / image
    3. Exact proposed changes
    4. Whether it impacts the live website (Yes/No)
    5. Whether the action is reversible (Yes/No)
  - **OFF**: Read-only safety lock. You may still preview drafts, run read-only Gemini inspection, and check duplicates, while ALL writes, edits, uploads, saves, deletes, and live publishes are blocked both in the UI and on `/server.ts` (`403 Forbidden`).
- **STOP ALL AI ACTIONS (Emergency Stop)**:
  - Immediately aborts running API requests (`AbortController`), pauses queued batch jobs, preserves original photographs & existing catalog data untouched, and records an `"interrupted"` log entry.

### Batch Processing (1 to 500+ Product Photos)
1. Use **Select Single / Multiple Images**, drag-and-drop, or **Select Product Folder** (`webkitdirectory`).
2. Supported formats: **JPG, JPEG, PNG, WebP** (max 10 MB per image).
3. Duplicate detection automatically flags matching SHA-256 hashes, matching filenames, or matching catalog product names.
4. Configure chunk size (10 / 20 / 35 / 50 images per chunk) and click **Analyze Pending Batch**. Failed items can be retried cleanly with **Retry Failed**.

### Strict Honesty Rules & Bilingual Output
Gemini (`gemini-4-hydrogen` via server-side `@google/genai`) inspects ONLY what is visible on the product photograph and extracts:
- **English**: Product Name, Short & Long Descriptions, Existing Category match (never creates duplicate categories), Subcategory, Tags, Search Keywords, SEO Title, Meta Description, SEO Keywords, URL Slug, and Image Alt Text.
- **Urdu (اردو)**: Product Name, Short Description, Long Description, and Image Alt Text.
- **Strictly Never Invented**: Prices, discounts, stock quantities, hidden ingredients, unprinted net weights, fake certifications, expiry dates, medical cures, or customer reviews. Missing data is listed clearly for manual Owner verification.

### Product Image & Text Separation + 10 Image Controls
- Product images always render inside clean, dedicated photography frames with zero promotional stickers, prices, or text overlaid on top of images.
- If an uploaded image is a promotional ad/flyer with overlaid text (`hasTextOverlayOrAd`), you are prompted to choose **Keep Original Image** or **Extract Product Only** after confirmation.
- **10 Individual Image Controls** (Original file is always preserved untouched):
  1. `Analyze Image`
  2. `Generate Product Details`
  3. `Extract Product Only`
  4. `Optimize File Size`
  5. `Convert to WebP`
  6. `Edit Image`
  7. `Replace Image`
  8. `Preview Image` (Original vs Active side-by-side)
  9. `Approve Image`
  10. `Restore Original`

### Draft -> Approve -> Publish Workflow
- New items enter preview only -> **Save Draft** (hidden from storefront) -> **Approve Draft** -> **Publish to Live Store** (requires Owner-verified Sale Price > 0 PKR and final confirmation).

---

## 5. Exporting Project Backup & Updated ZIP
Open **Tab 4: Download ZIP & Setup Guide** inside the AI Product Agent section to download:
- `sh-miracle-naturals-updated.zip` (served securely to authenticated Owner/Manager sessions via `/api/admin/export-zip`)
- Drafts & Approval Activity Log JSON backup

---

## 6. Netlify Deployment Guide (`https://sh-naturals.netlify.app/`)
Because dragging only `dist/` to Netlify deploys static HTML without backend endpoints, always deploy the complete project (or connect the Git repository) so Netlify builds and deploys `netlify/functions/` via `netlify.toml`:
1. Ensure `netlify.toml` and `netlify/functions/` (`health.mjs`, `agent-chat.mjs`, `ai-analyze-image.mjs`) are present in your project root.
2. In Netlify Dashboard → **Site configuration → Environment variables**, add:
   - `GEMINI_API_KEY` = your Google Gemini API key
3. Trigger a fresh Netlify build/deploy (`npm run build`, publish `dist`, functions `netlify/functions`).
4. Verify live endpoints:
   - `GET https://sh-naturals.netlify.app/api/health` returns JSON `{ "status": "ok", "runtime": "netlify-functions", "geminiConfigured": true }`.
   - Customer Herbal AI Chat (`/api/agent/chat`) and Admin AI Product Upload Agent (`/api/admin/ai-agent/analyze-image`) both run live without static-only 404s.
5. Product drafts & approval logs on Netlify persist securely in Firebase Firestore (`/aiDrafts` & `/aiApprovalLogs`) under Email/Password authenticated admin accounts.

---

## 7. Manual Steps & Credentials Checklist
1. Ensure `GEMINI_API_KEY` is configured in **Settings → Secrets** (for AI Studio) and **Netlify Environment Variables** (for `sh-naturals.netlify.app`).
2. Verify Firebase Console → Authentication → Sign-in method has **Email/Password** enabled for Admin access (`alijang6629@gmail.com`).
3. Verify `ADMIN_PASSCODE` or claimed admin credentials on Express `/server.ts` if self-hosting outside Firebase static mode.
