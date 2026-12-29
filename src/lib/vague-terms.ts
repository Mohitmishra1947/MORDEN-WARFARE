export interface VagueTermDefinition {
  term: string;
  pattern: RegExp;
  categoryHint: "timeline" | "scope" | "budget" | "quality" | "conditional";
  explanation: string;
  clarificationPrompt: string;
}

export const VAGUE_TERMS_DICTIONARY: VagueTermDefinition[] = [
  {
    term: "ASAP",
    pattern: /\basap\b/gi,
    categoryHint: "timeline",
    explanation: "No concrete target date or milestone is defined.",
    clarificationPrompt: "What exact calendar date do you need the final delivery by?",
  },
  {
    term: "soon",
    pattern: /\b(soon|shortly|real quick|quickly|fast turnaround)\b/gi,
    categoryHint: "timeline",
    explanation: "Relative urgency without a calendar date creates schedule ambiguity.",
    clarificationPrompt: "Which exact date or week defines your target launch?",
  },
  {
    term: "next week / this month",
    pattern: /\b(next week|this week|this month|next month|end of month)\b/gi,
    categoryHint: "timeline",
    explanation: "Relative timeframe without a specific day or timezone.",
    clarificationPrompt: "Please confirm the exact calendar date for this milestone.",
  },
  {
    term: "clean / modern / sleek",
    pattern: /\b(clean|modern|sleek|minimal|minimalist|premium|polished|nice|cool|pop)\b/gi,
    categoryHint: "quality",
    explanation: "Subjective visual preference without reference examples or brand guidelines.",
    clarificationPrompt: "Can you share 2–3 reference sites or brand guidelines that represent this look?",
  },
  {
    term: "user-friendly / intuitive",
    pattern: /\b(user[- ]friendly|intuitive|seamless|easy to use|smooth)\b/gi,
    categoryHint: "quality",
    explanation: "Subjective usability goal without measurable user flows or acceptance tests.",
    clarificationPrompt: "Which specific user flows or accessibility standards must be verified?",
  },
  {
    term: "simple / basic / standard",
    pattern: /\b(simple|basic|standard|lightweight|normal)\b/gi,
    categoryHint: "scope",
    explanation: "Different stakeholders interpret 'simple' or 'standard' very differently.",
    clarificationPrompt: "Please list the exact fields, screens, or states required so nothing is assumed.",
  },
  {
    term: "etc. / and more / stuff like that",
    pattern: /\b(etc\.?|and more|and so on|stuff like that|things like that|similar)\b/gi,
    categoryHint: "scope",
    explanation: "Open-ended list leaves scope boundaries undefined.",
    clarificationPrompt: "Please provide the complete, closed list of items instead of open-ended phrasing.",
  },
  {
    term: "like [brand/site]",
    pattern: /\blike\s+(airbnb|uber|apple|stripe|amazon|netflix|shopify|notion)\b/gi,
    categoryHint: "scope",
    explanation: "Comparing to a large platform hides thousands of unstated features.",
    clarificationPrompt: "Which exact screens or behaviours from that reference do you actually need in v1?",
  },
  {
    term: "maybe / probably / might / if possible",
    pattern: /\b(maybe|probably|possibly|might|if possible|ideally|hopefully|could also)\b/gi,
    categoryHint: "conditional",
    explanation: "Conditional phrasing makes it unclear whether the item is in scope for v1 or optional.",
    clarificationPrompt: "Should this be included in the mandatory v1 scope or deferred to a later phase?",
  },
  {
    term: "around / roughly / flexible",
    pattern: /\b(around|roughly|approximately|flexible|negotiable|reasonable|ballpark)\b/gi,
    categoryHint: "budget",
    explanation: "Approximate range instead of a fixed ceiling or approved figure.",
    clarificationPrompt: "What is your firm approved ceiling or target figure?",
  },
  {
    term: "TBD / not sure / let's discuss",
    pattern: /\b(tbd|to be decided|not sure|unsure|let'?s discuss|figure out later|we'?ll see)\b/gi,
    categoryHint: "conditional",
    explanation: "Explicitly deferred decision that blocks accurate scoping.",
    clarificationPrompt: "When and by whom will this decision be finalised?",
  },
  {
    term: "SEO friendly / fast / scalable",
    pattern: /\b(seo[- ]friendly|scalable|fast|high[- ]performing|secure|mobile[- ]friendly)\b/gi,
    categoryHint: "quality",
    explanation: "Non-functional requirement without measurable targets or benchmarks.",
    clarificationPrompt: "Do you have specific measurable targets (e.g., Lighthouse score, device breakpoints, load expectations)?",
  },
];

export interface MatchedVagueTerm {
  term: string;
  matchedText: string;
  startIndex: number;
  endIndex: number;
  explanation: string;
  clarificationPrompt: string;
  categoryHint: VagueTermDefinition["categoryHint"];
}

/**
 * Scans raw text for vague or ambiguous terms and returns exact character positions.
 */
export function detectVagueTerms(text: string): MatchedVagueTerm[] {
  const matches: MatchedVagueTerm[] = [];

  for (const def of VAGUE_TERMS_DICTIONARY) {
    const regex = new RegExp(def.pattern.source, def.pattern.flags);
    let match: RegExpExecArray | null = regex.exec(text);
    while (match !== null) {
      matches.push({
        term: def.term,
        matchedText: match[0],
        startIndex: match.index,
        endIndex: match.index + match[0].length,
        explanation: def.explanation,
        clarificationPrompt: def.clarificationPrompt,
        categoryHint: def.categoryHint,
      });
      if (match.index === regex.lastIndex) {
        regex.lastIndex++;
      }
      match = regex.exec(text);
    }
  }

  return matches.sort((a, b) => a.startIndex - b.startIndex);
}
