import { AgentId, Book, Chapter, CritiqueResult, LoreEntry, PublishingKit } from "../types";

export const apiService = {
  // Send message to Realm Master agent
  async chatWithAgent(params: {
    agentId: AgentId;
    message: string;
    bookContext?: Partial<Book>;
    chapterContext?: Partial<Chapter>;
    chatHistory?: { role: "user" | "agent"; text: string }[];
  }): Promise<{ text: string; agentId: AgentId }> {
    const res = await fetch("/api/agents/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `HTTP error ${res.status}`);
    }
    return res.json();
  },

  // Plot Architect: Generate full chapter outline
  async generateOutline(params: {
    title: string;
    genre: string;
    premise: string;
    targetChapterCount?: number;
    targetWordCount?: number;
    tone?: string;
  }): Promise<{
    logline: string;
    theme: string;
    acts: {
      actName: string;
      summary: string;
      chapters: {
        number: number;
        title: string;
        summary: string;
        goal: string;
        conflict: string;
        cliffhanger: string;
        pov: string;
        setting: string;
        targetWords: number;
      }[];
    }[];
  }> {
    const res = await fetch("/api/agents/generate-outline", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to generate outline.");
    }
    return res.json();
  },

  // Prose Stylist: Write, expand, continue, or rewrite prose
  async writeProse(params: {
    mode: "write_scene" | "continue" | "expand_sensory" | "show_not_tell" | "dialogue_polish" | "rewrite";
    chapterTitle: string;
    sceneBeats?: string;
    currentContent?: string;
    bookContext?: Partial<Book>;
    instructions?: string;
    wordGoal?: number;
  }): Promise<{ text: string }> {
    const res = await fetch("/api/agents/write-prose", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to generate prose.");
    }
    return res.json();
  },

  // Editorial Director: Critique & Proof Chapter
  async critiqueChapter(params: {
    chapterTitle: string;
    content: string;
    bookContext?: Partial<Book>;
  }): Promise<CritiqueResult> {
    const res = await fetch("/api/agents/critique-chapter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to critique chapter.");
    }
    return res.json();
  },

  // Worldbuilding Scholar: Generate deep lore entry
  async generateLore(params: {
    category: string;
    name: string;
    promptHint?: string;
    bookContext?: Partial<Book>;
  }): Promise<Partial<LoreEntry>> {
    const res = await fetch("/api/agents/worldbuilding-lore", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to generate lore.");
    }
    return res.json();
  },

  // Publishing Agent: Complete Commercial Kit
  async generatePublishingKit(params: {
    book: Partial<Book>;
    targetPlatform?: string;
  }): Promise<PublishingKit> {
    const res = await fetch("/api/agents/generate-publishing-kit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to generate publishing kit.");
    }
    return res.json();
  },

  // Art Director: Generate / enhance illustration prompt & generate image
  async generateIllustration(params: {
    prompt: string;
    style?: string;
    aspectRatio?: "1:1" | "3:4" | "4:3" | "9:16" | "16:9";
    sceneContext?: string;
  }): Promise<{
    enhancedPrompt: string;
    imageUrl: string | null;
    aspectRatio: string;
    style: string;
  }> {
    const res = await fetch("/api/agents/generate-illustration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to create illustration.");
    }
    return res.json();
  },

  // Typesetting Sovereign: Auto-format raw manuscript
  async autoFormatText(params: {
    rawText: string;
    preset?: string;
    options?: any;
  }): Promise<{ formattedText: string }> {
    const res = await fetch("/api/agents/auto-format-text", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to auto-format text.");
    }
    return res.json();
  },

  // Build Upon My Idea: Full AI Expansion with Google Search Grounding & Footnotes
  async buildIdea(params: {
    idea: string;
    title?: string;
    genre?: string;
    tone?: string;
    targetChapterCount?: number;
    targetWordCount?: number;
    enableSearchGrounding?: boolean;
    mode?: "comprehensive" | "historical_research" | "sci_fi_feasibility" | "mystery_logic";
    researchTopics?: string;
  }): Promise<any> {
    const res = await fetch("/api/agents/build-idea", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to build idea and generate outline.");
    }
    return res.json();
  },

  // Fact Verification & Research Grounding
  async verifyFact(params: {
    claim: string;
    context?: string;
    topic?: string;
    genre?: string;
  }): Promise<any> {
    const res = await fetch("/api/agents/verify-fact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to verify fact.");
    }
    return res.json();
  },

  // General text generation helper via Architect agent
  async generateText(params: { prompt: string }): Promise<string> {
    const res = await this.chatWithAgent({
      agentId: "architect",
      message: params.prompt,
    });
    return res.text;
  },

  // Audit Originality Meter & H.U.M.A.N. Ethical Attribution
  async auditOriginality(params: {
    title: string;
    author: string;
    sampleText?: string;
    taggedAuthors?: any[];
    targetScoreOverride?: number;
  }): Promise<any> {
    const res = await fetch("/api/royalties/audit-originality", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to audit originality.");
    }
    return res.json();
  },

  // Submit Micro-Royalties via H.U.M.A.N. Badge & Stripe Sandbox
  async submitMicroRoyalties(params: {
    bookTitle: string;
    authorName: string;
    originalityScore: number;
    totalPoolAmount?: number;
    taggedAuthors?: any[];
  }): Promise<any> {
    const res = await fetch("/api/royalties/submit-micro-royalties", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to submit micro-royalties.");
    }
    return res.json();
  },

  // Get Micro-Royalty Ledger
  async getRoyaltyLedger(): Promise<{ ledger: any[] }> {
    const res = await fetch("/api/royalties/ledger");
    if (!res.ok) {
      throw new Error("Failed to fetch royalty ledger.");
    }
    return res.json();
  },
};
