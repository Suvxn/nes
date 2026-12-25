import ImageKit from "imagekit";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  type AllowedImageMimeType,
} from "@/lib/config";
import { ConfigError } from "@/lib/supabase";

let cachedImageKit: ImageKit | null = null;

export function getImageKitClient(): ImageKit {
  if (cachedImageKit) return cachedImageKit;

  const publicKey = process.env.IMAGEKIT_PUBLIC_KEY?.trim();
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY?.trim();
  const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT?.trim();

  if (!publicKey || !privateKey || !urlEndpoint) {
    throw new ConfigError(
      "Missing ImageKit credentials (IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, IMAGEKIT_URL_ENDPOINT) in environment variables."
    );
  }

  cachedImageKit = new ImageKit({ publicKey, privateKey, urlEndpoint });
  return cachedImageKit;
}

export function getImageKitEndpoint(): string | null {
  return process.env.IMAGEKIT_URL_ENDPOINT?.trim().replace(/\/+$/, "") || null;
}

export function detectImageMimeFromMagicBytes(
  buffer: Buffer
): AllowedImageMimeType | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // WEBP: "RIFF"...."WEBP"
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

function extensionForMime(mime: AllowedImageMimeType): string {
  switch (mime) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
  }
}

export interface ImageKitUploadResult {
  imagekitUrl: string;
  imagekitFileId: string | null;
  previewUrl: string;
  fileName: string;
  mimeType: AllowedImageMimeType;
  sizeBytes: number;
}

export async function uploadToImageKit(params: {
  buffer: Buffer;
  declaredMime: string;
  folder: "id-cards" | "payment-proofs";
  userId: string;
}): Promise<ImageKitUploadResult> {
  const { buffer, declaredMime, folder, userId } = params;

  if (buffer.length === 0) {
    throw new Error("Uploaded file is empty.");
  }

  if (buffer.length > MAX_IMAGE_SIZE_BYTES) {
    const actualMb = (buffer.length / (1024 * 1024)).toFixed(2);
    const limitMb = (MAX_IMAGE_SIZE_BYTES / (1024 * 1024)).toFixed(0);
    throw new Error(
      `Image is ${actualMb} MB, which exceeds the ${limitMb} MB limit.`
    );
  }

  const detectedMime = detectImageMimeFromMagicBytes(buffer);
  if (
    !detectedMime ||
    !ALLOWED_IMAGE_MIME_TYPES.includes(detectedMime) ||
    !ALLOWED_IMAGE_MIME_TYPES.includes(declaredMime as AllowedImageMimeType)
  ) {
    throw new Error("Only valid JPG, PNG, or WEBP images are allowed.");
  }

  const ext = extensionForMime(detectedMime);
  const fileName = `${userId}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${ext}`;

  const imagekit = getImageKitClient();
  const ikResponse = await imagekit.upload({
    file: buffer,
    fileName,
    folder: `/nes-2027/${folder}`,
    useUniqueFileName: true,
    tags: ["nes-2027", folder, userId],
  });

  if (!ikResponse?.url) {
    throw new Error("ImageKit upload did not return a valid image URL.");
  }

  return {
    imagekitUrl: ikResponse.url,
    imagekitFileId: ikResponse.fileId ?? null,
    previewUrl: ikResponse.url,
    fileName,
    mimeType: detectedMime,
    sizeBytes: buffer.length,
  };
}
