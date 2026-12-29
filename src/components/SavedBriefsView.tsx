"use client";

import { useState } from "react";
import {
  BookmarkCheck,
  Check,
  Copy,
  Download,
  FilePlus2,
  Search,
  Trash2,
} from "lucide-react";
import { copyToClipboard, formatBriefForExport } from "@/lib/clipboard";
import type { ProjectSession } from "@/lib/types";

interface SavedBriefsViewProps {
  sessions: ProjectSession[];
  onOpenSession: (sessionId: string) => void;
  onUnsaveSession: (sessionId: string) => void;
  onStartNew: () => void;
}

export function SavedBriefsView({
  sessions,
  onOpenSession,
  onUnsaveSession,
  onStartNew,
}: SavedBriefsViewProps) {
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const savedSessions = sessions
    .filter((s) => s.saved)
    .filter((s) =>
      query.trim()
        ? s.title.toLowerCase().includes(query.trim().toLowerCase()) ||
          s.rawRequest.toLowerCase().includes(query.trim().toLowerCase())
        : true
    )
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  const handleCopy = async (session: ProjectSession) => {
    const ok = await copyToClipboard(formatBriefForExport(session, session.brief));
    if (ok) {
      setCopiedId(session.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleExport = (session: ProjectSession) => {
    const text = formatBriefForExport(session, session.brief);
    const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${session.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "brief"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
            Archive
          </span>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
            Saved Briefs
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Evidence-backed briefs saved locally in your browser.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter saved briefs..."
            className="w-full rounded-lg border border-charcoal-700 bg-charcoal-900 py-2 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      {savedSessions.length === 0 ? (
        <div className="rounded-xl border border-charcoal-700 bg-charcoal-900 p-8 text-center">
          <BookmarkCheck className="mx-auto h-8 w-8 text-slate-500" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-slate-100">
            {query.trim() ? "No matching saved briefs" : "No saved briefs yet"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-400">
            {query.trim()
              ? "Try clearing your search filter."
              : "Analyse a client request and click \"Save Brief\" in the Draft Brief tab to store it here."}
          </p>
          {!query.trim() && (
            <button
              type="button"
              onClick={onStartNew}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white hover:bg-accent-hover"
            >
              <FilePlus2 className="h-4 w-4" />
              <span>Start New Analysis</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          {savedSessions.map((session, idx) => {
            const openQuestions = session.questions.filter((q) => !q.resolved).length;
            const confirmedCount = session.auditItems.filter(
              (i) => i.status === "CONFIRMED"
            ).length;

            return (
              <div
                key={session.id}
                className={`mw-reveal mw-stagger-${Math.min(6, idx + 1)} flex flex-col justify-between rounded-2xl border border-charcoal-700 bg-charcoal-900 p-5 md:col-span-6`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-base font-semibold text-slate-100">
                      {session.title}
                    </h2>
                    <span className="shrink-0 rounded border border-accent/30 bg-accent/10 px-2 py-0.5 font-mono text-xs text-blue-300">
                      {session.radar.overallScore}/100
                    </span>
                  </div>

                  <p className="mt-2 line-clamp-2 text-xs text-slate-400">
                    {session.brief.projectOverview}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-400">
                    <span className="rounded bg-charcoal-850 px-2 py-0.5">
                      {confirmedCount} confirmed
                    </span>
                    <span className="rounded bg-charcoal-850 px-2 py-0.5">
                      {openQuestions} open questions
                    </span>
                    <span className="rounded bg-charcoal-850 px-2 py-0.5">
                      Saved {new Date(session.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-charcoal-700 pt-3">
                  <button
                    type="button"
                    onClick={() => onOpenSession(session.id)}
                    className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
                  >
                    Open Brief
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(session)}
                      className="inline-flex items-center gap-1 rounded-lg border border-charcoal-700 bg-charcoal-850 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-charcoal-800"
                    >
                      {copiedId === session.id ? (
                        <Check className="h-3.5 w-3.5 text-accent" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedId === session.id ? "Copied" : "Copy"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleExport(session)}
                      className="inline-flex items-center gap-1 rounded-lg border border-charcoal-700 bg-charcoal-850 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-charcoal-800"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>.md</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onUnsaveSession(session.id)}
                      className="rounded-lg border border-charcoal-700 p-1.5 text-slate-400 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
                      aria-label={`Remove ${session.title} from saved briefs`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
