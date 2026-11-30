import fs from "fs";
import path from "path";
import crypto from "crypto";
import sharp from "sharp";

const BLURRED_DIR = path.join(process.cwd(), "public", "avatars_blurred");

/**
 * Creates a deterministic, non-reversible anonymous hash for a given user email.
 * This ensures file paths revealed to clients contain zero PII or user names.
 */
export function getMysteryAvatarHash(email: string): string {
  const clean = email.toLowerCase().trim();
  return crypto.createHash("sha256").update(clean).digest("hex").slice(0, 16);
}

/**
 * Ensures a blurred, anonymous version of the avatar exists on disk.
 * Returns the public URL path (e.g. `/avatars_blurred/<hash>.jpg`) or empty string if no source avatar.
 */
export async function ensureMysteryAvatar(email: string, avatarUrl?: string): Promise<string> {
  if (!avatarUrl || !avatarUrl.trim()) {
    return "";
  }

  if (!fs.existsSync(BLURRED_DIR)) {
    fs.mkdirSync(BLURRED_DIR, { recursive: true });
  }

  const hash = getMysteryAvatarHash(email);
  const destFilename = `${hash}.jpg`;
  const destPath = path.join(BLURRED_DIR, destFilename);
  const publicUrl = `/avatars_blurred/${destFilename}`;

  // If already generated, return cached URL
  if (fs.existsSync(destPath)) {
    return publicUrl;
  }

  // Resolve source image (local file or remote URL)
  let inputSource: Buffer | string = "";
  const cleanUrl = avatarUrl.trim();

  if (cleanUrl.startsWith("http://") || cleanUrl.startsWith("https://")) {
    try {
      const res = await fetch(cleanUrl, { signal: AbortSignal.timeout(4000) });
      if (!res.ok) return "";
      const arrayBuf = await res.arrayBuffer();
      inputSource = Buffer.from(arrayBuf);
    } catch {
      return "";
    }
  } else if (cleanUrl.startsWith("/")) {
    inputSource = path.join(process.cwd(), "public", cleanUrl.slice(1));
  } else {
    inputSource = path.join(process.cwd(), "public", cleanUrl);
  }

  if (typeof inputSource === "string" && !fs.existsSync(/*turbopackIgnore: true*/ inputSource)) {
    return "";
  }

  try {
    // Generate 200x200 pixel image with Gaussian blur (sigma 18)
    // Destroys high-frequency facial recognition while preserving soft outline and color palette
    await sharp(inputSource)
      .resize(200, 200, { fit: "cover" })
      .blur(18)
      .jpeg({ quality: 75 })
      .toFile(destPath);

    return publicUrl;
  } catch (err) {
    console.error("Failed to generate mystery blurred avatar:", err);
    return "";
  }
}
