# DISCLOSURES — MORDEN WARFARE

This document lists external services, runtime dependencies, data handling practices, and security boundaries used by **MORDEN WARFARE**.

## 1. Data Storage & Privacy

- **No Account System / No Server Database:** MORDEN WARFARE does not create user accounts, authenticate users, or persist project data in any server-side database.
- **Browser `localStorage`:** Draft inputs, analysed sessions, saved briefs, and workspace preferences are stored locally in your browser's `localStorage` (`morden_warfare_*_v1` keys). Using **Clear Session** removes all locally stored session data immediately.
- **No Message Logging:** The `/api/analyze` route processes submitted text in memory only and does not log pasted client messages.
- **Untrusted Data Boundary:** Pasted client messages are processed strictly as untrusted string data. Embedded instructions or prompt-injection attempts inside pasted messages are never executed.

## 2. Optional External AI Services

- **Default Mode (`deterministic`):** Runs completely locally using deterministic classification rules, a vague-term dictionary, and exact substring quote verification. Zero external network requests are made to AI providers.
- **Optional AI-Assisted Mode (`AI_PROVIDER=openai` / `openai-compatible`):**
  - Only active when explicitly configured via server-side environment variables (`AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`, `AI_BASE_URL`) and enabled by the user in Settings.
  - API keys are read strictly on the server (`src/lib/ai-provider.ts`) and are never sent to browser code.
  - Any external AI response is validated using Zod (`AIProviderResponseSchema`) and verified verbatim against the original client message (`verifyAndSanitizeAuditItems`). Claims lacking an exact quote match are rejected or downgraded, and failures safely fall back to the deterministic engine.

## 3. Fonts & Runtime Dependencies

- **Google Fonts (`next/font/google`):** Loads `Inter` and `JetBrains Mono` at build/render time via Next.js font optimization.
- **Core npm Packages:**
  - `next` (v15) — Full-stack React framework
  - `react` & `react-dom` (v19) — UI rendering
  - `lucide-react` — Iconography
  - `zod` — Runtime schema validation
  - `tailwindcss`, `postcss`, `autoprefixer` — Styling
  - `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`, `@vitejs/plugin-react` — Automated testing (devDependencies only)
