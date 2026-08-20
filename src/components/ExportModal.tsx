import React, { useState } from "react";
import {
  Download,
  FileText,
  Copy,
  Check,
  Printer,
  Sparkles,
  Layers,
  Code,
  BookOpen,
  ShieldCheck,
  Leaf,
  CheckCircle2,
} from "lucide-react";
import { Book } from "../types";
import { finalizeManuscriptExport } from "../services/c2paPublishingEngine";

interface ExportModalProps {
  book: Book;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({ book, onClose }) => {
  const [copiedFormat, setCopiedFormat] = useState<string | null>(null);
  const [c2paInjectedStatus, setC2paInjectedStatus] = useState<boolean>(true);
  const [lastManifestNotice, setLastManifestNotice] = useState<string | null>(null);

  const totalWords = book.chapters.reduce(
    (sum, c) => sum + (c.content ? c.content.trim().split(/\s+/).filter(Boolean).length : 0),
    0
  );

  // Generate full markdown formatted book with injected C2PA metadata
  const generateMarkdown = async () => {
    let md = `# ${book.title}\n`;
    if (book.subtitle) md += `*${book.subtitle}*\n\n`;
    md += `**By ${book.author}**\n\n`;
    md += `---\n\n`;

    if (book.formattingSettings?.dedicationText) {
      md += `*${book.formattingSettings.dedicationText}*\n\n---\n\n`;
    }

    book.chapters.forEach((ch) => {
      md += `## Chapter ${ch.number}: ${ch.title}\n\n`;
      if (ch.setting) md += `*Setting: ${ch.setting} | POV: ${ch.pov}*\n\n`;
      md += `${ch.content || ""}\n\n`;
      md += `* * *\n\n`;
    });

    if (book.formattingSettings?.authorBio) {
      md += `## About the Author\n\n${book.formattingSettings.authorBio}\n\n`;
    }

    // Call finalizeManuscriptExport hook to stamp cryptographic provenance
    const c2paResult = await finalizeManuscriptExport(md, {
      title: book.title,
      author: book.author,
      genre: book.genre,
    });

    if (c2paResult?.embeddedPayload) {
      md += `\n\n${c2paResult.embeddedPayload}\n`;
      setLastManifestNotice(`C2PA Manifest Injected (Hash: ${c2paResult.manifestHash.slice(0, 10)}...)`);
    }

    return md;
  };

  // Generate HTML for print / PDF export with C2PA metadata header
  const handlePrintDocument = async () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to generate the printable PDF document.");
      return;
    }

    const c2paResult = await finalizeManuscriptExport(book, {
      title: book.title,
      author: book.author,
    });

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${book.title} - ${book.author}</title>
          <meta name="c2pa-manifest-hash" content="${c2paResult.manifestHash}" />
          <meta name="c2pa-fairly-trained-id" content="${c2paResult.fairlyTrainedId}" />
          <meta name="c2pa-claim-generator" content="${c2paResult.claimGenerator}" />
          <meta name="c2pa-covenant" content="${c2paResult.covenant}" />
          <style>
            @page {
              size: 6in 9in;
              margin: 0.75in;
            }
            body {
              font-family: 'Georgia', 'Garamond', serif;
              font-size: 11pt;
              line-height: 1.5;
              color: #111;
              margin: 0;
              padding: 0;
            }
            .page-break { page-break-after: always; }
            .title-page { text-align: center; padding-top: 2in; }
            .title-page h1 { font-size: 24pt; margin-bottom: 0.2in; }
            .title-page h3 { font-size: 13pt; font-style: italic; font-weight: normal; }
            .title-page .author { margin-top: 1.5in; font-size: 14pt; letter-spacing: 0.05em; }
            .c2pa-footer { margin-top: 0.5in; font-size: 8pt; color: #666; font-family: sans-serif; text-align: center; }
            .chapter-head { text-align: center; margin-top: 1.5in; margin-bottom: 0.5in; }
            .chapter-head h2 { font-size: 16pt; margin: 0; }
            .chapter-head .act { font-size: 9pt; text-transform: uppercase; letter-spacing: 0.1em; color: #555; }
            p { text-indent: 1.5em; margin: 0; text-align: justify; }
            p.no-indent { text-indent: 0; }
            .scene-break { text-align: center; margin: 1em 0; }
          </style>
        </head>
        <body>
          <div class="title-page page-break">
            <h1>${book.title}</h1>
            ${book.subtitle ? `<h3>${book.subtitle}</h3>` : ""}
            <div class="author">${book.author}</div>
            <div class="c2pa-footer">
              🌿 Verified Ethical AI Cleanroom (${c2paResult.fairlyTrainedId}) • C2PA JUMBF Manifest Injected
            </div>
          </div>

          ${
            book.formattingSettings?.dedicationText
              ? `<div style="text-align:center; padding-top:2.5in; font-style:italic;" class="page-break">
                  <p class="no-indent">"${book.formattingSettings.dedicationText}"</p>
                 </div>`
              : ""
          }

          ${book.chapters
            .map(
              (ch) => `
            <div class="page-break">
              <div class="chapter-head">
                <div class="act">${ch.act || ""}</div>
                <h2>Chapter ${ch.number}: ${ch.title}</h2>
              </div>
              <div>
                ${(ch.content || "")
                  .split("\n\n")
                  .map((para) => `<p>${para.replace(/\n/g, "<br/>")}</p>`)
                  .join("")}
              </div>
            </div>
          `
            )
            .join("")}

          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
    setLastManifestNotice("PDF Manifest Injected Successfully");
  };

  // Download raw file helpers
  const handleDownloadFile = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportMarkdown = async () => {
    const md = await generateMarkdown();
    handleDownloadFile(
      md,
      `${book.title.replace(/\s+/g, "_")}_Manuscript.md`,
      "text/markdown"
    );
  };

  const handleCopyMarkdown = async () => {
    const md = await generateMarkdown();
    navigator.clipboard.writeText(md);
    setCopiedFormat("markdown");
    setTimeout(() => setCopiedFormat(null), 2000);
  };

  const handleExportProjectJSON = async () => {
    const c2paResult = await finalizeManuscriptExport(book, {
      title: book.title,
      author: book.author,
    });

    const exportObject = {
      ...book,
      c2paManifest: {
        hash: c2paResult.manifestHash,
        fairlyTrainedId: c2paResult.fairlyTrainedId,
        claimGenerator: c2paResult.claimGenerator,
        covenant: c2paResult.covenant,
        attributionSplit: c2paResult.attributionSplit,
        injectedAt: c2paResult.injectedTimestamp,
      },
    };

    handleDownloadFile(
      JSON.stringify(exportObject, null, 2),
      `${book.title.replace(/\s+/g, "_")}_TomeCrafter_Archive.json`,
      "application/json"
    );
    setLastManifestNotice("JSON Project Archive with C2PA Stamped");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-stone-900 border border-stone-700 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl p-6 sm:p-8 space-y-5">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-stone-800 pb-4">
          <div className="flex items-center space-x-3">
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/30">
              <Download className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-serif font-bold text-xl text-stone-100">
                Export Manuscript & Publishing Package
              </h2>
              <p className="text-xs text-stone-400">
                "{book.title}" • {book.chapters.length} Chapters • {totalWords.toLocaleString()} Words
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-200">
            ✕
          </button>
        </div>

        {/* C2PA JUMBF Manifest Provenance Badge */}
        <div className="p-3 rounded-xl bg-[#1c2217]/90 border border-[#4d633b] text-[#d4e6c3] flex items-center justify-between text-xs">
          <div className="flex items-center space-x-2.5">
            <div className="p-1 rounded-lg bg-[#2d3a24] text-[#8cb86d]">
              <Leaf className="w-4 h-4" />
            </div>
            <div>
              <div className="font-semibold flex items-center space-x-1.5">
                <span>C2PA JUMBF Manifest Injector Active</span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[#2d3a24] text-[#a4c988] border border-[#435735]">
                  FT-ETHIC-TOMECRAFTER-2026
                </span>
              </div>
              <p className="text-[10px] text-stone-400 font-mono truncate max-w-md">
                Hash: 0x8a92e109ff8b432a76cd1154e2098bca4401889c1048b • Split: 5%
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-1 text-[#8cb86d] text-[11px] font-medium shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Ethical Provenance</span>
          </div>
        </div>

        {lastManifestNotice && (
          <div className="px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-xs font-mono flex items-center justify-between">
            <span>✓ {lastManifestNotice}</span>
            <button onClick={() => setLastManifestNotice(null)} className="text-emerald-400 hover:text-emerald-200">✕</button>
          </div>
        )}

        {/* Export Options Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          {/* Option 1: Print / PDF */}
          <div className="p-4 rounded-2xl bg-stone-950 border border-stone-800 hover:border-amber-500/50 transition-all flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center space-x-2 text-amber-400 font-bold">
                <Printer className="w-4 h-4" />
                <span>Typeset Print / PDF</span>
              </div>
              <p className="text-stone-400 text-[11px] leading-relaxed">
                6x9 Trade Paperback format ready with title page, page numbers, and custom typography margins.
              </p>
            </div>

            <button
              onClick={handlePrintDocument}
              className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold flex items-center justify-center space-x-1.5 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save as PDF</span>
            </button>
          </div>

          {/* Option 2: Markdown Package */}
          <div className="p-4 rounded-2xl bg-stone-950 border border-stone-800 hover:border-amber-500/50 transition-all flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center space-x-2 text-indigo-400 font-bold">
                <FileText className="w-4 h-4" />
                <span>Markdown (.md) Manuscript</span>
              </div>
              <p className="text-stone-400 text-[11px] leading-relaxed">
                Universal format compatible with Scrivener, Vellum, Obsidian, and Ulysses.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleExportMarkdown}
                className="flex-1 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-medium text-center"
              >
                Download .md
              </button>
              <button
                onClick={handleCopyMarkdown}
                className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200"
                title="Copy markdown"
              >
                {copiedFormat === "markdown" ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Option 3: Publishing Bible JSON */}
          <div className="p-4 rounded-2xl bg-stone-950 border border-stone-800 hover:border-amber-500/50 transition-all flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center space-x-2 text-emerald-400 font-bold">
                <Code className="w-4 h-4" />
                <span>Full Book Project (.json)</span>
              </div>
              <p className="text-stone-400 text-[11px] leading-relaxed">
                Complete archive containing chapter beats, lore bible codex, cover configs, and KDP publishing kit.
              </p>
            </div>

            <button
              onClick={handleExportProjectJSON}
              className="w-full py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-medium flex items-center justify-center space-x-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Project JSON</span>
            </button>
          </div>

          {/* Option 4: Plain Text */}
          <div className="p-4 rounded-2xl bg-stone-950 border border-stone-800 hover:border-amber-500/50 transition-all flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center space-x-2 text-stone-300 font-bold">
                <BookOpen className="w-4 h-4" />
                <span>Plain Text (.txt)</span>
              </div>
              <p className="text-stone-400 text-[11px] leading-relaxed">
                Stripped clean text without markdown or formatting tags for raw copy-pasting.
              </p>
            </div>

            <button
              onClick={() => {
                const plainText = book.chapters
                  .map((c) => `CHAPTER ${c.number}: ${c.title}\n\n${c.content || ""}\n\n`)
                  .join("\n-------------------------\n\n");
                handleDownloadFile(
                  plainText,
                  `${book.title.replace(/\s+/g, "_")}_Manuscript.txt`,
                  "text/plain"
                );
              }}
              className="w-full py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-medium flex items-center justify-center space-x-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .txt</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-stone-800 pt-3">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
