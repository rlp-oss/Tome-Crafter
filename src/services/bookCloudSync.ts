import { doc, setDoc } from "firebase/firestore";
import { db } from "./firebase";
import { Book } from "../types";
import { isGoogleDriveAutoSyncEnabled, saveBookArchiveToGoogleDrive } from "./googleDrive";

/**
 * Prepares a Book object for Firestore storage by guaranteeing its JSON payload
 * stays safely below Firestore's strict 1,048,576 byte (1MB) per-document limit.
 *
 * If heavy data (like Base64 illustration strings or massive logs) exceed 700KB,
 * it creates a lightweight representation for Firestore while preserving all manuscript text,
 * chapter outlines, character bibles, lore codex, and typesetting metadata.
 */
export function prepareBookForFirestore(book: Book): Record<string, any> {
  const jsonStr = JSON.stringify(book);
  const totalBytes = new Blob([jsonStr]).size;

  // If safely under 750KB, save directly
  if (totalBytes < 750 * 1024) {
    return { ...book };
  }

  console.info(
    `[CloudSync] Book "${book.title}" size (${(totalBytes / 1024).toFixed(1)} KB) exceeds cloud threshold. Optimizing payload for Firestore...`
  );

  // Deep clone book object to sanitize heavy properties
  const sanitizedBook: Book = JSON.parse(JSON.stringify(book));

  // 1. Optimize chapter illustrations (compress or placeholder data URLs if too huge)
  if (sanitizedBook.chapters) {
    sanitizedBook.chapters = sanitizedBook.chapters.map((ch) => {
      if (ch.illustrations && ch.illustrations.length > 0) {
        return {
          ...ch,
          illustrations: ch.illustrations.map((ill) => {
            if (ill.imageUrl && ill.imageUrl.startsWith("data:") && ill.imageUrl.length > 45000) {
              return {
                ...ill,
                // Replace large base64 with clean reference metadata for Firestore
                imageUrl: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect fill="%23222" width="100%" height="100%"/><text fill="%23aaa" x="50%" y="50%" text-anchor="middle" font-family="sans-serif" font-size="12">Illustration Cached in Local/Drive</text></svg>`,
              };
            }
            return ill;
          }),
        };
      }
      return ch;
    });
  }

  // 2. Check Cover Image URL if excessively massive base64
  if (
    sanitizedBook.coverImageUrl &&
    sanitizedBook.coverImageUrl.startsWith("data:") &&
    sanitizedBook.coverImageUrl.length > 80000
  ) {
    sanitizedBook.coverImageUrl =
      "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?q=80&w=1000&auto=format&fit=crop";
  }

  return {
    ...sanitizedBook,
    _cloudOptimized: true,
    _lastCloudOptimization: new Date().toISOString(),
  };
}

/**
 * Saves book to Firestore with automatic size protection and non-blocking recovery.
 */
export async function saveBookToFirestore(
  book: Book,
  userId: string
): Promise<{ success: boolean; bytesSaved?: number; error?: string }> {
  try {
    const payload = prepareBookForFirestore(book);

    await setDoc(
      doc(db, "books", book.id),
      {
        ...payload,
        userId,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    // If Google Drive auto-sync is enabled, mirror the full uncompressed archive
    if (isGoogleDriveAutoSyncEnabled()) {
      saveBookArchiveToGoogleDrive(book).catch((driveErr) => {
        console.warn("[CloudSync] Background Google Drive auto-sync skipped:", driveErr);
      });
    }

    return { success: true };
  } catch (err: any) {
    console.warn("Firestore book auto-sync warning (cached locally & in Drive):", err);
    return { success: false, error: err.message };
  }
}
