export interface AtsAnalysisResult {
  score: number; // 0..100
  matchedKeywords: string[];
  missingKeywords: string[];
  wordCount: number;
  metricsCount: number;
  actionVerbsCount: number;
  recommendations: string[];
}

const STOP_WORDS = new Set([
  "about", "above", "across", "after", "again", "against", "align", "almost",
  "alone", "along", "already", "also", "although", "always", "among", "another",
  "around", "because", "before", "being", "below", "between", "both", "bring",
  "build", "building", "business", "candidate", "candidates", "company", "could",
  "create", "daily", "deliver", "department", "description", "detail", "details",
  "different", "drive", "during", "ensure", "environment", "equal", "every",
  "excellent", "experience", "experienced", "fast", "first", "focus", "focused",
  "from", "great", "growth", "have", "having", "help", "high", "hiring", "ideal",
  "impact", "including", "industry", "into", "join", "just", "keep", "knowledge",
  "large", "level", "looking", "make", "making", "many", "more", "most", "must",
  "need", "needed", "needs", "next", "opportunity", "organization", "other", "others",
  "over", "paced", "part", "partner", "people", "position", "preferred", "proven",
  "qualifications", "quality", "required", "requirements", "responsibilities",
  "results", "role", "roles", "same", "seeking", "should", "skills", "some",
  "strong", "success", "successful", "such", "support", "team", "teams", "than",
  "that", "their", "them", "then", "there", "these", "they", "this", "those",
  "through", "time", "together", "under", "understanding", "using", "very",
  "want", "well", "what", "when", "where", "which", "while", "will", "with",
  "within", "without", "work", "working", "would", "year", "years", "your",
]);

const ACTION_VERBS = new Set([
  "accelerated", "achieved", "architected", "automated", "built", "consolidated",
  "created", "cut", "delivered", "designed", "developed", "directed", "drove",
  "engineered", "expanded", "generated", "grew", "implemented", "improved",
  "increased", "launched", "led", "managed", "mentored", "migrated", "negotiated",
  "optimized", "orchestrated", "owned", "partnered", "pioneered", "reduced",
  "redesigned", "scaled", "shipped", "simplified", "spearheaded", "streamlined",
  "trained", "transformed",
]);

function extractTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^[.-]+|[.-]+$/g, ""))
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));
}

/**
 * 100% deterministic, client-safe ATS resume-to-job-description keyword analyzer.
 * Zero server uploads and zero AI API costs.
 */
export function analyzeAtsMatch(
  resumeText: string,
  jobDescriptionText: string,
): AtsAnalysisResult {
  const resumeWords = resumeText.trim().split(/\s+/).filter(Boolean);
  const wordCount = resumeWords.length;

  const resumeTokens = new Set(extractTokens(resumeText));
  const jdTokens = extractTokens(jobDescriptionText);

  // Rank JD keywords by frequency so role-critical terms surface first
  const freq = new Map<string, number>();
  for (const tok of jdTokens) {
    freq.set(tok, (freq.get(tok) ?? 0) + 1);
  }

  const rankedJdKeywords = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 28)
    .map(([word]) => word);

  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const kw of rankedJdKeywords) {
    if (resumeTokens.has(kw)) {
      matchedKeywords.push(kw);
    } else {
      missingKeywords.push(kw);
    }
  }

  const metricsMatches = resumeText.match(/(\$[\d,.]+[kmb]?|\d+(\.\d+)?%|\b\d{2,}[+]?\b)/gi) ?? [];
  const metricsCount = metricsMatches.length;

  const lowerWords = new Set(
    resumeText
      .toLowerCase()
      .replace(/[^a-z\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean),
  );
  let actionVerbsCount = 0;
  for (const verb of ACTION_VERBS) {
    if (lowerWords.has(verb)) actionVerbsCount++;
  }

  const keywordRatio =
    rankedJdKeywords.length > 0
      ? matchedKeywords.length / rankedJdKeywords.length
      : 0;
  const metricsBonus = Math.min(15, metricsCount * 3);
  const verbBonus = Math.min(10, actionVerbsCount * 2);
  const rawScore =
    rankedJdKeywords.length > 0
      ? Math.round(keywordRatio * 75 + metricsBonus + verbBonus)
      : Math.min(100, Math.round(35 + metricsBonus * 2 + verbBonus * 2));

  const recommendations: string[] = [];
  if (rankedJdKeywords.length > 0 && missingKeywords.length > 0) {
    recommendations.push(
      `Weave top missing job terms naturally into your bullets: ${missingKeywords.slice(0, 5).join(", ")}.`,
    );
  }
  if (metricsCount < 4) {
    recommendations.push(
      "Add more quantified outcomes (%, $, hours saved, or team/customer counts) to strengthen recruiter scanability.",
    );
  }
  if (actionVerbsCount < 4) {
    recommendations.push(
      "Start experience bullets with strong past-tense action verbs (Led, Shipped, Reduced, Scaled, Automated).",
    );
  }
  if (wordCount < 220) {
    recommendations.push(
      "Your resume looks light (<220 words). Expand key achievements and technical/domain skills.",
    );
  } else if (wordCount > 850) {
    recommendations.push(
      "Your resume is dense (>850 words). Trim older bullets so recruiters can scan it in 10 seconds.",
    );
  }

  return {
    score: Math.max(0, Math.min(100, rawScore)),
    matchedKeywords,
    missingKeywords,
    wordCount,
    metricsCount,
    actionVerbsCount,
    recommendations,
  };
}
