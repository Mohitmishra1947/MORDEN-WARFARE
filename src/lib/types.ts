export type RequirementCategory =
  | "deliverables"
  | "features"
  | "constraints"
  | "deadlines"
  | "budget"
  | "content_assets"
  | "responsibilities"
  | "definition_of_done"
  | "vague_language"
  | "missing_decisions";

export type ClassificationStatus = "CONFIRMED" | "UNCLEAR" | "MISSING";

export interface SourceQuote {
  text: string;
  startIndex: number;
  endIndex: number;
  verified: boolean;
}

export interface AuditItem {
  id: string;
  category: RequirementCategory;
  status: ClassificationStatus;
  title: string;
  detail: string;
  quote: SourceQuote | null;
  vagueTerms: string[];
  reason: string;
  verificationNote?: string;
  promotedFromReply?: boolean;
}

export type RadarDimensionKey =
  | "deliverables"
  | "features"
  | "content_assets"
  | "timeline"
  | "constraints"
  | "definition_of_done";

export type DimensionStatus = "STRONG" | "PARTIAL" | "AT_RISK";

export interface RadarDimension {
  key: RadarDimensionKey;
  label: string;
  score: number;
  maxScore: number;
  status: DimensionStatus;
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  missingSummary: string;
  whyItMatters: string;
}

export interface ScopeRiskRadar {
  overallScore: number;
  riskLevel: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  dimensions: RadarDimension[];
  formulaExplanation: string;
}

export interface EditableBrief {
  projectOverview: string;
  confirmedScope: string;
  deliverables: string;
  timeline: string;
  budgetAndConstraints: string;
  contentAndResponsibilities: string;
  definitionOfDone: string;
}

export interface DeliverableTask {
  id: string;
  text: string;
  completed: boolean;
  quote: SourceQuote | null;
  isManual: boolean;
}

export type QuestionPriority = "P0" | "P1" | "P2";

export interface ClientQuestion {
  id: string;
  priority: QuestionPriority;
  category: RequirementCategory;
  questionEmail: string;
  questionChat: string;
  rationale: string;
  resolved: boolean;
  linkedAuditItemId?: string;
  resolvedAnswer?: string;
}

export interface ProposedReplyUpdate {
  id: string;
  questionId: string;
  auditItemId?: string;
  category: RequirementCategory;
  matchedSentence: string;
  quote: SourceQuote;
  proposedStatement: string;
  confidenceLabel: "Direct Match" | "Possible Match";
  decision: "pending" | "approved" | "rejected";
}

export interface ProjectSession {
  id: string;
  title: string;
  rawRequest: string;
  analyzedAt: string;
  updatedAt: string;
  engineUsed: "deterministic" | "ai-assisted";
  auditItems: AuditItem[];
  rejectedClaimsCount: number;
  radar: ScopeRiskRadar;
  brief: EditableBrief;
  deliverables: DeliverableTask[];
  questions: ClientQuestion[];
  followUpRaw: string;
  proposedUpdates: ProposedReplyUpdate[];
  saved: boolean;
}

export interface AppSettings {
  preferredEngine: "deterministic" | "ai-assisted";
  defaultQuestionMode: "email" | "chat";
  strictQuoteVerification: boolean;
  autoSaveDrafts: boolean;
}

export type NavSection = "dashboard" | "analyze" | "saved" | "settings";
