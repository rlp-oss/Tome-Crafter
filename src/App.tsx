import React, { useState, useEffect } from "react";
import { Navbar, ActiveTab } from "./components/Navbar";
import { ChapterBuilder } from "./components/ChapterBuilder";
import { ManuscriptEditor } from "./components/ManuscriptEditor";
import { ManualDictationTab } from "./components/ManualDictationTab";
import { TypographyCustomizerTab } from "./components/TypographyCustomizerTab";
import { RealmCouncil } from "./components/RealmCouncil";
import { LoreCodex } from "./components/LoreCodex";
import { ArtStudio } from "./components/ArtStudio";
import { AutoTypesetting } from "./components/AutoTypesetting";
import { PublishingSuite } from "./components/PublishingSuite";
import { ExportModal } from "./components/ExportModal";
import { GoogleDriveSyncModal } from "./components/GoogleDriveSyncModal";
import { HumanEthicalBadge } from "./components/HumanEthicalBadge";
import { LandingPage } from "./components/LandingPage";
import { Book } from "./types";
import { SAMPLE_BOOKS } from "./data/sampleBooks";
import {
  Plus,
  BookOpen,
  Sparkles,
  X,
  Layers,
  Wand2,
  Trash2,
  AlertTriangle,
  Cloud,
} from "lucide-react";
import { apiService } from "./services/api";
import {
  validateFirestoreConnection,
  onAuthUserChanged,
  db,
} from "./services/firebase";
import { doc, setDoc, getDoc, collection, onSnapshot } from "firebase/firestore";
import { User as FirebaseUser } from "firebase/auth";

const STORAGE_KEY = "tomecrafter_books_v1";

export default function App() {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);

  // Load books from localStorage or fallback to sample books
  const [books, setBooks] = useState<Book[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error("Failed to load books from localStorage", e);
    }
    return SAMPLE_BOOKS;
  });

  const [activeBookId, setActiveBookId] = useState<string>(
    books[0] ? books[0].id : SAMPLE_BOOKS[0].id
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>("outline");
  const [activeChapterIdForEditor, setActiveChapterIdForEditor] = useState<string | undefined>(
    undefined
  );

  // Modals & Navigation Views (Landing Page defaults to true on initial load)
  const [showLandingPage, setShowLandingPage] = useState(true);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showNewBookModal, setShowNewBookModal] = useState(false);
  const [showGoogleDriveModal, setShowGoogleDriveModal] = useState(false);

  // New Book Form State
  const [newBookTitle, setNewBookTitle] = useState("");
  const [newBookAuthor, setNewBookAuthor] = useState("");
  const [newBookGenre, setNewBookGenre] = useState("Epic Fantasy");
  const [newBookTone, setNewBookTone] = useState("atmospheric, tense, rich subtext");
  const [newBookPremise, setNewBookPremise] = useState("");
  const [isExpandingPremise, setIsExpandingPremise] = useState(false);

  // Test Firestore Connection on Boot
  useEffect(() => {
    validateFirestoreConnection().then((connected) => {
      if (connected) {
        console.log("Firestore database connection verified.");
      }
    });
  }, []);

  // Listen to Auth State Changes & Sync with Firestore
  useEffect(() => {
    const unsubscribe = onAuthUserChanged(async (user) => {
      setCurrentUser(user);
      if (user) {
        // Save user profile to Firestore
        try {
          await setDoc(
            doc(db, "users", user.uid),
            {
              id: user.uid,
              email: user.email || "",
              displayName: user.displayName || "",
              photoURL: user.photoURL || "",
              updatedAt: new Date().toISOString(),
            },
            { merge: true }
          );
        } catch (err) {
          console.warn("Could not save user profile to Firestore:", err);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Save books to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
    } catch (e) {
      console.error("Failed to save books to localStorage", e);
    }
  }, [books]);

  // Sync active book to Firestore if user is authenticated
  useEffect(() => {
    if (!currentUser) return;
    const saveToCloud = async () => {
      const active = books.find((b) => b.id === activeBookId);
      if (!active) return;
      try {
        await setDoc(
          doc(db, "books", active.id),
          {
            ...active,
            userId: currentUser.uid,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      } catch (err) {
        console.warn("Firestore book auto-sync warning:", err);
      }
    };
    saveToCloud();
  }, [books, activeBookId, currentUser]);

  const activeBook = books.find((b) => b.id === activeBookId) || books[0] || SAMPLE_BOOKS[0];

  const handleUpdateBook = (updatedBook: Book) => {
    setBooks((prev) => prev.map((b) => (b.id === updatedBook.id ? updatedBook : b)));
  };

  const handleSelectBook = (bookId: string) => {
    setActiveBookId(bookId);
    setActiveChapterIdForEditor(undefined);
  };

  const handleNavigateToEditor = (chapterId?: string) => {
    if (chapterId) {
      setActiveChapterIdForEditor(chapterId);
    }
    setActiveTab("editor");
  };

  const handleCreateNewBook = () => {
    if (!newBookTitle.trim()) return;

    const newBook: Book = {
      id: `book-${Date.now()}`,
      title: newBookTitle.trim(),
      subtitle: "",
      author: newBookAuthor.trim() || (currentUser?.displayName || "Anonymous Author"),
      genre: newBookGenre as any,
      tone: newBookTone,
      premise: newBookPremise.trim() || "An untold epic awaiting author craftsmanship.",
      targetWordCount: 60000,
      currentWordCount: 0,
      targetAudience: "Adult Commercial Fiction",
      coverTitleFont: "Cinzel",
      coverAccentColor: "#d97706",
      chapters: [
        {
          id: `ch-${Date.now()}-1`,
          number: 1,
          act: "Act I",
          title: "The Threshold",
          summary: "Opening chapter introducing key tension and character goal.",
          goal: "Establish normal world and initial inciting disturbance.",
          conflict: "Internal doubt meets external obstacle.",
          cliffhanger: "A discovery that shifts all expectations.",
          pov: newBookAuthor.trim() || "Third Person",
          setting: "Opening Scene",
          targetWords: 3000,
          wordCount: 0,
          content: "",
          status: "draft",
          illustrations: [],
        },
      ],
      loreEntries: [],
      publishingKit: {
        commercialTitle: newBookTitle.trim(),
        catchySubtitle: "",
        salesBlurb: {
          hook: "In a world poised on the precipice of change...",
          body: newBookPremise || "A tale of courage, power, and secrets.",
          callToAction: "Step into the journey.",
        },
        amazonKeywords: [newBookGenre, "Epic", "Sovereign Fiction", "Adventure"],
        bisacCategories: ["FICTION / Fantasy / Epic", "FICTION / Action & Adventure"],
        targetAudience: "Adult Fiction Readers",
        pricingRecommendations: {
          ebook: 4.99,
          paperback: 14.99,
          hardcover: 24.99,
        },
      },
      formattingSettings: {
        trimSize: "6x9",
        fontPreset: "garamond",
        googleFontFamily: "EB Garamond",
        fontColor: "#111827",
        fontSize: "11pt",
        fontSizePx: 16,
        lineSpacing: "1.5",
        lineHeightValue: 1.6,
        letterSpacingEm: 0,
        paragraphIndentEm: 1.5,
        paragraphSpacingEm: 0,
        textAlign: "justify",
        chapterHeadingCase: "title",
        chapterWordBudget: 3000,
        dropCaps: true,
        sceneBreakSymbol: "* * *",
        showPageNumbers: true,
        runningHeaders: true,
        includeFrontMatter: true,
        includeBackMatter: true,
        dedicationText: "",
        copyrightText: `© ${new Date().getFullYear()} ${newBookAuthor || "Author"}. All rights reserved.`,
        authorBio: "",
        newsletterLink: "",
        acknowledgments: "",
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setBooks((prev) => [newBook, ...prev]);
    setActiveBookId(newBook.id);
    setActiveTab("outline");
    setShowNewBookModal(false);

    // Reset Form
    setNewBookTitle("");
    setNewBookAuthor("");
    setNewBookPremise("");
  };

  const handleExpandPremise = async () => {
    if (!newBookTitle.trim()) return;
    setIsExpandingPremise(true);
    try {
      const generatedPremise = await apiService.generateText({
        prompt: `You are the Realm Architect. Write a captivating 2-paragraph premise and hook for a ${newBookGenre} book titled "${newBookTitle}". Tone: ${newBookTone}. Highlight central conflict, unique world element, and protagonist dilemma.`,
      });
      setNewBookPremise(generatedPremise.trim());
    } catch (e) {
      console.error(e);
    } finally {
      setIsExpandingPremise(false);
    }
  };

  const handleDeleteBook = (bookId: string) => {
    if (books.length <= 1) {
      alert("You must keep at least one book in your studio library.");
      return;
    }
    if (window.confirm(`Are you sure you want to delete "${activeBook.title}"?`)) {
      const remaining = books.filter((b) => b.id !== bookId);
      setBooks(remaining);
      setActiveBookId(remaining[0].id);
    }
  };

  if (showLandingPage) {
    return (
      <LandingPage
        currentUser={currentUser}
        onEnterStudio={() => setShowLandingPage(false)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col font-sans selection:bg-amber-500/30 selection:text-amber-200">
      {/* Top Navbar */}
      <Navbar
        books={books}
        activeBook={activeBook}
        activeTab={activeTab}
        onSelectBook={handleSelectBook}
        onSelectTab={setActiveTab}
        onOpenNewBookModal={() => setShowNewBookModal(true)}
        onOpenExportModal={() => setShowExportModal(true)}
        onOpenGoogleDriveModal={() => setShowGoogleDriveModal(true)}
        onOpenLandingPage={() => setShowLandingPage(true)}
      />

      {/* Main Workspace Stage */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {activeTab === "outline" && (
          <ChapterBuilder
            book={activeBook}
            onUpdateBook={handleUpdateBook}
            onNavigateToEditor={handleNavigateToEditor}
          />
        )}

        {activeTab === "editor" && (
          <ManuscriptEditor
            book={activeBook}
            activeChapterId={activeChapterIdForEditor}
            onUpdateBook={handleUpdateBook}
            onNavigateToTab={setActiveTab}
          />
        )}

        {activeTab === "dictation" && (
          <ManualDictationTab
            book={activeBook}
            onUpdateBook={handleUpdateBook}
            onNavigateToEditor={handleNavigateToEditor}
            isCloudSynced={!!currentUser}
          />
        )}

        {activeTab === "typography" && (
          <TypographyCustomizerTab
            book={activeBook}
            onUpdateBook={handleUpdateBook}
            onOpenExportModal={() => setShowExportModal(true)}
          />
        )}

        {activeTab === "council" && (
          <RealmCouncil
            book={activeBook}
            onUpdateBook={handleUpdateBook}
            onNavigateToEditor={handleNavigateToEditor}
          />
        )}

        {activeTab === "codex" && (
          <LoreCodex book={activeBook} onUpdateBook={handleUpdateBook} />
        )}

        {activeTab === "art" && (
          <ArtStudio book={activeBook} onUpdateBook={handleUpdateBook} />
        )}

        {activeTab === "typesetting" && (
          <AutoTypesetting
            book={activeBook}
            onUpdateBook={handleUpdateBook}
            onOpenExportModal={() => setShowExportModal(true)}
          />
        )}

        {activeTab === "publishing" && (
          <PublishingSuite
            book={activeBook}
            onUpdateBook={handleUpdateBook}
            onOpenExportModal={() => setShowExportModal(true)}
          />
        )}
      </main>

      {/* Footer info bar with Real-time Word Count Progress Bar */}
      <footer className="border-t border-stone-800/80 bg-stone-950/90 py-3.5 px-4 sm:px-6 text-xs text-stone-400 flex flex-col lg:flex-row items-center justify-between gap-4 sticky bottom-0 z-30 backdrop-blur-md">
        {/* Left Section: Brand & Ethical Badge */}
        <div className="flex items-center space-x-3 w-full lg:w-auto justify-between lg:justify-start">
          <div className="flex items-center space-x-2 shrink-0">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            <span className="font-serif font-medium text-stone-200">
              {activeBook.title}
            </span>
          </div>

          {/* H.U.M.A.N. Ethical AI Builder & Originality Badge */}
          <HumanEthicalBadge
            appId="tomecrafter-ai-book-studio"
            appName="Tome Crafter"
            cleanroomId="FT-ETHIC-TOMECRAFTER-2026"
            c2paManifestHash={activeBook.originalityReport?.c2paManifestHash || "0x8a92e109ff8b432a76cd1154e2098bca4401889c1048b"}
            originalityScore={activeBook.originalityReport?.score ?? 100}
            authorName={activeBook.author}
            taggedAuthorsCount={activeBook.originalityReport?.taggedAuthors?.length ?? 0}
            onOpenOriginalityConsole={() => setActiveTab("publishing")}
            theme="natural-olive"
          />
        </div>

        {/* Center Section: Real-Time Word Count Progress Bar */}
        {(() => {
          const currentWords = activeBook.chapters.reduce(
            (acc, ch) => acc + (ch.content ? ch.content.trim().split(/\s+/).filter(Boolean).length : 0),
            0
          );
          const targetWords = activeBook.targetWordCount || 60000;
          const percentage = Math.min(100, Math.round((currentWords / targetWords) * 100));
          const estPages = Math.max(1, Math.round(currentWords / 250));
          const remainingWords = Math.max(0, targetWords - currentWords);

          return (
            <div className="w-full lg:max-w-md xl:max-w-lg bg-stone-900/90 border border-stone-800/90 rounded-xl px-3.5 py-2 flex flex-col space-y-1.5 shadow-inner">
              <div className="flex items-center justify-between text-[11px]">
                <div className="flex items-center space-x-1.5 font-medium">
                  <span className="text-amber-400 font-mono font-bold">
                    {currentWords.toLocaleString()}
                  </span>
                  <span className="text-stone-500">/</span>
                  <span className="text-stone-400 font-mono">
                    {targetWords.toLocaleString()} words
                  </span>
                  <span className="text-[10px] text-stone-500 font-sans hidden sm:inline">
                    (~{estPages} pages)
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  {remainingWords > 0 ? (
                    <span className="text-[10px] text-stone-500 hidden sm:inline">
                      {remainingWords.toLocaleString()} to goal
                    </span>
                  ) : (
                    <span className="text-[10px] text-emerald-400 font-bold hidden sm:inline">
                      Goal Reached!
                    </span>
                  )}
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full border ${
                    percentage >= 100
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                      : percentage >= 50
                      ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                      : "bg-stone-800 text-stone-300 border-stone-700"
                  }`}>
                    {percentage}%
                  </span>
                </div>
              </div>

              {/* Visual Progress Bar Track & Fill */}
              <div className="relative w-full h-2 rounded-full bg-stone-800 overflow-hidden border border-stone-700/50">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    percentage >= 100
                      ? "bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/50"
                      : "bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-400"
                  }`}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        })()}

        {/* Right Section: Status & Actions */}
        <div className="flex items-center space-x-4 text-stone-400 shrink-0 w-full lg:w-auto justify-between lg:justify-end">
          {currentUser && (
            <div className="flex items-center space-x-1.5 text-emerald-400 text-[11px]">
              <Cloud className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cloud Synced</span>
            </div>
          )}
          <span className="text-[11px] text-stone-400 hidden sm:inline">
            {activeBook.chapters.length} {activeBook.chapters.length === 1 ? "Chapter" : "Chapters"}
          </span>
          <span className="hidden sm:inline text-stone-700">•</span>
          <button
            onClick={() => handleDeleteBook(activeBook.id)}
            className="text-stone-500 hover:text-rose-400 flex items-center space-x-1 transition-colors text-[11px]"
            title="Delete active book"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </div>
      </footer>

      {/* Export Modal */}
      {showExportModal && (
        <ExportModal book={activeBook} onClose={() => setShowExportModal(false)} />
      )}

      {/* Google Drive Sync Modal */}
      {showGoogleDriveModal && (
        <GoogleDriveSyncModal
          book={activeBook}
          onClose={() => setShowGoogleDriveModal(false)}
        />
      )}

      {/* New Book Creation Modal */}
      {showNewBookModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-stone-900 border border-stone-700 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between border-b border-stone-800 pb-3">
              <div className="flex items-center space-x-2">
                <span className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/30">
                  <Sparkles className="w-5 h-5" />
                </span>
                <h2 className="font-serif font-bold text-xl text-stone-100">
                  Forge New Masterpiece
                </h2>
              </div>
              <button
                onClick={() => setShowNewBookModal(false)}
                className="text-stone-400 hover:text-stone-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-stone-300 font-medium mb-1">Book Title *</label>
                <input
                  type="text"
                  value={newBookTitle}
                  onChange={(e) => setNewBookTitle(e.target.value)}
                  placeholder="e.g. The Silver Spire Chronicles"
                  className="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-stone-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-stone-300 font-medium mb-1">Author Name</label>
                  <input
                    type="text"
                    value={newBookAuthor}
                    onChange={(e) => setNewBookAuthor(e.target.value)}
                    placeholder="Your Name / Pen Name"
                    className="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-stone-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-stone-300 font-medium mb-1">Genre</label>
                  <select
                    value={newBookGenre}
                    onChange={(e) => setNewBookGenre(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-stone-100 focus:outline-none focus:border-amber-500"
                  >
                    <option value="Epic Fantasy">Epic Fantasy</option>
                    <option value="Sci-Fi & Cyberpunk">Sci-Fi & Cyberpunk</option>
                    <option value="Mystery & Thriller">Mystery & Thriller</option>
                    <option value="Historical Fiction">Historical Fiction</option>
                    <option value="Romance & Drama">Romance & Drama</option>
                    <option value="Horror & Gothic">Horror & Gothic</option>
                    <option value="Non-Fiction & Self-Help">Non-Fiction & Self-Help</option>
                    <option value="Young Adult">Young Adult</option>
                    <option value="Poetry & Anthology">Poetry & Anthology</option>
                    <option value="Children's Illustrated">Children's Illustrated</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-stone-300 font-medium mb-1">Tone & Aesthetic</label>
                <input
                  type="text"
                  value={newBookTone}
                  onChange={(e) => setNewBookTone(e.target.value)}
                  placeholder="e.g. grimdark, poetic, humorous, fast-paced"
                  className="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-stone-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-stone-300 font-medium">Core Premise & Hook</label>
                  <button
                    onClick={handleExpandPremise}
                    disabled={!newBookTitle.trim() || isExpandingPremise}
                    className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center space-x-1 disabled:opacity-40"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>{isExpandingPremise ? "Generating..." : "AI Generate Premise"}</span>
                  </button>
                </div>
                <textarea
                  value={newBookPremise}
                  onChange={(e) => setNewBookPremise(e.target.value)}
                  placeholder="Describe the main conflict, world background, or core mystery..."
                  rows={3}
                  className="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-stone-100 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-stone-800">
              <button
                onClick={() => setShowNewBookModal(false)}
                className="px-4 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateNewBook}
                disabled={!newBookTitle.trim()}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs disabled:opacity-40 transition-colors shadow-lg shadow-amber-500/20"
              >
                Begin Manuscript
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
