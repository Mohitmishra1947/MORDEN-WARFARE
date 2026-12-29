import type { AuditItem, RequirementCategory } from "./types";
import { detectVagueTerms } from "./vague-terms";
import { verifyAndSanitizeAuditItems, type CandidateAuditInput } from "./quote-verifier";

export interface ClauseSpan {
  text: string;
  startIndex: number;
  endIndex: number;
}

export interface DeterministicAnalysisResult {
  auditItems: AuditItem[];
  rejectedClaimsCount: number;
  downgradedCount: number;
  inferredTitle: string;
}

interface CategoryRule {
  category: RequirementCategory;
  label: string;
  confirmedPatterns: RegExp[];
  unclearPatterns: RegExp[];
  missingTitle: string;
  missingDetail: string;
  missingReason: string;
}

const CATEGORY_RULES: CategoryRule[] = [
  {
    category: "deliverables",
    label: "Deliverables",
    confirmedPatterns: [
      /\b(landing page|marketing site|website|web app|mobile app|ios app|android app|admin dashboard|dashboard|portal|e-?commerce store|online store|shopify store|rest api|graphql api|figma prototype|design system|checkout flow|cms|blog|portfolio site)\b/i,
      /\b(\d+\s+(?:pages?|screens?|views?|templates?|emails?|components?))\b/i,
      /\b(home|about|pricing|contact|faq|product|checkout|login|settings)\s+pages?\b/i,
    ],
    unclearPatterns: [
      /\b(build something|make a site|need a platform|some pages|few screens|web presence|digital product|redesign|revamp|update the site)\b/i,
    ],
    missingTitle: "No concrete deliverables specified",
    missingDetail: "The message does not explicitly name tangible deliverables (pages, screens, apps, APIs, or artifacts).",
    missingReason: "Deliverables must be explicitly named to prevent scope creep.",
  },
  {
    category: "features",
    label: "Features",
    confirmedPatterns: [
      /\b(stripe|paypal|razorpay|checkout|subscription|payment integration|google oauth|magic link|email\/password|two-factor|2fa|authentication|login|sign ?up|role-based|rbac|booking calendar|calendly|search filter|csv export|pdf export|webhook|email notifications|push notifications|contact form|file upload|cms|analytics|multi-language|dark mode)\b/i,
    ],
    unclearPatterns: [
      /\b(user accounts?|payments?|notifications?|integrations?|reporting|analytics|chat|ai features?|automation|dashboard features?|admin stuff|backend)\b/i,
    ],
    missingTitle: "Functional features not specified",
    missingDetail: "No specific user workflows, integrations, or system capabilities were explicitly described.",
    missingReason: "Missing feature requirements make effort estimation unreliable.",
  },
  {
    category: "constraints",
    label: "Technical & Scope Constraints",
    confirmedPatterns: [
      /\b(next\.?js|react|typescript|tailwind|wordpress|webflow|shopify|node\.?js|python|postgres|supabase|firebase|aws|vercel|wcag|gdpr|hipaa|desktop and mobile|mobile and desktop|chrome and safari|no backend|static site|must integrate with|existing api|cannot use|must support)\b/i,
    ],
    unclearPatterns: [
      /\b(responsive|mobile[- ]friendly|fast|scalable|secure|modern stack|cross-browser|accessible|compatible)\b/i,
    ],
    missingTitle: "Technical & operational constraints missing",
    missingDetail: "No tech stack requirements, browser/device matrix, hosting constraints, or compliance boundaries were stated.",
    missingReason: "Unstated technical constraints often force costly rework late in the build.",
  },
  {
    category: "deadlines",
    label: "Timeline & Deadlines",
    confirmedPatterns: [
      /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?\b/i,
      /\b\d{4}-\d{2}-\d{2}\b/,
      /\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/,
      /\b(by|before|on|due|launch on|deadline(?:\s+is)?)\s+(?:monday|tuesday|wednesday|thursday|friday|\d+\s+(?:days|weeks))\b/i,
      /\bwithin\s+\d+\s+(?:business\s+)?(?:days|weeks)\b/i,
    ],
    unclearPatterns: [
      /\b(asap|soon|shortly|urgent|next week|this week|next month|this month|end of month|before launch|timeline|deadline|launch|quickly|fast turnaround)\b/i,
    ],
    missingTitle: "Target timeline or deadline not mentioned",
    missingDetail: "The message contains no delivery date, milestone schedule, or launch window.",
    missingReason: "Without a confirmed target date, availability and sprint scheduling cannot be committed.",
  },
  {
    category: "budget",
    label: "Budget",
    confirmedPatterns: [
      /(?:[$£€₹]\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?[kKmM])?|\b\d[\d,]*(?:\.\d{1,2})?\s?(?:USD|EUR|GBP|CAD|AUD|INR)\b)/i,
      /\b(fixed price|fixed fee|max budget(?:\s+is)?|budget(?:\s+is)?\s+capped at)\b/i,
    ],
    unclearPatterns: [
      /\b(budget|pricing|quote|estimate|cost|rate|how much|affordable|reasonable|flexible|ballpark|around|roughly)\b/i,
    ],
    missingTitle: "Budget or commercial ceiling not stated",
    missingDetail: "No budget figure, ceiling, or payment model was mentioned in the client message.",
    missingReason: "Scope options cannot be prioritized without knowing the commercial boundary.",
  },
  {
    category: "content_assets",
    label: "Content & Asset Ownership",
    confirmedPatterns: [
      /\b(we will provide|i will send|we have|attached|brand guidelines|figma file|logo files|copy is ready|copywriting included|stock photos|product photos|client will supply|we own the domain)\b/i,
    ],
    unclearPatterns: [
      /\b(copy|text|content|images|photos|videos|logo|branding|assets|domain|hosting)\b/i,
    ],
    missingTitle: "Content, copy, and asset readiness unstated",
    missingDetail: "It is unclear who supplies copy, photography, brand assets, or domain/hosting credentials.",
    missingReason: "Waiting on client copy or brand assets is the most common cause of project delays.",
  },
  {
    category: "responsibilities",
    label: "Roles & Responsibilities",
    confirmedPatterns: [
      /\b(you will handle|we will handle|client handles|developer handles|our team will|i'll review|sign-off by|point of contact|stakeholder|we will deploy|you deploy|ongoing maintenance)\b/i,
    ],
    unclearPatterns: [
      /\b(hosting|deployment|maintenance|support|review|approval|feedback|handoff|manage)\b/i,
    ],
    missingTitle: "Ownership & decision responsibilities undefined",
    missingDetail: "No explicit split of responsibilities for hosting, deployment, QA sign-off, or post-launch support.",
    missingReason: "Ambiguous ownership causes friction during staging, launch, and post-launch support.",
  },
  {
    category: "definition_of_done",
    label: "Definition of Done",
    confirmedPatterns: [
      /\b(deployed to production|live on|staging approval|acceptance criteria|lighthouse\s*>=?\s*\d+|all tests passing|handover session|documentation included|zero console errors|sign[- ]off)\b/i,
    ],
    unclearPatterns: [
      /\b(ready to launch|finished|complete|tested|working properly|good to go|handover)\b/i,
    ],
    missingTitle: "Definition of Done not established",
    missingDetail: "No objective acceptance criteria, staging sign-off flow, or completion condition was stated.",
    missingReason: "Without agreed acceptance criteria, final sign-off and milestone payment can stall.",
  },
];

/**
 * Splits text into sentence/clause spans while keeping exact 0-based start/end indices
 * relative to `rawRequest`.
 */
export function extractClauseSpans(rawRequest: string): ClauseSpan[] {
  const spans: ClauseSpan[] = [];
  // Split on newlines or sentence punctuation followed by whitespace/end
  const regex = /[^\r\n.!?]+(?:[.!?]+|$)/g;
  let match: RegExpExecArray | null = regex.exec(rawRequest);

  while (match !== null) {
    const rawSegment = match[0];
    const leadingTrim = rawSegment.length - rawSegment.trimStart().length;
    const trailingTrim = rawSegment.length - rawSegment.trimEnd().length;
    const startIndex = match.index + leadingTrim;
    const endIndex = match.index + rawSegment.length - trailingTrim;

    if (endIndex > startIndex) {
      spans.push({
        text: rawRequest.slice(startIndex, endIndex),
        startIndex,
        endIndex,
      });
    }

    if (match.index === regex.lastIndex) {
      regex.lastIndex++;
    }
    match = regex.exec(rawRequest);
  }

  return spans;
}

function summarizeTitle(text: string): string {
  const trimmed = text.trim().replace(/\s+/g, " ");
  if (!trimmed) return "Untitled Client Request";
  const words = trimmed.split(" ").slice(0, 7).join(" ");
  return words.length < trimmed.length ? `${words}…` : words;
}

function cleanSnippetTitle(text: string, prefix: string): string {
  const normalized = text.trim().replace(/\s+/g, " ");
  const short = normalized.length > 68 ? `${normalized.slice(0, 65)}...` : normalized;
  return `${prefix}: ${short}`;
}

/**
 * Runs deterministic rule-based extraction on `rawRequest` and returns
 * verified AuditItems strictly anchored to exact source quotes.
 */
export function runDeterministicAnalysis(
  rawRequest: string,
  strictMode = true
): DeterministicAnalysisResult {
  const trimmed = rawRequest.trim();

  if (trimmed.length === 0) {
    const emptyCandidates: CandidateAuditInput[] = CATEGORY_RULES.map((rule) => ({
      category: rule.category,
      status: "MISSING",
      title: rule.missingTitle,
      detail: rule.missingDetail,
      quoteText: null,
      vagueTerms: [],
      reason: "Input message is empty; no client statements available.",
    }));

    emptyCandidates.push({
      category: "missing_decisions",
      status: "MISSING",
      title: "Entire project brief missing",
      detail: "No client message was provided to extract requirements from.",
      quoteText: null,
      vagueTerms: [],
      reason: "Paste a client WhatsApp, email, or chat message to begin auditing.",
    });

    const verified = verifyAndSanitizeAuditItems(rawRequest, emptyCandidates, strictMode);
    return {
      auditItems: verified.items,
      rejectedClaimsCount: verified.rejectedClaims.length,
      downgradedCount: verified.downgradedCount,
      inferredTitle: "Empty Request",
    };
  }

  const clauses = extractClauseSpans(rawRequest);
  const vagueMatches = detectVagueTerms(rawRequest);
  const candidates: CandidateAuditInput[] = [];

  for (const rule of CATEGORY_RULES) {
    let matchedCount = 0;

    for (const clause of clauses) {
      const clauseVague = detectVagueTerms(clause.text);
      const hitsConfirmed = rule.confirmedPatterns.some((re) => re.test(clause.text));
      const hitsUnclear = rule.unclearPatterns.some((re) => re.test(clause.text));

      if (!hitsConfirmed && !hitsUnclear) {
        continue;
      }

      matchedCount++;

      // Budget or deadline with explicit vague modifier ("around $2000", "by next week") -> UNCLEAR
      const hasVagueModifier = clauseVague.length > 0;
      const status =
        hitsConfirmed && !hasVagueModifier
          ? "CONFIRMED"
          : "UNCLEAR";

      const reason =
        status === "CONFIRMED"
          ? `Explicitly stated in client message under ${rule.label}.`
          : hasVagueModifier
            ? `Mentioned under ${rule.label}, but contains ambiguous phrasing ("${clauseVague.map((v) => v.matchedText).join('", "')}").`
            : `Mentioned under ${rule.label}, but lacks concrete scope or acceptance specifics.`;

      candidates.push({
        category: rule.category,
        status,
        title: cleanSnippetTitle(clause.text, rule.label),
        detail: clause.text,
        quoteText: clause.text,
        startIndex: clause.startIndex,
        endIndex: clause.endIndex,
        vagueTerms: clauseVague.map((v) => v.matchedText),
        reason,
      });
    }

    if (matchedCount === 0) {
      candidates.push({
        category: rule.category,
        status: "MISSING",
        title: rule.missingTitle,
        detail: rule.missingDetail,
        quoteText: null,
        vagueTerms: [],
        reason: rule.missingReason,
      });
    }
  }

  // Record explicit vague_language findings
  for (const v of vagueMatches) {
    candidates.push({
      category: "vague_language",
      status: "UNCLEAR",
      title: `Vague term: "${v.matchedText}"`,
      detail: `${v.explanation} Suggested question: ${v.clarificationPrompt}`,
      quoteText: v.matchedText,
      startIndex: v.startIndex,
      endIndex: v.endIndex,
      vagueTerms: [v.matchedText],
      reason: `Ambiguous phrasing detected (${v.categoryHint}).`,
    });
  }

  // Summarize missing_decisions if critical pillars are missing or very short input
  const missingCategories = candidates
    .filter((c) => c.status === "MISSING")
    .map((c) => c.category);

  if (missingCategories.length > 0) {
    const labelMap: Record<string, string> = {
      deliverables: "Deliverables",
      features: "Features",
      constraints: "Constraints",
      deadlines: "Timeline/Deadlines",
      budget: "Budget",
      content_assets: "Content & Assets",
      responsibilities: "Responsibilities",
      definition_of_done: "Definition of Done",
    };

    const missingLabels = missingCategories
      .map((cat) => labelMap[cat] ?? cat)
      .join(", ");

    candidates.push({
      category: "missing_decisions",
      status: "MISSING",
      title: `${missingCategories.length} unaddressed decision area${missingCategories.length > 1 ? "s" : ""}`,
      detail: `Not mentioned in client message: ${missingLabels}.`,
      quoteText: null,
      vagueTerms: [],
      reason: "Under the Zero-Assumption Contract, unmentioned items must be confirmed before quoting or building.",
    });
  }

  if (trimmed.length < 40) {
    candidates.push({
      category: "missing_decisions",
      status: "MISSING",
      title: "Message too brief for reliable scoping",
      detail: `Client message is only ${trimmed.length} characters. Critical context is missing across scope, budget, and timeline.`,
      quoteText: null,
      vagueTerms: [],
      reason: "Very short requests require structured discovery before making commitments.",
    });
  }

  const verified = verifyAndSanitizeAuditItems(rawRequest, candidates, strictMode);

  return {
    auditItems: verified.items,
    rejectedClaimsCount: verified.rejectedClaims.length,
    downgradedCount: verified.downgradedCount,
    inferredTitle: summarizeTitle(trimmed),
  };
}
