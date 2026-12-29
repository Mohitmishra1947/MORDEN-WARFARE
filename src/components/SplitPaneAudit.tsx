"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ClipboardList,
  FileText,
  Filter,
  MessageCircleQuestion,
  ShieldCheck,
} from "lucide-react";
import type {
  AuditItem,
  ClassificationStatus,
  ClientQuestion,
  DeliverableTask,
  EditableBrief,
  ProjectSession,
} from "@/lib/types";
import { ClassificationBadge, VerifiedQuoteTag } from "./StatusBadge";
import { DraftBriefTab } from "./DraftBriefTab";
import { ClientQuestionsTab } from "./ClientQuestionsTab";

interface SplitPaneAuditProps {
  session: ProjectSession;
  defaultQuestionMode: "email" | "chat";
  onUpdateBrief: (brief: EditableBrief) => void;
  onSaveSession: () => void;
  onRestoreInitialBrief: () => void;
  onUpdateDeliverables: (deliverables: DeliverableTask[]) => void;
  onUpdateQuestions: (questions: ClientQuestion[]) => void;
  onPromoteQuestionAnswer: (questionId: string, confirmedAnswer: string) => void;
  onAnalyzeFollowUp: (replyText: string) => void;
  onReplyDecision: (proposalId: string, decision: "approved" | "rejected") => void;
}

type AuditTab = "audit" | "brief" | "questions";

const CATEGORY_LABELS: Record<string, string> = {
  deliverables: "Deliverables",
  features: "Features",
  constraints: "Constraints",
  deadlines: "Deadlines",
  budget: "Budget",
  content_assets: "Content & Assets",
  responsibilities: "Responsibilities",
  definition_of_done: "Definition of Done",
  vague_language: "Vague Language",
  missing_decisions: "Missing Decisions",
};

export function SplitPaneAudit({
  session,
  defaultQuestionMode,
  onUpdateBrief,
  onSaveSession,
  onRestoreInitialBrief,
  onUpdateDeliverables,
  onUpdateQuestions,
  onPromoteQuestionAnswer,
  onAnalyzeFollowUp,
  onReplyDecision,
}: SplitPaneAuditProps) {
  const [activeTab, setActiveTab] = useState<AuditTab>("audit");
  const [statusFilter, setStatusFilter] = useState<ClassificationStatus | "ALL">("ALL");
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const activeQuoteRef = useRef<HTMLButtonElement | null>(null);

  const selectedItem = useMemo(
    () => session.auditItems.find((i) => i.id === selectedItemId) ?? null,
    [session.auditItems, selectedItemId]
  );

  useEffect(() => {
    if (activeQuoteRef.current && typeof activeQuoteRef.current.scrollIntoView === "function") {
      activeQuoteRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [selectedItemId]);

  const counts = useMemo(() => {
    return {
      CONFIRMED: session.auditItems.filter((i) => i.status === "CONFIRMED").length,
      UNCLEAR: session.auditItems.filter((i) => i.status === "UNCLEAR").length,
      MISSING: session.auditItems.filter((i) => i.status === "MISSING").length,
    };
  }, [session.auditItems]);

  const filteredItems = useMemo(() => {
    if (statusFilter === "ALL") return session.auditItems;
    return session.auditItems.filter((i) => i.status === statusFilter);
  }, [session.auditItems, statusFilter]);

  const renderedSourceNodes = useMemo(() => {
    const raw = session.rawRequest;
    if (!raw) return null;

    if (
      selectedItem?.quote &&
      !selectedItem.promotedFromReply &&
      raw.slice(selectedItem.quote.startIndex, selectedItem.quote.endIndex) ===
        selectedItem.quote.text
    ) {
      const { startIndex, endIndex } = selectedItem.quote;
      const before = raw.slice(0, startIndex);
      const match = raw.slice(startIndex, endIndex);
      const after = raw.slice(endIndex);

      return (
        <>
          <span>{before}</span>
          <button
            ref={activeQuoteRef}
            type="button"
            onClick={() => setSelectedItemId(null)}
            className="mw-quote-active inline rounded bg-accent/25 px-1 py-0.5 text-left font-medium text-blue-100 ring-2 ring-accent"
            title={`Verified quote [${startIndex}–${endIndex}] (click to clear highlight)`}
          >
            {match}
          </button>
          <span>{after}</span>
        </>
      );
    }

    const quoteItems = session.auditItems
      .filter(
        (item) =>
          item.quote &&
          !item.promotedFromReply &&
          item.category !== "vague_language" &&
          raw.slice(item.quote.startIndex, item.quote.endIndex) === item.quote.text
      )
      .sort((a, b) => a.quote!.startIndex - b.quote!.startIndex);

    const nodes: React.ReactNode[] = [];
    let cursor = 0;

    for (const item of quoteItems) {
      const q = item.quote!;
      if (q.startIndex < cursor) continue;
      if (q.startIndex > cursor) {
        nodes.push(
          <span key={`plain-${cursor}`}>{raw.slice(cursor, q.startIndex)}</span>
        );
      }

      const subtleClass =
        item.status === "CONFIRMED"
          ? "border-b border-accent/70 bg-accent/10 hover:bg-accent/20"
          : "border-b border-dashed border-slate-400/70 bg-charcoal-800/70 hover:bg-charcoal-700/70";

      nodes.push(
        <button
          key={`q-${item.id}`}
          type="button"
          onClick={() => {
            setSelectedItemId(item.id);
            setActiveTab("audit");
          }}
          className={`inline rounded-sm px-0.5 text-left transition-colors ${subtleClass}`}
          title={`${item.status}: click to inspect requirement`}
        >
          {raw.slice(q.startIndex, q.endIndex)}
        </button>
      );
      cursor = q.endIndex;
    }

    if (cursor < raw.length) {
      nodes.push(<span key={`plain-end-${cursor}`}>{raw.slice(cursor)}</span>);
    }

    return nodes;
  }, [session.rawRequest, session.auditItems, selectedItem]);

  return (
    <div className="mw-reveal mw-stagger-2 grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left 5 Columns: Original Client Message */}
      <section
        aria-label="Original Client Message"
        className="flex flex-col rounded-2xl border border-charcoal-700 bg-charcoal-900 lg:col-span-5"
      >
        <div className="flex items-center justify-between border-b border-charcoal-700 px-4 py-3.5">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
              Source Evidence
            </span>
            <h2 className="text-sm font-semibold text-slate-100">
              Original Client Message
            </h2>
          </div>
          {selectedItem?.quote && (
            <button
              type="button"
              onClick={() => setSelectedItemId(null)}
              className="mw-interactive rounded border border-charcoal-600 bg-charcoal-800 px-2 py-1 text-[11px] text-slate-300 hover:bg-charcoal-700"
            >
              Clear Focus
            </button>
          )}
        </div>

        <div className="max-h-[640px] flex-1 overflow-y-auto p-4">
          {session.rawRequest ? (
            <div className="whitespace-pre-wrap break-words font-mono text-xs leading-6 text-slate-200">
              {renderedSourceNodes}
            </div>
          ) : (
            <p className="text-xs italic text-slate-500">
              Original client message was empty.
            </p>
          )}
        </div>

        {selectedItem && (
          <div className="mw-reveal border-t border-charcoal-700 bg-charcoal-950/70 px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <ClassificationBadge status={selectedItem.status} />
              {selectedItem.quote && (
                <VerifiedQuoteTag
                  startIndex={selectedItem.quote.startIndex}
                  endIndex={selectedItem.quote.endIndex}
                />
              )}
            </div>
            <p className="mt-1.5 text-slate-300">{selectedItem.reason}</p>
            {selectedItem.promotedFromReply && (
              <p className="mt-1 text-[11px] text-blue-300">
                Source: Verified from approved client follow-up reply.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Right 7 Columns: 3 Workspace Tabs */}
      <section
        aria-label="Audit Workspace Tabs"
        className="flex flex-col rounded-2xl border border-charcoal-700 bg-charcoal-900 lg:col-span-7"
      >
        <div className="flex flex-wrap items-center gap-1 border-b border-charcoal-700 px-3 pt-3">
          <button
            type="button"
            onClick={() => setActiveTab("audit")}
            className={`mw-interactive inline-flex items-center gap-2 rounded-t-lg border-b-2 px-3.5 py-2.5 text-xs font-semibold ${
              activeTab === "audit"
                ? "border-accent text-slate-50"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            <span>Requirements Audit</span>
            <span className="rounded bg-charcoal-800 px-1.5 py-0.5 font-mono text-[11px]">
              {session.auditItems.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("brief")}
            className={`mw-interactive inline-flex items-center gap-2 rounded-t-lg border-b-2 px-3.5 py-2.5 text-xs font-semibold ${
              activeTab === "brief"
                ? "border-accent text-slate-50"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>Draft Brief</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("questions")}
            className={`mw-interactive inline-flex items-center gap-2 rounded-t-lg border-b-2 px-3.5 py-2.5 text-xs font-semibold ${
              activeTab === "questions"
                ? "border-accent text-slate-50"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <MessageCircleQuestion className="h-4 w-4" aria-hidden="true" />
            <span>Client Questions</span>
            <span className="rounded bg-charcoal-800 px-1.5 py-0.5 font-mono text-[11px]">
              {session.questions.filter((q) => !q.resolved).length}
            </span>
          </button>
        </div>

        <div className="p-4 sm:p-5">
          {activeTab === "audit" && (
            <div className="space-y-4">
              {session.rejectedClaimsCount > 0 && (
                <div className="flex items-center gap-2 rounded-lg border border-accent/40 bg-accent/10 px-3 py-2 text-xs text-blue-200">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-accent" />
                  <span>
                    Zero-Assumption Guard rejected {session.rejectedClaimsCount}{" "}
                    unsupported claim(s) that lacked an exact verbatim source quote.
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Filter:</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { key: "ALL", label: `All (${session.auditItems.length})` },
                      { key: "CONFIRMED", label: `Confirmed (${counts.CONFIRMED})` },
                      { key: "UNCLEAR", label: `Unclear (${counts.UNCLEAR})` },
                      { key: "MISSING", label: `Missing (${counts.MISSING})` },
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.key}
                      type="button"
                      onClick={() => setStatusFilter(btn.key)}
                      className={`mw-interactive rounded-md border px-2.5 py-1 text-xs font-medium ${
                        statusFilter === btn.key
                          ? "border-accent/60 bg-accent/15 text-slate-100"
                          : "border-charcoal-700 bg-charcoal-950 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="max-h-[560px] space-y-2.5 overflow-y-auto pr-1">
                {filteredItems.map((item: AuditItem) => {
                  const isSelected = selectedItemId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedItemId(item.id)}
                      className={`mw-interactive w-full rounded-xl border p-3.5 text-left ${
                        isSelected
                          ? "border-accent bg-accent/10"
                          : "border-charcoal-700 bg-charcoal-950/60 hover:border-charcoal-600 hover:bg-charcoal-850"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <ClassificationBadge status={item.status} />
                          <span className="rounded border border-charcoal-700 bg-charcoal-900 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                            {CATEGORY_LABELS[item.category] ?? item.category}
                          </span>
                        </div>
                        {item.quote && (
                          <VerifiedQuoteTag
                            startIndex={item.quote.startIndex}
                            endIndex={item.quote.endIndex}
                          />
                        )}
                      </div>

                      <h3 className="mt-2 text-sm font-medium text-slate-100">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {item.detail}
                      </p>

                      {item.quote && (
                        <div className="mt-2 rounded border border-charcoal-700 bg-charcoal-900/90 px-2.5 py-1.5 font-mono text-[11px] text-slate-300">
                          &quot;{item.quote.text}&quot;
                        </div>
                      )}

                      {item.vagueTerms.length > 0 && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] text-slate-400">Vague terms:</span>
                          {item.vagueTerms.map((term, i) => (
                            <span
                              key={`${item.id}-vt-${i}`}
                              className="rounded border border-slate-600 bg-charcoal-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-200"
                            >
                              {term}
                            </span>
                          ))}
                        </div>
                      )}

                      <p className="mt-2 text-[11px] text-slate-400">{item.reason}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "brief" && (
            <DraftBriefTab
              session={session}
              onUpdateBrief={onUpdateBrief}
              onSaveSession={onSaveSession}
              onRestoreInitialBrief={onRestoreInitialBrief}
              onUpdateDeliverables={onUpdateDeliverables}
            />
          )}

          {activeTab === "questions" && (
            <ClientQuestionsTab
              session={session}
              defaultMode={defaultQuestionMode}
              onUpdateQuestions={onUpdateQuestions}
              onPromoteQuestionAnswer={onPromoteQuestionAnswer}
              onAnalyzeFollowUp={onAnalyzeFollowUp}
              onReplyDecision={onReplyDecision}
            />
          )}
        </div>
      </section>
    </div>
  );
}
