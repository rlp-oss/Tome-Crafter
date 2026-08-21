import React, { useState } from "react";
import { ShieldCheck, CheckCircle, Leaf, AlertCircle, ExternalLink, Hash, Lock, Cpu, Coins, ArrowUpRight } from "lucide-react";
import { AppLogo } from "../utils/ecosystemLogos";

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
  originalityScore?: number;
  copyrightTracked?: boolean;
  authorName?: string;
  taggedAuthorsCount?: number;
  onOpenOriginalityConsole?: () => void;
  className?: string;
}

export const HumanEthicalBadge: React.FC<HumanEthicalBadgeProps> = ({
  appId = "tomecrafter-ai-book-studio",
  appName = "The H.U.M.A.N Initiative",
  targetOrigin = "https://tomecrafter-ai-book-studio.ai.studio",
  cleanroomId = "FT-ETHIC-HUMAN-2026",
  c2paManifestHash = "0x8a92e109ff8b432a76cd1154e2098bca4401889c1048b",
  microRoyaltyActive = true,
  microRoyaltyPoolActive = true,
  builder = "Cody Germain",
  stripeAccount = "acct_1H7FundConnectStripe",
  theme = "natural-olive",
  zeroCopyleftEnforced = true,
  originalityScore = 100,
  copyrightTracked = true,
  authorName = "Author",
  taggedAuthorsCount = 0,
  onOpenOriginalityConsole,
  className = "",
}) => {
  const [showDetails, setShowDetails] = useState(false);

  const isRoyaltyActive = microRoyaltyActive && microRoyaltyPoolActive;

  // Theme styling configurations
  const getThemeStyles = () => {
    switch (theme) {
      case "natural-olive":
        return {
          container: "bg-[#101c15]/95 border-[#28523a] hover:border-[#34d399]/60 text-[#d4e6c3] shadow-lg shadow-emerald-950/40",
          pill: "bg-[#183a28] text-[#6ee7b7] border-[#2c6847]",
          accent: "text-[#34d399]",
          dot: "bg-[#34d399]",
        };
      case "emerald":
        return {
          container: "bg-emerald-950/90 border-emerald-600/40 text-emerald-100 shadow-md",
          pill: "bg-emerald-900/60 text-emerald-300 border-emerald-500/30",
          accent: "text-emerald-400",
          dot: "bg-emerald-400",
        };
      default:
        return {
          container: "bg-stone-900 border-stone-700 text-stone-200 shadow-md",
          pill: "bg-stone-800 text-stone-300 border-stone-700",
          accent: "text-emerald-400",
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
        className={`flex items-center space-x-2.5 px-3 py-1.5 rounded-full border transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer text-xs font-medium backdrop-blur-md ${styles.container}`}
        title="Click to inspect The H.U.M.A.N Initiative & 50% Stripe Connect Fund Routing"
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${styles.dot}`} />
          <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${styles.dot}`} />
        </span>

        <div className="flex items-center space-x-1.5">
          <div className="w-4 h-4 rounded-full overflow-hidden flex items-center justify-center bg-stone-950 border border-emerald-500/30">
            <AppLogo app="HumanInitiative" className="w-4 h-4" />
          </div>
          <span className="font-semibold tracking-wide font-sans text-stone-100">The H.U.M.A.N Initiative</span>
        </div>

        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${styles.pill}`}>
          50% Stripe Fund
        </span>
      </button>

      {/* Popover Verification Dialog */}
      {showDetails && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowDetails(false)}
          />
          <div className="absolute right-0 sm:right-auto sm:left-0 top-full mt-2 w-96 rounded-2xl bg-stone-950/98 border border-emerald-900/60 p-4 shadow-2xl z-50 text-xs space-y-3.5 backdrop-blur-xl animate-fadeIn">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-stone-800 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shadow-inner">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-stone-100 font-sans flex items-center space-x-1.5 text-sm">
                    <span>The H.U.M.A.N Initiative</span>
                  </h4>
                  <p className="text-[10px] text-emerald-400 font-mono">Ethical AI & Creator Fund Standard</p>
                </div>
              </div>
              <button
                onClick={() => setShowDetails(false)}
                className="w-6 h-6 rounded-full hover:bg-stone-800 text-stone-400 hover:text-stone-200 flex items-center justify-center text-xs transition-colors"
              >
                ✕
              </button>
            </div>

            {/* 50% Stripe Connect Fund Guarantee Card */}
            <div className="p-3.5 rounded-xl border bg-emerald-950/40 border-emerald-500/40 text-emerald-100 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-1.5 font-bold text-xs text-emerald-300">
                  <Coins className="w-4 h-4 text-emerald-400" />
                  <span>50% Subscription Revenue Allocation</span>
                </div>
                <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-emerald-900/80 text-emerald-200 border border-emerald-500/40 font-semibold">
                  Stripe Connect
                </span>
              </div>
              <p className="text-[11px] text-stone-300 leading-relaxed">
                When subscriptions activate, exactly <strong className="text-emerald-300 font-semibold">50% of all subscription revenue</strong> is automatically routed directly to the verified <strong className="text-emerald-300 font-semibold">Stripe Connect Fund Account</strong> to finance human artist micro-royalties, author copyright protection, and ethical creator toolsets.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="p-2 rounded-lg bg-stone-900/90 border border-emerald-900/50">
                  <p className="text-[10px] text-stone-400">Initiative Fund Split</p>
                  <p className="text-xs font-mono font-bold text-emerald-400">50% Dedicated</p>
                </div>
                <div className="p-2 rounded-lg bg-stone-900/90 border border-emerald-900/50">
                  <p className="text-[10px] text-stone-400">Target Account</p>
                  <p className="text-xs font-mono font-bold text-stone-200">Connect Fund</p>
                </div>
              </div>
            </div>

            {/* Ecosystem Apps in The H.U.M.A.N Initiative */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider font-mono">
                Ecosystem Application Network
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 rounded-xl bg-stone-900/90 border border-emerald-900/40 flex items-center space-x-2">
                  <AppLogo app="TomeCrafter" className="w-6 h-6 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-semibold text-[11px] text-stone-200 truncate">TomeCrafter</p>
                    <p className="text-[9px] text-emerald-400">Book & Novel Studio</p>
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-stone-900/90 border border-emerald-900/40 flex items-center space-x-2">
                  <AppLogo app="ForgeOS" className="w-6 h-6 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-semibold text-[11px] text-stone-200 truncate">ForgeOS</p>
                    <p className="text-[9px] text-cyan-400">Creator & Agent OS</p>
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-stone-900/90 border border-emerald-900/40 flex items-center space-x-2">
                  <AppLogo app="RLM Pro Studio" className="w-6 h-6 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-semibold text-[11px] text-stone-200 truncate">RLM Pro Studio</p>
                    <p className="text-[9px] text-teal-400">Audio & Media Master</p>
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-stone-900/90 border border-emerald-900/40 flex items-center space-x-2">
                  <AppLogo app="RL Easy Flow" className="w-6 h-6 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-semibold text-[11px] text-stone-200 truncate">RL Easy Flow</p>
                    <p className="text-[9px] text-emerald-400">Fluid Ideology & Feed</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Verification Metadata Details */}
            <div className="space-y-1.5 text-stone-300">
              <div className="flex items-center justify-between p-2 rounded-xl bg-stone-900 border border-stone-800/80">
                <span className="text-stone-400 text-[11px]">Cleanroom Certificate:</span>
                <span className="font-mono text-[10px] text-[#a4c988]">{cleanroomId}</span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-stone-900 border border-stone-800/80">
                <span className="text-stone-400 text-[11px]">C2PA Provenance:</span>
                <span className="font-mono text-[9px] text-stone-400 truncate max-w-[150px]" title={c2paManifestHash}>
                  {c2paManifestHash}
                </span>
              </div>
            </div>

            {/* Guarantees */}
            <div className="space-y-1.5 pt-1 text-[11px]">
              <div className="flex items-center space-x-2 text-emerald-400">
                <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                <span>50% Direct Stripe Connect Routing Active</span>
              </div>
              <div className="flex items-center space-x-2 text-emerald-400">
                <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Zero-Copyleft Human Craft Protection Active</span>
              </div>
            </div>

            {onOpenOriginalityConsole && (
              <div className="pt-2 border-t border-stone-800">
                <button
                  onClick={() => {
                    setShowDetails(false);
                    onOpenOriginalityConsole();
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-[#1d3d29] hover:bg-[#275338] text-[#d4e6c3] border border-[#34d399]/40 font-medium text-xs flex items-center justify-center space-x-1.5 transition-colors"
                >
                  <Cpu className="w-3.5 h-3.5 text-[#34d399]" />
                  <span>Open Originality & Royalty Console</span>
                </button>
              </div>
            )}

            <div className="pt-1 flex items-center justify-between text-[10px] text-stone-500">
              <span>Lead Architect: {builder}</span>
              <span className="text-emerald-400 font-mono">Verified Standard</span>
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
      appName="The H.U.M.A.N Initiative"
      targetOrigin="https://tomecrafter-ai-book-studio.ai.studio"
      cleanroomId="FT-ETHIC-HUMAN-2026"
      c2paManifestHash="0x8a92e109ff8b432a76cd1154e2098bca4401889c1048b"
      microRoyaltyActive={true}
      theme="natural-olive"
    />
  );
}
