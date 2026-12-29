"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  Eraser,
  FileSearch,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { runDeterministicAnalysis } from "@/lib/analysis-engine";
import { buildInitialBrief } from "@/lib/brief-builder";
import { analyzeFollowUpReply } from "@/lib/followup-parser";
import { calculateScopeRiskRadar } from "@/lib/risk-radar";
import { SAMPLE_REQUESTS } from "@/lib/samples";
import { applyReplyDecision, createProjectSession } from "@/lib/session-builder";
import {
  clearAllSessionStorage,
  DEFAULT_SETTINGS,
  loadActiveSessionId,
  loadDraftInput,
  loadSessions,
  loadSettings,
  saveActiveSessionId,
  saveDraftInput,
  saveSessions,
  saveSettings,
} from "@/lib/storage";
import type {
  AppSettings,
  AuditItem,
  ClientQuestion,
  DeliverableTask,
  EditableBrief,
  NavSection,
  ProjectSession,
} from "@/lib/types";
import { useScrollMotion } from "@/lib/use-scroll-motion";
import { DashboardView } from "./DashboardView";
import { SavedBriefsView } from "./SavedBriefsView";
import { ScopeRiskRadarCard } from "./ScopeRiskRadarCard";
import { SettingsView } from "./SettingsView";
import { Sidebar } from "./Sidebar";
import { SplitPaneAudit } from "./SplitPaneAudit";
import { WebGLHero } from "./WebGLHero";

const MAX_CHARS = 10000;

export function WorkspaceApp() {
  const [hydrated, setHydrated] = useState(false);
  const [activeNav, setActiveNav] = useState<NavSection>("analyze");
  const [sessions, setSessions] = useState<ProjectSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [draftInput, setDraftInput] = useState("");
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisNotice, setAnalysisNotice] = useState<string | null>(null);

  const editorRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollMotion = useScrollMotion();

  useEffect(() => {
    const loadedSettings = loadSettings();
    const loadedSessions = loadSessions();
    const loadedActiveId = loadActiveSessionId();
    const loadedDraft = loadDraftInput();

    setSettings(loadedSettings);
    setSessions(loadedSessions);
    setActiveSessionId(loadedActiveId);
    setDraftInput(loadedDraft);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveSessions(sessions);
  }, [sessions, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveActiveSessionId(activeSessionId);
  }, [activeSessionId, hydrated]);

  useEffect(() => {
    if (!hydrated || !settings.autoSaveDrafts) return;
    saveDraftInput(draftInput);
  }, [draftInput, settings.autoSaveDrafts, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveSettings(settings);
  }, [settings, hydrated]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? null,
    [sessions, activeSessionId]
  );

  const updateActiveSession = (updater: (s: ProjectSession) => ProjectSession) => {
    if (!activeSessionId) return;
    setSessions((prev) =>
      prev.map((s) => (s.id === activeSessionId ? updater(s) : s))
    );
  };

  const handleAnalyze = async (overrideText?: string) => {
    const rawRequest = overrideText !== undefined ? overrideText : draftInput;
    if (overrideText !== undefined) {
      setDraftInput(overrideText);
    }

    setIsAnalyzing(true);
    setAnalysisNotice(null);

    try {
      let auditItems: AuditItem[];
      let rejectedClaimsCount = 0;
      let inferredTitle = "Untitled Client Request";
      let engineUsed: "deterministic" | "ai-assisted" = "deterministic";

      if (settings.preferredEngine === "ai-assisted") {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rawRequest,
            mode: "ai-assisted",
            strictQuoteVerification: settings.strictQuoteVerification,
          }),
        });

        if (res.ok) {
          const data = (await res.json()) as {
            auditItems: AuditItem[];
            rejectedClaimsCount: number;
            inferredTitle: string;
            engineUsed: "deterministic" | "ai-assisted";
            providerNotice?: string;
          };
          auditItems = data.auditItems;
          rejectedClaimsCount = data.rejectedClaimsCount;
          inferredTitle = data.inferredTitle;
          engineUsed = data.engineUsed;
          if (data.providerNotice) {
            setAnalysisNotice(data.providerNotice);
          }
        } else {
          const fallback = runDeterministicAnalysis(
            rawRequest,
            settings.strictQuoteVerification
          );
          auditItems = fallback.auditItems;
          rejectedClaimsCount = fallback.rejectedClaimsCount;
          inferredTitle = fallback.inferredTitle;
        }
      } else {
        const result = runDeterministicAnalysis(
          rawRequest,
          settings.strictQuoteVerification
        );
        auditItems = result.auditItems;
        rejectedClaimsCount = result.rejectedClaimsCount;
        inferredTitle = result.inferredTitle;
      }

      const newSession = createProjectSession({
        title: inferredTitle,
        rawRequest,
        engineUsed,
        auditItems,
        rejectedClaimsCount,
      });

      setSessions((prev) => [newSession, ...prev]);
      setActiveSessionId(newSession.id);
      setActiveNav("analyze");
    } catch {
      const fallback = runDeterministicAnalysis(
        rawRequest,
        settings.strictQuoteVerification
      );
      const newSession = createProjectSession({
        title: fallback.inferredTitle,
        rawRequest,
        engineUsed: "deterministic",
        auditItems: fallback.auditItems,
        rejectedClaimsCount: fallback.rejectedClaimsCount,
      });
      setSessions((prev) => [newSession, ...prev]);
      setActiveSessionId(newSession.id);
      setActiveNav("analyze");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleClearInput = () => {
    setDraftInput("");
    setActiveSessionId(null);
    setAnalysisNotice(null);
  };

  const handleClearAllSessions = () => {
    clearAllSessionStorage();
    setSessions([]);
    setActiveSessionId(null);
    setDraftInput("");
    setAnalysisNotice(null);
    setActiveNav("analyze");
  };

  const handlePromoteQuestionAnswer = (
    questionId: string,
    confirmedAnswer: string
  ) => {
    updateActiveSession((session) => {
      const question = session.questions.find((q) => q.id === questionId);
      if (!question) return session;

      const newAuditItem: AuditItem = {
        id: `manual-promote-${questionId}-${Date.now()}`,
        category: question.category,
        status: "CONFIRMED",
        title: `Confirmed answer (${question.category.replace("_", " ")})`,
        detail: confirmedAnswer,
        quote: {
          text: confirmedAnswer,
          startIndex: 0,
          endIndex: confirmedAnswer.length,
          verified: true,
        },
        vagueTerms: [],
        reason: "Explicitly promoted by user from client clarification answer.",
        promotedFromReply: true,
      };

      const updatedAuditItems = [
        ...session.auditItems.filter(
          (i) =>
            i.id !== question.linkedAuditItemId &&
            !(i.category === question.category && i.status === "MISSING")
        ),
        newAuditItem,
      ];

      const updatedQuestions = session.questions.map((q) =>
        q.id === questionId
          ? { ...q, resolved: true, resolvedAnswer: confirmedAnswer }
          : q
      );

      const updatedDeliverables =
        question.category === "deliverables"
          ? [
              ...session.deliverables,
              {
                id: `deliv-promote-${questionId}`,
                text: confirmedAnswer,
                completed: false,
                quote: newAuditItem.quote,
                isManual: true,
              },
            ]
          : session.deliverables;

      return {
        ...session,
        updatedAt: new Date().toISOString(),
        auditItems: updatedAuditItems,
        questions: updatedQuestions,
        deliverables: updatedDeliverables,
        radar: calculateScopeRiskRadar(updatedAuditItems),
        brief: buildInitialBrief(updatedAuditItems),
      };
    });
  };

  const handleAnalyzeFollowUp = (replyText: string) => {
    updateActiveSession((session) => {
      const unresolved = session.questions.filter((q) => !q.resolved);
      const proposed = analyzeFollowUpReply(
        replyText,
        unresolved,
        session.auditItems
      );
      return {
        ...session,
        updatedAt: new Date().toISOString(),
        followUpRaw: replyText,
        proposedUpdates: proposed,
      };
    });
  };

  const savedCount = sessions.filter((s) => s.saved).length;
  const charRatio = Math.min(100, Math.round((draftInput.length / MAX_CHARS) * 100));

  return (
    <div className="flex min-h-screen flex-col bg-charcoal-950 text-slate-100 lg:flex-row">
      {/* Scroll-linked top progress rail in single electric blue accent */}
      <div
        aria-hidden="true"
        className="fixed left-0 right-0 top-0 z-50 h-0.5 bg-transparent"
      >
        <div
          className="h-full bg-accent transition-[width] duration-75"
          style={{ width: `${Math.round(scrollMotion.progress * 100)}%` }}
        />
      </div>

      <Sidebar
        activeNav={activeNav}
        onNavigate={setActiveNav}
        savedCount={savedCount}
        onClearSession={handleClearAllSessions}
      />

      <main className="flex-1 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl space-y-6">
          {activeNav === "dashboard" && (
            <DashboardView
              sessions={sessions}
              onStartNew={() => {
                setActiveNav("analyze");
              }}
              onLoadSampleAndAnalyze={(text) => {
                void handleAnalyze(text);
              }}
              onOpenSession={(id) => {
                const target = sessions.find((s) => s.id === id);
                if (target) {
                  setDraftInput(target.rawRequest);
                  setActiveSessionId(target.id);
                  setActiveNav("analyze");
                }
              }}
              onDeleteSession={(id) => {
                setSessions((prev) => prev.filter((s) => s.id !== id));
                if (activeSessionId === id) {
                  setActiveSessionId(null);
                }
              }}
            />
          )}

          {activeNav === "analyze" && (
            <div className="space-y-6">
              {/* WebGL Hero Header (12-Column Grid) */}
              <WebGLHero
                scrollProgress={scrollMotion.progress}
                scrollY={scrollMotion.scrollY}
                activeSession={activeSession}
                totalAnalyzed={sessions.length}
                onFocusEditor={() => {
                  editorRef.current?.focus();
                  editorRef.current?.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                  });
                }}
              />

              {/* Active Session Header Bar */}
              {activeSession && (
                <div className="mw-reveal flex flex-wrap items-center justify-between gap-3 rounded-xl border border-charcoal-700 bg-charcoal-900 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                      Active Brief
                    </span>
                    <input
                      type="text"
                      aria-label="Project brief title"
                      value={activeSession.title}
                      onChange={(e) =>
                        updateActiveSession((s) => ({
                          ...s,
                          title: e.target.value,
                          updatedAt: new Date().toISOString(),
                        }))
                      }
                      className="rounded-lg border border-charcoal-700 bg-charcoal-950 px-3 py-1.5 text-sm font-medium text-slate-100 focus:border-accent focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveSession((s) => ({
                        ...s,
                        saved: !s.saved,
                        updatedAt: new Date().toISOString(),
                      }))
                    }
                    className={`mw-interactive inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                      activeSession.saved
                        ? "border-accent/50 bg-accent/15 text-blue-200"
                        : "border-charcoal-600 bg-charcoal-800 text-slate-200 hover:bg-charcoal-700"
                    }`}
                  >
                    {activeSession.saved ? (
                      <BookmarkCheck className="h-3.5 w-3.5 text-accent" />
                    ) : (
                      <Bookmark className="h-3.5 w-3.5" />
                    )}
                    <span>{activeSession.saved ? "Saved" : "Save Brief"}</span>
                  </button>
                </div>
              )}

              {/* 12-Column Client Request Input Section */}
              <section
                aria-label="Client Request Input"
                className="mw-reveal mw-stagger-2 grid grid-cols-1 gap-5 rounded-2xl border border-charcoal-700 bg-charcoal-900 p-5 lg:grid-cols-12"
              >
                {/* Left 8 Columns: Raw Message Editor */}
                <div className="space-y-3 lg:col-span-8">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                      01 / Raw Client Input
                    </span>
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        draftInput.length >= MAX_CHARS
                          ? "text-blue-200"
                          : "text-slate-400"
                      }`}
                    >
                      {draftInput.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}{" "}
                      chars
                    </span>
                  </div>

                  <textarea
                    ref={editorRef}
                    aria-label="Raw client message"
                    rows={8}
                    maxLength={MAX_CHARS}
                    value={draftInput}
                    onChange={(e) => setDraftInput(e.target.value)}
                    placeholder="Paste raw client message from WhatsApp, email, or Slack here... (Your exact text is preserved verbatim for quote verification.)"
                    className="w-full rounded-xl border border-charcoal-700 bg-charcoal-950 p-3.5 font-mono text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 transition-colors focus:border-accent focus:outline-none"
                  />

                  {/* Subtle character capacity micro-bar */}
                  <div className="h-1 w-full overflow-hidden rounded-full bg-charcoal-800">
                    <div
                      className="h-full bg-accent transition-all duration-150"
                      style={{ width: `${charRatio}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-start gap-2 text-xs text-slate-400">
                      <Lock
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent"
                        aria-hidden="true"
                      />
                      <span>
                        <strong>Privacy Notice:</strong> Processed in-session, never
                        logged, treated as untrusted data, stored only in browser{" "}
                        <code>localStorage</code>.
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleClearInput}
                        className="mw-interactive inline-flex items-center gap-1.5 rounded-lg border border-charcoal-600 bg-charcoal-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-charcoal-700"
                      >
                        <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Clear</span>
                      </button>
                      <button
                        type="button"
                        disabled={isAnalyzing}
                        onClick={() => void handleAnalyze()}
                        className="mw-interactive inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
                      >
                        <FileSearch className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {isAnalyzing ? "Analysing..." : "Analyse Request"}
                        </span>
                      </button>
                    </div>
                  </div>

                  {analysisNotice && (
                    <div className="flex items-center gap-2 rounded-lg border border-charcoal-700 bg-charcoal-950 px-3 py-2 text-xs text-slate-300">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-accent" />
                      <span>{analysisNotice}</span>
                    </div>
                  )}
                </div>

                {/* Right 4 Columns: Sample Requests */}
                <div className="flex flex-col justify-between space-y-3 rounded-xl border border-charcoal-700/80 bg-charcoal-950/60 p-4 lg:col-span-4">
                  <div className="space-y-2.5">
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                      Sample Requests
                    </span>
                    <div className="space-y-2">
                      {SAMPLE_REQUESTS.map((sample) => (
                        <button
                          key={sample.id}
                          type="button"
                          onClick={() => setDraftInput(sample.text)}
                          className="mw-interactive group flex w-full flex-col rounded-lg border border-charcoal-700 bg-charcoal-900 px-3 py-2.5 text-left hover:border-accent/60 hover:bg-charcoal-850"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-100">
                              <Sparkles
                                className="h-3 w-3 text-accent"
                                aria-hidden="true"
                              />
                              <span>{sample.label}</span>
                            </span>
                          </div>
                          <span className="mt-1 text-[11px] text-slate-400">
                            {sample.summary}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <p className="border-t border-charcoal-700/70 pt-2.5 text-[11px] leading-relaxed text-slate-400">
                    Exact character offsets are preserved verbatim so every requirement
                    links back to its source quote.
                  </p>
                </div>
              </section>

              {activeSession && (
                <>
                  <ScopeRiskRadarCard radar={activeSession.radar} />
                  <SplitPaneAudit
                    session={activeSession}
                    defaultQuestionMode={settings.defaultQuestionMode}
                    onUpdateBrief={(brief: EditableBrief) =>
                      updateActiveSession((s) => ({
                        ...s,
                        brief,
                        updatedAt: new Date().toISOString(),
                      }))
                    }
                    onSaveSession={() =>
                      updateActiveSession((s) => ({
                        ...s,
                        saved: true,
                        updatedAt: new Date().toISOString(),
                      }))
                    }
                    onRestoreInitialBrief={() =>
                      updateActiveSession((s) => ({
                        ...s,
                        brief: buildInitialBrief(s.auditItems),
                        updatedAt: new Date().toISOString(),
                      }))
                    }
                    onUpdateDeliverables={(deliverables: DeliverableTask[]) =>
                      updateActiveSession((s) => ({
                        ...s,
                        deliverables,
                        updatedAt: new Date().toISOString(),
                      }))
                    }
                    onUpdateQuestions={(questions: ClientQuestion[]) =>
                      updateActiveSession((s) => ({
                        ...s,
                        questions,
                        updatedAt: new Date().toISOString(),
                      }))
                    }
                    onPromoteQuestionAnswer={handlePromoteQuestionAnswer}
                    onAnalyzeFollowUp={handleAnalyzeFollowUp}
                    onReplyDecision={(proposalId, decision) =>
                      updateActiveSession((s) =>
                        applyReplyDecision(s, proposalId, decision)
                      )
                    }
                  />
                </>
              )}
            </div>
          )}

          {activeNav === "saved" && (
            <SavedBriefsView
              sessions={sessions}
              onOpenSession={(id) => {
                const target = sessions.find((s) => s.id === id);
                if (target) {
                  setDraftInput(target.rawRequest);
                  setActiveSessionId(target.id);
                  setActiveNav("analyze");
                }
              }}
              onUnsaveSession={(id) =>
                setSessions((prev) =>
                  prev.map((s) => (s.id === id ? { ...s, saved: false } : s))
                )
              }
              onStartNew={() => setActiveNav("analyze")}
            />
          )}

          {activeNav === "settings" && (
            <SettingsView
              settings={settings}
              onUpdateSettings={setSettings}
              onClearSession={handleClearAllSessions}
            />
          )}
        </div>
      </main>
    </div>
  );
}
