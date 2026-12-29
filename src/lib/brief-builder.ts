import type {
  AuditItem,
  ClientQuestion,
  DeliverableTask,
  EditableBrief,
  QuestionPriority,
  RequirementCategory,
} from "./types";

const TBC = "To be confirmed";

function joinConfirmedQuotes(items: AuditItem[], categories: RequirementCategory[]): string {
  const confirmed = items.filter(
    (item) => item.status === "CONFIRMED" && categories.includes(item.category) && item.quote
  );
  if (confirmed.length === 0) {
    return TBC;
  }
  return confirmed
    .map((item) => `• ${item.detail} (Source: "${item.quote?.text}")`)
    .join("\n");
}

/**
 * Generates an EditableBrief strictly from CONFIRMED audit items.
 * Unconfirmed sections default to "To be confirmed".
 */
export function buildInitialBrief(auditItems: AuditItem[]): EditableBrief {
  const deliverables = joinConfirmedQuotes(auditItems, ["deliverables"]);
  const features = joinConfirmedQuotes(auditItems, ["features"]);
  const timeline = joinConfirmedQuotes(auditItems, ["deadlines"]);
  const budgetAndConstraints = joinConfirmedQuotes(auditItems, ["budget", "constraints"]);
  const contentAndResponsibilities = joinConfirmedQuotes(auditItems, [
    "content_assets",
    "responsibilities",
  ]);
  const definitionOfDone = joinConfirmedQuotes(auditItems, ["definition_of_done"]);

  const confirmedCount = auditItems.filter((i) => i.status === "CONFIRMED").length;
  const unclearCount = auditItems.filter((i) => i.status === "UNCLEAR").length;
  const missingCount = auditItems.filter((i) => i.status === "MISSING").length;

  const projectOverview =
    confirmedCount > 0
      ? `Evidence-backed brief derived strictly from ${confirmedCount} confirmed client statement(s). ${unclearCount} unclear item(s) and ${missingCount} missing decision(s) remain flagged for confirmation.`
      : TBC;

  return {
    projectOverview,
    confirmedScope: features,
    deliverables,
    timeline,
    budgetAndConstraints,
    contentAndResponsibilities,
    definitionOfDone,
  };
}

/**
 * Generates the Deliverables Checklist strictly from verified, CONFIRMED deliverable items.
 * Never converts UNCLEAR or MISSING items into checklist tasks.
 */
export function buildDeliverablesChecklist(auditItems: AuditItem[]): DeliverableTask[] {
  const confirmedDeliverables = auditItems.filter(
    (item) => item.category === "deliverables" && item.status === "CONFIRMED" && item.quote?.verified
  );

  return confirmedDeliverables.map((item, idx) => ({
    id: `deliv-${idx + 1}-${item.id}`,
    text: item.detail,
    completed: false,
    quote: item.quote,
    isManual: false,
  }));
}

interface QuestionTemplate {
  priority: QuestionPriority;
  email: (item: AuditItem) => string;
  chat: (item: AuditItem) => string;
}

const CATEGORY_QUESTION_TEMPLATES: Record<RequirementCategory, QuestionTemplate> = {
  budget: {
    priority: "P0",
    email: (item) =>
      item.status === "UNCLEAR"
        ? `Regarding budget ("${item.quote?.text ?? ""}"), could you confirm your approved budget ceiling or target range so we can align scope accordingly?`
        : "Could you confirm your approved budget ceiling or target investment range for this project?",
    chat: (item) =>
      item.status === "UNCLEAR"
        ? `On "${item.quote?.text ?? "budget"}", what's your firm budget ceiling?`
        : "What's your target budget or ceiling for this build?",
  },
  deadlines: {
    priority: "P0",
    email: (item) =>
      item.status === "UNCLEAR"
        ? `You mentioned "${item.quote?.text ?? "timeline"}". What exact calendar date do you need the project live or delivered by?`
        : "What is your exact target launch date or deadline for final delivery?",
    chat: (item) =>
      item.status === "UNCLEAR"
        ? `On "${item.quote?.text ?? "timing"}", what exact date do you need this live?`
        : "What exact date are you aiming to launch?",
  },
  deliverables: {
    priority: "P0",
    email: (item) =>
      item.status === "UNCLEAR"
        ? `When you wrote "${item.quote?.text ?? ""}", could you list the exact pages, screens, or deliverables you expect in v1?`
        : "Could you confirm the exact list of pages, screens, or deliverables required for v1?",
    chat: (item) =>
      item.status === "UNCLEAR"
        ? `For "${item.quote?.text ?? "deliverables"}", which exact pages/screens do you need in v1?`
        : "Which exact pages or deliverables should be included in v1?",
  },
  missing_decisions: {
    priority: "P0",
    email: (item) =>
      `Before we lock the scope, could you clarify the unaddressed areas (${item.detail.replace("Not mentioned in client message: ", "")})?`,
    chat: (item) =>
      `Quick check before quoting — can you confirm: ${item.detail.replace("Not mentioned in client message: ", "")}?`,
  },
  features: {
    priority: "P1",
    email: (item) =>
      item.status === "UNCLEAR"
        ? `Concerning "${item.quote?.text ?? ""}", could you specify the exact user actions, integrations, or edge cases required for v1?`
        : "Are there any specific user workflows, logins, payments, or third-party integrations needed in v1?",
    chat: (item) =>
      item.status === "UNCLEAR"
        ? `About "${item.quote?.text ?? "features"}", what exact functionality/integrations are required for v1?`
        : "Do you need specific features like auth, payments, or integrations in v1?",
  },
  constraints: {
    priority: "P1",
    email: (item) =>
      item.status === "UNCLEAR"
        ? `You noted "${item.quote?.text ?? ""}". Are there specific frameworks, hosting platforms, browsers, or compliance rules we must adhere to?`
        : "Do you have any required tech stack, hosting platform, device support, or compliance constraints?",
    chat: (item) =>
      item.status === "UNCLEAR"
        ? `Regarding "${item.quote?.text ?? "constraints"}", any specific tech stack, hosting, or device requirements?`
        : "Any must-use tech stack, hosting, or browser/device requirements?",
  },
  vague_language: {
    priority: "P1",
    email: (item) =>
      `You used the phrase "${item.quote?.text ?? ""}". ${item.detail.replace(/^.*Suggested question:\s*/i, "")}`,
    chat: (item) =>
      `When you say "${item.quote?.text ?? ""}", what specifically would success look like for you?`,
  },
  content_assets: {
    priority: "P2",
    email: (item) =>
      item.status === "UNCLEAR"
        ? `Regarding "${item.quote?.text ?? ""}", will your team provide final copy, images, and brand assets before development starts, or should asset creation be scoped separately?`
        : "Who will provide the final copy, photography, logo/brand kit, and domain/hosting credentials?",
    chat: (item) =>
      item.status === "UNCLEAR"
        ? `On "${item.quote?.text ?? "assets"}", will you send final copy/images/brand files or do we need to source them?`
        : "Will you provide final copy, images, and brand files, or should we source them?",
  },
  responsibilities: {
    priority: "P2",
    email: (item) =>
      item.status === "UNCLEAR"
        ? `Referring to "${item.quote?.text ?? ""}", who will handle deployment, final QA approval, and ongoing post-launch maintenance?`
        : "Who will be the single point of contact for review/sign-off, deployment, and post-launch maintenance?",
    chat: (item) =>
      item.status === "UNCLEAR"
        ? `On "${item.quote?.text ?? "ownership"}", who handles hosting, final sign-off, and post-launch updates?`
        : "Who owns hosting, review sign-off, and post-launch maintenance?",
  },
  definition_of_done: {
    priority: "P2",
    email: (item) =>
      item.status === "UNCLEAR"
        ? `You mentioned "${item.quote?.text ?? ""}". What concrete acceptance criteria or staging sign-off checks will confirm the project is ready for launch?`
        : "What specific acceptance criteria or staging sign-off process defines 'done' for final handover?",
    chat: (item) =>
      item.status === "UNCLEAR"
        ? `For "${item.quote?.text ?? "completion"}", what concrete checks confirm it's ready to sign off?`
        : "What acceptance checks define 'done' for final launch sign-off?",
  },
};

/**
 * Builds prioritized P0 / P1 / P2 clarification questions from UNCLEAR and MISSING audit items.
 */
export function buildClientQuestions(auditItems: AuditItem[]): ClientQuestion[] {
  const actionable = auditItems.filter(
    (item) => item.status === "UNCLEAR" || item.status === "MISSING"
  );

  // Deduplicate by category + quote text or missing state to keep question list tight and useful
  const seenKeys = new Set<string>();
  const questions: ClientQuestion[] = [];

  for (const item of actionable) {
    // Skip duplicate vague_language items if we already generated a question for the exact vague term
    const dedupeKey =
      item.category === "vague_language"
        ? `vague:${item.quote?.text.toLowerCase()}`
        : `${item.category}:${item.status}:${item.quote?.text ?? "missing"}`;

    if (seenKeys.has(dedupeKey)) {
      continue;
    }
    seenKeys.add(dedupeKey);

    const template = CATEGORY_QUESTION_TEMPLATES[item.category];
    questions.push({
      id: `q-${questions.length + 1}-${item.category}`,
      priority: template.priority,
      category: item.category,
      questionEmail: template.email(item),
      questionChat: template.chat(item),
      rationale: item.reason,
      resolved: false,
      linkedAuditItemId: item.id,
    });
  }

  // Sort P0 -> P1 -> P2
  const priorityOrder: Record<QuestionPriority, number> = { P0: 0, P1: 1, P2: 2 };
  return questions.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
}
