import { describe, expect, it } from "vitest";
import { runDeterministicAnalysis } from "@/lib/analysis-engine";
import {
  buildClientQuestions,
  buildDeliverablesChecklist,
  buildInitialBrief,
} from "@/lib/brief-builder";
import { calculateScopeRiskRadar } from "@/lib/risk-radar";

describe("Scope Risk Radar, Brief Builder & Deliverables Checklist", () => {
  it("computes deterministic 0-100 readiness scores across 6 dimensions", () => {
    const emptyAnalysis = runDeterministicAnalysis("");
    const emptyRadar = calculateScopeRiskRadar(emptyAnalysis.auditItems);

    expect(emptyRadar.overallScore).toBe(0);
    expect(emptyRadar.riskLevel).toBe("CRITICAL");
    expect(emptyRadar.dimensions).toHaveLength(6);
    expect(emptyRadar.dimensions.every((d) => d.status === "AT_RISK")).toBe(true);

    const completeRequest = [
      "Deliverables: Home page, Pricing page, and Contact page.",
      "Features: Stripe subscription checkout and Google OAuth login.",
      "Constraints: Must use Next.js, TypeScript, and Vercel.",
      "Timeline: Target launch is August 12, 2026.",
      "Budget is $6,000 USD fixed price.",
      "Content: We will provide all copy and brand guidelines.",
      "Responsibilities: You will deploy; sign-off by our product lead.",
      "Definition of done: Deployed to production with staging approval and zero console errors.",
    ].join("\n");

    const strongAnalysis = runDeterministicAnalysis(completeRequest);
    const strongRadar = calculateScopeRiskRadar(strongAnalysis.auditItems);

    expect(strongRadar.overallScore).toBeGreaterThanOrEqual(85);
    expect(strongRadar.overallScore).toBeLessThanOrEqual(100);
    expect(strongRadar.riskLevel).toBe("LOW");
    for (const dim of strongRadar.dimensions) {
      expect(dim.whyItMatters.length).toBeGreaterThan(10);
      expect(dim.missingSummary.length).toBeGreaterThan(5);
    }
  });

  it("defaults unconfirmed brief sections to 'To be confirmed' and excludes unclear deliverables from checklist", () => {
    const vagueOnly = "Hey, can you revamp our website soon? Maybe add some payments.";
    const analysis = runDeterministicAnalysis(vagueOnly);
    const brief = buildInitialBrief(analysis.auditItems);
    const checklist = buildDeliverablesChecklist(analysis.auditItems);
    const questions = buildClientQuestions(analysis.auditItems);

    expect(brief.projectOverview).toBe("To be confirmed");
    expect(brief.deliverables).toBe("To be confirmed");
    expect(brief.timeline).toBe("To be confirmed");
    expect(brief.budgetAndConstraints).toBe("To be confirmed");
    expect(brief.definitionOfDone).toBe("To be confirmed");

    // Zero uncertain items converted into deliverables checklist
    expect(checklist).toHaveLength(0);

    // P0 questions generated for missing/unclear blockers
    expect(questions.some((q) => q.priority === "P0")).toBe(true);
  });

  it("creates verified deliverables checklist items only from CONFIRMED deliverables", () => {
    const msg =
      "We need a 4 pages marketing site and an admin dashboard. Also maybe add AI chat later.";
    const analysis = runDeterministicAnalysis(msg);
    const checklist = buildDeliverablesChecklist(analysis.auditItems);

    expect(checklist.length).toBeGreaterThanOrEqual(1);
    for (const task of checklist) {
      expect(task.completed).toBe(false);
      expect(task.quote).not.toBeNull();
      expect(task.quote?.verified).toBe(true);
      expect(task.text.toLowerCase()).not.toContain("ai chat");
    }
  });
});
