import { describe, expect, it, vi } from "vitest";
import { analyzeWithProviderFallback, type AIAnalysisProvider } from "@/lib/ai-provider";
import { runDeterministicAnalysis } from "@/lib/analysis-engine";
import {
  copyToClipboard,
  formatBriefForExport,
  formatChecklistForExport,
  formatQuestionsForExport,
} from "@/lib/clipboard";
import { analyzeFollowUpReply } from "@/lib/followup-parser";
import { applyReplyDecision, createProjectSession } from "@/lib/session-builder";

describe("Follow-Up Reply Resolution, Clipboard & AI Fallback", () => {
  it("matches follow-up reply to unresolved questions and promotes ONLY user-approved answers", () => {
    const initialRequest = "Need a landing page ASAP. Budget is flexible.";
    const analysis = runDeterministicAnalysis(initialRequest);
    const session = createProjectSession({
      title: analysis.inferredTitle,
      rawRequest: initialRequest,
      engineUsed: "deterministic",
      auditItems: analysis.auditItems,
      rejectedClaimsCount: analysis.rejectedClaimsCount,
    });

    const reply =
      "Our fixed budget is $4,200 USD. Target launch date is July 20, 2026.";
    const unresolved = session.questions.filter((q) => !q.resolved);
    const proposals = analyzeFollowUpReply(reply, unresolved, session.auditItems);

    expect(proposals.length).toBeGreaterThanOrEqual(1);
    expect(proposals.every((p) => p.decision === "pending")).toBe(true);

    // Before approval, brief timeline & budget must remain unconfirmed
    expect(session.brief.timeline).toBe("To be confirmed");

    const withProposals = {
      ...session,
      followUpRaw: reply,
      proposedUpdates: proposals,
    };

    const budgetProp = proposals.find((p) => p.category === "budget");
    const deadlineProp = proposals.find((p) => p.category === "deadlines");

    expect(budgetProp).toBeDefined();
    expect(deadlineProp).toBeDefined();

    // Reject budget proposal -> must NOT become confirmed
    const afterReject = applyReplyDecision(
      withProposals,
      budgetProp!.id,
      "rejected"
    );
    expect(
      afterReject.auditItems.some(
        (i) => i.category === "budget" && i.status === "CONFIRMED"
      )
    ).toBe(false);

    // Approve deadline proposal -> MUST promote to CONFIRMED and resolve question
    const afterApprove = applyReplyDecision(
      afterReject,
      deadlineProp!.id,
      "approved"
    );
    expect(
      afterApprove.auditItems.some(
        (i) =>
          i.category === "deadlines" &&
          i.status === "CONFIRMED" &&
          i.promotedFromReply === true
      )
    ).toBe(true);
    expect(afterApprove.brief.timeline).toContain("July 20, 2026");
  });

  it("formats brief, checklist, and email/chat questions and copies to clipboard", async () => {
    const raw = "We need a 3 pages website with Stripe checkout by 2026-08-01.";
    const analysis = runDeterministicAnalysis(raw);
    const session = createProjectSession({
      title: "Website Build",
      rawRequest: raw,
      engineUsed: "deterministic",
      auditItems: analysis.auditItems,
      rejectedClaimsCount: 0,
    });

    const briefText = formatBriefForExport(session, session.brief);
    expect(briefText).toContain("MORDEN WARFARE — PROJECT BRIEF");
    expect(briefText).toContain("## Deliverables");

    const checklistText = formatChecklistForExport(session.deliverables);
    expect(checklistText).toContain("DELIVERABLES CHECKLIST");

    const emailQs = formatQuestionsForExport(session.questions, "email");
    const chatQs = formatQuestionsForExport(session.questions, "chat");
    expect(emailQs).toContain("Hi,");
    expect(chatQs).toContain("Hey!");

    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    const copied = await copyToClipboard(briefText);
    expect(copied).toBe(true);
    expect(writeTextMock).toHaveBeenCalledWith(briefText);
  });

  it("rejects fabricated quotes from an AI provider and falls back to deterministic engine safely", async () => {
    const raw = "Need a Next.js landing page by 2026-09-01.";
    const fakeProvider: AIAnalysisProvider = {
      name: "mock-hallucinating-ai",
      async analyze() {
        return [
          {
            category: "budget",
            status: "CONFIRMED",
            title: "Imaginary budget",
            detail: "$50,000 budget",
            quoteText: "We have $50,000 ready", // NOT in raw
            reason: "Hallucinated",
          },
        ];
      },
    };

    const result = await analyzeWithProviderFallback(
      raw,
      "ai-assisted",
      true,
      fakeProvider
    );

    expect(result.engineUsed).toBe("deterministic");
    expect(result.rejectedClaimsCount).toBe(1);
    expect(result.providerNotice).toContain("safely fell back");
    expect(
      result.auditItems.some((i) => i.title === "Imaginary budget")
    ).toBe(false);
  });
});
