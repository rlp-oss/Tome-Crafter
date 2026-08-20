import React, { useState } from "react";
import {
  Users,
  Sparkles,
  Feather,
  LayoutGrid,
  CheckCircle2,
  Compass,
  BookOpenCheck,
  Send,
  Copy,
  Check,
  Loader2,
  FilePlus2,
  MessageSquare,
  ArrowRight,
  BookOpen,
} from "lucide-react";
import { AgentId, Book, ChatMessage, RealmAgent } from "../types";
import { REALM_AGENTS } from "../data/agents";
import { apiService } from "../services/api";

interface RealmCouncilProps {
  book: Book;
  onUpdateBook: (updatedBook: Book) => void;
  onNavigateToEditor: (chapterId?: string) => void;
}

export const RealmCouncil: React.FC<RealmCouncilProps> = ({
  book,
  onUpdateBook,
  onNavigateToEditor,
}) => {
  const [selectedAgentId, setSelectedAgentId] = useState<AgentId>("architect");
  const [inputMessage, setInputMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  // Per-agent chat histories
  const [chatHistories, setChatHistories] = useState<Record<AgentId, ChatMessage[]>>({
    architect: [
      {
        id: "m-arch-1",
        agentId: "architect",
        role: "agent",
        text: `Greetings, author. I am Archon Vael, Master of the Obsidian Citadel. I oversee narrative momentum, tension curves, and structural integrity for "${book.title}". How may we architect your story today?`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ],
    stylist: [
      {
        id: "m-sty-1",
        agentId: "stylist",
        role: "agent",
        text: `Welcome to the Gilded Spire. I am Lady Seraphina. Every word you write is an incantation. Let us sculpt dialogue that crackles with subtext and scenes drenched in sensory power.`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ],
    editor: [
      {
        id: "m-ed-1",
        agentId: "editor",
        role: "agent",
        text: `High Inquisitor Thorne at your service. Bring me your drafts, your plot dilemmas, and your pacing bottlenecks. We shall excise every ounce of fluff until your prose gleams like tempered steel.`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ],
    scholar: [
      {
        id: "m-sch-1",
        agentId: "scholar",
        role: "agent",
        text: `I am Archivist Elendur of the Grand Athenaeum. Whether you need an airtight magic system, geopolitical tensions, or deep character trauma bibles, the lore of "${book.title}" shall be unshakeable.`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ],
    artisan: [
      {
        id: "m-art-1",
        agentId: "artisan",
        role: "agent",
        text: `I am Grand Visualist Morgana. Together we will design covers that command attention across storefronts and chapter plates that burn themselves into the reader's imagination.`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ],
    publisher: [
      {
        id: "m-pub-1",
        agentId: "publisher",
        role: "agent",
        text: `Imperator Cassian welcomes you. When your manuscript is polished, we will craft irresistible Amazon KDP blurbs, select high-volume keywords, and format your book to conquer the marketplace.`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ],
  });

  const activeAgent = REALM_AGENTS.find((a) => a.id === selectedAgentId) || REALM_AGENTS[0];
  const currentMessages = chatHistories[selectedAgentId] || [];

  const getAgentIcon = (id: AgentId) => {
    switch (id) {
      case "architect":
        return <LayoutGrid className="w-5 h-5" />;
      case "stylist":
        return <Feather className="w-5 h-5" />;
      case "editor":
        return <CheckCircle2 className="w-5 h-5" />;
      case "scholar":
        return <Compass className="w-5 h-5" />;
      case "artisan":
        return <Sparkles className="w-5 h-5" />;
      case "publisher":
        return <BookOpenCheck className="w-5 h-5" />;
    }
  };

  const handleSendMessage = async (customPrompt?: string) => {
    const textToSend = customPrompt || inputMessage;
    if (!textToSend.trim() || isSending) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      agentId: selectedAgentId,
      role: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const updatedHistory = [...currentMessages, userMsg];
    setChatHistories({
      ...chatHistories,
      [selectedAgentId]: updatedHistory,
    });
    setInputMessage("");
    setIsSending(true);

    try {
      const activeChapter = book.chapters[0];
      const res = await apiService.chatWithAgent({
        agentId: selectedAgentId,
        message: textToSend,
        bookContext: {
          title: book.title,
          genre: book.genre,
          premise: book.premise,
          tone: book.tone,
        },
        chapterContext: activeChapter
          ? {
              title: activeChapter.title,
              goal: activeChapter.goal,
              content: activeChapter.content,
            }
          : undefined,
        chatHistory: updatedHistory.map((m) => ({
          role: m.role === "user" ? "user" : "agent",
          text: m.text,
        })),
      });

      const agentReply: ChatMessage = {
        id: `msg-agent-${Date.now()}`,
        agentId: selectedAgentId,
        role: "agent",
        text: res.text,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setChatHistories((prev) => ({
        ...prev,
        [selectedAgentId]: [...prev[selectedAgentId], agentReply],
      }));
    } catch (err: any) {
      const errorReply: ChatMessage = {
        id: `msg-err-${Date.now()}`,
        agentId: selectedAgentId,
        role: "agent",
        text: "The Realm Master is contemplating deep mysteries. Error: " + err.message,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setChatHistories((prev) => ({
        ...prev,
        [selectedAgentId]: [...prev[selectedAgentId], errorReply],
      }));
    } finally {
      setIsSending(false);
    }
  };

  const handleCopyText = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleInsertIntoCurrentChapter = (text: string) => {
    if (!book.chapters.length) return;
    const targetChapter = book.chapters[0];
    const newContent = (targetChapter.content || "") + "\n\n" + text;
    const count = newContent.trim().split(/\s+/).filter(Boolean).length;

    const updated = book.chapters.map((ch, i) =>
      i === 0 ? { ...ch, content: newContent, wordCount: count } : ch
    );

    onUpdateBook({ ...book, chapters: updated });
    onNavigateToEditor(targetChapter.id);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Title & Council Intro */}
      <div className="mb-8">
        <div className="flex items-center space-x-3 mb-1">
          <span className="p-2 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/30">
            <Users className="w-5 h-5" />
          </span>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-stone-100">
            The High Council of Realm Masters
          </h1>
        </div>
        <p className="text-sm text-stone-400">
          Consult the six sovereign masters dedicated to structure, voice, editorial polish, lore, visual art, and marketplace publishing.
        </p>
      </div>

      {/* Grid: Master Selector Tabs (Left) + Interactive Consultation Chamber (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 6 Master Cards */}
        <div className="lg:col-span-4 space-y-3">
          <div className="text-xs font-mono font-bold uppercase tracking-wider text-stone-400 px-1">
            Choose Realm Master
          </div>

          {REALM_AGENTS.map((agent) => {
            const isSelected = selectedAgentId === agent.id;
            return (
              <button
                key={agent.id}
                onClick={() => setSelectedAgentId(agent.id)}
                className={`w-full text-left p-4 rounded-2xl border transition-all ${
                  isSelected
                    ? "bg-stone-900 border-amber-500/60 shadow-lg shadow-amber-950/30 scale-[1.01]"
                    : "bg-stone-900/60 border-stone-800 hover:border-stone-700 hover:bg-stone-900"
                }`}
              >
                <div className="flex items-start space-x-3">
                  <div
                    className={`p-2.5 rounded-xl shrink-0 ${
                      isSelected
                        ? "bg-amber-500 text-stone-950 font-bold"
                        : "bg-stone-800 text-amber-400"
                    }`}
                  >
                    {getAgentIcon(agent.id)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif font-bold text-sm text-stone-100 truncate">
                        {agent.name}
                      </h3>
                      {isSelected && (
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-amber-400/90 font-medium truncate">
                      {agent.title}
                    </div>
                    <div className="text-[11px] text-stone-400 line-clamp-1 mt-1">
                      {agent.realm}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Active Consultation Chamber */}
        <div className="lg:col-span-8 bg-stone-900 border border-stone-800 rounded-2xl overflow-hidden shadow-xl flex flex-col h-[700px]">
          {/* Active Agent Banner */}
          <div className="p-4 bg-stone-950 border-b border-stone-800 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/30">
                {getAgentIcon(activeAgent.id)}
              </div>
              <div>
                <h2 className="font-serif font-bold text-base text-stone-100 flex items-center space-x-2">
                  <span>{activeAgent.name}</span>
                  <span className="text-xs font-sans text-stone-400 font-normal">
                    — {activeAgent.title}
                  </span>
                </h2>
                <p className="text-[11px] text-stone-400 italic">"{activeAgent.quote}"</p>
              </div>
            </div>

            <div className="hidden sm:block text-right">
              <span className="text-[10px] font-mono uppercase text-stone-500">Book Context</span>
              <div className="text-xs font-serif text-amber-300 truncate max-w-xs">{book.title}</div>
            </div>
          </div>

          {/* Quick Prompt Starters */}
          <div className="p-3 bg-stone-950/40 border-b border-stone-800/80 overflow-x-auto flex items-center space-x-2 scrollbar-none">
            <span className="text-[10px] font-mono uppercase text-stone-500 shrink-0">Prompts:</span>
            {activeAgent.promptStarters.map((starter, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(starter)}
                className="text-[11px] whitespace-nowrap px-2.5 py-1 rounded-lg bg-stone-800/80 hover:bg-stone-800 text-stone-300 hover:text-amber-300 border border-stone-700/60 transition-colors shrink-0"
              >
                {starter}
              </button>
            ))}
          </div>

          {/* Chat Messages Scrollable Area */}
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4">
            {currentMessages.map((msg, idx) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id || idx}
                  className={`flex items-start space-x-3 ${isUser ? "flex-row-reverse space-x-reverse" : ""}`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold ${
                      isUser
                        ? "bg-stone-700 text-stone-200"
                        : "bg-gradient-to-br from-amber-500 to-amber-700 text-stone-950"
                    }`}
                  >
                    {isUser ? "You" : activeAgent.name[0]}
                  </div>

                  <div
                    className={`max-w-2xl rounded-2xl p-4 shadow-sm space-y-2 ${
                      isUser
                        ? "bg-amber-500/10 border border-amber-500/30 text-stone-100"
                        : "bg-stone-950 border border-stone-800 text-stone-200"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] text-stone-500 border-b border-stone-800/60 pb-1 mb-1">
                      <span className="font-mono">{isUser ? "Author" : activeAgent.name}</span>
                      <span>{msg.timestamp}</span>
                    </div>

                    <div className="text-xs sm:text-sm font-sans whitespace-pre-wrap leading-relaxed">
                      {msg.text}
                    </div>

                    {/* Action buttons on agent responses */}
                    {!isUser && (
                      <div className="flex items-center space-x-2 pt-2 border-t border-stone-800/60">
                        <button
                          onClick={() => handleCopyText(msg.text, idx)}
                          className="flex items-center space-x-1 text-[10px] text-stone-400 hover:text-stone-200 transition-colors"
                        >
                          {copiedIndex === idx ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>

                        <button
                          onClick={() => handleInsertIntoCurrentChapter(msg.text)}
                          className="flex items-center space-x-1 text-[10px] text-amber-400 hover:text-amber-300 transition-colors ml-3"
                        >
                          <FilePlus2 className="w-3 h-3" />
                          <span>Insert into Chapter 1</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isSending && (
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                  <Loader2 className="w-4 h-4 animate-spin" />
                </div>
                <div className="p-3 rounded-xl bg-stone-950 border border-stone-800 text-xs text-stone-400 italic">
                  {activeAgent.name} is weaving their realm's wisdom...
                </div>
              </div>
            )}
          </div>

          {/* Chat Input Bar */}
          <div className="p-4 bg-stone-950 border-t border-stone-800">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center space-x-2"
            >
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder={`Ask ${activeAgent.name} for advice, scene expansions, lore, or structural audits...`}
                className="flex-1 rounded-xl bg-stone-900 border border-stone-800 text-stone-100 p-3 text-sm focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                disabled={!inputMessage.trim() || isSending}
                className="p-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold transition-all disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
