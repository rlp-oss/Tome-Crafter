import {
  db,
  auth,
} from "./firebase";
import { doc, getDoc, setDoc, onSnapshot } from "firebase/firestore";
import { User as FirebaseUser } from "firebase/auth";
import { StudioSettings, StudioLogoMeta } from "../types";

// Primary authorized studio administrator email (strict access restriction)
export const PRIMARY_ADMIN_EMAIL = "codygermain032@gmail.com";

// Curated High-Res Studio Publisher Logo Presets for instant setup
export const PRESET_STUDIO_LOGOS: { id: string; name: string; url: string; category: string }[] = [
  {
    id: "rhythm-logic-gold",
    name: "Rhythm Logic Publishing Colophon",
    category: "Official Imprint",
    url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=600&auto=format&fit=crop",
  },
  {
    id: "aether-iron-crest",
    name: "Aether & Iron Guild Crest",
    category: "Classic Atelier",
    url: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=600&auto=format&fit=crop",
  },
  {
    id: "human-sovereign-shield",
    name: "H.U.M.A.N. Cleanroom Shield",
    category: "Ethical AI Provenance",
    url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=600&auto=format&fit=crop",
  },
  {
    id: "celestial-codex-sigil",
    name: "Celestial Codex Sigil",
    category: "Sci-Fi & Speculative",
    url: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=600&auto=format&fit=crop",
  },
];

// Default Studio Settings
export const DEFAULT_STUDIO_SETTINGS: StudioSettings = {
  studioName: "Rhythm Logic Publishing",
  imprintName: "Rhythm Logic Publishing Holdings",
  tagline: "Publishing The Future Today",
  description: "Dedicated to Ethical AI Use and Promotion, Verified Cleanroom Authorship, and Premium Trade Paperback Manufacturing.",
  websiteUrl: "https://rhythmiclogicpublishing.com",
  supportEmail: "create@rhythmlogicpublishing.com",
  headquarters: "Red Deer, Alberta Canada",
  authorizedAdminEmails: [PRIMARY_ADMIN_EMAIL],
  autoApplyToBookImprint: true,
  autoApplyToTitlePage: true,
  autoApplyToSpine: true,
  updatedAt: new Date().toISOString(),
};

const LOCAL_STORAGE_KEY = "tomecrafter_studio_settings_v1";

/**
 * Checks whether the current user is authorized to upload and manage the studio logo.
 */
export function isUserAuthorizedForStudioLogo(
  user: FirebaseUser | null,
  settings?: StudioSettings | null
): boolean {
  if (!user || !user.email) {
    return false;
  }

  const userEmailNormalized = user.email.trim().toLowerCase();
  const primaryEmailNormalized = PRIMARY_ADMIN_EMAIL.toLowerCase();

  if (userEmailNormalized === primaryEmailNormalized) {
    return true;
  }

  const authorizedList = settings?.authorizedAdminEmails || [PRIMARY_ADMIN_EMAIL];
  return authorizedList.some(
    (email) => email.trim().toLowerCase() === userEmailNormalized
  );
}

/**
 * Converts and optimizes an uploaded logo file to a clean, crisp Base64 Data URL.
 * Automatically scales large dimensions to fit comfortably within memory and Firestore document limits.
 */
export async function convertFileToOptimizedDataUrl(
  file: File,
  maxDim = 800,
  quality = 0.92
): Promise<string> {
  return new Promise((resolve, reject) => {
    // For SVG or lightweight images, read directly
    if (file.type === "image/svg+xml" || file.size < 64 * 1024) {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (e) => reject(new Error("Failed to read image file: " + e));
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        // Retain alpha transparency using WebP or PNG
        const format = file.type === "image/png" || file.type === "image/webp" ? "image/webp" : "image/jpeg";
        const dataUrl = canvas.toDataURL(format, quality);
        resolve(dataUrl);
      };
      img.onerror = () => resolve(reader.result as string);
      img.src = e.target?.result as string;
    };
    reader.onerror = (e) => reject(new Error("Failed to read file: " + e));
    reader.readAsDataURL(file);
  });
}

/**
 * Fetches the current studio settings from Firestore with local storage fallback.
 */
export async function getStudioSettings(): Promise<StudioSettings> {
  try {
    const docRef = doc(db, "settings", "studio");
    const snapshot = await getDoc(docRef);

    if (snapshot.exists()) {
      const data = snapshot.data() as Partial<StudioSettings>;
      const merged: StudioSettings = {
        ...DEFAULT_STUDIO_SETTINGS,
        ...data,
        authorizedAdminEmails: Array.from(
          new Set([PRIMARY_ADMIN_EMAIL, ...(data.authorizedAdminEmails || [])])
        ),
      };
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
      return merged;
    }
  } catch (error) {
    console.warn("Could not fetch studio settings from Firestore, using cache:", error);
  }

  // Fallback to localStorage
  try {
    const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (cached) {
      return JSON.parse(cached);
    }
  } catch (e) {
    console.error("Failed to parse cached studio settings:", e);
  }

  return DEFAULT_STUDIO_SETTINGS;
}

/**
 * Real-time listener for studio settings from Firestore.
 */
export function subscribeToStudioSettings(
  callback: (settings: StudioSettings) => void
): () => void {
  const docRef = doc(db, "settings", "studio");

  return onSnapshot(
    docRef,
    (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data() as Partial<StudioSettings>;
        const merged: StudioSettings = {
          ...DEFAULT_STUDIO_SETTINGS,
          ...data,
          authorizedAdminEmails: Array.from(
            new Set([PRIMARY_ADMIN_EMAIL, ...(data.authorizedAdminEmails || [])])
          ),
        };
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
        callback(merged);
      } else {
        callback(DEFAULT_STUDIO_SETTINGS);
      }
    },
    (error) => {
      console.warn("Snapshot error on studio settings:", error);
    }
  );
}

/**
 * Updates general studio metadata in Firestore and local storage.
 */
export async function updateStudioSettings(
  updated: Partial<StudioSettings>
): Promise<StudioSettings> {
  const current = await getStudioSettings();
  const merged: StudioSettings = {
    ...current,
    ...updated,
    updatedAt: new Date().toISOString(),
  };

  try {
    const docRef = doc(db, "settings", "studio");
    await setDoc(docRef, merged, { merge: true });
  } catch (err) {
    console.warn("Failed to persist studio settings to Firestore:", err);
  }

  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
  return merged;
}

/**
 * Protected logo upload function:
 * Converts the file to an optimized high-resolution WebP/PNG Data URL and persists it directly
 * to Cloud Firestore (`doc(db, "settings", "studio")`) and local storage.
 * Completely immune to storage/retry-limit-exceeded and CORS errors.
 */
export function uploadStudioLogoProtected(
  file: File,
  currentUser: FirebaseUser | null,
  currentSettings: StudioSettings | null,
  onProgress?: (percent: number) => void
): {
  task?: any;
  promise: Promise<StudioLogoMeta>;
} {
  // 1. Strict Authorization Gate
  if (!currentUser) {
    throw new Error(
      "Authentication Required: You must be signed in with an authorized Google administrator account to upload the studio logo."
    );
  }

  const isAuthorized = isUserAuthorizedForStudioLogo(currentUser, currentSettings);
  if (!isAuthorized) {
    throw new Error(
      `Permission Denied: Only authorized studio administrator (${PRIMARY_ADMIN_EMAIL}) can upload and configure the studio logo.`
    );
  }

  // 2. Validate File
  const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/svg+xml"];
  if (!validTypes.includes(file.type)) {
    throw new Error(
      "Invalid File Type: Please upload a PNG, JPG, WebP, or SVG logo file."
    );
  }

  const MAX_SIZE_MB = 15;
  if (file.size > MAX_SIZE_MB * 1024 * 1024) {
    throw new Error(
      `File Too Large: Logo file size (${(file.size / (1024 * 1024)).toFixed(1)}MB) exceeds the maximum limit of ${MAX_SIZE_MB}MB.`
    );
  }

  const promise = new Promise<StudioLogoMeta>(async (resolve, reject) => {
    try {
      if (onProgress) onProgress(25);

      // Generate optimized high-res data URL
      const optimizedDataUrl = await convertFileToOptimizedDataUrl(file);
      if (onProgress) onProgress(70);

      const timestamp = Date.now();
      const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `firestore/settings/studio/logo_${timestamp}_${cleanFileName}`;

      if (onProgress) onProgress(90);

      // Construct and persist Logo Metadata directly in Firestore
      const logoMeta: StudioLogoMeta = {
        url: optimizedDataUrl,
        storagePath: storagePath,
        fileName: file.name,
        fileSizeBytes: file.size,
        contentType: file.type,
        uploadedAt: new Date().toISOString(),
        uploadedByEmail: currentUser.email || PRIMARY_ADMIN_EMAIL,
        uploadedByUid: currentUser.uid,
        verifiedAdmin: true,
      };

      await updateStudioSettings({
        studioLogo: logoMeta,
      });

      if (onProgress) onProgress(100);
      resolve(logoMeta);
    } catch (err: any) {
      console.error("Logo upload process error:", err);
      reject(new Error(err.message || "Failed to process and save studio logo."));
    }
  });

  return { promise };
}

/**
 * Directly sets a verified studio logo via custom URL or preset.
 */
export async function setStudioLogoDirect(
  logoUrl: string,
  logoName: string,
  currentUser: FirebaseUser | null,
  currentSettings: StudioSettings | null
): Promise<StudioLogoMeta> {
  if (!currentUser || !isUserAuthorizedForStudioLogo(currentUser, currentSettings)) {
    throw new Error(
      `Permission Denied: Only authorized studio administrator (${PRIMARY_ADMIN_EMAIL}) can update studio branding.`
    );
  }

  const logoMeta: StudioLogoMeta = {
    url: logoUrl,
    storagePath: "firestore/settings/studio/direct_url",
    fileName: logoName,
    fileSizeBytes: 1024 * 120,
    contentType: "image/png",
    uploadedAt: new Date().toISOString(),
    uploadedByEmail: currentUser.email || PRIMARY_ADMIN_EMAIL,
    uploadedByUid: currentUser.uid,
    verifiedAdmin: true,
  };

  await updateStudioSettings({
    studioLogo: logoMeta,
  });

  return logoMeta;
}

/**
 * Protected delete logo function.
 */
export async function deleteStudioLogoProtected(
  logoMeta: StudioLogoMeta,
  currentUser: FirebaseUser | null,
  currentSettings: StudioSettings | null
): Promise<void> {
  if (!currentUser || !isUserAuthorizedForStudioLogo(currentUser, currentSettings)) {
    throw new Error("Unauthorized: Only designated studio administrators can remove the studio logo.");
  }

  // Update Firestore settings
  const current = await getStudioSettings();
  const { studioLogo, ...rest } = current;
  const updated: StudioSettings = {
    ...rest,
    updatedAt: new Date().toISOString(),
  };

  try {
    const docRef = doc(db, "settings", "studio");
    await setDoc(docRef, updated);
  } catch (err) {
    console.warn("Failed to clear studio logo from Firestore:", err);
  }

  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
}

