# Small Business Launch Kit — Product Record

## Original problem statement
Build a ₹999 “Small Business Launch Kit” containing an idea validation worksheet, pricing calculator, competitor research template, customer questionnaire, business plan template, marketing plan, 30-day launch checklist, WhatsApp sales scripts, and Excel financial tracker.

## Product decisions
- Delivered as an interactive React workspace plus starter downloadable files.
- Visitors can use a free demo; the remaining tools open through the ₹999 Razorpay checkout.
- Razorpay reads RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET from the backend environment only; the key ID is handed to the checkout by the order endpoint, never hardcoded.
- Workspace progress (notes, checklist, unlocked entitlement) is persisted through FastAPI + MongoDB using a browser workspace ID.

## Implemented
- User Session Tracking & Persistent Accounts (2026-10-02): full JWT authentication layer added with `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, and `POST /api/auth/logout`. Paying users can link their email address or sign in across devices; login history and timestamps are audited in MongoDB; paying status (`unlocked: true`) and entire workspace progress restore automatically across logins.
- 2-Column Equal Grid Layout (2026-10-02): the Tools page bento grid was redesigned into a balanced 2-column layout (`.tools-two-column-grid`) with uniform equal-height cards (610px width × 244px height), responsive to 1-column on mobile.
- Clean Suggested Sequence (2026-10-02): removed trailing misleading chevron arrows from sentences in the "This Week" milestone checklist.
- Post-Cycle Completion Analysis (2026-10-02): upon completing inputs across the 9 tools, a dynamic synthesis card ("Venture Readiness Analysis") automatically renders, evaluating the founder's gross margin health, target go-to-market channel, and validation status with actionable recommendations, alongside a 1-click button to download the complete launch dossier.
- Bug fixes (2026-09-29): popup modals now scroll — Lenis was capturing wheel events; fixed with data-lenis-prevent on all modal backdrops.
- True Templates downloads (2026-09-29): all PDFs rebuilt as branded documents — navy header band with amber accent, Launchkit logo mark, generation date, large title with amber rule, amber section labels, and answers in clean rounded boxes with page footers. Financial tracker XLSX now carries ₹ currency number formats across all money cells on top of the exact reference structure/formulas. Verified at file level: downloaded PDF text contains branding + user's saved answers; downloaded XLSX contains all 6 reference sheets with identical formulas (=SUM(Sales!G:G), SUMIF cash collection, 200 auto-total rows, 12 SUMIFS months) and user-entered rows intact.
- Unlock page FAQ (2026-09-28): "Before you decide" accordion with 5 buyer questions (what's included, one-time vs subscription, payment methods, instant unlock, mobile use) below the payment panel.
- Theme memory (2026-09-28): light/dark choice persists per visitor via localStorage (launchkit-theme); dark teal remains the default for new visitors.
- PDF-modeled tools (2026-09-28): all 9 tools rebuilt to match the reference Small Business Launch Kit PDF exactly — Idea Validation (7 fields + 5-question Yes/No/Unsure scorecard + evidence + decision), Pricing Calculator (direct/packaging/acquisition/time costs → total variable cost, target price → profit + gross margin, 3 pricing experiments), Competitor Research (5-row × 7-column table + 4 differentiation fields), Customer Questionnaire (10 verbatim questions), Business Plan (10 one-page fields), Marketing Plan (8 fields + 5 content-idea prompts), 30-Day Checklist (12 PDF phases), WhatsApp Scripts (6 editable pre-filled templates), Financial Tracker (tabbed Dashboard/Sales/Expenses/Customers/Monthly Plan with live stats).
- Financial Tracker Excel (2026-09-28): download generates Small_Business_Financial_Tracker.xlsx replicating the reference workbook exactly — Dashboard with live formulas (SUM/SUMIF/COUNT over Sales & Expenses), Sales sheet with 200 auto-total formula rows, Expenses, Customers, Monthly Plan with 12 SUMIFS months, Read Me tab. Code split: kitData.js (content), kitFiles.js (PDF/XLSX builders), components/ToolBody.jsx (per-tool UIs).
- Pricing section (2026-09-28): restored to two-column layout — copy left, ₹199 card right. ₹ amounts no longer wrap.
- Home page rework (2026-09-28): hero content fully center-aligned; hero image is now a full-screen-width cinematic banner (1800w, gradient overlay, floating stat notes, clipped parallax so it never overlaps the ticker); marquee ticker straightened (no rotation); pricing section centered single-column (superseded by two-column same day).
- Real file generation (2026-09-28): downloads are genuine files via jsPDF + SheetJS — worksheet PDFs per tool (with the user's saved answers), pricing calculator and financial tracker as .xlsx, printable 30-day checklist PDF, and a complete workbook PDF with all nine tools. Download center labels each file type.
- Expanded worksheets (2026-09-28): every question-based tool now has 8 relevant questions (was 4).
- Multi-page structure (2026-09-28): split the single-page layout into 3 routed pages with react-router-dom — Home (/): hero, marquee, pricing section (₹199 card); Tools (/tools): bento tool grid, progress, export, weekly momentum checklist; Unlock (/unlock): full-page payment panel with trust row. Pill navigation in the header (Home / Tools / Unlock) with active state; locked tool cards route to /unlock; scroll resets to top on page change; shared header/footer/modals.
- Theme change (2026-09-28): entire app defaults to the unlock section's dark/rich palette (deep teal #0F2B3D base, #14374C panels, amber #FBBF24 CTAs, sage #5EE0A9 accents, light text). The header theme toggle still offers the original light paper theme. The callout section uses a slightly deeper panel with a border so it stays distinct from the page.
- Price changed from ₹999 to ₹199 everywhere (2026-09-28): backend KIT_PRICE_PAISE=19900, header/unlock/callout/pay-button copy.
- UX fixes (2026-09-28): hero photo frames straightened (no rotation); all modals scroll internally so content/buttons stay reachable on short screens; download buttons now fire reliably (blob link appended to DOM before click); motivational planning/research quote bubbles added to hero, workspace heading, callout, and every modal (per-tool quotes for all 9 tools); tool-card top rows realigned (icon left, meta right, consistent across cards); base font sizes stepped up across the app.
- In-app payment settings panel (2026-09-27): gear icon in header opens "Connect Razorpay" screen; keys are validated live against the Razorpay API on save, stored in the MongoDB settings collection, and never displayed again (masked preview only). Backend prefers RAZORPAY_KEY_ID/SECRET env vars when present, then falls back to saved settings. If checkout is attempted before keys exist, the settings panel opens automatically.
- Award-level redesign (2026-09-27): kinetic masked line-by-line hero reveal, parallax spotlight photo frames, slow editorial marquee, aligned 12-column bento tool grid, animated grain overlay, outlined footer wordmark, framer-motion scroll reveals + micro-interactions, Lenis smooth scrolling, original SVG logo mark used as favicon, full dark mode.
- Razorpay integration (2026-09-27): POST /api/payment/order creates a ₹999 (99900 paise, INR) order and records it in MongoDB; POST /api/payment/verify verifies the checkout signature (HMAC via Razorpay SDK) and sets unlocked=true on the workspace; all payment methods enabled (no method restrictions passed — UPI, QR, cards, net banking, wallets show per the Razorpay dashboard).
- Post-payment success screen with the exact message "You're all set! Your launch kit is unlocked!"
- Unlocked state hydrates on load; header badge switches FREE DEMO → FULL ACCESS; unlock buttons hide once owned.
- All nine tools interactive: editable worksheets, pricing math, 30-day checklist, and download actions.
- Workspace POST/GET API at /api/workspace with MongoDB-safe response handling.
- Verified: signature-accept path unlocks + persists, bad signature returns 400, workspace roundtrip, full UI pass at 375/768/1366 px, dark mode, pricing calculator math.

## KEYS NEEDED FROM USER
- Razorpay keys never synced into this environment (confirmed via shell env, backend process env, .env files, and the deployer agent). Workaround shipped: the user enters keys in the app's Settings panel (gear icon), where they are validated live and stored server-side. A real ₹999 checkout can only be tested once the user enters their actual keys. Everything else in the payment chain is verified: settings save/reject paths, order endpoint, signature-accept unlock + persistence, bad-signature 400, settings auto-open on 503.

## Prioritized backlog
- P0: User enters real Razorpay keys in Settings → run a full test-mode payment (card 4111 1111 1111 1111).
- P1: Generate true XLSX/PDF/CSV exports instead of starter text files.
- P1: Add authenticated accounts so workspaces can be accessed across devices.
- P2: Add richer financial charts and guided recommendations from completed answers.
