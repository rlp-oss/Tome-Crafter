import { doc, setDoc, getDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./firebase";
import { Book } from "../types";
import { isGoogleDriveAutoSyncEnabled, saveBookArchiveToGoogleDrive } from "./googleDrive";
import {
  compressBookForFirestore,
  decompressBookFromFirestore,
  validateFirestoreDocumentSize,
  calculateByteSize,
  formatBytes,
  CompressionResult,
  DocumentSizeValidation,
} from "./dataCompression";

export {
  compressBookForFirestore,
  decompressBookFromFirestore,
  validateFirestoreDocumentSize,
  calculateByteSize,
  formatBytes,
};
export type { CompressionResult, DocumentSizeValidation };

/**
 * Prepares a Book object for Firestore storage by minifying strings, stripping unnecessary
 * whitespace, and optimizing deep nested structures to guarantee staying below Firestore's 1MB limit.
 */
export function prepareBookForFirestore(book: Book): Record<string, any> {
  const result = compressBookForFirestore(book);
  if (result.originalBytes > 500000 || result.savingsBytes > 50000) {
    console.info(
      `[CloudSync] Minified book "${book.title}" from ${formatBytes(result.originalBytes)} to ${formatBytes(
        result.compressedBytes
      )} (${result.compressionRatio}% savings, ${result.optimizationsApplied.length} optimizations applied).`
    );
  }
  return result.compressedBook;
}

/**
 * Saves book to Firestore with automatic minification, whitespace stripping,
 * size protection, and non-blocking background Google Drive mirroring.
 */
export async function saveBookToFirestore(
  book: Book,
  userId: string
): Promise<{
  success: boolean;
  compressionResult?: CompressionResult;
  sizeValidation?: DocumentSizeValidation;
  error?: string;
}> {
  try {
    const compression = compressBookForFirestore(book);
    const sizeValidation = validateFirestoreDocumentSize(compression.compressedBook);

    if (!sizeValidation.valid) {
      console.error(
        `[CloudSync Error] Document size (${sizeValidation.sizeFormatted}) exceeds 1MB limit.`,
        sizeValidation
      );
      return {
        success: false,
        compressionResult: compression,
        sizeValidation,
        error: `Book size (${sizeValidation.sizeFormatted}) exceeds Firestore 1MB document limit.`,
      };
    }

    const path = `books/${book.id}`;
    try {
      await setDoc(
        doc(db, "books", book.id),
        {
          ...compression.compressedBook,
          userId,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    } catch (firebaseErr) {
      handleFirestoreError(firebaseErr, OperationType.WRITE, path);
    }

    // If Google Drive auto-sync is enabled, mirror the full uncompressed archive in background
    if (isGoogleDriveAutoSyncEnabled()) {
      saveBookArchiveToGoogleDrive(book).catch((driveErr) => {
        console.warn("[CloudSync] Background Google Drive auto-sync skipped:", driveErr);
      });
    }

    return {
      success: true,
      compressionResult: compression,
      sizeValidation,
    };
  } catch (err: any) {
    console.warn("Firestore book sync error:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Fetches and safely decompresses a Book document from Firestore.
 */
export async function loadBookFromFirestore(bookId: string): Promise<Book | null> {
  const path = `books/${bookId}`;
  try {
    const snap = await getDoc(doc(db, "books", bookId));
    if (!snap.exists()) return null;
    return decompressBookFromFirestore(snap.data());
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
    return null;
  }
}

