import {
  buildClientQuestions,
  buildDeliverablesChecklist,
  buildInitialBrief,
} from "./brief-builder";
import { calculateScopeRiskRadar } from "./risk-radar";
import type { AuditItem, ProjectSession, ProposedReplyUpdate } from "./types";

export function createProjectSession(params: {
  id?: string;
  title: string;
  rawRequest: string;
  engineUsed: "deterministic" | "ai-assisted";
  auditItems: AuditItem[];
  rejectedClaimsCount: number;
}): ProjectSession {
  const now = new Date().toISOString();
  const radar = calculateScopeRiskRadar(params.auditItems);
  const brief = buildInitialBrief(params.auditItems);
  const deliverables = buildDeliverablesChecklist(params.auditItems);
  const questions = buildClientQuestions(params.auditItems);

  return {
    id: params.id ?? `mw-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: params.title,
    rawRequest: params.rawRequest,
    analyzedAt: now,
    updatedAt: now,
    engineUsed: params.engineUsed,
    auditItems: params.auditItems,
    rejectedClaimsCount: params.rejectedClaimsCount,
    radar,
    brief,
    deliverables,
    questions,
    followUpRaw: "",
    proposedUpdates: [],
    saved: false,
  };
}

/**
 * Applies a user-approved follow-up reply update into Confirmed requirements,
 * marks the linked question resolved, updates deliverables if applicable,
 * and recalculates the Scope Risk Radar and Brief sections without overwriting custom edits unnecessarily.
 */
export function applyReplyDecision(
  session: ProjectSession,
  proposalId: string,
  decision: "approved" | "rejected"
): ProjectSession {
  const proposal = session.proposedUpdates.find((p) => p.id === proposalId);
  if (!proposal || proposal.decision === decision) {
    return session;
  }

  const nextProposals: ProposedReplyUpdate[] = session.proposedUpdates.map((p) =>
    p.id === proposalId ? { ...p, decision } : p
  );

  if (decision === "rejected") {
    return {
      ...session,
      updatedAt: new Date().toISOString(),
      proposedUpdates: nextProposals,
    };
  }

  // Promote ONLY user-approved answer into a Confirmed requirement
  const newAuditItem: AuditItem = {
    id: `reply-confirmed-${proposal.id}`,
    category: proposal.category,
    status: "CONFIRMED",
    title: `Client reply confirmed (${proposal.category.replace("_", " ")})`,
    detail: proposal.proposedStatement,
    quote: {
      ...proposal.quote,
      verified: true,
    },
    vagueTerms: [],
    reason: "Explicitly approved by user from verified client follow-up reply.",
    promotedFromReply: true,
  };

  // Replace matching MISSING placeholder if one exists for that category, otherwise append
  const filteredAudit = session.auditItems.filter(
    (item) =>
      !(item.category === proposal.category && item.status === "MISSING") &&
      item.id !== proposal.auditItemId
  );

  // If the linked audit item was UNCLEAR, upgrade or keep next to it? Replacing it with confirmed keeps radar clean
  const updatedAuditItems = [...filteredAudit, newAuditItem];

  const updatedQuestions = session.questions.map((q) =>
    q.id === proposal.questionId
      ? { ...q, resolved: true, resolvedAnswer: proposal.proposedStatement }
      : q
  );

  const updatedDeliverables =
    proposal.category === "deliverables"
      ? [
          ...session.deliverables,
          {
            id: `deliv-reply-${proposal.id}`,
            text: proposal.proposedStatement,
            completed: false,
            quote: proposal.quote,
            isManual: false,
          },
        ]
      : session.deliverables;

  const updatedRadar = calculateScopeRiskRadar(updatedAuditItems);
  const refreshedBrief = buildInitialBrief(updatedAuditItems);

  // Preserve manual edits where user changed from "To be confirmed" if needed, or enrich "To be confirmed" fields
  const mergedBrief = {
    projectOverview:
      session.brief.projectOverview === "To be confirmed"
        ? refreshedBrief.projectOverview
        : session.brief.projectOverview,
    confirmedScope:
      session.brief.confirmedScope === "To be confirmed"
        ? refreshedBrief.confirmedScope
        : proposal.category === "features"
          ? `${session.brief.confirmedScope}\n• ${proposal.proposedStatement} (Follow-up reply: "${proposal.quote.text}")`
          : session.brief.confirmedScope,
    deliverables:
      session.brief.deliverables === "To be confirmed"
        ? refreshedBrief.deliverables
        : proposal.category === "deliverables"
          ? `${session.brief.deliverables}\n• ${proposal.proposedStatement} (Follow-up reply: "${proposal.quote.text}")`
          : session.brief.deliverables,
    timeline:
      session.brief.timeline === "To be confirmed"
        ? refreshedBrief.timeline
        : proposal.category === "deadlines"
          ? `${session.brief.timeline}\n• ${proposal.proposedStatement} (Follow-up reply: "${proposal.quote.text}")`
          : session.brief.timeline,
    budgetAndConstraints:
      session.brief.budgetAndConstraints === "To be confirmed"
        ? refreshedBrief.budgetAndConstraints
        : proposal.category === "budget" || proposal.category === "constraints"
          ? `${session.brief.budgetAndConstraints}\n• ${proposal.proposedStatement} (Follow-up reply: "${proposal.quote.text}")`
          : session.brief.budgetAndConstraints,
    contentAndResponsibilities:
      session.brief.contentAndResponsibilities === "To be confirmed"
        ? refreshedBrief.contentAndResponsibilities
        : proposal.category === "content_assets" || proposal.category === "responsibilities"
          ? `${session.brief.contentAndResponsibilities}\n• ${proposal.proposedStatement} (Follow-up reply: "${proposal.quote.text}")`
          : session.brief.contentAndResponsibilities,
    definitionOfDone:
      session.brief.definitionOfDone === "To be confirmed"
        ? refreshedBrief.definitionOfDone
        : proposal.category === "definition_of_done"
          ? `${session.brief.definitionOfDone}\n• ${proposal.proposedStatement} (Follow-up reply: "${proposal.quote.text}")`
          : session.brief.definitionOfDone,
  };

  return {
    ...session,
    updatedAt: new Date().toISOString(),
    auditItems: updatedAuditItems,
    questions: updatedQuestions,
    deliverables: updatedDeliverables,
    radar: updatedRadar,
    brief: mergedBrief,
    proposedUpdates: nextProposals,
  };
}
