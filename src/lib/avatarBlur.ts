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
  // ponytail: Generate from bundled images only; use a trusted image fetcher if remote mystery avatars are needed.
  const cleanUrl = avatarUrl?.trim() ?? "";
  if (!/^\/?avatars\/[\w.-]+\.(?:avif|gif|jpe?g|png|webp)$/i.test(cleanUrl)) return "";

  const hash = getMysteryAvatarHash(email);
  const destFilename = `${hash}.jpg`;
  const destPath = path.join(BLURRED_DIR, destFilename);
  const publicUrl = `/avatars_blurred/${destFilename}`;

  // If already generated, return cached URL
  if (fs.existsSync(destPath)) {
    return publicUrl;
  }

  const inputSource = path.join(process.cwd(), "public", cleanUrl);
  if (!fs.existsSync(/*turbopackIgnore: true*/ inputSource)) {
    return "";
  }

  try {
    fs.mkdirSync(BLURRED_DIR, { recursive: true });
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
