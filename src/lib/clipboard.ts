import type { ClientQuestion, DeliverableTask, EditableBrief, ProjectSession } from "./types";

/**
 * Copies text to clipboard using navigator.clipboard with a safe textarea fallback.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  if (typeof document !== "undefined") {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }

  return false;
}

export function formatBriefForExport(session: ProjectSession, brief: EditableBrief): string {
  return [
    `MORDEN WARFARE — PROJECT BRIEF`,
    `Project: ${session.title}`,
    `Readiness Score: ${session.radar.overallScore}/100 (${session.radar.riskLevel} RISK)`,
    `Generated: ${new Date(session.updatedAt).toLocaleString()}`,
    ``,
    `## Project Overview`,
    brief.projectOverview,
    ``,
    `## Confirmed Scope`,
    brief.confirmedScope,
    ``,
    `## Deliverables`,
    brief.deliverables,
    ``,
    `## Timeline`,
    brief.timeline,
    ``,
    `## Budget and Constraints`,
    brief.budgetAndConstraints,
    ``,
    `## Content and Responsibilities`,
    brief.contentAndResponsibilities,
    ``,
    `## Definition of Done`,
    brief.definitionOfDone,
  ].join("\n");
}

export function formatChecklistForExport(tasks: DeliverableTask[]): string {
  if (tasks.length === 0) {
    return "MORDEN WARFARE — DELIVERABLES CHECKLIST\nNo verified confirmed deliverables yet.";
  }
  const doneCount = tasks.filter((t) => t.completed).length;
  const lines = [
    `MORDEN WARFARE — DELIVERABLES CHECKLIST (${doneCount}/${tasks.length} complete)`,
    ``,
    ...tasks.map(
      (t) =>
        `- [${t.completed ? "x" : " "}] ${t.text}${
          t.quote ? ` (Source: "${t.quote.text}")` : t.isManual ? " (Manually confirmed)" : ""
        }`
    ),
  ];
  return lines.join("\n");
}

export function formatQuestionsForExport(
  questions: ClientQuestion[],
  mode: "email" | "chat"
): string {
  const unresolved = questions.filter((q) => !q.resolved);
  if (unresolved.length === 0) {
    return "All clarification questions have been resolved.";
  }

  const groups: Array<{ priority: "P0" | "P1" | "P2"; label: string }> = [
    { priority: "P0", label: "P0 — Blocker" },
    { priority: "P1", label: "P1 — Scope" },
    { priority: "P2", label: "P2 — Handoff" },
  ];

  if (mode === "email") {
    const sections = groups
      .map((g) => {
        const items = unresolved.filter((q) => q.priority === g.priority);
        if (items.length === 0) return null;
        return [
          `${g.label}:`,
          ...items.map((q, idx) => `${idx + 1}. ${q.questionEmail}`),
        ].join("\n");
      })
      .filter(Boolean);

    return [
      "Hi,",
      "",
      "Thanks for sharing the details. Before locking in the timeline and quote, could you confirm a few quick points so nothing is assumed?",
      "",
      ...sections.flatMap((s) => [s, ""]),
      "Once confirmed, I'll finalize the project brief and next steps.",
    ].join("\n");
  }

  const lines = unresolved.map((q) => {
    const text = q.questionChat;
    return `[${q.priority}] ${text}`;
  });
  return [
    "Hey! Quick checklist so we don't assume anything before starting:",
    ...lines.map((l, idx) => `${idx + 1}) ${l}`),
  ].join("\n");
}
