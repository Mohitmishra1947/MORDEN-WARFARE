"use client";

import {
  Activity,
  ArrowRight,
  BookmarkCheck,
  FilePlus2,
  HelpCircle,
  Radar,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { SAMPLE_REQUESTS } from "@/lib/samples";
import type { ProjectSession } from "@/lib/types";

interface DashboardViewProps {
  sessions: ProjectSession[];
  onStartNew: () => void;
  onLoadSampleAndAnalyze: (text: string) => void;
  onOpenSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
}

export function DashboardView({
  sessions,
  onStartNew,
  onLoadSampleAndAnalyze,
  onOpenSession,
  onDeleteSession,
}: DashboardViewProps) {
  const totalAnalyzed = sessions.length;
  const savedBriefs = sessions.filter((s) => s.saved).length;
  const averageReadiness =
    totalAnalyzed > 0
      ? Math.round(
          sessions.reduce((sum, s) => sum + s.radar.overallScore, 0) /
            totalAnalyzed
        )
      : null;
  const outstandingQuestions = sessions.reduce(
    (sum, s) => sum + s.questions.filter((q) => !q.resolved).length,
    0
  );

  const recentSessions = [...sessions]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="mw-reveal mw-stagger-1 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
            Overview
          </span>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
            Workspace Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Zero-Assumption Contract overview across your analysed client requests.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartNew}
          className="mw-interactive inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
        >
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          <span>New Analysis</span>
        </button>
      </div>

      {/* 12-Column KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
        <div className="mw-reveal mw-stagger-1 rounded-xl border border-charcoal-700 bg-charcoal-900 p-4 sm:col-span-6 xl:col-span-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Total Analysed Requests</span>
            <Activity className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-50">
            {totalAnalyzed}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Stored locally in this browser
          </p>
        </div>

        <div className="mw-reveal mw-stagger-2 rounded-xl border border-charcoal-700 bg-charcoal-900 p-4 sm:col-span-6 xl:col-span-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Saved Briefs</span>
            <BookmarkCheck className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-50">
            {savedBriefs}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Explicitly saved project drafts
          </p>
        </div>

        <div className="mw-reveal mw-stagger-3 rounded-xl border border-charcoal-700 bg-charcoal-900 p-4 sm:col-span-6 xl:col-span-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Average Readiness Score</span>
            <Radar className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-50">
            {averageReadiness !== null ? `${averageReadiness}/100` : "—"}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {averageReadiness !== null
              ? "Across all analysed requests"
              : "Run an analysis to calculate"}
          </p>
        </div>

        <div className="mw-reveal mw-stagger-4 rounded-xl border border-charcoal-700 bg-charcoal-900 p-4 sm:col-span-6 xl:col-span-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Outstanding Questions</span>
            <HelpCircle className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-50">
            {outstandingQuestions}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Unresolved P0/P1/P2 clarifications
          </p>
        </div>
      </div>

      {/* Recent Projects or Meaningful Empty State */}
      {recentSessions.length === 0 ? (
        <div className="mw-reveal mw-stagger-5 rounded-2xl border border-charcoal-700 bg-charcoal-900 p-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-md border border-accent/30 bg-accent/10 px-2.5 py-1 text-xs font-medium text-blue-300">
              <ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span>Ready immediately — no sign-up required</span>
            </div>
            <h2 className="text-lg font-semibold text-slate-100">
              No analysed client requests yet
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
              Paste any informal WhatsApp, email, or chat request into{" "}
              <strong className="text-slate-200">MORDEN WARFARE</strong> to extract
              evidence-backed requirements, compute a Scope Risk Radar score, and generate
              prioritised client clarification questions.
            </p>

            <div className="pt-2">
              <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                Or start instantly with a realistic sample request:
              </p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                {SAMPLE_REQUESTS.map((sample, idx) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => onLoadSampleAndAnalyze(sample.text)}
                    className={`mw-interactive mw-reveal mw-stagger-${idx + 1} group flex flex-col justify-between rounded-xl border border-charcoal-700 bg-charcoal-950/70 p-4 text-left hover:border-accent/60 hover:bg-charcoal-850 md:col-span-4`}
                  >
                    <div>
                      <span className="rounded border border-accent/30 bg-accent/10 px-2 py-0.5 font-mono text-[10px] font-medium text-blue-300">
                        {sample.channel}
                      </span>
                      <h3 className="mt-2.5 text-sm font-medium text-slate-100">
                        {sample.label}
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">{sample.summary}</p>
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-accent">
                      <span>Analyse sample</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="mw-reveal mw-stagger-5 rounded-2xl border border-charcoal-700 bg-charcoal-900">
          <div className="flex items-center justify-between border-b border-charcoal-700 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-100">Recent Projects</h2>
            <span className="font-mono text-xs text-slate-400">
              Showing {recentSessions.length} of {sessions.length}
            </span>
          </div>

          <div className="divide-y divide-charcoal-700/80">
            {recentSessions.map((session) => {
              const confirmedCount = session.auditItems.filter(
                (i) => i.status === "CONFIRMED"
              ).length;
              const openQuestions = session.questions.filter((q) => !q.resolved).length;

              return (
                <div
                  key={session.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-charcoal-850/60"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenSession(session.id)}
                        className="truncate text-left text-sm font-semibold text-slate-100 transition-colors hover:text-accent"
                      >
                        {session.title}
                      </button>
                      {session.saved && (
                        <span className="rounded border border-accent/30 bg-accent/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-blue-200">
                          Saved
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                      <span className="font-mono">
                        Readiness: {session.radar.overallScore}/100
                      </span>
                      <span>•</span>
                      <span>{confirmedCount} confirmed</span>
                      <span>•</span>
                      <span>{openQuestions} open questions</span>
                      <span>•</span>
                      <span>
                        Updated {new Date(session.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenSession(session.id)}
                      className="mw-interactive rounded-lg border border-charcoal-600 bg-charcoal-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-accent/50 hover:bg-charcoal-700"
                    >
                      Open Workspace
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSession(session.id)}
                      className="mw-interactive rounded-lg border border-charcoal-700 p-1.5 text-slate-400 hover:border-slate-500 hover:bg-charcoal-800 hover:text-slate-100"
                      aria-label={`Delete ${session.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
