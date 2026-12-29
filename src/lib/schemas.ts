import { z } from "zod";

export const RequirementCategorySchema = z.enum([
  "deliverables",
  "features",
  "constraints",
  "deadlines",
  "budget",
  "content_assets",
  "responsibilities",
  "definition_of_done",
  "vague_language",
  "missing_decisions",
]);

export const ClassificationStatusSchema = z.enum([
  "CONFIRMED",
  "UNCLEAR",
  "MISSING",
]);

export const SourceQuoteSchema = z.object({
  text: z.string().min(1),
  startIndex: z.number().int().nonnegative(),
  endIndex: z.number().int().positive(),
  verified: z.boolean(),
});

export const CandidateAIItemSchema = z.object({
  category: RequirementCategorySchema,
  status: ClassificationStatusSchema,
  title: z.string().min(1).max(200),
  detail: z.string().min(1).max(1000),
  quoteText: z.string().nullable(),
  startIndex: z.number().int().nonnegative().optional(),
  endIndex: z.number().int().nonnegative().optional(),
  vagueTerms: z.array(z.string()).default([]),
  reason: z.string().min(1).max(500),
});

export const AIProviderResponseSchema = z.object({
  items: z.array(CandidateAIItemSchema).max(100),
});

export const AnalyzeRequestPayloadSchema = z.object({
  rawRequest: z.string().max(10000),
  mode: z.enum(["deterministic", "ai-assisted"]).default("deterministic"),
  strictQuoteVerification: z.boolean().default(true),
});

export const AuditItemSchema = z.object({
  id: z.string(),
  category: RequirementCategorySchema,
  status: ClassificationStatusSchema,
  title: z.string(),
  detail: z.string(),
  quote: SourceQuoteSchema.nullable(),
  vagueTerms: z.array(z.string()),
  reason: z.string(),
  verificationNote: z.string().optional(),
  promotedFromReply: z.boolean().optional(),
});

export const AppSettingsSchema = z.object({
  preferredEngine: z.enum(["deterministic", "ai-assisted"]),
  defaultQuestionMode: z.enum(["email", "chat"]),
  strictQuoteVerification: z.boolean(),
  autoSaveDrafts: z.boolean(),
});

export const EditableBriefSchema = z.object({
  projectOverview: z.string(),
  confirmedScope: z.string(),
  deliverables: z.string(),
  timeline: z.string(),
  budgetAndConstraints: z.string(),
  contentAndResponsibilities: z.string(),
  definitionOfDone: z.string(),
});
