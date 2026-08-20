import React, { useState } from "react";
import { ShieldCheck, CheckCircle, Leaf, AlertCircle, ExternalLink, Hash, Lock, Cpu } from "lucide-react";

export interface HumanEthicalBadgeProps {
  appId?: string;
  appName?: string;
  targetOrigin?: string;
  cleanroomId?: string;
  c2paManifestHash?: string;
  microRoyaltyActive?: boolean;
  microRoyaltyPoolActive?: boolean;
  builder?: string;
  stripeAccount?: string;
  theme?: "natural-olive" | "dark" | "gold" | "emerald" | string;
  zeroCopyleftEnforced?: boolean;
  className?: string;
}

export const HumanEthicalBadge: React.FC<HumanEthicalBadgeProps> = ({
  appId = "tomecrafter-ai-book-studio",
  appName = "Tome Crafter",
  targetOrigin = "https://tomecrafter-ai-book-studio.ai.studio",
  cleanroomId = "FT-ETHIC-TOMECRAFTER-2026",
  c2paManifestHash = "0x8a92e109ff8b432a76cd1154e2098bca4401889c1048b",
  microRoyaltyActive = true,
  microRoyaltyPoolActive = true,
  builder = "Cody Germain",
  stripeAccount,
  theme = "natural-olive",
  zeroCopyleftEnforced = true,
  className = "",
}) => {
  const [showDetails, setShowDetails] = useState(false);

  const isRoyaltyActive = microRoyaltyActive && microRoyaltyPoolActive;

  // If micro-royalties are inactive, render the warning banner
  if (!isRoyaltyActive) {
    return (
      <div className={`inline-flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-amber-950/80 border border-amber-500/40 text-amber-300 text-xs font-medium ${className}`}>
        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
        <span>Earn your badge: Pay artist royalties</span>
      </div>
    );
  }

  // Theme styling configurations
  const getThemeStyles = () => {
    switch (theme) {
      case "natural-olive":
        return {
          container: "bg-[#1c2217]/95 border-[#4d633b] text-[#d4e6c3] shadow-md shadow-emerald-950/30",
          pill: "bg-[#2d3a24] text-[#a4c988] border-[#435735]",
          accent: "text-[#8cb86d]",
          dot: "bg-[#8cb86d]",
        };
      case "emerald":
        return {
          container: "bg-emerald-950/90 border-emerald-600/40 text-emerald-100 shadow-md",
          pill: "bg-emerald-900/60 text-emerald-300 border-emerald-500/30",
          accent: "text-emerald-400",
          dot: "bg-emerald-400",
        };
      case "gold":
        return {
          container: "bg-amber-950/90 border-amber-600/40 text-amber-100 shadow-md",
          pill: "bg-amber-900/60 text-amber-300 border-amber-500/30",
          accent: "text-amber-400",
          dot: "bg-amber-400",
        };
      default:
        return {
          container: "bg-stone-900 border-stone-700 text-stone-200 shadow-md",
          pill: "bg-stone-800 text-stone-300 border-stone-700",
          accent: "text-stone-300",
          dot: "bg-emerald-400",
        };
    }
  };

  const styles = getThemeStyles();

  return (
    <div className={`relative inline-block ${className}`}>
      {/* Interactive Badge Pill */}
      <button
        type="button"
        onClick={() => setShowDetails(!showDetails)}
        className={`flex items-center space-x-2 px-3 py-1.5 rounded-full border transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer text-xs font-medium backdrop-blur-sm ${styles.container}`}
        title="Click to inspect H.U.M.A.N. Ethical AI Builder Certification"
      >
        <span className="relative flex h-2 w-2">
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${styles.dot}`} />
          <span className={`relative inline-flex rounded-full h-2 w-2 ${styles.dot}`} />
        </span>

        <div className="flex items-center space-x-1.5">
          <Leaf className={`w-3.5 h-3.5 ${styles.accent}`} />
          <span className="font-semibold tracking-wide font-sans">{appName || "H.U.M.A.N. Ethical AI"}</span>
        </div>

        <span className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded-full border ${styles.pill}`}>
          Ethical Verified
        </span>
      </button>

      {/* Popover Verification Dialog */}
      {showDetails && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowDetails(false)}
          />
          <div className="absolute right-0 sm:right-auto sm:left-0 bottom-full mb-2 w-84 rounded-2xl bg-stone-950 border border-stone-800 p-4 shadow-2xl z-50 text-xs space-y-3 animate-fadeIn">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-stone-800 pb-2.5">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-semibold text-stone-100 font-sans">
                    Ethical AI Builder Verified
                  </h4>
                  <p className="text-[10px] text-stone-400 font-mono">H.U.M.A.N. Cleanroom Certified</p>
                </div>
              </div>
              <button
                onClick={() => setShowDetails(false)}
                className="text-stone-500 hover:text-stone-300 text-xs"
              >
                ✕
              </button>
            </div>

            {/* Verification Metadata Details */}
            <div className="space-y-2 text-stone-300">
              <div className="flex items-center justify-between p-2 rounded-xl bg-stone-900 border border-stone-800/80">
                <span className="text-stone-400 text-[11px]">App Identifier:</span>
                <span className="font-mono text-[10px] text-amber-300">{appId}</span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-stone-900 border border-stone-800/80">
                <span className="text-stone-400 text-[11px]">Cleanroom ID:</span>
                <span className="font-mono text-[10px] text-[#a4c988]">{cleanroomId}</span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-stone-900 border border-stone-800/80">
                <span className="text-stone-400 text-[11px]">C2PA Hash:</span>
                <span className="font-mono text-[9px] text-stone-400 truncate max-w-[140px]" title={c2paManifestHash}>
                  {c2paManifestHash}
                </span>
              </div>

              {targetOrigin && (
                <div className="flex items-center justify-between p-2 rounded-xl bg-stone-900 border border-stone-800/80">
                  <span className="text-stone-400 text-[11px]">Target Origin:</span>
                  <span className="font-mono text-[10px] text-sky-400 truncate max-w-[140px]">
                    {targetOrigin}
                  </span>
                </div>
              )}
            </div>

            {/* Guarantees */}
            <div className="space-y-1.5 pt-1 text-[11px]">
              <div className="flex items-center space-x-2 text-emerald-400">
                <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Micro-Royalty Pool Active & Funded</span>
              </div>
              {zeroCopyleftEnforced && (
                <div className="flex items-center space-x-2 text-emerald-400">
                  <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Zero-Copyleft Protections Enforced</span>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-stone-800/80 flex items-center justify-between text-[10px] text-stone-500">
              <span>Status: Active & Compliant</span>
              <span className="text-[#8cb86d] font-mono">natural-olive</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export function AppHeaderEthicalBadge() {
  return (
    <HumanEthicalBadge 
      appId="tomecrafter-ai-book-studio"
      appName="Tome Crafter"
      targetOrigin="https://tomecrafter-ai-book-studio.ai.studio"
      cleanroomId="FT-ETHIC-TOMECRAFTER-2026"
      c2paManifestHash="0x8a92e109ff8b432a76cd1154e2098bca4401889c1048b"
      microRoyaltyActive={true}
      theme="natural-olive"
    />
  );
}
