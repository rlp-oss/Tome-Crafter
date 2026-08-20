/**
 * Flesch-Kincaid & Literary Readability Analysis Utility
 */

export interface ReadabilityMetrics {
  words: number;
  sentences: number;
  syllables: number;
  complexWords: number; // Words with >= 3 syllables
  fleschReadingEase: number; // 0 - 100+
  fleschKincaidGrade: number; // e.g. 7.4
  readingEaseLabel: string;
  readingEaseColor: string; // Tailwind color class
  gradeLevelLabel: string;
  avgSentenceLength: number; // Words per sentence
  avgSyllablesPerWord: number;
  readingTimeMinutes: number;
  complexityLevel: "Very Easy" | "Easy" | "Accessible" | "Moderate" | "Literary" | "Academic";
}

/**
 * Counts syllables in an individual English word using vowel group heuristics
 */
export function countSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!clean) return 0;
  if (clean.length <= 3) return 1;

  // Specific common short words or irregulars
  const processed = clean
    .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "")
    .replace(/^y/, "");

  const vowelMatches = processed.match(/[aeiouy]{1,2}/g);
  let count = vowelMatches ? vowelMatches.length : 1;

  // Adjust for double-vowel diphthongs or specific endings
  if (clean.endsWith("ia") || clean.endsWith("io") || clean.endsWith("ient")) {
    count++;
  }

  return Math.max(1, count);
}

/**
 * Computes full Flesch-Kincaid and text complexity metrics for a given manuscript string.
 */
export function calculateReadability(text: string): ReadabilityMetrics {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      words: 0,
      sentences: 0,
      syllables: 0,
      complexWords: 0,
      fleschReadingEase: 100,
      fleschKincaidGrade: 0,
      readingEaseLabel: "No text",
      readingEaseColor: "text-stone-400",
      gradeLevelLabel: "Grade 0",
      avgSentenceLength: 0,
      avgSyllablesPerWord: 0,
      readingTimeMinutes: 0,
      complexityLevel: "Accessible",
    };
  }

  // Words breakdown
  const wordTokens = trimmed
    .split(/\s+/)
    .map((w) => w.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, ""))
    .filter((w) => w.length > 0);

  const words = Math.max(1, wordTokens.length);

  // Sentences breakdown (. ! ? or paragraph breaks)
  const sentenceMatches = trimmed.split(/[.!?]+|\n{2,}/).filter((s) => s.trim().length > 0);
  const sentences = Math.max(1, sentenceMatches.length);

  // Syllables and complex words
  let syllables = 0;
  let complexWords = 0;

  wordTokens.forEach((word) => {
    const syl = countSyllables(word);
    syllables += syl;
    if (syl >= 3) {
      complexWords++;
    }
  });

  const avgSentenceLength = words / sentences;
  const avgSyllablesPerWord = syllables / words;

  // Flesch Reading Ease Formula:
  // 206.835 - (1.015 * ASL) - (84.6 * ASW)
  let fleschReadingEase = 206.835 - 1.015 * avgSentenceLength - 84.6 * avgSyllablesPerWord;
  fleschReadingEase = Math.max(0, Math.min(100, Math.round(fleschReadingEase * 10) / 10));

  // Flesch-Kincaid Grade Level Formula:
  // 0.39 * ASL + 11.8 * ASW - 15.59
  let fleschKincaidGrade = 0.39 * avgSentenceLength + 11.8 * avgSyllablesPerWord - 15.59;
  fleschKincaidGrade = Math.max(1, Math.round(fleschKincaidGrade * 10) / 10);

  // Interpretations
  let readingEaseLabel = "Standard";
  let readingEaseColor = "text-emerald-400";
  let complexityLevel: ReadabilityMetrics["complexityLevel"] = "Accessible";

  if (fleschReadingEase >= 90) {
    readingEaseLabel = "Very Easy (5th Grade)";
    readingEaseColor = "text-emerald-400";
    complexityLevel = "Very Easy";
  } else if (fleschReadingEase >= 80) {
    readingEaseLabel = "Easy (6th Grade)";
    readingEaseColor = "text-emerald-400";
    complexityLevel = "Easy";
  } else if (fleschReadingEase >= 70) {
    readingEaseLabel = "Fairly Easy (7th Grade)";
    readingEaseColor = "text-emerald-300";
    complexityLevel = "Accessible";
  } else if (fleschReadingEase >= 60) {
    readingEaseLabel = "Standard / Commercial (8th–9th Grade)";
    readingEaseColor = "text-amber-300";
    complexityLevel = "Moderate";
  } else if (fleschReadingEase >= 50) {
    readingEaseLabel = "Fairly Difficult (10th–12th Grade)";
    readingEaseColor = "text-amber-400";
    complexityLevel = "Literary";
  } else if (fleschReadingEase >= 30) {
    readingEaseLabel = "Difficult (College Level)";
    readingEaseColor = "text-rose-400";
    complexityLevel = "Literary";
  } else {
    readingEaseLabel = "Dense / Academic";
    readingEaseColor = "text-rose-500";
    complexityLevel = "Academic";
  }

  const gradeLevelLabel = `Grade ${fleschKincaidGrade.toFixed(1)}`;
  const readingTimeMinutes = Math.max(1, Math.ceil(words / 225));

  return {
    words,
    sentences,
    syllables,
    complexWords,
    fleschReadingEase,
    fleschKincaidGrade,
    readingEaseLabel,
    readingEaseColor,
    gradeLevelLabel,
    avgSentenceLength: Math.round(avgSentenceLength * 10) / 10,
    avgSyllablesPerWord: Math.round(avgSyllablesPerWord * 100) / 100,
    readingTimeMinutes,
    complexityLevel,
  };
}
