import React, { useState } from "react";
import {
  Sparkles,
  Image as ImageIcon,
  Palette,
  Layers,
  Download,
  BookOpen,
  Eye,
  Sliders,
  Check,
  Loader2,
  RefreshCw,
  Maximize2,
  Plus,
} from "lucide-react";
import { Book, ChapterIllustration } from "../types";
import { apiService } from "../services/api";

interface ArtStudioProps {
  book: Book;
  onUpdateBook: (updatedBook: Book) => void;
}

export const ArtStudio: React.FC<ArtStudioProps> = ({ book, onUpdateBook }) => {
  const [activeSubTab, setActiveSubTab] = useState<"cover" | "illustrations">("cover");

  // Cover Designer State
  const [coverPrompt, setCoverPrompt] = useState(
    `Book cover for "${book.title}", ${book.genre}. Atmospheric, high-contrast, focal point symbolizing ${book.genre}, cinematic lighting, fine detail.`
  );
  const [coverStyle, setCoverStyle] = useState("epic_oil_painting");
  const [coverTitleFont, setCoverTitleFont] = useState(book.coverTitleFont || "font-serif");
  const [coverAccentColor, setCoverAccentColor] = useState(book.coverAccentColor || "#d97706");
  const [isGeneratingCover, setIsGeneratingCover] = useState(false);

  // Gallery / New Scene Art State
  const [scenePrompt, setScenePrompt] = useState("");
  const [sceneStyle, setSceneStyle] = useState("cinematic_digital");
  const [sceneRatio, setSceneRatio] = useState<"16:9" | "3:4" | "1:1" | "4:3">("16:9");
  const [targetChapterId, setTargetChapterId] = useState(book.chapters[0]?.id || "");
  const [isGeneratingSceneArt, setIsGeneratingSceneArt] = useState(false);

  // Calculate Page count & Spine Width
  const totalWords = book.chapters.reduce(
    (sum, c) => sum + (c.content ? c.content.trim().split(/\s+/).filter(Boolean).length : 0),
    0
  );
  const estimatedPages = Math.max(80, Math.ceil((totalWords || 50000) / 250));
  const spineWidthInches = (estimatedPages * 0.002252).toFixed(3); // standard 50lb paper PPI
  const spineWidthMm = (parseFloat(spineWidthInches) * 25.4).toFixed(1);

  // Collect all illustrations across all chapters
  const allIllustrations: { chapterTitle: string; chapterNumber: number; illustration: ChapterIllustration }[] = [];
  book.chapters.forEach((ch) => {
    (ch.illustrations || []).forEach((ill) => {
      allIllustrations.push({
        chapterTitle: ch.title,
        chapterNumber: ch.number,
        illustration: ill,
      });
    });
  });

  const handleGenerateCover = async () => {
    setIsGeneratingCover(true);
    try {
      const res = await apiService.generateIllustration({
        prompt: coverPrompt,
        style: coverStyle,
        aspectRatio: "3:4",
        sceneContext: `Official Commercial Book Cover for ${book.title} by ${book.author}`,
      });

      const coverUrl =
        res.imageUrl ||
        `https://picsum.photos/seed/${encodeURIComponent(book.title)}/1000/1500`;

      onUpdateBook({
        ...book,
        coverImageUrl: coverUrl,
        coverAccentColor: coverAccentColor,
        coverTitleFont: coverTitleFont,
        updatedAt: new Date().toISOString(),
      });
    } catch (err: any) {
      alert("Cover generation encountered an issue: " + err.message);
    } finally {
      setIsGeneratingCover(false);
    }
  };

  const handleGenerateSceneArt = async () => {
    if (!scenePrompt.trim() || !targetChapterId) return;
    setIsGeneratingSceneArt(true);

    try {
      const res = await apiService.generateIllustration({
        prompt: scenePrompt,
        style: sceneStyle,
        aspectRatio: sceneRatio,
        sceneContext: `Illustration for ${book.title}`,
      });

      const newIll: ChapterIllustration = {
        id: `ill-art-${Date.now()}`,
        title: scenePrompt.slice(0, 35),
        prompt: scenePrompt,
        enhancedPrompt: res.enhancedPrompt,
        style: sceneStyle,
        aspectRatio: sceneRatio,
        imageUrl:
          res.imageUrl ||
          `https://picsum.photos/seed/${encodeURIComponent(scenePrompt)}/1200/675`,
        placement: "header",
        createdAt: new Date().toISOString(),
      };

      const updatedChapters = book.chapters.map((ch) => {
        if (ch.id === targetChapterId) {
          return {
            ...ch,
            illustrations: [...(ch.illustrations || []), newIll],
          };
        }
        return ch;
      });

      onUpdateBook({
        ...book,
        chapters: updatedChapters,
        updatedAt: new Date().toISOString(),
      });

      setScenePrompt("");
    } catch (err: any) {
      alert("Scene art generation failed: " + err.message);
    } finally {
      setIsGeneratingSceneArt(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center space-x-3 mb-1">
            <span className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/30">
              <Sparkles className="w-5 h-5" />
            </span>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-stone-100">
              Art & Cover Design Studio
            </h1>
          </div>
          <p className="text-sm text-stone-400">
            Directed by <span className="text-purple-400 font-medium">Grand Visualist Morgana</span>. Create
            breathtaking book covers, compute precise print spines, and generate in-chapter scene art.
          </p>
        </div>

        {/* Sub-tab switcher */}
        <div className="flex items-center space-x-1 bg-stone-900 p-1 rounded-xl border border-stone-800">
          <button
            onClick={() => setActiveSubTab("cover")}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition-all ${
              activeSubTab === "cover"
                ? "bg-purple-600 text-stone-100 shadow"
                : "text-stone-400 hover:text-stone-200"
            }`}
          >
            Cover & Spine Designer
          </button>
          <button
            onClick={() => setActiveSubTab("illustrations")}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition-all ${
              activeSubTab === "illustrations"
                ? "bg-purple-600 text-stone-100 shadow"
                : "text-stone-400 hover:text-stone-200"
            }`}
          >
            Manuscript Illustrations ({allIllustrations.length})
          </button>
        </div>
      </div>

      {activeSubTab === "cover" ? (
        /* Cover Designer Mode */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Cover Controls & Morgana Prompt Forge */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-center space-x-2 border-b border-stone-800 pb-3">
                <Palette className="w-5 h-5 text-purple-400" />
                <h3 className="font-serif font-bold text-base text-stone-100">
                  Visualist Cover Prompt Forge
                </h3>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 uppercase tracking-wider mb-1">
                  Art Generation Prompt
                </label>
                <textarea
                  value={coverPrompt}
                  onChange={(e) => setCoverPrompt(e.target.value)}
                  rows={4}
                  className="w-full rounded-xl bg-stone-950 border border-stone-800 text-stone-100 p-3 text-xs focus:border-purple-500 focus:outline-none"
                  placeholder="Describe key visual motifs, central subject, dramatic contrast, and lighting..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-stone-300 font-semibold uppercase mb-1">Art Style</label>
                  <select
                    value={coverStyle}
                    onChange={(e) => setCoverStyle(e.target.value)}
                    className="w-full rounded-xl bg-stone-950 border border-stone-800 text-stone-200 p-2.5 focus:border-purple-500 focus:outline-none"
                  >
                    <option value="epic_oil_painting">Epic Fantasy Oil Painting</option>
                    <option value="cinematic_digital">Cinematic Digital Art</option>
                    <option value="gothic_woodcut">Victorian Woodcut Engraving</option>
                    <option value="storybook_watercolor">Classic Watercolor</option>
                    <option value="cyberpunk_concept">Cyberpunk Sci-Fi Concept</option>
                    <option value="dark_charcoal">Dark Charcoal / Noir</option>
                  </select>
                </div>

                <div>
                  <label className="block text-stone-300 font-semibold uppercase mb-1">
                    Title Typography
                  </label>
                  <select
                    value={coverTitleFont}
                    onChange={(e) => setCoverTitleFont(e.target.value)}
                    className="w-full rounded-xl bg-stone-950 border border-stone-800 text-stone-200 p-2.5 focus:border-purple-500 focus:outline-none"
                  >
                    <option value="font-serif">Classic Serif Display</option>
                    <option value="font-sans">Modern Clean Sans</option>
                    <option value="font-mono">Technical Spec Mono</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 uppercase tracking-wider mb-1">
                  Accent Color
                </label>
                <div className="flex items-center space-x-3">
                  <input
                    type="color"
                    value={coverAccentColor}
                    onChange={(e) => setCoverAccentColor(e.target.value)}
                    className="w-10 h-10 rounded-xl bg-transparent cursor-pointer border border-stone-700"
                  />
                  <span className="font-mono text-xs text-stone-300">{coverAccentColor}</span>
                </div>
              </div>

              {/* Print Spine Metrics Box */}
              <div className="p-4 rounded-xl bg-stone-950 border border-stone-800 space-y-2 text-xs">
                <div className="font-mono text-[10px] uppercase font-bold text-amber-400 flex items-center justify-between">
                  <span>Physical Print Spine Calculation</span>
                  <span>KDP / Ingram Ready</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-stone-300">
                  <div>
                    Est. Pages: <span className="font-mono font-bold text-stone-100">{estimatedPages}</span>
                  </div>
                  <div>
                    Spine Width: <span className="font-mono font-bold text-stone-100">{spineWidthInches}" ({spineWidthMm} mm)</span>
                  </div>
                </div>
              </div>

              <button
                onClick={handleGenerateCover}
                disabled={isGeneratingCover || !coverPrompt.trim()}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-stone-100 font-bold text-sm transition-all shadow-lg shadow-purple-950/40 flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {isGeneratingCover ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Painting Cover Masterpiece...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate & Bind Book Cover</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right: Full Wrap-Around Book Cover Simulation (Back, Spine, Front) */}
          <div className="lg:col-span-7 bg-stone-900/80 border border-stone-800 rounded-2xl p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between text-xs text-stone-400 border-b border-stone-800 pb-2">
              <span className="font-mono uppercase font-bold text-stone-300">
                Full Commercial Print Wrap-Around Mockup (6x9 Trade)
              </span>
              <span>Spine: {spineWidthInches} in</span>
            </div>

            {/* Wrap-around book container */}
            <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-stone-800 flex flex-col md:flex-row min-h-[480px] bg-stone-950">
              {/* Back Cover */}
              <div className="flex-1 p-6 flex flex-col justify-between border-b md:border-b-0 md:border-r border-stone-800 bg-stone-950/90 text-stone-300 text-xs">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-widest text-amber-400 font-bold mb-2">
                    PRAISE & SUMMARY
                  </div>
                  <h4 className="font-serif font-bold text-sm text-stone-100 leading-snug mb-3">
                    {book.publishingKit?.salesBlurb?.hook || "AN UNFORGETTABLE JOURNEY BEYOND THE HORIZON"}
                  </h4>
                  <p className="text-stone-400 text-[11px] leading-relaxed line-clamp-6">
                    {book.publishingKit?.salesBlurb?.body || book.premise}
                  </p>
                </div>

                <div className="pt-4 border-t border-stone-800/80 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="text-[9px] font-mono text-stone-500">
                      ISBN {book.publishingKit?.isbn || "978-1-95482-104-9"}
                    </div>
                    <div className="text-[9px] font-mono text-stone-500 uppercase">
                      {book.genre}
                    </div>
                  </div>
                  {/* Fake Barcode box */}
                  <div className="w-20 h-10 bg-white p-1 flex items-center justify-center rounded">
                    <div className="font-mono text-[7px] text-black tracking-tighter text-center">
                      ||| | |||| | ||| <br /> 9781954821049
                    </div>
                  </div>
                </div>
              </div>

              {/* Spine */}
              <div
                className="w-full md:w-12 py-4 px-1 flex md:flex-col items-center justify-between border-b md:border-b-0 md:border-r border-stone-800 text-stone-200 text-xs font-serif font-bold"
                style={{ backgroundColor: "#1c1917" }}
              >
                <span className="text-[9px] font-mono uppercase tracking-tighter text-amber-400 rotate-0 md:-rotate-90 origin-center whitespace-nowrap">
                  {book.author}
                </span>
                <span className="text-xs text-stone-100 font-serif tracking-widest rotate-0 md:-rotate-90 origin-center whitespace-nowrap">
                  {book.title}
                </span>
                <span className="text-[8px] font-mono text-stone-500 rotate-0 md:-rotate-90 origin-center">
                  𝔗
                </span>
              </div>

              {/* Front Cover */}
              <div className="flex-1 relative min-h-[380px] flex flex-col justify-between p-6 overflow-hidden">
                {/* Background Artwork */}
                <img
                  src={
                    book.coverImageUrl ||
                    "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=1000&auto=format&fit=crop"
                  }
                  alt="Book Front Cover"
                  className="absolute inset-0 w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                {/* Gradient overlay for contrast */}
                <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/40 to-stone-950/70" />

                {/* Top: Genre / Praise */}
                <div className="relative z-10 text-center">
                  <span className="text-[9px] uppercase tracking-widest font-mono text-stone-300 font-bold px-2 py-0.5 rounded bg-black/40 border border-white/10 backdrop-blur-sm">
                    {book.genre}
                  </span>
                </div>

                {/* Center / Bottom: Title & Subtitle & Author */}
                <div className="relative z-10 text-center space-y-2">
                  <h2
                    className={`text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-lg ${coverTitleFont}`}
                    style={{ color: "#ffffff" }}
                  >
                    {book.title}
                  </h2>
                  {book.subtitle && (
                    <p className="text-xs font-serif text-amber-200/90 italic drop-shadow max-w-xs mx-auto">
                      {book.subtitle}
                    </p>
                  )}
                  <div className="pt-4">
                    <span
                      className="text-xs uppercase tracking-widest font-mono font-bold drop-shadow-md"
                      style={{ color: coverAccentColor }}
                    >
                      {book.author}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Manuscript Illustrations Gallery Mode */
        <div className="space-y-8">
          {/* Generator Form */}
          <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center space-x-2 border-b border-stone-800 pb-3">
              <Sparkles className="w-5 h-5 text-purple-400" />
              <h3 className="font-serif font-bold text-base text-stone-100">
                Inscribe New Manuscript Illustration
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="md:col-span-2">
                <label className="block text-stone-300 font-semibold uppercase mb-1">
                  Scene Illustration Description
                </label>
                <input
                  type="text"
                  value={scenePrompt}
                  onChange={(e) => setScenePrompt(e.target.value)}
                  placeholder="e.g. Doctor Vance examining the humming violet quintessence vial in her candlelit lab..."
                  className="w-full rounded-xl bg-stone-950 border border-stone-800 text-stone-100 p-2.5 focus:border-purple-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-stone-300 font-semibold uppercase mb-1">
                  Bind to Chapter
                </label>
                <select
                  value={targetChapterId}
                  onChange={(e) => setTargetChapterId(e.target.value)}
                  className="w-full rounded-xl bg-stone-950 border border-stone-800 text-stone-200 p-2.5 focus:border-purple-500 focus:outline-none"
                >
                  {book.chapters.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      CH {ch.number}: {ch.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center space-x-4 text-xs">
                <select
                  value={sceneStyle}
                  onChange={(e) => setSceneStyle(e.target.value)}
                  className="rounded-xl bg-stone-950 border border-stone-800 text-stone-200 p-2 focus:border-purple-500 focus:outline-none"
                >
                  <option value="cinematic_digital">Cinematic Digital Art</option>
                  <option value="epic_oil_painting">Epic Oil Painting</option>
                  <option value="gothic_woodcut">Woodcut Engraving</option>
                  <option value="storybook_watercolor">Storybook Watercolor</option>
                </select>
              </div>

              <button
                onClick={handleGenerateSceneArt}
                disabled={isGeneratingSceneArt || !scenePrompt.trim()}
                className="flex items-center space-x-2 px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-stone-100 font-bold text-xs transition-all disabled:opacity-50"
              >
                {isGeneratingSceneArt ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Painting Scene...</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>Generate Plate</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Illustrations Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {allIllustrations.map((item, idx) => (
              <div
                key={idx}
                className="bg-stone-900 border border-stone-800 rounded-2xl overflow-hidden shadow-lg group"
              >
                <div className="relative aspect-video overflow-hidden">
                  <img
                    src={item.illustration.imageUrl}
                    alt={item.illustration.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/60 backdrop-blur-sm text-[10px] font-mono text-amber-300">
                    CH {item.chapterNumber}
                  </div>
                </div>

                <div className="p-4 space-y-2 text-xs">
                  <h4 className="font-serif font-bold text-sm text-stone-100 truncate">
                    {item.illustration.title}
                  </h4>
                  <p className="text-stone-400 text-[11px] line-clamp-2">
                    {item.illustration.prompt}
                  </p>
                  <div className="text-[10px] text-purple-400 font-mono flex items-center justify-between pt-2 border-t border-stone-800">
                    <span>{item.illustration.style}</span>
                    <span>Placement: {item.illustration.placement}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {allIllustrations.length === 0 && (
            <div className="text-center py-16 px-4 rounded-2xl border-2 border-dashed border-stone-800">
              <ImageIcon className="w-12 h-12 text-stone-600 mx-auto mb-3" />
              <h3 className="text-lg font-serif font-bold text-stone-300">No Manuscript Plates Inscribed</h3>
              <p className="text-sm text-stone-500 max-w-md mx-auto mt-1">
                Generate scenic visual plates to accompany your chapters.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
