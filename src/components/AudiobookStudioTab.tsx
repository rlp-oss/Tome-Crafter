import React, { useState, useEffect, useRef } from "react";
import {
  Headphones,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Download,
  Cloud,
  CheckCircle2,
  Sparkles,
  Sliders,
  FileAudio,
  ListMusic,
  FolderArchive,
  RefreshCw,
  AlertCircle,
  Clock,
  ExternalLink,
  Edit3,
  Check,
  Disc,
  Radio,
  FileText,
  Volume1,
  Share2,
} from "lucide-react";
import { Book, Chapter } from "../types";
import {
  AUDIOBOOK_VOICE_PRESETS,
  AudiobookVoicePreset,
  AudiobookChapterTrack,
  AudiobookSettings,
  DEFAULT_AUDIOBOOK_SETTINGS,
  generateChapterNarrationScript,
  matchBrowserVoice,
  generateSyntheticAudioTrack,
  downloadAudioTrackFile,
  downloadFullAudiobookZip,
  uploadAudiobookToGoogleDrive,
} from "../services/audiobookService";
import { isGoogleDriveAutoSyncEnabled } from "../services/googleDrive";

interface AudiobookStudioTabProps {
  book: Book;
  onUpdateBook?: (updated: Book) => void;
}

export const AudiobookStudioTab: React.FC<AudiobookStudioTabProps> = ({
  book,
  onUpdateBook,
}) => {
  // Available Browser Voices
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  
  // Settings
  const [settings, setSettings] = useState<AudiobookSettings>(() => {
    try {
      const saved = localStorage.getItem(`tomecrafter_audiobook_settings_${book.id}`);
      return saved ? JSON.parse(saved) : DEFAULT_AUDIOBOOK_SETTINGS;
    } catch {
      return DEFAULT_AUDIOBOOK_SETTINGS;
    }
  });

  const selectedVoicePreset =
    AUDIOBOOK_VOICE_PRESETS.find((v) => v.id === settings.selectedVoiceId) ||
    AUDIOBOOK_VOICE_PRESETS[0];

  // Chapter Tracks State
  const [tracks, setTracks] = useState<AudiobookChapterTrack[]>(() => {
    return book.chapters.map((ch) => {
      const words = ch.content ? ch.content.trim().split(/\s+/).filter(Boolean).length : 0;
      const estimatedMins = Math.max(1, Math.ceil(words / 150));
      return {
        id: `track-${ch.id}`,
        chapterId: ch.id,
        chapterNumber: ch.number,
        chapterTitle: ch.title,
        wordCount: words,
        estimatedDurationMinutes: estimatedMins,
        status: "idle",
        voicePresetId: DEFAULT_AUDIOBOOK_SETTINGS.selectedVoiceId,
        voicePresetName: AUDIOBOOK_VOICE_PRESETS[0].name,
        narrationScript: generateChapterNarrationScript(
          book,
          ch,
          DEFAULT_AUDIOBOOK_SETTINGS,
          AUDIOBOOK_VOICE_PRESETS[0]
        ),
        cues: [],
      };
    });
  });

  // Player State
  const [activeTrackIndex, setActiveTrackIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(1.0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isAuditioning, setIsAuditioning] = useState<string | null>(null);

  // Batch Generation & Upload State
  const [isBatchGenerating, setIsBatchGenerating] = useState<boolean>(false);
  const [batchProgress, setBatchProgress] = useState<number>(0);
  const [batchStatusText, setBatchStatusText] = useState<string>("");
  const [isUploadingToDrive, setIsUploadingToDrive] = useState<boolean>(false);
  const [driveUploadResult, setDriveUploadResult] = useState<{
    folderLink: string;
    uploadedCount: number;
  } | null>(null);
  const [driveStatusText, setDriveStatusText] = useState<string>("");
  const [isDownloadingZip, setIsDownloadingZip] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Script Edit Modal
  const [editingTrack, setEditingTrack] = useState<AudiobookChapterTrack | null>(null);
  const [editedScriptText, setEditedScriptText] = useState<string>("");

  // Canvas Waveform Ref
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Load Browser Voices on Mount
  useEffect(() => {
    const updateVoices = () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        const vList = window.speechSynthesis.getVoices();
        setAvailableVoices(vList);
      }
    };

    updateVoices();
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }

    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Save Settings Changes
  useEffect(() => {
    try {
      localStorage.setItem(`tomecrafter_audiobook_settings_${book.id}`, JSON.stringify(settings));
    } catch {}
  }, [settings, book.id]);

  // Update Narration Scripts when settings or voice changes
  useEffect(() => {
    setTracks((prev) =>
      prev.map((t) => {
        const ch = book.chapters.find((c) => c.id === t.chapterId);
        if (!ch) return t;
        return {
          ...t,
          voicePresetId: selectedVoicePreset.id,
          voicePresetName: selectedVoicePreset.name,
          narrationScript: generateChapterNarrationScript(book, ch, settings, selectedVoicePreset),
        };
      })
    );
  }, [settings, selectedVoicePreset, book]);

  // Visualizer Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let phase = 0;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const width = canvas.width;
      const height = canvas.height;
      const centerY = height / 2;

      const numBars = 48;
      const barWidth = width / numBars;

      for (let i = 0; i < numBars; i++) {
        let barHeight = 4;
        if (isPlaying) {
          // Dynamic Waveform
          const freq = Math.sin(phase + i * 0.25) * Math.cos(phase * 0.8 + i * 0.15);
          barHeight = Math.max(6, Math.abs(freq) * (height * 0.45));
        }

        const x = i * barWidth;
        const gradient = ctx.createLinearGradient(0, centerY - barHeight, 0, centerY + barHeight);
        gradient.addColorStop(0, "#f59e0b");
        gradient.addColorStop(0.5, "#ec4899");
        gradient.addColorStop(1, "#8b5cf6");

        ctx.fillStyle = gradient;
        ctx.fillRect(x + 1, centerY - barHeight, barWidth - 2, barHeight * 2);
      }

      if (isPlaying) {
        phase += 0.08;
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying]);

  // Toast Helper
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Play / Pause Speech Narration
  const handleTogglePlay = () => {
    if (!window.speechSynthesis) {
      showToast("Speech synthesis is not supported on this browser.");
      return;
    }

    if (isPlaying) {
      window.speechSynthesis.pause();
      setIsPlaying(false);
      return;
    }

    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setIsPlaying(true);
      return;
    }

    // Start speaking active chapter track
    startPlayingTrack(activeTrackIndex);
  };

  const startPlayingTrack = (index: number) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();

    const track = tracks[index];
    if (!track) return;

    setActiveTrackIndex(index);
    setCurrentTime(0);

    const script = track.narrationScript;
    const utterance = new SpeechSynthesisUtterance(script);

    const browserVoice = matchBrowserVoice(
      availableVoices,
      selectedVoicePreset,
      settings.customBrowserVoiceName
    );
    if (browserVoice) utterance.voice = browserVoice;

    utterance.pitch = Math.max(0.5, Math.min(2.0, selectedVoicePreset.pitch * settings.pitchModifier));
    utterance.rate = Math.max(0.5, Math.min(2.0, selectedVoicePreset.rate * settings.playbackSpeed));
    utterance.volume = isMuted ? 0 : volume;

    const estimatedSecs = Math.max(10, Math.round((track.wordCount / (145 * settings.playbackSpeed)) * 60));
    setDuration(estimatedSecs);

    const startTime = Date.now();
    const interval = setInterval(() => {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        const elapsed = Math.round((Date.now() - startTime) / 1000);
        setCurrentTime(Math.min(estimatedSecs, elapsed));
      }
    }, 500);

    utterance.onstart = () => {
      setIsPlaying(true);
      // Mark track ready
      setTracks((prev) =>
        prev.map((t, idx) => (idx === index ? { ...t, status: "ready" } : t))
      );
    };

    utterance.onend = () => {
      clearInterval(interval);
      setIsPlaying(false);
      setCurrentTime(estimatedSecs);

      // Auto-advance to next chapter if available
      if (index + 1 < tracks.length) {
        setTimeout(() => {
          startPlayingTrack(index + 1);
        }, 1200);
      }
    };

    utterance.onerror = (e) => {
      clearInterval(interval);
      setIsPlaying(false);
      console.warn("Audio playback ended/interrupted:", e);
    };

    activeUtteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  // Audition Voice Preset
  const handleAuditionVoice = (preset: AudiobookVoicePreset) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();

    if (isAuditioning === preset.id) {
      setIsAuditioning(null);
      return;
    }

    setIsAuditioning(preset.id);
    const utterance = new SpeechSynthesisUtterance(preset.introGreeting);
    const browserVoice = matchBrowserVoice(availableVoices, preset);
    if (browserVoice) utterance.voice = browserVoice;

    utterance.pitch = preset.pitch;
    utterance.rate = preset.rate;
    utterance.volume = volume;

    utterance.onend = () => setIsAuditioning(null);
    utterance.onerror = () => setIsAuditioning(null);

    window.speechSynthesis.speak(utterance);
  };

  // Synthesize Single Chapter Track
  const handleSynthesizeSingleTrack = async (index: number) => {
    const track = tracks[index];
    if (!track) return;

    setTracks((prev) =>
      prev.map((t, idx) => (idx === index ? { ...t, status: "synthesizing" } : t))
    );

    try {
      const synth = await generateSyntheticAudioTrack(
        track.narrationScript,
        selectedVoicePreset,
        settings
      );

      setTracks((prev) =>
        prev.map((t, idx) =>
          idx === index
            ? {
                ...t,
                status: "ready",
                audioBlob: synth.blob,
                audioUrl: synth.url,
                actualDurationSeconds: synth.durationSeconds,
                generatedAt: new Date().toISOString(),
                fileSizeBytes: synth.blob.size,
              }
            : t
        )
      );
      showToast(`Chapter ${track.chapterNumber} audio synthesized successfully!`);
    } catch (err: any) {
      setTracks((prev) =>
        prev.map((t, idx) => (idx === index ? { ...t, status: "error" } : t))
      );
      showToast(`Failed to synthesize Chapter ${track.chapterNumber}: ${err.message}`);
    }
  };

  // Synthesize All Chapters Batch
  const handleBatchSynthesizeAll = async () => {
    setIsBatchGenerating(true);
    setBatchProgress(0);

    try {
      const updatedTracks = [...tracks];

      for (let i = 0; i < updatedTracks.length; i++) {
        const track = updatedTracks[i];
        setBatchStatusText(
          `Synthesizing Chapter ${track.chapterNumber} of ${tracks.length}: "${track.chapterTitle}"...`
        );

        setTracks((prev) =>
          prev.map((t, idx) => (idx === i ? { ...t, status: "synthesizing" } : t))
        );

        const synth = await generateSyntheticAudioTrack(
          track.narrationScript,
          selectedVoicePreset,
          settings,
          (pct) => {
            const overall = Math.round(((i + pct / 100) / updatedTracks.length) * 100);
            setBatchProgress(overall);
          }
        );

        updatedTracks[i] = {
          ...track,
          status: "ready",
          audioBlob: synth.blob,
          audioUrl: synth.url,
          actualDurationSeconds: synth.durationSeconds,
          generatedAt: new Date().toISOString(),
          fileSizeBytes: synth.blob.size,
        };

        setTracks([...updatedTracks]);
        setBatchProgress(Math.round(((i + 1) / updatedTracks.length) * 100));
      }

      showToast(`All ${tracks.length} chapters synthesized and mastered!`);
    } catch (err: any) {
      showToast(`Batch synthesis error: ${err.message}`);
    } finally {
      setIsBatchGenerating(false);
      setBatchStatusText("");
    }
  };

  // Download All Audio as Master ZIP Package
  const handleDownloadZip = async () => {
    setIsDownloadingZip(true);
    try {
      await downloadFullAudiobookZip(book, tracks, settings, selectedVoicePreset);
      showToast("Master Audiobook Package (.zip) downloaded successfully!");
    } catch (err: any) {
      showToast(`Failed to download package: ${err.message}`);
    } finally {
      setIsDownloadingZip(false);
    }
  };

  // Upload Audiobook to Google Drive
  const handleUploadToDrive = async () => {
    setIsUploadingToDrive(true);
    setDriveStatusText("Connecting to Google Drive...");

    try {
      const result = await uploadAudiobookToGoogleDrive(
        book,
        tracks,
        settings,
        selectedVoicePreset,
        (status) => setDriveStatusText(status)
      );

      setDriveUploadResult({
        folderLink: result.folderLink,
        uploadedCount: result.uploadedCount,
      });
      showToast(`Uploaded ${result.uploadedCount} audiobook files to Google Drive!`);
    } catch (err: any) {
      showToast(`Google Drive Upload Error: ${err.message}`);
    } finally {
      setIsUploadingToDrive(false);
      setDriveStatusText("");
    }
  };

  // Format Seconds to MM:SS
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  // Calculate Total Spoken Duration in Hours & Minutes
  const totalWords = book.chapters.reduce(
    (sum, c) => sum + (c.content ? c.content.trim().split(/\s+/).filter(Boolean).length : 0),
    0
  );
  const totalEstimatedHours = (totalWords / (145 * 60 * settings.playbackSpeed)).toFixed(1);

  const activeTrack = tracks[activeTrackIndex] || tracks[0];

  return (
    <div className="space-y-8 animate-fadeIn text-stone-100 pb-16">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 px-4 py-3 rounded-2xl bg-amber-500 text-stone-950 font-bold shadow-2xl flex items-center space-x-2 animate-bounce">
          <Sparkles className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner & Master Metrics */}
      <div className="relative rounded-3xl bg-gradient-to-br from-stone-900 via-stone-900/90 to-amber-950/40 border border-amber-500/20 p-6 sm:p-8 overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center space-x-2">
              <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-mono font-semibold flex items-center space-x-1.5">
                <Headphones className="w-3.5 h-3.5" />
                <span>Audiobook Studio & Voice Forge</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-stone-800 text-stone-300 text-xs font-mono">
                {book.chapters.length} Chapters • ~{totalEstimatedHours} Hours
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-stone-100">
              Professional Audiobook Narration
            </h1>

            <p className="text-xs sm:text-sm text-stone-400 leading-relaxed">
              Synthesize broadcast-grade audiobook editions with theatrical voice presets, dynamic pacing,
              and one-click distribution to local storage and Google Drive.
            </p>
          </div>

          {/* Master Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={handleBatchSynthesizeAll}
              disabled={isBatchGenerating}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-stone-950 font-bold text-xs sm:text-sm transition-all shadow-lg shadow-amber-950/40 disabled:opacity-50 cursor-pointer"
            >
              {isBatchGenerating ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{isBatchGenerating ? `Synthesizing (${batchProgress}%)` : "Synthesize All Chapters"}</span>
            </button>

            <button
              onClick={handleDownloadZip}
              disabled={isDownloadingZip}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-2xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 text-xs sm:text-sm font-semibold transition-all shadow-md cursor-pointer disabled:opacity-50"
              title="Download Master ZIP containing all Chapter WAVs + M3U playlist"
            >
              <FolderArchive className="w-4 h-4 text-amber-400" />
              <span>{isDownloadingZip ? "Building Package..." : "Download Master (.ZIP)"}</span>
            </button>

            <button
              onClick={handleUploadToDrive}
              disabled={isUploadingToDrive}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-2xl bg-emerald-950/90 hover:bg-emerald-900 border border-emerald-500/40 text-emerald-200 text-xs sm:text-sm font-semibold transition-all shadow-md cursor-pointer disabled:opacity-50"
              title="Upload entire audiobook edition directly to Google Drive"
            >
              <Cloud className="w-4 h-4 text-emerald-400" />
              <span>{isUploadingToDrive ? "Uploading to Drive..." : "Save to Google Drive"}</span>
            </button>
          </div>
        </div>

        {/* Progress Bar during batch generation */}
        {isBatchGenerating && (
          <div className="mt-6 pt-4 border-t border-stone-800/80 space-y-2 animate-fadeIn">
            <div className="flex items-center justify-between text-xs font-mono text-amber-300">
              <span>{batchStatusText || "Generating audio..."}</span>
              <span>{batchProgress}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-stone-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${batchProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Google Drive Upload Result Notification */}
        {driveUploadResult && (
          <div className="mt-6 p-4 rounded-2xl bg-emerald-950/80 border border-emerald-500/40 flex items-center justify-between gap-4 animate-fadeIn">
            <div className="flex items-center space-x-3 text-xs text-emerald-200">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <span className="font-bold">Google Drive Sync Complete! </span>
                <span>{driveUploadResult.uploadedCount} audiobook tracks & transcripts saved to your Drive folder.</span>
              </div>
            </div>
            <a
              href={driveUploadResult.folderLink}
              target="_blank"
              rel="noreferrer"
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 text-stone-950 font-bold text-xs hover:bg-emerald-400 transition-colors shrink-0"
            >
              <span>Open in Drive</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 2. THE MASTER DECK PLAYER (Visualizer & Playback Controls) */}
      {/* ========================================================================= */}
      <div className="rounded-3xl bg-stone-900 border border-stone-800 p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col md:flex-row items-center gap-6">
          {/* Vinyl / Cover Art Widget */}
          <div className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-2xl overflow-hidden shadow-2xl border border-stone-700 bg-stone-950 shrink-0 group">
            <img
              src={book.coverImage || book.coverImageUrl || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe"}
              alt={book.title}
              className={`w-full h-full object-cover transition-transform duration-700 ${
                isPlaying ? "scale-105" : ""
              }`}
            />
            {/* Spinning Disc Overlay effect when playing */}
            {isPlaying && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center backdrop-blur-[1px]">
                <Disc className="w-12 h-12 text-amber-400 animate-spin" style={{ animationDuration: "4s" }} />
              </div>
            )}
            <div className="absolute bottom-2 left-2 right-2 px-2 py-1 rounded-lg bg-black/80 backdrop-blur-md text-[10px] font-mono text-amber-300 text-center truncate">
              {selectedVoicePreset.name}
            </div>
          </div>

          {/* Player Center: Waveform & Info */}
          <div className="flex-1 w-full space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 font-bold">
                  Chapter {activeTrack?.chapterNumber || 1} of {tracks.length}
                </span>
                <h2 className="text-lg sm:text-xl font-serif font-bold text-stone-100 truncate">
                  {activeTrack?.chapterTitle || "Chapter Title"}
                </h2>
                <div className="text-xs text-stone-400 flex items-center space-x-2">
                  <span>Narrated by {selectedVoicePreset.name} ({selectedVoicePreset.accent})</span>
                  <span>•</span>
                  <span>{activeTrack?.wordCount.toLocaleString()} words</span>
                </div>
              </div>

              {/* Status Badge */}
              <div className="hidden sm:flex items-center space-x-2">
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-mono font-semibold border ${
                    activeTrack?.status === "ready"
                      ? "bg-emerald-950/80 text-emerald-300 border-emerald-500/40"
                      : activeTrack?.status === "synthesizing"
                      ? "bg-amber-950/80 text-amber-300 border-amber-500/40 animate-pulse"
                      : "bg-stone-800 text-stone-400 border-stone-700"
                  }`}
                >
                  {activeTrack?.status === "ready"
                    ? "✓ Audio Mastered"
                    : activeTrack?.status === "synthesizing"
                    ? "Synthesizing..."
                    : "Ready to Speak"}
                </span>
              </div>
            </div>

            {/* Glowing Waveform Canvas */}
            <div className="w-full h-16 rounded-2xl bg-stone-950 border border-stone-800/80 overflow-hidden flex items-center justify-center p-2">
              <canvas
                ref={canvasRef}
                width={600}
                height={64}
                className="w-full h-full block opacity-90"
              />
            </div>

            {/* Time Slider & Timestamps */}
            <div className="space-y-1">
              <div className="relative w-full h-2 rounded-full bg-stone-800 overflow-hidden cursor-pointer">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 via-rose-500 to-purple-500 transition-all duration-200"
                  style={{
                    width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%`,
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-stone-400">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Master Deck Controls Bar */}
        <div className="pt-4 border-t border-stone-800 flex flex-wrap items-center justify-between gap-4">
          {/* Left: Playback Rate Selector */}
          <div className="flex items-center space-x-1 bg-stone-950 border border-stone-800 rounded-xl p-1 text-xs">
            {[0.75, 1.0, 1.25, 1.5, 2.0].map((rate) => (
              <button
                key={rate}
                onClick={() => setSettings((s) => ({ ...s, playbackSpeed: rate }))}
                className={`px-2.5 py-1 rounded-lg font-mono font-semibold transition-colors ${
                  settings.playbackSpeed === rate
                    ? "bg-amber-500 text-stone-950 font-bold"
                    : "text-stone-400 hover:text-stone-200"
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>

          {/* Center: Main Play / Skip Buttons */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => {
                if (activeTrackIndex > 0) {
                  startPlayingTrack(activeTrackIndex - 1);
                }
              }}
              disabled={activeTrackIndex === 0}
              className="p-2.5 rounded-full bg-stone-800 hover:bg-stone-700 text-stone-300 disabled:opacity-40 transition-colors"
              title="Previous Chapter"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              onClick={handleTogglePlay}
              className="p-4 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-stone-950 shadow-xl shadow-amber-950/60 transition-transform active:scale-95"
              title={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-0.5" />}
            </button>

            <button
              onClick={() => {
                if (activeTrackIndex + 1 < tracks.length) {
                  startPlayingTrack(activeTrackIndex + 1);
                }
              }}
              disabled={activeTrackIndex + 1 >= tracks.length}
              className="p-2.5 rounded-full bg-stone-800 hover:bg-stone-700 text-stone-300 disabled:opacity-40 transition-colors"
              title="Next Chapter"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          {/* Right: Volume & Quick Track Action */}
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 bg-stone-950 border border-stone-800 rounded-xl px-3 py-1.5">
              <button
                onClick={() => setIsMuted(!isMuted)}
                className="text-stone-400 hover:text-stone-200"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-rose-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-amber-400" />
                )}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  setVolume(parseFloat(e.target.value));
                  if (isMuted) setIsMuted(false);
                }}
                className="w-20 accent-amber-500 cursor-pointer"
              />
            </div>

            <button
              onClick={() => handleSynthesizeSingleTrack(activeTrackIndex)}
              className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-semibold transition-colors"
              title="Synthesize audio file for current chapter"
            >
              <FileAudio className="w-3.5 h-3.5" />
              <span>Master Track</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. VOICE PRESET GALLERY (Theatrical Narrators) */}
      {/* ========================================================================= */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-serif font-bold text-stone-100 flex items-center space-x-2">
              <span>Select Narrator Voice Profile</span>
            </h2>
            <p className="text-xs text-stone-400">
              Choose from 7 bespoke theatrical voices with tailored accents, cadences, and pitch harmonics.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {AUDIOBOOK_VOICE_PRESETS.map((preset) => {
            const isSelected = settings.selectedVoiceId === preset.id;
            return (
              <div
                key={preset.id}
                onClick={() => setSettings((s) => ({ ...s, selectedVoiceId: preset.id }))}
                className={`relative rounded-2xl p-5 border transition-all duration-200 flex flex-col justify-between space-y-4 cursor-pointer group ${
                  isSelected
                    ? "bg-stone-900 border-amber-500/80 ring-2 ring-amber-500/30 shadow-xl"
                    : "bg-stone-900/70 hover:bg-stone-900 border-stone-800 hover:border-stone-700"
                }`}
              >
                {/* Selected Check Pill */}
                {isSelected && (
                  <div className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-amber-500 text-stone-950 text-[10px] font-bold uppercase tracking-wider flex items-center space-x-1 shadow">
                    <Check className="w-3 h-3" />
                    <span>Active Voice</span>
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                    <div
                      className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${preset.color} flex items-center justify-center text-2xl shadow-lg shrink-0`}
                    >
                      {preset.avatar}
                    </div>
                    <div>
                      <h3 className="font-serif font-bold text-stone-100 text-base group-hover:text-amber-300 transition-colors">
                        {preset.name}
                      </h3>
                      <p className="text-[11px] font-mono text-amber-400/90 font-medium">
                        {preset.actorName}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-stone-400 line-clamp-2 leading-relaxed">
                    {preset.description}
                  </p>

                  <div className="flex flex-wrap gap-1 pt-1">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-stone-800 text-stone-300 border border-stone-700">
                      {preset.accent}
                    </span>
                    {preset.suggestedGenres.slice(0, 2).map((g) => (
                      <span
                        key={g}
                        className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-stone-950 text-stone-400"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Audition Button */}
                <div className="pt-2 border-t border-stone-800/80 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAuditionVoice(preset);
                    }}
                    className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      isAuditioning === preset.id
                        ? "bg-amber-500 text-stone-950 font-bold"
                        : "bg-stone-800 hover:bg-stone-700 text-stone-300"
                    }`}
                  >
                    {isAuditioning === preset.id ? (
                      <Volume2 className="w-3.5 h-3.5 animate-bounce" />
                    ) : (
                      <Play className="w-3.5 h-3.5 text-amber-400" />
                    )}
                    <span>{isAuditioning === preset.id ? "Auditioning..." : "Audition Voice"}</span>
                  </button>

                  <span className="text-[10px] font-mono text-stone-500">
                    Pitch: {preset.pitch}x
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. CHAPTER TRACKS & SCRIPT TABLE */}
      {/* ========================================================================= */}
      <div className="rounded-3xl bg-stone-900 border border-stone-800 overflow-hidden shadow-2xl space-y-4 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-800 pb-4">
          <div>
            <h2 className="text-lg font-serif font-bold text-stone-100 flex items-center space-x-2">
              <ListMusic className="w-5 h-5 text-amber-400" />
              <span>Chapter Narration Tracklist ({tracks.length} Chapters)</span>
            </h2>
            <p className="text-xs text-stone-400">
              Manage individual chapter recordings, edit spoken scripts, and export single WAV files.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleBatchSynthesizeAll}
              disabled={isBatchGenerating}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-semibold transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isBatchGenerating ? "animate-spin" : ""}`} />
              <span>Re-Synthesize All</span>
            </button>
          </div>
        </div>

        {/* Tracks List */}
        <div className="space-y-3">
          {tracks.map((track, idx) => {
            const isActive = activeTrackIndex === idx;
            return (
              <div
                key={track.id}
                className={`rounded-2xl p-4 border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  isActive
                    ? "bg-amber-950/20 border-amber-500/60 ring-1 ring-amber-500/20"
                    : "bg-stone-950/70 border-stone-800 hover:border-stone-700"
                }`}
              >
                {/* Left: Chapter & Title */}
                <div className="flex items-center space-x-3 min-w-0">
                  <button
                    onClick={() => {
                      if (isActive && isPlaying) {
                        handleTogglePlay();
                      } else {
                        startPlayingTrack(idx);
                      }
                    }}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 transition-transform active:scale-95 ${
                      isActive && isPlaying
                        ? "bg-amber-500 text-stone-950 shadow-md shadow-amber-500/30"
                        : "bg-stone-800 hover:bg-stone-700 text-stone-300"
                    }`}
                  >
                    {isActive && isPlaying ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    )}
                  </button>

                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="text-[11px] font-mono font-bold text-amber-400">
                        Ch. {track.chapterNumber}
                      </span>
                      <h3 className="font-serif font-bold text-stone-100 text-sm truncate">
                        {track.chapterTitle}
                      </h3>
                    </div>
                    <div className="flex items-center space-x-3 text-[11px] font-mono text-stone-400">
                      <span>{track.wordCount.toLocaleString()} words</span>
                      <span>•</span>
                      <span>~{track.estimatedDurationMinutes} mins</span>
                      {track.actualDurationSeconds && (
                        <>
                          <span>•</span>
                          <span className="text-emerald-400">
                            Actual: {formatTime(track.actualDurationSeconds)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center space-x-2 shrink-0">
                  {/* Status Indicator */}
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold border ${
                      track.status === "ready"
                        ? "bg-emerald-950 text-emerald-300 border-emerald-500/30"
                        : track.status === "synthesizing"
                        ? "bg-amber-950 text-amber-300 border-amber-500/30 animate-pulse"
                        : "bg-stone-900 text-stone-400 border-stone-800"
                    }`}
                  >
                    {track.status === "ready"
                      ? "Ready"
                      : track.status === "synthesizing"
                      ? "Synthesizing"
                      : "Unrendered"}
                  </span>

                  {/* Edit Narration Script */}
                  <button
                    onClick={() => {
                      setEditingTrack(track);
                      setEditedScriptText(track.narrationScript);
                    }}
                    className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 transition-colors"
                    title="View & Edit Spoken Narration Script"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  {/* Synthesize Single */}
                  <button
                    onClick={() => handleSynthesizeSingleTrack(idx)}
                    className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-amber-400 transition-colors"
                    title="Synthesize Audio File (.WAV)"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>

                  {/* Download Single Track */}
                  <button
                    onClick={() => downloadAudioTrackFile(track, book.title)}
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium transition-colors"
                    title="Download Chapter Audio WAV"
                  >
                    <Download className="w-3.5 h-3.5 text-stone-400" />
                    <span>WAV</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5. SCRIPT EDIT MODAL */}
      {/* ========================================================================= */}
      {editingTrack && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-stone-900 border border-stone-700 rounded-3xl p-6 sm:p-8 space-y-4 shadow-2xl animate-scaleUp">
            <div className="flex items-center justify-between border-b border-stone-800 pb-3">
              <div>
                <h3 className="font-serif font-bold text-lg text-stone-100">
                  Edit Narration Script — Chapter {editingTrack.chapterNumber}: {editingTrack.chapterTitle}
                </h3>
                <p className="text-xs text-stone-400">
                  Customize pronunciation, phonetic spellings, breath marks, or spoken title cards.
                </p>
              </div>
              <button
                onClick={() => setEditingTrack(null)}
                className="p-2 rounded-xl bg-stone-800 text-stone-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <textarea
              value={editedScriptText}
              onChange={(e) => setEditedScriptText(e.target.value)}
              rows={12}
              className="w-full rounded-2xl bg-stone-950 border border-stone-800 p-4 text-xs sm:text-sm font-mono text-stone-200 focus:outline-none focus:border-amber-500/80 leading-relaxed"
              placeholder="Spoken narration script..."
            />

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-mono text-stone-400">
                {editedScriptText.trim().split(/\s+/).filter(Boolean).length} words
              </span>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setEditingTrack(null)}
                  className="px-4 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    setTracks((prev) =>
                      prev.map((t) =>
                        t.id === editingTrack.id
                          ? { ...t, narrationScript: editedScriptText, status: "idle" }
                          : t
                      )
                    );
                    setEditingTrack(null);
                    showToast("Narration script updated!");
                  }}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold shadow-lg"
                >
                  Save Script
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
