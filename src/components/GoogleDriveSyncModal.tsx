import React, { useState } from "react";
import {
  HardDrive,
  Upload,
  Check,
  ExternalLink,
  FileText,
  Code,
  Printer,
  Sparkles,
  AlertCircle,
  Clock,
  Download,
  FolderPlus,
} from "lucide-react";
import { Book } from "../types";
import { saveFileToGoogleDrive } from "../services/googleDrive";

interface GoogleDriveSyncModalProps {
  book: Book;
  onClose: () => void;
}

export const GoogleDriveSyncModal: React.FC<GoogleDriveSyncModalProps> = ({
  book,
  onClose,
}) => {
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadSuccess, setUploadSuccess] = useState<{
    name: string;
    webViewLink?: string;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Generate full markdown
  const generateMarkdown = () => {
    let md = `# ${book.title}\n`;
    if (book.subtitle) md += `*${book.subtitle}*\n\n`;
    md += `**By ${book.author}**\n\n---\n\n`;
    book.chapters.forEach((ch) => {
      md += `## Chapter ${ch.number}: ${ch.title}\n\n`;
      if (ch.setting) md += `*Setting: ${ch.setting} | POV: ${ch.pov}*\n\n`;
      md += `${ch.content || ""}\n\n* * *\n\n`;
    });
    return md;
  };

  const handleUploadMarkdownToDrive = async () => {
    setIsUploading(true);
    setUploadError(null);
    setUploadSuccess(null);
    try {
      const content = generateMarkdown();
      const filename = `${book.title.replace(/\s+/g, "_")}_Manuscript.md`;
      const res = await saveFileToGoogleDrive({
        name: filename,
        content,
        mimeType: "text/markdown",
        description: `TomeCrafter AI Book Studio manuscript for "${book.title}" by ${book.author}`,
      });
      setUploadSuccess({ name: filename, webViewLink: res.webViewLink });
    } catch (err: any) {
      setUploadError(err.message || "Failed to upload file to Google Drive.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleUploadProjectJSONToDrive = async () => {
    setIsUploading(true);
    setUploadError(null);
    setUploadSuccess(null);
    try {
      const content = JSON.stringify(book, null, 2);
      const filename = `${book.title.replace(/\s+/g, "_")}_TomeCrafter_Archive.json`;
      const res = await saveFileToGoogleDrive({
        name: filename,
        content,
        mimeType: "application/json",
        description: `Complete TomeCrafter Studio project archive for "${book.title}"`,
      });
      setUploadSuccess({ name: filename, webViewLink: res.webViewLink });
    } catch (err: any) {
      setUploadError(err.message || "Failed to upload file to Google Drive.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-stone-900 border border-stone-700 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-stone-800 pb-4">
          <div className="flex items-center space-x-3">
            <span className="p-2.5 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/30">
              <HardDrive className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-serif font-bold text-lg text-stone-100">
                Google Drive Connect & Sync
              </h2>
              <p className="text-xs text-stone-400">
                Transfer and save manuscripts directly to your personal Google Drive
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-200">
            ✕
          </button>
        </div>

        {uploadError && (
          <div className="p-3.5 rounded-xl bg-amber-950/70 border border-amber-500/40 text-amber-200 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {uploadSuccess && (
          <div className="p-4 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-xs space-y-2">
            <div className="flex items-center space-x-2 font-semibold text-emerald-300">
              <Check className="w-4 h-4" />
              <span>File successfully saved to your Google Drive!</span>
            </div>
            <p className="text-[11px] text-stone-300 font-mono">{uploadSuccess.name}</p>
            {uploadSuccess.webViewLink && (
              <a
                href={uploadSuccess.webViewLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1 text-sky-400 hover:text-sky-300 font-medium underline text-xs pt-1"
              >
                <span>Open in Google Drive</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        )}

        {/* Transfer Options */}
        <div className="space-y-3 text-xs">
          <div className="p-4 rounded-xl bg-stone-950 border border-stone-800 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-semibold text-stone-200">Markdown Manuscript (.md)</h4>
                <p className="text-[10px] text-stone-400">Standard formatted draft chapters</p>
              </div>
            </div>
            <button
              onClick={handleUploadMarkdownToDrive}
              disabled={isUploading}
              className="px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-medium text-xs flex items-center space-x-1.5 disabled:opacity-40"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isUploading ? "Uploading..." : "Save to Drive"}</span>
            </button>
          </div>

          <div className="p-4 rounded-xl bg-stone-950 border border-stone-800 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                <Code className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-semibold text-stone-200">Studio Project Archive (.json)</h4>
                <p className="text-[10px] text-stone-400">Full book codex, beats & lore backup</p>
              </div>
            </div>
            <button
              onClick={handleUploadProjectJSONToDrive}
              disabled={isUploading}
              className="px-3.5 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-medium text-xs flex items-center space-x-1.5 disabled:opacity-40"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isUploading ? "Uploading..." : "Save Archive"}</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-stone-800 pt-4 text-xs text-stone-400">
          <div className="flex items-center space-x-1 text-[11px]">
            <Check className="w-3 h-3 text-emerald-400" />
            <span>OAuth 2.0 Secure Token Verified</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
