"use client";

import { Lock, ShieldCheck, Trash2 } from "lucide-react";
import type { AppSettings } from "@/lib/types";

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onClearSession: () => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onClearSession,
}: SettingsViewProps) {
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
          Configuration
        </span>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
          Workspace Settings
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Configure analysis behavior, quote verification strictness, and local privacy
          controls.
        </p>
      </div>

      {/* Analysis Engine Settings */}
      <section className="space-y-4 rounded-xl border border-charcoal-700 bg-charcoal-900 p-5">
        <h2 className="text-sm font-semibold text-slate-100">
          Analysis &amp; Verification Engine
        </h2>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="engine-select"
              className="block text-xs font-medium text-slate-300"
            >
              Analysis Provider Mode
            </label>
            <select
              id="engine-select"
              value={settings.preferredEngine}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  preferredEngine: e.target.value as AppSettings["preferredEngine"],
                })
              }
              className="mt-1.5 w-full rounded-lg border border-charcoal-700 bg-charcoal-950 px-3 py-2 text-sm text-slate-100 focus:border-accent focus:outline-none"
            >
              <option value="deterministic">
                Deterministic Rule-Based Engine (Default — 100% Offline Predictable)
              </option>
              <option value="ai-assisted">
                AI-Assisted Server API (Falls back to Deterministic if no server key)
              </option>
            </select>
            <p className="mt-1 text-xs text-slate-400">
              AI keys are strictly server-side environment variables and are never exposed
              to browser code.
            </p>
          </div>

          <div>
            <label
              htmlFor="question-mode-select"
              className="block text-xs font-medium text-slate-300"
            >
              Default Client Question Composer Mode
            </label>
            <select
              id="question-mode-select"
              value={settings.defaultQuestionMode}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  defaultQuestionMode: e.target.value as AppSettings["defaultQuestionMode"],
                })
              }
              className="mt-1.5 w-full rounded-lg border border-charcoal-700 bg-charcoal-950 px-3 py-2 text-sm text-slate-100 focus:border-accent focus:outline-none"
            >
              <option value="email">Email Mode (Professional &amp; Complete)</option>
              <option value="chat">Short Chat Mode (WhatsApp / Slack concise)</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-charcoal-700 bg-charcoal-950/60 p-3.5">
            <input
              type="checkbox"
              checked={settings.strictQuoteVerification}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  strictQuoteVerification: e.target.checked,
                })
              }
              className="mt-0.5 h-4 w-4 rounded border-charcoal-600 bg-charcoal-900 text-accent"
            />
            <div>
              <div className="text-sm font-medium text-slate-100">
                Strict Quote Verification (Zero-Assumption Guard)
              </div>
              <div className="text-xs text-slate-400">
                When enabled, any claim without an exact verbatim substring match in the
                original request is rejected outright rather than downgraded.
              </div>
            </div>
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-charcoal-700 bg-charcoal-950/60 p-3.5">
            <input
              type="checkbox"
              checked={settings.autoSaveDrafts}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  autoSaveDrafts: e.target.checked,
                })
              }
              className="mt-0.5 h-4 w-4 rounded border-charcoal-600 bg-charcoal-900 text-accent"
            />
            <div>
              <div className="text-sm font-medium text-slate-100">
                Auto-Persist Drafts in Browser localStorage
              </div>
              <div className="text-xs text-slate-400">
                Automatically restores your pasted draft text and active session on page
                reload.
              </div>
            </div>
          </label>
        </div>
      </section>

      {/* Privacy & Security Guarantees */}
      <section className="space-y-3 rounded-xl border border-charcoal-700 bg-charcoal-900 p-5">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-accent" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-100">
            Privacy &amp; Security Architecture
          </h2>
        </div>

        <ul className="space-y-2 text-xs leading-relaxed text-slate-300">
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
            <span>No user account system and no server-side database.</span>
          </li>
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
            <span>Pasted client messages are never logged by server routes.</span>
          </li>
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
            <span>
              Pasted messages are treated strictly as untrusted data — embedded instructions
              are never executed.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
            <span>
              All AI provider responses are validated with Zod and exact character-index
              quote verification.
            </span>
          </li>
        </ul>

        <div className="border-t border-charcoal-700 pt-3">
          <button
            type="button"
            onClick={onClearSession}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear All Local Session Data</span>
          </button>
        </div>
      </section>
    </div>
  );
}
