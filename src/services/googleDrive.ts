import { signInWithGoogle, getStoredGoogleAccessToken } from "./firebase";

export interface GoogleDriveFile {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string;
  createdTime?: string;
  size?: string;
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
 * Lists recently synced TomeCrafter files from Google Drive
 */
export async function listGoogleDriveFiles(): Promise<GoogleDriveFile[]> {
  let token = getStoredGoogleAccessToken();
  if (!token) return [];

  try {
    const res = await fetch(
      "https://www.googleapis.com/drive/v3/files?pageSize=10&fields=files(id,name,mimeType,webViewLink,createdTime,size)&q=trashed=false",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return data.files || [];
  } catch (err) {
    console.warn("Failed to list Google Drive files:", err);
    return [];
  }
}
