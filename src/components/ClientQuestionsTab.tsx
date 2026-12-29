"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  Mail,
  MessageSquare,
  RotateCcw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { copyToClipboard, formatQuestionsForExport } from "@/lib/clipboard";
import { SAMPLE_REQUESTS } from "@/lib/samples";
import type {
  ClientQuestion,
  ProjectSession,
  QuestionPriority,
} from "@/lib/types";

interface ClientQuestionsTabProps {
  session: ProjectSession;
  defaultMode: "email" | "chat";
  onUpdateQuestions: (questions: ClientQuestion[]) => void;
  onPromoteQuestionAnswer: (questionId: string, confirmedAnswer: string) => void;
  onAnalyzeFollowUp: (replyText: string) => void;
  onReplyDecision: (proposalId: string, decision: "approved" | "rejected") => void;
}

const PRIORITY_GROUPS: Array<{
  priority: QuestionPriority;
  title: string;
  subtitle: string;
  badgeClass: string;
}> = [
  {
    priority: "P0",
    title: "P0 — Blocker",
    subtitle: "Must confirm before quoting price or committing dates",
    badgeClass: "border-accent/50 bg-accent/15 text-blue-200",
  },
  {
    priority: "P1",
    title: "P1 — Scope",
    subtitle: "Clarifies features, constraints, and vague expectations",
    badgeClass: "border-slate-500/40 bg-charcoal-800 text-slate-200",
  },
  {
    priority: "P2",
    title: "P2 — Handoff",
    subtitle: "Aligns content ownership, sign-off, and completion criteria",
    badgeClass: "border-dashed border-slate-500/50 bg-charcoal-950 text-slate-300",
  },
];

export function ClientQuestionsTab({
  session,
  defaultMode,
  onUpdateQuestions,
  onPromoteQuestionAnswer,
  onAnalyzeFollowUp,
  onReplyDecision,
}: ClientQuestionsTabProps) {
  const [mode, setMode] = useState<"email" | "chat">(defaultMode);
  const [copied, setCopied] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [promotingId, setPromotingId] = useState<string | null>(null);
  const [promoteAnswer, setPromoteAnswer] = useState("");
  const [replyDraft, setReplyDraft] = useState(session.followUpRaw ?? "");

  const handleCopyQuestions = async () => {
    const formatted = formatQuestionsForExport(session.questions, mode);
    const ok = await copyToClipboard(formatted);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSaveEdit = (q: ClientQuestion) => {
    const trimmed = editingText.trim();
    if (!trimmed) return;
    onUpdateQuestions(
      session.questions.map((item) =>
        item.id === q.id
          ? {
              ...item,
              questionEmail: mode === "email" ? trimmed : item.questionEmail,
              questionChat: mode === "chat" ? trimmed : item.questionChat,
            }
          : item
      )
    );
    setEditingId(null);
    setEditingText("");
  };

  const handleToggleResolve = (qId: string) => {
    onUpdateQuestions(
      session.questions.map((q) =>
        q.id === qId ? { ...q, resolved: !q.resolved } : q
      )
    );
  };

  const handleConfirmPromote = (qId: string) => {
    const trimmed = promoteAnswer.trim();
    if (!trimmed) return;
    onPromoteQuestionAnswer(qId, trimmed);
    setPromotingId(null);
    setPromoteAnswer("");
  };

  const matchingSample = SAMPLE_REQUESTS.find(
    (s) => s.text.trim() === session.rawRequest.trim()
  );

  const unresolvedCount = session.questions.filter((q) => !q.resolved).length;

  return (
    <div className="space-y-6">
      {/* Mode & Copy Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-charcoal-700 bg-charcoal-950/60 p-3">
        <div className="inline-flex rounded-lg border border-charcoal-700 bg-charcoal-900 p-0.5">
          <button
            type="button"
            onClick={() => setMode("email")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              mode === "email"
                ? "bg-accent text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Email Mode</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("chat")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              mode === "chat"
                ? "bg-accent text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Short Chat Mode</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">
            {unresolvedCount} open / {session.questions.length} total
          </span>
          <button
            type="button"
            onClick={handleCopyQuestions}
            className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? "Copied" : "Copy Questions"}</span>
          </button>
        </div>
      </div>

      {/* Prioritised Questions */}
      {session.questions.length === 0 ? (
        <div className="rounded-lg border border-accent/40 bg-accent/10 p-4 text-sm text-blue-200">
          All requirements are confirmed — no open clarification questions remain.
        </div>
      ) : (
        <div className="space-y-5">
          {PRIORITY_GROUPS.map((group) => {
            const items = session.questions.filter(
              (q) => q.priority === group.priority
            );
            if (items.length === 0) return null;

            return (
              <div key={group.priority} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span
                      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold ${group.badgeClass}`}
                    >
                      {group.title}
                    </span>
                    <span className="ml-2 text-xs text-slate-400">
                      {group.subtitle}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  {items.map((q) => {
                    const displayText =
                      mode === "email" ? q.questionEmail : q.questionChat;
                    const isEditing = editingId === q.id;
                    const isPromoting = promotingId === q.id;

                    return (
                      <div
                        key={q.id}
                        className={`rounded-lg border p-3.5 transition-colors ${
                          q.resolved
                            ? "border-accent/30 bg-accent/5"
                            : "border-charcoal-700 bg-charcoal-950/60"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 space-y-1.5">
                            {isEditing ? (
                              <div className="space-y-2">
                                <textarea
                                  rows={2}
                                  value={editingText}
                                  onChange={(e) => setEditingText(e.target.value)}
                                  className="w-full rounded border border-charcoal-600 bg-charcoal-900 px-2.5 py-1.5 text-sm text-slate-100 focus:border-accent focus:outline-none"
                                />
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleSaveEdit(q)}
                                    className="rounded bg-accent px-2.5 py-1 text-xs font-medium text-white"
                                  >
                                    Save Question
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingId(null)}
                                    className="rounded border border-charcoal-600 px-2.5 py-1 text-xs text-slate-300"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <p
                                className={`text-sm leading-relaxed ${
                                  q.resolved
                                    ? "text-slate-400 line-through"
                                    : "text-slate-100"
                                }`}
                              >
                                {displayText}
                              </p>
                            )}

                            <p className="text-xs text-slate-400">
                              Reason: {q.rationale}
                            </p>

                            {q.resolvedAnswer && (
                              <p className="rounded border border-accent/30 bg-accent/10 px-2.5 py-1.5 text-xs text-blue-200">
                                Confirmed Answer: {q.resolvedAnswer}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-charcoal-700/70 pt-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(q.id);
                              setEditingText(displayText);
                            }}
                            className="inline-flex items-center gap-1 rounded border border-charcoal-700 bg-charcoal-900 px-2 py-1 text-xs text-slate-300 hover:bg-charcoal-800"
                          >
                            <Edit3 className="h-3 w-3" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleResolve(q.id)}
                            className="inline-flex items-center gap-1 rounded border border-charcoal-700 bg-charcoal-900 px-2 py-1 text-xs text-slate-300 hover:bg-charcoal-800"
                          >
                            {q.resolved ? (
                              <>
                                <RotateCcw className="h-3 w-3" />
                                <span>Reopen</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-3 w-3 text-accent" />
                                <span>Resolve</span>
                              </>
                            )}
                          </button>

                          {!q.resolvedAnswer && (
                            <button
                              type="button"
                              onClick={() => {
                                setPromotingId(isPromoting ? null : q.id);
                                setPromoteAnswer("");
                              }}
                              className="inline-flex items-center gap-1 rounded border border-accent/40 bg-accent/10 px-2 py-1 text-xs font-medium text-blue-300 hover:bg-accent/20"
                            >
                              <ArrowUpRight className="h-3 w-3" />
                              <span>Promote Answer</span>
                            </button>
                          )}
                        </div>

                        {isPromoting && (
                          <div className="mt-3 space-y-2 rounded-lg border border-charcoal-700 bg-charcoal-900 p-3">
                            <label
                              htmlFor={`promote-${q.id}`}
                              className="block text-xs font-medium text-slate-300"
                            >
                              Enter client&apos;s confirmed answer to promote into Confirmed Scope &amp; Brief:
                            </label>
                            <input
                              id={`promote-${q.id}`}
                              type="text"
                              value={promoteAnswer}
                              onChange={(e) => setPromoteAnswer(e.target.value)}
                              placeholder="e.g. Target launch is May 22, 2026."
                              className="w-full rounded border border-charcoal-600 bg-charcoal-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-accent focus:outline-none"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={!promoteAnswer.trim()}
                                onClick={() => handleConfirmPromote(q.id)}
                                className="mw-interactive rounded bg-accent px-2.5 py-1 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-50"
                              >
                                Confirm &amp; Promote
                              </button>
                              <button
                                type="button"
                                onClick={() => setPromotingId(null)}
                                className="rounded border border-charcoal-600 px-2.5 py-1 text-xs text-slate-300"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Follow-Up Reply Feature */}
      <div className="rounded-xl border border-charcoal-700 bg-charcoal-950/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal-700 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Follow-up Client Reply Resolution
            </h3>
            <p className="text-xs text-slate-400">
              Paste the client&apos;s reply below. MORDEN WARFARE detects possible answers
              and requires your explicit approval before updating Confirmed requirements.
            </p>
          </div>
          {matchingSample && (
            <button
              type="button"
              onClick={() => setReplyDraft(matchingSample.sampleFollowUpReply)}
              className="inline-flex items-center gap-1 rounded border border-charcoal-600 bg-charcoal-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-charcoal-700"
            >
              <Sparkles className="h-3 w-3 text-accent" />
              <span>Load Sample Reply</span>
            </button>
          )}
        </div>

        <div className="mt-3 space-y-3">
          <textarea
            rows={4}
            value={replyDraft}
            onChange={(e) => setReplyDraft(e.target.value)}
            placeholder="Paste client's reply here (e.g., 'Budget is fixed at $4,500 and target launch is May 22, 2026...')"
            className="w-full rounded-lg border border-charcoal-700 bg-charcoal-900 p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-accent focus:outline-none"
          />
          <button
            type="button"
            disabled={!replyDraft.trim()}
            onClick={() => onAnalyzeFollowUp(replyDraft)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-medium text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>Compare Reply Against Unresolved Questions</span>
          </button>
        </div>

        {session.proposedUpdates.length > 0 && (
          <div className="mt-4 space-y-2.5 border-t border-charcoal-700 pt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Proposed Requirement Updates ({session.proposedUpdates.length})
            </h4>

            {session.proposedUpdates.map((proposal) => {
              const linkedQ = session.questions.find(
                (q) => q.id === proposal.questionId
              );

              return (
                <div
                  key={proposal.id}
                  className="rounded-lg border border-charcoal-700 bg-charcoal-900 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded border border-accent/30 bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-blue-300">
                      {proposal.category.replace("_", " ").toUpperCase()} •{" "}
                      {proposal.confidenceLabel}
                    </span>

                    <span className="text-xs font-medium capitalize text-slate-300">
                      Status:{" "}
                      <span
                        className={
                          proposal.decision === "approved"
                            ? "text-blue-300"
                            : proposal.decision === "rejected"
                              ? "text-slate-400"
                              : "text-slate-200"
                        }
                      >
                        {proposal.decision}
                      </span>
                    </span>
                  </div>

                  {linkedQ && (
                    <p className="mt-2 text-xs text-slate-400">
                      Addresses [{linkedQ.priority}]: {linkedQ.questionChat}
                    </p>
                  )}

                  <blockquote className="mt-2 rounded border-l-2 border-accent bg-charcoal-950 px-3 py-2 font-mono text-xs text-slate-200">
                    &quot;{proposal.quote.text}&quot;
                    <span className="ml-2 text-slate-500">
                      [{proposal.quote.startIndex}–{proposal.quote.endIndex}]
                    </span>
                  </blockquote>

                  {proposal.decision === "pending" && (
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => onReplyDecision(proposal.id, "approved")}
                        className="mw-interactive inline-flex items-center gap-1 rounded bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                        <span>Approve &amp; Promote to Confirmed</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onReplyDecision(proposal.id, "rejected")}
                        className="inline-flex items-center gap-1 rounded border border-charcoal-600 bg-charcoal-800 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-charcoal-700"
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
