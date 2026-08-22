import { signInWithGoogle, getStoredGoogleAccessToken } from "./firebase";
import { Book } from "../types";

export interface GoogleDriveFile {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string;
  createdTime?: string;
  size?: string;
  modifiedTime?: string;
}

const DRIVE_AUTO_SYNC_KEY = "tomecrafter_gdrive_autosync_enabled";
const DRIVE_LAST_SYNC_KEY = "tomecrafter_gdrive_last_sync_map";

export function isGoogleDriveAutoSyncEnabled(): boolean {
  try {
    return localStorage.getItem(DRIVE_AUTO_SYNC_KEY) === "true";
  } catch {
    return false;
  }
}

export function setGoogleDriveAutoSyncEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(DRIVE_AUTO_SYNC_KEY, enabled ? "true" : "false");
  } catch (e) {
    console.warn("Failed to set Google Drive auto sync preference:", e);
  }
}

export function getLastDriveSyncTime(bookId: string): string | null {
  try {
    const map = JSON.parse(localStorage.getItem(DRIVE_LAST_SYNC_KEY) || "{}");
    return map[bookId] || null;
  } catch {
    return null;
  }
}

export function recordDriveSyncTime(bookId: string): void {
  try {
    const map = JSON.parse(localStorage.getItem(DRIVE_LAST_SYNC_KEY) || "{}");
    map[bookId] = new Date().toISOString();
    localStorage.setItem(DRIVE_LAST_SYNC_KEY, JSON.stringify(map));
  } catch (e) {
    console.warn("Failed to record drive sync time:", e);
  }
}

/**
 * Saves a manuscript, JSON package, or text file directly to Google Drive
 */
export async function saveFileToGoogleDrive({
  name,
  content,
  mimeType = "text/plain",
  description = "Created in TomeCrafter AI Book Studio",
}: {
  name: string;
  content: string;
  mimeType?: string;
  description?: string;
}): Promise<{ fileId: string; webViewLink?: string; success: boolean }> {
  let token = getStoredGoogleAccessToken();

  if (!token) {
    // Attempt sign-in with Google to acquire Drive access token
    const { accessToken } = await signInWithGoogle();
    token = accessToken || null;
    if (!token) {
      throw new Error("Could not acquire Google Drive access token. Please sign in with Google.");
    }
  }

  // Create multipart boundary request for metadata + content
  const metadata = {
    name,
    mimeType,
    description,
  };

  const boundary = "-------314159265358979323846";
  const delimiter = "\r\n--" + boundary + "\r\n";
  const closeDelim = "\r\n--" + boundary + "--";

  const multipartRequestBody =
    delimiter +
    "Content-Type: application/json; charset=UTF-8\r\n\r\n" +
    JSON.stringify(metadata) +
    delimiter +
    `Content-Type: ${mimeType}\r\n\r\n` +
    content +
    closeDelim;

  const response = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body: multipartRequestBody,
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    if (response.status === 401) {
      localStorage.removeItem("tomecrafter_google_access_token");
      throw new Error("Google Drive authorization expired. Please click connect again to re-authenticate.");
    }
    throw new Error(errorData?.error?.message || `Google Drive upload failed with status ${response.status}`);
  }

  const result = await response.json();
  return {
    fileId: result.id,
    webViewLink: result.webViewLink || `https://drive.google.com/file/d/${result.id}/view`,
    success: true,
  };
}

/**
 * Generates formatted Markdown manuscript from a Book object
 */
export function generateBookMarkdown(book: Book): string {
  let md = `# ${book.title}\n`;
  if (book.subtitle) md += `*${book.subtitle}*\n\n`;
  md += `**By ${book.author}**\n\n`;
  md += `*Genre: ${book.genre} | Target Word Count: ${book.targetWordCount.toLocaleString()} words*\n\n`;
  if (book.premise) md += `> **Premise**: ${book.premise}\n\n`;
  md += `---\n\n`;

  book.chapters.forEach((ch) => {
    md += `## Chapter ${ch.number}: ${ch.title}\n\n`;
    if (ch.setting || ch.pov) {
      md += `*Setting: ${ch.setting || "Unspecified"} | POV: ${ch.pov || "Third Person"} | Status: ${ch.status}*\n\n`;
    }
    md += `${ch.content || ""}\n\n* * *\n\n`;
  });

  return md;
}

/**
 * Saves full, uncompressed Book archive directly into user's Google Drive.
 * (No 1MB Firestore limit: saves full high-res cover wraps, illustrations, and lore).
 */
export async function saveBookArchiveToGoogleDrive(book: Book): Promise<{
  fileId: string;
  webViewLink?: string;
  name: string;
}> {
  const content = JSON.stringify(book, null, 2);
  const cleanTitle = book.title.replace(/[^a-zA-Z0-9_-]/g, "_");
  const filename = `${cleanTitle}_TomeCrafter_Archive.json`;

  const res = await saveFileToGoogleDrive({
    name: filename,
    content,
    mimeType: "application/json",
    description: `Complete TomeCrafter Studio project archive for "${book.title}" by ${book.author}. Includes full manuscript, chapters, character lore, cover art, and typesetting settings.`,
  });

  recordDriveSyncTime(book.id);

  return {
    fileId: res.fileId,
    webViewLink: res.webViewLink,
    name: filename,
  };
}

/**
 * Downloads and parses a saved Book JSON archive directly from Google Drive
 */
export async function loadBookFromGoogleDrive(fileId: string): Promise<Book> {
  let token = getStoredGoogleAccessToken();
  if (!token) {
    const { accessToken } = await signInWithGoogle();
    token = accessToken || null;
    if (!token) {
      throw new Error("Could not acquire Google Drive access token. Please sign in with Google.");
    }
  }

  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem("tomecrafter_google_access_token");
      throw new Error("Google Drive authorization expired. Please re-authenticate.");
    }
    throw new Error(`Failed to load file from Google Drive (HTTP ${response.status})`);
  }

  const data = await response.json();
  if (!data || !data.id || !data.title || !Array.isArray(data.chapters)) {
    throw new Error("The selected file is not a valid TomeCrafter book archive JSON.");
  }

  return data as Book;
}

/**
 * Lists recently synced TomeCrafter files from Google Drive
 */
export async function listGoogleDriveFiles(): Promise<GoogleDriveFile[]> {
  let token = getStoredGoogleAccessToken();
  if (!token) return [];

  try {
    const res = await fetch(
      "https://www.googleapis.com/drive/v3/files?pageSize=25&fields=files(id,name,mimeType,webViewLink,createdTime,modifiedTime,size)&q=trashed=false and (name contains 'TomeCrafter' or name contains 'Manuscript' or name contains 'Archive' or mimeType = 'application/json' or mimeType = 'text/markdown')",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    if (!res.ok) {
      if (res.status === 401) {
        localStorage.removeItem("tomecrafter_google_access_token");
      }
      return [];
    }
    const data = await res.json();
    return data.files || [];
  } catch (err) {
    console.warn("Failed to list Google Drive files:", err);
    return [];
  }
}
