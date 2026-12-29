import { extractClauseSpans } from "./analysis-engine";
import { verifySourceQuote } from "./quote-verifier";
import type {
  AuditItem,
  ClientQuestion,
  ProposedReplyUpdate,
  RequirementCategory,
} from "./types";

const CATEGORY_REPLY_SIGNALS: Record<RequirementCategory, RegExp[]> = {
  budget: [
    /(?:[$£€₹]\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?[kKmM])?|\b\d[\d,]*(?:\s?(?:USD|EUR|GBP|CAD|AUD|INR))\b)/i,
    /\b(budget|cap|ceiling|max|spend|price|quote|fixed)\b/i,
  ],
  deadlines: [
    /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}/i,
    /\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/,
    /\b(deadline|launch|due|by|before|date|friday|monday|weeks?)\b/i,
  ],
  deliverables: [
    /\b(pages?|screens?|landing|dashboard|portal|app|site|figma|checkout|home|pricing|about|contact|deliverables?|v1)\b/i,
  ],
  features: [
    /\b(login|auth|oauth|stripe|payment|checkout|booking|search|upload|cms|email|notification|integration|webhook|api|admin)\b/i,
  ],
  constraints: [
    /\b(next\.?js|react|typescript|tailwind|wordpress|webflow|shopify|vercel|aws|supabase|browser|mobile|chrome|safari|wcag|gdpr|stack|hosting)\b/i,
  ],
  content_assets: [
    /\b(copy|text|images|photos|logo|brand|figma|assets|domain|credentials|provide|send|ready)\b/i,
  ],
  responsibilities: [
    /\b(we will|i will|you will|handle|deploy|maintain|support|review|approve|sign-off|owner|contact)\b/i,
  ],
  definition_of_done: [
    /\b(done|acceptance|staging|lighthouse|test|sign-off|handover|live|production|criteria)\b/i,
  ],
  vague_language: [
    /\b(means|specifically|by that|reference|example|must|fixed|exact)\b/i,
  ],
  missing_decisions: [
    /\b(budget|date|deadline|pages|features|copy|hosting|sign-off)\b/i,
  ],
};

/**
 * Compares a pasted client follow-up reply against unresolved questions and proposes
 * candidate updates. Never automatically confirms or mutates the brief—every item
 * starts with decision: "pending" for explicit user approval.
 */
export function analyzeFollowUpReply(
  replyText: string,
  unresolvedQuestions: ClientQuestion[],
  auditItems: AuditItem[]
): ProposedReplyUpdate[] {
  const trimmed = replyText.trim();
  if (!trimmed || unresolvedQuestions.length === 0) {
    return [];
  }

  const sentences = extractClauseSpans(replyText);
  const proposals: ProposedReplyUpdate[] = [];
  const usedPairs = new Set<string>();

  for (const question of unresolvedQuestions) {
    if (question.resolved) continue;

    const signals = CATEGORY_REPLY_SIGNALS[question.category] ?? [];
    let bestSentence: { text: string; startIndex: number; endIndex: number; hits: number } | null =
      null;

    for (const span of sentences) {
      let hits = 0;
      for (const re of signals) {
        if (re.test(span.text)) {
          hits++;
        }
      }
      if (hits > 0 && (!bestSentence || hits > bestSentence.hits)) {
        bestSentence = { ...span, hits };
      }
    }

    if (!bestSentence) {
      continue;
    }

    const pairKey = `${question.id}::${bestSentence.startIndex}`;
    if (usedPairs.has(pairKey)) continue;
    usedPairs.add(pairKey);

    const verifiedQuote = verifySourceQuote(
      replyText,
      bestSentence.text,
      bestSentence.startIndex,
      bestSentence.endIndex
    );

    if (!verifiedQuote) continue;

    const linkedAudit = auditItems.find((a) => a.id === question.linkedAuditItemId);
    const targetCategory =
      question.category === "missing_decisions" || question.category === "vague_language"
        ? inferBestCategoryFromText(bestSentence.text, linkedAudit?.category ?? "features")
        : question.category;

    proposals.push({
      id: `prop-${proposals.length + 1}-${question.id}`,
      questionId: question.id,
      auditItemId: question.linkedAuditItemId,
      category: targetCategory,
      matchedSentence: bestSentence.text,
      quote: verifiedQuote,
      proposedStatement: bestSentence.text,
      confidenceLabel: bestSentence.hits >= 2 ? "Direct Match" : "Possible Match",
      decision: "pending",
    });
  }

  return proposals;
}

function inferBestCategoryFromText(
  sentence: string,
  fallback: RequirementCategory
): RequirementCategory {
  const ordered: RequirementCategory[] = [
    "budget",
    "deadlines",
    "deliverables",
    "features",
    "constraints",
    "content_assets",
    "responsibilities",
    "definition_of_done",
  ];
  for (const cat of ordered) {
    if (CATEGORY_REPLY_SIGNALS[cat].some((re) => re.test(sentence))) {
      return cat;
    }
  }
  return fallback;
}
