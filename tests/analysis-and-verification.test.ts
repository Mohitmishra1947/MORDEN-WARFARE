import { describe, expect, it } from "vitest";
import { runDeterministicAnalysis } from "@/lib/analysis-engine";
import { verifyAndSanitizeAuditItems, verifySourceQuote } from "@/lib/quote-verifier";
import { detectVagueTerms } from "@/lib/vague-terms";

describe("Classification, Quote Verification & Vague-Term Detection", () => {
  it("classifies explicit items as CONFIRMED, ambiguous items as UNCLEAR, and omitted items as MISSING", () => {
    const raw = [
      "We need a Next.js landing page and Stripe subscription checkout.",
      "Target launch date is June 15, 2026.",
      "Budget is around $3,000 and make it look clean.",
    ].join(" ");

    const result = runDeterministicAnalysis(raw);

    const confirmedDeliverables = result.auditItems.filter(
      (i) => i.category === "deliverables" && i.status === "CONFIRMED"
    );
    const confirmedDeadline = result.auditItems.filter(
      (i) => i.category === "deadlines" && i.status === "CONFIRMED"
    );
    const unclearBudget = result.auditItems.filter(
      (i) => i.category === "budget" && i.status === "UNCLEAR"
    );
    const missingDod = result.auditItems.filter(
      (i) => i.category === "definition_of_done" && i.status === "MISSING"
    );

    expect(confirmedDeliverables.length).toBeGreaterThanOrEqual(1);
    expect(confirmedDeadline.length).toBeGreaterThanOrEqual(1);
    expect(unclearBudget.length).toBeGreaterThanOrEqual(1);
    expect(missingDod.length).toBe(1);
    expect(missingDod[0].quote).toBeNull();
  });

  it("verifies exact quote text and character start/end positions verbatim", () => {
    const raw = "Build a 3 pages marketing site using React by 2026-08-01. Fixed price is $4,000.";
    const result = runDeterministicAnalysis(raw);

    for (const item of result.auditItems) {
      if (item.status === "CONFIRMED" || item.status === "UNCLEAR") {
        expect(item.quote).not.toBeNull();
        if (item.quote) {
          expect(item.quote.verified).toBe(true);
          expect(raw.slice(item.quote.startIndex, item.quote.endIndex)).toBe(
            item.quote.text
          );
        }
      }
    }

    const exact = verifySourceQuote(raw, "Fixed price is $4,000.");
    expect(exact).not.toBeNull();
    expect(raw.slice(exact!.startIndex, exact!.endIndex)).toBe("Fixed price is $4,000.");
  });

  it("rejects or downgrades unsupported claims that do not exist verbatim in the original request", () => {
    const raw = "We need a simple landing page.";
    const candidates = [
      {
        category: "budget" as const,
        status: "CONFIRMED" as const,
        title: "Fabricated budget",
        detail: "Client confirmed $10,000 budget.",
        quoteText: "Budget is $10,000 fixed.",
        reason: "Hallucinated by model",
      },
      {
        category: "deliverables" as const,
        status: "CONFIRMED" as const,
        title: "Vague landing page",
        detail: "Landing page requested with vague adjective.",
        quoteText: "We need a simple landing page.",
        reason: "Contains vague word 'simple'",
      },
    ];

    // Strict mode rejects fabricated quote, and downgrades 'simple' CONFIRMED to UNCLEAR
    const strictResult = verifyAndSanitizeAuditItems(raw, candidates, true);
    expect(strictResult.rejectedClaims).toHaveLength(1);
    expect(strictResult.rejectedClaims[0].title).toBe("Fabricated budget");
    expect(strictResult.items).toHaveLength(1);
    expect(strictResult.items[0].status).toBe("UNCLEAR");
    expect(strictResult.downgradedCount).toBe(1);

    // Non-strict mode downgrades fabricated claim to MISSING with null quote
    const nonStrictResult = verifyAndSanitizeAuditItems(raw, candidates, false);
    expect(nonStrictResult.rejectedClaims).toHaveLength(0);
    const downgradedMissing = nonStrictResult.items.find(
      (i) => i.title === "Fabricated budget"
    );
    expect(downgradedMissing?.status).toBe("MISSING");
    expect(downgradedMissing?.quote).toBeNull();
  });

  it("detects vague terms with exact positions", () => {
    const text = "Need a modern, user-friendly site ASAP, maybe with booking etc.";
    const matches = detectVagueTerms(text);
    const matchedWords = matches.map((m) => m.matchedText.toLowerCase());

    expect(matchedWords).toContain("modern");
    expect(matchedWords).toContain("user-friendly");
    expect(matchedWords).toContain("asap");
    expect(matchedWords).toContain("maybe");
    expect(matchedWords.some((w) => w.startsWith("etc"))).toBe(true);

    for (const m of matches) {
      expect(text.slice(m.startIndex, m.endIndex)).toBe(m.matchedText);
    }
  });

  it("handles empty and very short requests safely without fabricating requirements", () => {
    const emptyResult = runDeterministicAnalysis("   ");
    expect(emptyResult.auditItems.some((i) => i.status === "CONFIRMED")).toBe(false);
    expect(emptyResult.auditItems.every((i) => i.status === "MISSING")).toBe(true);

    const shortResult = runDeterministicAnalysis("Need a website");
    expect(shortResult.auditItems.some((i) => i.status === "CONFIRMED")).toBe(true);
    expect(
      shortResult.auditItems.some(
        (i) =>
          i.category === "missing_decisions" &&
          i.title.includes("too brief")
      )
    ).toBe(true);
  });

  it("handles long input near 10,000 characters reliably", () => {
    const sentence =
      "We need a Next.js dashboard with Stripe checkout and Google OAuth login by 2026-09-15 for $5,000 fixed price. ";
    const longInput = sentence.repeat(90).slice(0, 9600);
    expect(longInput.length).toBe(9600);

    const result = runDeterministicAnalysis(longInput);
    expect(result.auditItems.length).toBeGreaterThan(0);
    for (const item of result.auditItems) {
      if (item.quote) {
        expect(longInput.slice(item.quote.startIndex, item.quote.endIndex)).toBe(
          item.quote.text
        );
      }
    }
  });
});
