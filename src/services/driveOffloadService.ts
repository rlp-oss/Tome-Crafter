import { doc, setDoc, getDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./firebase";
import {
  Book,
  FirestoreBookMetadataStub,
  OffloadMetadata,
  ChapterOutlineStub,
  LoreSummaryStub,
} from "../types";
import {
  saveBookArchiveToGoogleDrive,
  loadBookFromGoogleDrive,
  isGoogleDriveAutoSyncEnabled,
} from "./googleDrive";
import {
  compressBookForFirestore,
  decompressBookFromFirestore,
  validateFirestoreDocumentSize,
  calculateByteSize,
  formatBytes,
  FIRESTORE_MAX_DOCUMENT_BYTES,
  FIRESTORE_SAFE_THRESHOLD_BYTES,
} from "./dataCompression";

export interface OffloadDetectionResult {
  shouldOffload: boolean;
  exceedsLimit: boolean;
  rawSizeBytes: number;
  rawSizeFormatted: string;
  minifiedSizeBytes: number;
  minifiedSizeFormatted: string;
  maxLimitBytes: number;
  percentOfLimit: number;
  reason?: string;
}

export interface OffloadExecutionResult {
  success: boolean;
  actionTaken: "saved_to_firestore" | "offloaded_to_drive" | "failed";
  driveFileId?: string;
  driveWebViewLink?: string;
  driveFileName?: string;
  originalSizeBytes: number;
  originalSizeFormatted: string;
  stubSizeBytes?: number;
  stubSizeFormatted?: string;
  message: string;
  error?: string;
  metadataStub?: FirestoreBookMetadataStub;
}

/**
 * Evaluates whether a manuscript exceeds Firestore's 1MB document limit,
 * taking into account both raw and minified structural footprints.
 */
export function detectFirestoreOverflow(
  book: Book,
  thresholdBytes = FIRESTORE_MAX_DOCUMENT_BYTES
): OffloadDetectionResult {
  const rawSizeBytes = calculateByteSize(book);
  const compression = compressBookForFirestore(book);
  const minifiedSizeBytes = compression.compressedBytes;
  const percentOfLimit = parseFloat(((minifiedSizeBytes / FIRESTORE_MAX_DOCUMENT_BYTES) * 100).toFixed(1));
  const exceedsLimit = minifiedSizeBytes >= thresholdBytes;

  let reason: string | undefined = undefined;
  if (exceedsLimit) {
    reason = `Minified payload (${formatBytes(minifiedSizeBytes)}) exceeds Firestore's 1MB limit (${formatBytes(thresholdBytes)}).`;
  } else if (rawSizeBytes >= FIRESTORE_MAX_DOCUMENT_BYTES && minifiedSizeBytes > FIRESTORE_SAFE_THRESHOLD_BYTES) {
    reason = `Raw book (${formatBytes(rawSizeBytes)}) exceeds 1MB and minified footprint (${formatBytes(minifiedSizeBytes)}) is near safe threshold.`;
  }

  return {
    shouldOffload: exceedsLimit,
    exceedsLimit,
    rawSizeBytes,
    rawSizeFormatted: formatBytes(rawSizeBytes),
    minifiedSizeBytes,
    minifiedSizeFormatted: formatBytes(minifiedSizeBytes),
    maxLimitBytes: thresholdBytes,
    percentOfLimit,
    reason,
  };
}

/**
 * Builds a lean, queryable Metadata Stub to store in Firestore.
 * Preserves project history, word counts, chapter outlines, and lore summaries
 * while keeping document size under ~5 KB.
 */
export function createFirestoreMetadataStub(
  book: Book,
  driveFileInfo: { fileId: string; webViewLink?: string; name: string },
  originalSizeBytes: number,
  compressedSizeBytes: number,
  userId?: string
): FirestoreBookMetadataStub {
  // Extract lightweight chapter summaries without massive prose or inline base64 images
  const chapterOutlines: ChapterOutlineStub[] = (book.chapters || []).map((ch, idx) => ({
    id: ch.id || `chapter-${idx + 1}`,
    number: ch.number || idx + 1,
    act: ch.act || "Act I",
    title: ch.title || `Chapter ${idx + 1}`,
    summary: ch.summary || "",
    goal: ch.goal || "",
    conflict: ch.conflict || "",
    cliffhanger: ch.cliffhanger || "",
    pov: ch.pov || "Third Person Limited",
    setting: ch.setting || "",
    targetWords: ch.targetWords || 2500,
    wordCount: ch.wordCount || (ch.content ? ch.content.trim().split(/\s+/).filter(Boolean).length : 0),
    status: ch.status || "draft",
    hasIllustrations: Boolean(ch.illustrations && ch.illustrations.length > 0),
    illustrationCount: ch.illustrations?.length || 0,
    hasFootnotes: Boolean(ch.footnotes && ch.footnotes.length > 0),
    footnoteCount: ch.footnotes?.length || 0,
  }));

  // Extract lightweight lore summaries
  const loreSummaries: LoreSummaryStub[] = (book.loreEntries || []).map((lore) => ({
    id: lore.id,
    name: lore.name,
    category: lore.category,
    tagline: lore.tagline || "",
  }));

  const offloadMetadata: OffloadMetadata = {
    driveFileId: driveFileInfo.fileId,
    driveWebViewLink: driveFileInfo.webViewLink,
    driveFileName: driveFileInfo.name,
    offloadedAt: new Date().toISOString(),
    originalSizeBytes,
    originalSizeFormatted: formatBytes(originalSizeBytes),
    compressedSizeBytes,
    compressedSizeFormatted: formatBytes(compressedSizeBytes),
    chapterCount: book.chapters?.length || 0,
    loreCount: book.loreEntries?.length || 0,
    reason: "Document payload exceeded 1MB Firestore limit. Full lossless manuscript archived in Google Drive.",
  };

  const totalWords = chapterOutlines.reduce((sum, ch) => sum + ch.wordCount, 0);

  return {
    id: book.id,
    userId: userId || "",
    title: book.title,
    subtitle: book.subtitle || "",
    author: book.author,
    genre: book.genre,
    targetWordCount: book.targetWordCount || 50000,
    currentWordCount: totalWords || book.currentWordCount || 0,
    premise: book.premise || "",
    tone: book.tone || "Atmospheric and Evocative",
    targetAudience: book.targetAudience || "Adult & Literary Fiction",
    coverImageUrl: book.coverImageUrl || undefined,
    coverTitleFont: book.coverTitleFont,
    coverAccentColor: book.coverAccentColor,
    isOffloadedToDrive: true,
    offloadMetadata,
    chapterOutlines,
    loreSummaries,
    createdAt: book.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    _stubVersion: "2.0.0",
  };
}

/**
 * Explicitly triggers an offload to Google Drive:
 * 1. Uploads the full, uncompressed book archive JSON to user's Google Drive.
 * 2. Writes the lightweight metadata stub to Firestore.
 */
export async function executeGoogleDriveOffload(
  book: Book,
  userId: string
): Promise<OffloadExecutionResult> {
  const originalBytes = calculateByteSize(book);
  const compression = compressBookForFirestore(book);

  console.info(
    `[DriveOffload] Offloading book "${book.title}" (${formatBytes(originalBytes)}) to Google Drive...`
  );

  try {
    // 1. Save full, high-fidelity project archive directly to Google Drive
    const driveUpload = await saveBookArchiveToGoogleDrive(book);

    // 2. Generate and validate the lightweight Firestore metadata stub
    const stub = createFirestoreMetadataStub(
      book,
      driveUpload,
      originalBytes,
      compression.compressedBytes,
      userId
    );

    const stubBytes = calculateByteSize(stub);

    // 3. Save metadata stub to Firestore
    const path = `books/${book.id}`;
    try {
      await setDoc(
        doc(db, "books", book.id),
        {
          ...stub,
          userId,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    } catch (fbErr) {
      handleFirestoreError(fbErr, OperationType.WRITE, path);
    }

    console.info(
      `[DriveOffload] Successfully offloaded "${book.title}" to Google Drive (File ID: ${driveUpload.fileId}). Stored ${formatBytes(stubBytes)} metadata stub in Firestore.`
    );

    return {
      success: true,
      actionTaken: "offloaded_to_drive",
      driveFileId: driveUpload.fileId,
      driveWebViewLink: driveUpload.webViewLink,
      driveFileName: driveUpload.name,
      originalSizeBytes: originalBytes,
      originalSizeFormatted: formatBytes(originalBytes),
      stubSizeBytes: stubBytes,
      stubSizeFormatted: formatBytes(stubBytes),
      metadataStub: stub,
      message: `Payload offloaded to Google Drive (${driveUpload.name}) and metadata stub saved in Firestore.`,
    };
  } catch (err: any) {
    console.error("[DriveOffload Error] Failed to offload to Google Drive:", err);
    return {
      success: false,
      actionTaken: "failed",
      originalSizeBytes: originalBytes,
      originalSizeFormatted: formatBytes(originalBytes),
      message: `Failed to offload book to Google Drive: ${err.message}`,
      error: err.message,
    };
  }
}

/**
 * Intelligent Cloud Sync Router:
 * 1. Checks if book fits within 1MB Firestore limit after compression.
 * 2. If it fits, saves minified book to Firestore (and mirrors to Drive in background if auto-sync enabled).
 * 3. If it exceeds 1MB, automatically triggers an offload to Google Drive, leaving a metadata stub in Firestore.
 */
export async function syncBookWithAutoDriveOffload(
  book: Book,
  userId: string,
  options?: { forceDriveOffload?: boolean }
): Promise<OffloadExecutionResult> {
  const detection = detectFirestoreOverflow(book);

  if (detection.shouldOffload || options?.forceDriveOffload) {
    console.warn(
      `[DriveOffload] Automatic offload triggered for "${book.title}": ${
        detection.reason || "Forced offload requested."
      }`
    );
    return await executeGoogleDriveOffload(book, userId);
  }

  // Book safely fits within 1MB limit: proceed with optimized Firestore save
  try {
    const compression = compressBookForFirestore(book);
    const sizeValidation = validateFirestoreDocumentSize(compression.compressedBook);

    if (!sizeValidation.valid) {
      // Safety fallback: if validation still fails, offload to Drive immediately
      return await executeGoogleDriveOffload(book, userId);
    }

    const path = `books/${book.id}`;
    try {
      await setDoc(
        doc(db, "books", book.id),
        {
          ...compression.compressedBook,
          isOffloadedToDrive: false,
          offloadMetadata: null,
          userId,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    } catch (fbErr) {
      handleFirestoreError(fbErr, OperationType.WRITE, path);
    }

    // Mirror to Google Drive in background if user enabled auto-sync
    if (isGoogleDriveAutoSyncEnabled()) {
      saveBookArchiveToGoogleDrive(book).catch((driveErr) => {
        console.warn("[CloudSync] Background Google Drive mirror skipped:", driveErr);
      });
    }

    return {
      success: true,
      actionTaken: "saved_to_firestore",
      originalSizeBytes: detection.rawSizeBytes,
      originalSizeFormatted: detection.rawSizeFormatted,
      stubSizeBytes: compression.compressedBytes,
      stubSizeFormatted: formatBytes(compression.compressedBytes),
      message: `Book minified (${formatBytes(compression.compressedBytes)}) and saved directly to Firestore.`,
    };
  } catch (err: any) {
    console.error("[CloudSync Error] Failed saving book to Firestore:", err);
    return {
      success: false,
      actionTaken: "failed",
      originalSizeBytes: detection.rawSizeBytes,
      originalSizeFormatted: detection.rawSizeFormatted,
      message: `Firestore sync failed: ${err.message}`,
      error: err.message,
    };
  }
}

/**
 * Loads a book from Firestore, automatically detecting if it is a Metadata Stub.
 * If offloaded to Google Drive, it fetches and reconstructs the full Book from Drive.
 */
export async function loadBookWithDriveResolution(
  bookId: string
): Promise<{ book: Book; source: "firestore" | "googledrive" | "stub_fallback"; isOffloaded: boolean }> {
  const path = `books/${bookId}`;
  let snap;
  try {
    snap = await getDoc(doc(db, "books", bookId));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
    throw err;
  }

  if (!snap.exists()) {
    throw new Error(`Book with ID "${bookId}" not found in Firestore.`);
  }

  const data = snap.data();

  // Check if document is an offloaded metadata stub
  if (data.isOffloadedToDrive && data.offloadMetadata?.driveFileId) {
    try {
      console.info(
        `[DriveOffload] Fetching full offloaded manuscript from Google Drive (File ID: ${data.offloadMetadata.driveFileId})...`
      );
      const driveBook = await loadBookFromGoogleDrive(data.offloadMetadata.driveFileId);
      return {
        book: {
          ...driveBook,
          isOffloadedToDrive: true,
          offloadMetadata: data.offloadMetadata,
        },
        source: "googledrive",
        isOffloaded: true,
      };
    } catch (driveErr) {
      console.warn(
        `[DriveOffload] Could not fetch offloaded file from Drive (${driveErr}). Hydrating from Firestore metadata stub:`,
        driveErr
      );
      // Fall back to building a usable Book from the metadata stub
      const fallbackBook: Book = {
        id: data.id || bookId,
        title: data.title || "Offloaded Tome",
        subtitle: data.subtitle || "",
        author: data.author || "Anonymous",
        genre: data.genre || "Epic Fantasy",
        targetWordCount: data.targetWordCount || 50000,
        currentWordCount: data.currentWordCount || 0,
        premise: data.premise || "",
        tone: data.tone || "Atmospheric and Evocative",
        targetAudience: data.targetAudience || "Adult & Literary Fiction",
        coverImageUrl: data.coverImageUrl || "",
        coverTitleFont: data.coverTitleFont,
        coverAccentColor: data.coverAccentColor,
        chapters: Array.isArray(data.chapterOutlines)
          ? data.chapterOutlines.map((co: ChapterOutlineStub, idx: number) => ({
              id: co.id || `chapter-${idx + 1}`,
              number: co.number || idx + 1,
              act: co.act || "Act I",
              title: co.title || `Chapter ${idx + 1}`,
              summary: co.summary || "",
              goal: co.goal || "",
              conflict: co.conflict || "",
              cliffhanger: co.cliffhanger || "",
              pov: co.pov || "Third Person Limited",
              setting: co.setting || "",
              targetWords: co.targetWords || 2500,
              wordCount: co.wordCount || 0,
              content: `*Note: This manuscript is securely archived in Google Drive (${data.offloadMetadata.driveFileName}). Connect Google Drive to load the full prose text.*`,
              status: co.status || "draft",
              illustrations: [],
              footnotes: [],
            }))
          : [],
        loreEntries: Array.isArray(data.loreSummaries)
          ? data.loreSummaries.map((ls: LoreSummaryStub) => ({
              id: ls.id,
              name: ls.name,
              category: ls.category,
              tagline: ls.tagline,
              description: "Archived in Google Drive project archive.",
            }))
          : [],
        publishingKit: {
          salesBlurb: { hook: "", body: "", callToAction: "" },
          amazonKeywords: [],
          bisacCategories: [],
          compTitles: [],
          targetAudience: data.targetAudience || "",
        },
        formattingSettings: {
          trimSize: "6x9",
          fontPreset: "garamond",
          fontSize: "11pt",
          lineSpacing: "1.5",
          dropCaps: true,
          sceneBreakSymbol: "* * *",
          showPageNumbers: true,
          runningHeaders: true,
          includeFrontMatter: true,
          includeBackMatter: true,
          dedicationText: "",
          copyrightText: `© ${new Date().getFullYear()} ${data.author || "Author"}. All rights reserved.`,
          authorBio: "",
          newsletterLink: "",
          acknowledgments: "",
        },
        isOffloadedToDrive: true,
        offloadMetadata: data.offloadMetadata,
        createdAt: data.createdAt || new Date().toISOString(),
        updatedAt: data.updatedAt || new Date().toISOString(),
      };

      return {
        book: fallbackBook,
        source: "stub_fallback",
        isOffloaded: true,
      };
    }
  }

  // Standard inline Firestore book document
  const fullBook = decompressBookFromFirestore(data);
  return {
    book: fullBook,
    source: "firestore",
    isOffloaded: false,
  };
}
