import type {
  AuditItem,
  DimensionStatus,
  RadarDimension,
  RadarDimensionKey,
  RequirementCategory,
  ScopeRiskRadar,
} from "./types";

interface DimensionConfig {
  key: RadarDimensionKey;
  label: string;
  maxScore: number;
  categories: RequirementCategory[];
  whyItMatters: string;
  defaultMissing: string;
}

const DIMENSION_CONFIGS: DimensionConfig[] = [
  {
    key: "deliverables",
    label: "Deliverables",
    maxScore: 20,
    categories: ["deliverables"],
    whyItMatters:
      "Explicitly named pages, screens, or artifacts prevent unlimited 'just one more screen' scope expansion.",
    defaultMissing: "No concrete pages, screens, apps, or output artifacts were explicitly confirmed.",
  },
  {
    key: "features",
    label: "Features",
    maxScore: 20,
    categories: ["features"],
    whyItMatters:
      "Unverified feature expectations (auth, payments, integrations) are the #1 driver of underestimated build hours.",
    defaultMissing: "Functional workflows, integrations, or user capabilities have not been explicitly defined.",
  },
  {
    key: "content_assets",
    label: "Content & Assets",
    maxScore: 15,
    categories: ["content_assets", "responsibilities"],
    whyItMatters:
      "Waiting on client copy, brand assets, or hosting credentials frequently stalls launch timelines.",
    defaultMissing: "Asset ownership, copy readiness, and hosting/domain responsibilities are unconfirmed.",
  },
  {
    key: "timeline",
    label: "Timeline",
    maxScore: 15,
    categories: ["deadlines"],
    whyItMatters:
      "Relative phrases like 'ASAP' or 'soon' cannot be scheduled into sprints or milestone commitments.",
    defaultMissing: "No concrete calendar launch date or milestone schedule was confirmed.",
  },
  {
    key: "constraints",
    label: "Constraints",
    maxScore: 15,
    categories: ["constraints", "budget"],
    whyItMatters:
      "Budget ceilings, tech stack mandates, and device/browser rules determine architecture before coding begins.",
    defaultMissing: "Budget ceiling, technical stack, or browser/device constraints were not explicitly confirmed.",
  },
  {
    key: "definition_of_done",
    label: "Definition of Done",
    maxScore: 15,
    categories: ["definition_of_done"],
    whyItMatters:
      "Agreed acceptance criteria and handover conditions protect both parties during final review and invoicing.",
    defaultMissing: "No objective acceptance criteria, staging sign-off, or launch handover condition was stated.",
  },
];

/**
 * Computes a deterministic, transparent 0-100 Scope Risk Radar score from verified AuditItems.
 *
 * Scoring formula per dimension (maxScore = weight):
 * - >= 1 CONFIRMED and 0 UNCLEAR -> 100% of weight
 * - >= 1 CONFIRMED and >= 1 UNCLEAR -> 70% of weight
 * - 0 CONFIRMED and >= 1 UNCLEAR -> 35% of weight
 * - 0 CONFIRMED and 0 UNCLEAR -> 0% of weight
 * - Vague-language penalty: -1 pt per vague term found in that dimension's items (capped at 3 pts, floored at 0).
 */
export function calculateScopeRiskRadar(auditItems: AuditItem[]): ScopeRiskRadar {
  const dimensions: RadarDimension[] = DIMENSION_CONFIGS.map((cfg) => {
    const relevant = auditItems.filter((item) =>
      cfg.categories.includes(item.category)
    );

    const confirmedCount = relevant.filter((i) => i.status === "CONFIRMED").length;
    const unclearCount = relevant.filter((i) => i.status === "UNCLEAR").length;
    const missingCount = relevant.filter((i) => i.status === "MISSING").length;

    let ratio = 0;
    if (confirmedCount > 0 && unclearCount === 0) {
      ratio = 1.0;
    } else if (confirmedCount > 0 && unclearCount > 0) {
      ratio = 0.7;
    } else if (confirmedCount === 0 && unclearCount > 0) {
      ratio = 0.35;
    }

    const vagueCount = relevant.reduce((sum, item) => sum + item.vagueTerms.length, 0);
    const vaguePenalty = Math.min(3, vagueCount);
    const rawScore = Math.round(cfg.maxScore * ratio) - (ratio > 0 ? vaguePenalty : 0);
    const score = Math.max(0, Math.min(cfg.maxScore, rawScore));

    let status: DimensionStatus = "AT_RISK";
    if (score >= Math.round(cfg.maxScore * 0.8)) {
      status = "STRONG";
    } else if (score >= Math.round(cfg.maxScore * 0.35)) {
      status = "PARTIAL";
    }

    let missingSummary = cfg.defaultMissing;
    if (confirmedCount > 0 && unclearCount === 0 && missingCount === 0) {
      missingSummary = "Explicitly confirmed with verbatim source evidence.";
    } else if (confirmedCount > 0 && unclearCount > 0) {
      missingSummary = `${unclearCount} unclear item(s) still need clarification before locking scope.`;
    } else if (unclearCount > 0) {
      missingSummary = `Mentioned with ${unclearCount} ambiguous or conditional statement(s), but nothing is confirmed.`;
    }

    return {
      key: cfg.key,
      label: cfg.label,
      score,
      maxScore: cfg.maxScore,
      status,
      confirmedCount,
      unclearCount,
      missingCount,
      missingSummary,
      whyItMatters: cfg.whyItMatters,
    };
  });

  const overallScore = Math.max(
    0,
    Math.min(
      100,
      dimensions.reduce((acc, d) => acc + d.score, 0)
    )
  );

  let riskLevel: ScopeRiskRadar["riskLevel"] = "CRITICAL";
  if (overallScore >= 80) {
    riskLevel = "LOW";
  } else if (overallScore >= 55) {
    riskLevel = "MODERATE";
  } else if (overallScore >= 30) {
    riskLevel = "HIGH";
  }

  const formulaExplanation =
    "Deterministic score (0–100) across 6 weighted dimensions: Deliverables (20), Features (20), Content & Assets (15), Timeline (15), Constraints (15), Definition of Done (15). Each dimension earns 100% when backed exclusively by CONFIRMED quotes, 70% when mixed with UNCLEAR quotes, 35% when only UNCLEAR mentions exist, and 0% when MISSING, minus up to 3 penalty points for vague terms.";

  return {
    overallScore,
    riskLevel,
    dimensions,
    formulaExplanation,
  };
}
