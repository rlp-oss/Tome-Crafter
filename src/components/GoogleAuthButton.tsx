import React, { useState, useEffect } from "react";
import { User, LogIn, LogOut, Cloud, ShieldCheck, ChevronDown } from "lucide-react";
import { auth, signInWithGoogle, logOut, onAuthUserChanged } from "../services/firebase";
import { User as FirebaseUser } from "firebase/auth";

interface GoogleAuthButtonProps {
  onDriveClick?: () => void;
}

export const GoogleAuthButton: React.FC<GoogleAuthButtonProps> = ({ onDriveClick }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [showDropdown, setShowDropdown] = useState<boolean>(false);

  useEffect(() => {
    const unsubscribe = onAuthUserChanged((currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error("Sign in failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setShowDropdown(false);
    await logOut();
  };

  if (user) {
    return (
      <div className="relative">
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-stone-800/80 border border-stone-700 hover:border-amber-500/50 transition-all text-xs text-stone-200"
        >
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || "User"}
              className="w-5 h-5 rounded-full ring-1 ring-amber-500/40"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center text-[10px] font-bold">
              {user.displayName ? user.displayName[0] : "U"}
            </div>
          )}
          <span className="font-medium hidden sm:inline max-w-[100px] truncate">
            {user.displayName || user.email?.split("@")[0]}
          </span>
          <ChevronDown className="w-3 h-3 text-stone-400" />
        </button>

        {showDropdown && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setShowDropdown(false)} />
            <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-stone-900 border border-stone-700 shadow-2xl p-3 z-50 text-xs space-y-2.5 animate-fadeIn">
              <div className="border-b border-stone-800 pb-2">
                <p className="font-semibold text-stone-200 truncate">{user.displayName || "Author"}</p>
                <p className="text-[10px] text-stone-400 truncate">{user.email}</p>
              </div>

              <div className="space-y-1 text-stone-300">
                <div className="flex items-center space-x-2 px-2 py-1 rounded-lg bg-emerald-950/40 text-emerald-400 text-[11px]">
                  <Cloud className="w-3.5 h-3.5" />
                  <span>Firestore Cloud Sync Active</span>
                </div>

                {onDriveClick && (
                  <button
                    onClick={() => {
                      setShowDropdown(false);
                      onDriveClick();
                    }}
                    className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-stone-800 text-stone-200 transition-colors"
                  >
                    Google Drive Sync...
                  </button>
                )}
              </div>

              <div className="border-t border-stone-800 pt-1.5">
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center space-x-1.5 px-2 py-1.5 rounded-lg hover:bg-rose-950/40 text-rose-400 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <button
      onClick={handleSignIn}
      disabled={loading}
      className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 text-xs font-medium transition-all shadow-sm cursor-pointer"
      title="Sign in with Google to sync manuscripts across devices"
    >
      <LogIn className="w-3.5 h-3.5 text-amber-400" />
      <span>{loading ? "Connecting..." : "Google Sign In"}</span>
    </button>
  );
};
