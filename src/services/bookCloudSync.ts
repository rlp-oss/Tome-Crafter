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
  FIRESTORE_MAX_DOCUMENT_BYTES,
  FIRESTORE_SAFE_THRESHOLD_BYTES,
} from "./dataCompression";
import {
  detectFirestoreOverflow,
  executeGoogleDriveOffload,
  syncBookWithAutoDriveOffload,
  loadBookWithDriveResolution,
  OffloadDetectionResult,
  OffloadExecutionResult,
} from "./driveOffloadService";

export {
  compressBookForFirestore,
  decompressBookFromFirestore,
  validateFirestoreDocumentSize,
  calculateByteSize,
  formatBytes,
  detectFirestoreOverflow,
  executeGoogleDriveOffload,
  syncBookWithAutoDriveOffload,
  loadBookWithDriveResolution,
  FIRESTORE_MAX_DOCUMENT_BYTES,
  FIRESTORE_SAFE_THRESHOLD_BYTES,
};
export type {
  CompressionResult,
  DocumentSizeValidation,
  OffloadDetectionResult,
  OffloadExecutionResult,
};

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
 * Saves book to Firestore with automatic 1MB overflow detection, minification,
 * and automatic Google Drive offloading (leaving a metadata stub in Firestore).
 */
export async function saveBookToFirestore(
  book: Book,
  userId: string
): Promise<{
  success: boolean;
  actionTaken?: "saved_to_firestore" | "offloaded_to_drive" | "failed";
  compressionResult?: CompressionResult;
  sizeValidation?: DocumentSizeValidation;
  offloadResult?: OffloadExecutionResult;
  error?: string;
}> {
  try {
    const offloadResult = await syncBookWithAutoDriveOffload(book, userId);
    return {
      success: offloadResult.success,
      actionTaken: offloadResult.actionTaken,
      offloadResult,
      error: offloadResult.error,
    };
  } catch (err: any) {
    console.warn("Firestore book sync error:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Fetches and safely decompresses a Book document from Firestore.
 * Automatically resolves and hydrates from Google Drive if the document is an offloaded metadata stub.
 */
export async function loadBookFromFirestore(bookId: string): Promise<Book | null> {
  try {
    const { book } = await loadBookWithDriveResolution(bookId);
    return book;
  } catch (err) {
    console.warn(`[CloudSync] Error loading book "${bookId}":`, err);
    return null;
  }
}

