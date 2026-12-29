# MORDEN WARFARE

**MORDEN WARFARE** is a project-brief intelligence workspace for freelancers and independent developers. It converts informal client messages from WhatsApp, email, or chat into structured, evidence-backed project briefs.

## Core Principle: Zero-Assumption Contract

- **Never fabricate or assume requirements.**
- Every **CONFIRMED** or **UNCLEAR** requirement is linked to an exact verbatim quote and 0-based `[startIndex, endIndex]` character span from the original client message.
- Unsupported claims that do not match the original text verbatim are automatically rejected or downgraded.
- Unmentioned sections default to **"To be confirmed"** in the generated project brief.

## Features

- **Immediate Workspace Access:** No sign-up, no accounts, and no server-side database. Drafts and saved briefs persist in browser `localStorage`.
- **Client Request Input:** 10,000-character editor with live counter, 3 realistic sample requests, exact text preservation, and an inline privacy notice.
- **Hybrid Analysis Engine:** Deterministic rule-based extraction + vague-term dictionary, paired with a provider-independent server-side AI adapter (`/api/analyze`) validated with Zod and exact quote verification.
- **Scope Risk Radar (0–100):** Transparent, deterministic scoring across 6 weighted dimensions (*Deliverables*, *Features*, *Content & Assets*, *Timeline*, *Constraints*, *Definition of Done*) with hexagonal radar visualization.
- **Split-Pane Requirements Audit:** Click any audit item to highlight its exact verbatim quote inside the original message, or switch to **Draft Brief** and **Client Questions**.
- **Editable Project Brief & Verified Deliverables Checklist:** Edit any section, save/restore drafts, copy or export `.md`, and track only verified confirmed or manually confirmed deliverables.
- **Prioritised Client Question Composer:** `P0 — Blocker`, `P1 — Scope`, and `P2 — Handoff` questions with **Email Mode** and **Short Chat Mode**, inline editing, resolve/promote controls, and one-click copy.
- **Follow-up Reply Resolution:** Paste a client's reply to detect potential answers against open questions. Users must explicitly approve or reject each proposed update before anything is promoted to `CONFIRMED`.
- **Dashboard & Saved Briefs:** Track total analysed requests, saved briefs, average readiness score, outstanding questions, and recent projects.

## Tech Stack

- Next.js 15 (App Router)
- React 19 + TypeScript
- Tailwind CSS
- Lucide React (`lucide-react`)
- Zod (`zod`)
- Vitest + React Testing Library

## Project Structure

```text
├── .env.example
├── DISCLOSURES.md
├── package.json
├── src/
│   ├── app/
│   │   ├── api/analyze/route.ts       # Server-side analysis endpoint (no message logging)
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── ClientQuestionsTab.tsx     # P0/P1/P2 composer & follow-up reply approval
│   │   ├── DashboardView.tsx          # Metrics & recent projects
│   │   ├── DraftBriefTab.tsx          # Editable brief & verified deliverables checklist
│   │   ├── SavedBriefsView.tsx        # Saved briefs management & Markdown export
│   │   ├── ScopeRiskRadarCard.tsx     # 6-dimension readiness radar & scoring formula
│   │   ├── SettingsView.tsx           # Engine, strictness & privacy controls
│   │   ├── Sidebar.tsx                # Navigation, MORDEN WARFARE branding & Clear Session
│   │   ├── SplitPaneAudit.tsx         # Synchronized source quote highlighter & tabs
│   │   ├── StatusBadge.tsx            # Accessible non-color-only badges
│   │   └── WorkspaceApp.tsx           # Main workspace state & localStorage persistence
│   └── lib/
│       ├── ai-provider.ts             # Provider-independent server-side AI adapter + fallback
│       ├── analysis-engine.ts         # Deterministic rule-based extraction engine
│       ├── brief-builder.ts           # Brief, checklist & question generation
│       ├── clipboard.ts               # Clipboard & Markdown export formatting
│       ├── followup-parser.ts         # Follow-up reply matching without silent mutation
│       ├── quote-verifier.ts          # Exact quote & character index verification
│       ├── risk-radar.ts              # Deterministic 0-100 Scope Risk Radar scorer
│       ├── samples.ts                 # 3 realistic sample client requests & replies
│       ├── schemas.ts                 # Zod schemas for validation
│       ├── session-builder.ts         # Session creation & reply promotion helpers
│       ├── storage.ts                 # Browser localStorage persistence
│       ├── types.ts                   # Core TypeScript domain types
│       └── vague-terms.ts             # Ambiguous & conditional phrase dictionary
└── tests/
    ├── analysis-and-verification.test.ts
    ├── followup-and-clipboard.test.ts
    ├── risk-radar-and-brief.test.ts
    ├── setup.ts
    └── workspace-ui.test.tsx
```

## Setup & Development

1. Install dependencies:
   ```bash
   npm install
   ```

2. (Optional) Configure server-side AI enhancement by copying `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   By default (`AI_PROVIDER=deterministic`), MORDEN WARFARE runs 100% locally with the deterministic engine and requires no API key.

3. Run the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Verification Commands

```bash
npm test         # Run unit & UI tests with Vitest
npm run typecheck
npm run lint
npm run build       # Build full-stack production bundle
npm run build:pages # Build static export (out/) for GitHub Pages
```

## Deploying to GitHub Pages

1. Push the repository to GitHub (includes `.github/workflows/deploy.yml`).
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions** (instead of "Deploy from a branch", which renders `README.md`).
4. The workflow builds the Next.js static export into `out/` and publishes the live website to `https://<username>.github.io/MORDEN-WARFARE/`.
