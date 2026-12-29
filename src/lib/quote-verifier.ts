import type { AuditItem, ClassificationStatus, RequirementCategory, SourceQuote } from "./types";
import { detectVagueTerms } from "./vague-terms";

export interface CandidateAuditInput {
  id?: string;
  category: RequirementCategory;
  status: ClassificationStatus;
  title: string;
  detail: string;
  quoteText: string | null;
  startIndex?: number;
  endIndex?: number;
  vagueTerms?: string[];
  reason: string;
  promotedFromReply?: boolean;
}

export interface RejectedClaim {
  title: string;
  category: RequirementCategory;
  attemptedStatus: ClassificationStatus;
  attemptedQuote: string | null;
  reason: string;
}

export interface VerificationResult {
  items: AuditItem[];
  rejectedClaims: RejectedClaim[];
  downgradedCount: number;
}

/**
 * Verifies that `quoteText` exists verbatim inside `rawRequest` and returns
 * exact 0-based character positions. Never fabricates or fuzzily alters quotes.
 */
export function verifySourceQuote(
  rawRequest: string,
  quoteText: string | null | undefined,
  startIndex?: number,
  endIndex?: number
): SourceQuote | null {
  if (!rawRequest || !quoteText || quoteText.trim().length === 0) {
    return null;
  }

  // 1. Check supplied indices first if both are provided and within bounds
  if (
    typeof startIndex === "number" &&
    typeof endIndex === "number" &&
    Number.isInteger(startIndex) &&
    Number.isInteger(endIndex) &&
    startIndex >= 0 &&
    endIndex > startIndex &&
    endIndex <= rawRequest.length
  ) {
    const sliced = rawRequest.slice(startIndex, endIndex);
    if (sliced === quoteText) {
      return {
        text: sliced,
        startIndex,
        endIndex,
        verified: true,
      };
    }
  }

  // 2. Fallback to exact substring lookup in rawRequest
  const foundIndex = rawRequest.indexOf(quoteText);
  if (foundIndex !== -1) {
    return {
      text: quoteText,
      startIndex: foundIndex,
      endIndex: foundIndex + quoteText.length,
      verified: true,
    };
  }

  // 3. Could not verify verbatim match
  return null;
}

/**
 * Enforces the Zero-Assumption Contract across all candidate audit items:
 * - Every CONFIRMED or UNCLEAR item must have an exact verbatim quote in `rawRequest`.
 * - Unsupported claims are rejected (strictMode=true) or downgraded to MISSING (strictMode=false).
 * - CONFIRMED items whose quote contains vague/conditional phrasing are downgraded to UNCLEAR.
 */
export function verifyAndSanitizeAuditItems(
  rawRequest: string,
  candidates: CandidateAuditInput[],
  strictMode = true
): VerificationResult {
  const items: AuditItem[] = [];
  const rejectedClaims: RejectedClaim[] = [];
  let downgradedCount = 0;

  candidates.forEach((candidate, idx) => {
    const id = candidate.id ?? `audit-${candidate.category}-${idx + 1}`;

    if (candidate.status === "MISSING") {
      items.push({
        id,
        category: candidate.category,
        status: "MISSING",
        title: candidate.title,
        detail: candidate.detail,
        quote: null,
        vagueTerms: candidate.vagueTerms ?? [],
        reason: candidate.reason,
      });
      return;
    }

    const verifiedQuote = verifySourceQuote(
      rawRequest,
      candidate.quoteText,
      candidate.startIndex,
      candidate.endIndex
    );

    if (!verifiedQuote) {
      if (strictMode) {
        rejectedClaims.push({
          title: candidate.title,
          category: candidate.category,
          attemptedStatus: candidate.status,
          attemptedQuote: candidate.quoteText,
          reason: "Rejected: cited quote does not match the original client message verbatim.",
        });
      } else {
        downgradedCount++;
        items.push({
          id,
          category: candidate.category,
          status: "MISSING",
          title: candidate.title,
          detail: candidate.detail,
          quote: null,
          vagueTerms: candidate.vagueTerms ?? [],
          reason: candidate.reason,
          verificationNote:
            "Downgraded to MISSING: source quote could not be verified verbatim against original request.",
        });
      }
      return;
    }

    // Check if a CONFIRMED claim actually contains vague/conditional wording
    const vagueMatches = detectVagueTerms(verifiedQuote.text);
    const mergedVagueTerms = Array.from(
      new Set([
        ...(candidate.vagueTerms ?? []),
        ...vagueMatches.map((m) => m.matchedText),
      ])
    );

    if (
      candidate.status === "CONFIRMED" &&
      candidate.category !== "vague_language" &&
      vagueMatches.length > 0 &&
      !candidate.promotedFromReply
    ) {
      downgradedCount++;
      items.push({
        id,
        category: candidate.category,
        status: "UNCLEAR",
        title: candidate.title,
        detail: candidate.detail,
        quote: verifiedQuote,
        vagueTerms: mergedVagueTerms,
        reason: `${candidate.reason} (Downgraded from CONFIRMED due to vague/conditional term: "${vagueMatches[0].matchedText}")`,
        verificationNote: `Downgraded from CONFIRMED to UNCLEAR because quote contains "${vagueMatches[0].matchedText}".`,
      });
      return;
    }

    items.push({
      id,
      category: candidate.category,
      status: candidate.status,
      title: candidate.title,
      detail: candidate.detail,
      quote: verifiedQuote,
      vagueTerms: mergedVagueTerms,
      reason: candidate.reason,
      promotedFromReply: candidate.promotedFromReply,
    });
  });

  return {
    items,
    rejectedClaims,
    downgradedCount,
  };
}
