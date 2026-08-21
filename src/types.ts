export type Genre =
  | "Epic Fantasy"
  | "Sci-Fi & Cyberpunk"
  | "Mystery & Thriller"
  | "Historical Fiction"
  | "Romance & Drama"
  | "Horror & Gothic"
  | "Non-Fiction & Self-Help"
  | "Young Adult"
  | "Poetry & Anthology"
  | "Children's Illustrated";

export interface ChapterIllustration {
  id: string;
  title: string;
  prompt: string;
  enhancedPrompt?: string;
  style: string;
  aspectRatio: "1:1" | "3:4" | "4:3" | "9:16" | "16:9";
  imageUrl: string;
  caption?: string;
  placement: "header" | "inline" | "fullpage" | "tail";
  createdAt: string;
}

export interface FootnoteReference {
  id: string;
  number: number;
  marker: string; // e.g. "[^1]"
  title: string;
  sourceUrl?: string;
  sourceName?: string;
  description: string;
  verifiedWithGoogle?: boolean;
  searchQuery?: string;
  chapterNumber?: number;
  snippet?: string;
}

export interface Chapter {
  id: string;
  number: number;
  act: string;
  title: string;
  summary: string;
  goal: string;
  conflict: string;
  cliffhanger: string;
  pov: string;
  setting: string;
  targetWords: number;
  wordCount: number;
  content: string;
  status: "draft" | "review" | "polished" | "final";
  illustrations: ChapterIllustration[];
  notes?: string;
  footnotes?: FootnoteReference[];
}

export interface IdeaOutlineAct {
  id: string;
  actName: string;
  summary: string;
  chapters: {
    id: string;
    number: number;
    title: string;
    summary: string;
    goal: string;
    conflict: string;
    cliffhanger: string;
    pov: string;
    setting: string;
    targetWords: number;
    footnotes?: FootnoteReference[];
  }[];
}

export interface IdeaOutline {
  logline: string;
  expandedPremise: string;
  thematicQuestion: string;
  coreConflict: string;
  targetAudience: string;
  acts: IdeaOutlineAct[];
  globalFootnotes: FootnoteReference[];
  googleSearchSources?: {
    title: string;
    uri: string;
    snippet?: string;
  }[];
  searchQueriesUsed?: string[];
  verifiedClaimsCount?: number;
}

export interface FactVerificationResult {
  claim: string;
  verdict: "Verified" | "Partially Accurate" | "Fictionalized" | "Unverified";
  confidenceScore: number;
  explanation: string;
  suggestedCorrection?: string;
  historicalContext?: string;
  sources: {
    title: string;
    uri: string;
  }[];
  suggestedFootnote?: FootnoteReference;
}

export interface LoreEntry {
  id: string;
  name: string;
  category: "Character" | "Location" | "Magic/Tech" | "Faction" | "Artifact" | "Timeline" | "Custom";
  tagline: string;
  description: string;
  secretsOrFlaws?: string;
  sensoryDetails?: {
    sight?: string;
    sound?: string;
    scent?: string;
  };
  relatedEntities?: string[];
  plotHooks?: string[];
  avatarUrl?: string;
}

export interface SalesBlurb {
  hook: string;
  body: string;
  callToAction: string;
}

export interface PrintSpecs {
  recommendedTrimSize: string;
  estimatedPageCount: number;
  spineWidthInches: number;
  margins: {
    insideGutter: string;
    outside: string;
    top: string;
    bottom: string;
  };
}

export interface PublishingKit {
  commercialTitle?: string;
  catchySubtitle?: string;
  salesBlurb: SalesBlurb;
  amazonKeywords: string[];
  bisacCategories: string[];
  compTitles?: string[];
  targetAudience: string;
  pricingRecommendations?: {
    ebook: number;
    paperback: number;
    hardcover: number;
  };
  marketingHook?: string;
  launchStrategy?: string;
  queryLetter?: string;
  printSpecs?: PrintSpecs;
  isbn?: string;
  copyrightYear?: string;
  publisherImprint?: string;
}

export interface FormattingSettings {
  trimSize: "6x9" | "5.5x8.5" | "8x10" | "pocket";
  fontPreset: "garamond" | "baskerville" | "caslon" | "merriweather" | "cinzel" | "courier" | "inter" | "custom";
  googleFontFamily?: string;
  fontColor?: string;
  fontSize: "10pt" | "11pt" | "12pt" | "13pt" | string;
  fontSizePx?: number;
  lineSpacing: "1.4" | "1.5" | "1.6" | "1.8" | string;
  lineHeightValue?: number;
  letterSpacingEm?: number;
  paragraphIndentEm?: number;
  paragraphSpacingEm?: number;
  textAlign?: "left" | "justify" | "center" | "right";
  chapterHeadingCase?: "title" | "small-caps" | "uppercase" | "roman";
  chapterWordBudget?: number;
  dropCaps: boolean;
  dropCapSize?: number;
  sceneBreakSymbol: "* * *" | "✦ ✦ ✦" | "❦" | "— ♦ —" | "···" | string;
  showPageNumbers: boolean;
  runningHeaders: boolean;
  includeFrontMatter: boolean;
  includeBackMatter: boolean;
  dedicationText: string;
  copyrightText: string;
  authorBio: string;
  newsletterLink: string;
  acknowledgments: string;
}

export interface TaggedAuthorRoyalty {
  id: string;
  name: string;
  role: "Influenced By" | "Co-Author" | "Sampled Text" | "Stylistic Homage" | "Lore Contributor";
  sharePercentage: number; // e.g. 10 (%)
  workReferenced?: string; // e.g. "Dune / Frank Herbert"
  stripeAccountId?: string; // e.g. "acct_test_12345"
  walletAddress?: string;
  payoutStatus?: "Active" | "Pending" | "Verified";
  totalMicroRoyaltiesReceived?: number;
}

export interface MicroRoyaltyTransaction {
  id: string;
  timestamp: string;
  recipientName: string;
  recipientAccount: string;
  amount: number; // in USD
  sharePercent: number;
  bookTitle: string;
  originalityScore: number;
  status: "Completed (Stripe Sandbox)" | "Verified On-Chain (C2PA)" | "Pending";
  txHash: string;
  badgeCertificationId: string;
}

export interface OriginalityReport {
  score: number; // 0 - 100
  authorSharePercent: number; // e.g. 100 if score == 100, or score if split
  copyrightStatus: "Certified 100% Original (AI-Assisted Human Author)" | "Split Multi-Author Royalty Attribution";
  c2paManifestHash: string;
  humanBadgeRoyaltyTier: "Gold Standard (100% Direct Author Payout)" | "Cleanroom Multi-Attribution (Micro-Royalty Split)";
  is100PercentOriginal: boolean;
  totalMicroRoyaltiesSubmitted: number;
  taggedAuthors: TaggedAuthorRoyalty[];
  recentTransactions: MicroRoyaltyTransaction[];
  breakdown: {
    originalHumanVoice: number; // percentage
    aiSynthesisNovelty: number; // percentage
    stylisticHomageSimilarity: number; // percentage
    referencedTextPercent: number; // percentage
  };
  analysisNotes: string;
  lastAuditedAt?: string;
}

export interface Book {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  genre: Genre;
  targetWordCount: number;
  currentWordCount: number;
  premise: string;
  tone: string;
  targetAudience?: string;
  coverImageUrl?: string;
  coverTitleFont?: string;
  coverAccentColor?: string;
  chapters: Chapter[];
  loreEntries: LoreEntry[];
  publishingKit: PublishingKit;
  formattingSettings: FormattingSettings;
  originalityReport?: OriginalityReport;
  createdAt: string;
  updatedAt: string;
}

export type AgentId = "architect" | "stylist" | "editor" | "scholar" | "artisan" | "publisher";

export interface RealmAgent {
  id: AgentId;
  name: string;
  title: string;
  realm: string;
  icon: string;
  badgeColor: string;
  description: string;
  specialties: string[];
  promptStarters: string[];
  quote: string;
}

export interface ChatMessage {
  id: string;
  agentId: AgentId;
  role: "user" | "agent" | "system";
  text: string;
  timestamp: string;
  suggestedActions?: {
    label: string;
    actionType: "insert_text" | "replace_selection" | "apply_outline" | "create_lore";
    payload: any;
  }[];
}

export interface CritiqueResult {
  readabilityScore: number;
  pacingScore: number;
  dialogueScore: number;
  sensoryScore: number;
  overallVerdict: string;
  strengths: string[];
  weaknesses: string[];
  lineEdits: {
    original: string;
    suggestion: string;
    reason: string;
  }[];
  plotConsistencyNotes: string;
}
