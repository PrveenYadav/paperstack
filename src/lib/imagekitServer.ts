import { getRuntimeEnv } from "./env";

export function extractImageKitFileId(mediaUrl?: string | null): string | null {
  if (!mediaUrl) return null;
  const match = mediaUrl.match(/#ikId=([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

export async function deleteFromImageKit(mediaUrl?: string | null) {
  const fileId = extractImageKitFileId(mediaUrl);
  if (!fileId) return;

  const privateKey = getRuntimeEnv("IMAGEKIT_PRIVATE_KEY");
  if (!privateKey) return;

  try {
    const basicAuth = Buffer.from(`${privateKey}:`).toString("base64");
    await fetch(`https://api.imagekit.io/v1/files/${encodeURIComponent(fileId)}`, {
      method: "DELETE",
      headers: {
        Authorization: `Basic ${basicAuth}`,
      },
    });
  } catch (err) {
    console.error("[ImageKit Delete]", err);
  }
}
