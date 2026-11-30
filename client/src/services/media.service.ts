import { ENV } from "@/config/env";

export type UploadedMediaType = "image" | "video" | "audio" | "file";

export async function uploadMediaToCloudinary(
  file: File | Blob,
  fileName?: string
): Promise<{ url: string; mediaType: UploadedMediaType } | null> {
  if (!ENV.CLOUDINARY_CLOUD_NAME || !ENV.CLOUDINARY_UPLOAD_PRESET) {
    console.warn("Missing Cloudinary credentials in environment variables.");
    return null;
  }

  const formData = new FormData();
  formData.append(
    "file",
    file,
    fileName || (file instanceof File ? file.name : `voice-${Date.now()}.webm`)
  );
  formData.append("upload_preset", ENV.CLOUDINARY_UPLOAD_PRESET);

  const uploadUrl = [
    "https:/",
    "://cloudinary.com",
    "v1_1",
    ENV.CLOUDINARY_CLOUD_NAME,
    "auto",
    "upload",
  ].join("/");

  const res = await fetch(uploadUrl, { method: "POST", body: formData });
  const data = await res.json();

  if (!res.ok || !data.secure_url) {
    console.warn("Cloudinary upload rejected:", data);
    return null;
  }

  const mime = file.type || "";
  let mediaType: UploadedMediaType = "file";
  if (mime.startsWith("image/")) mediaType = "image";
  else if (mime.startsWith("audio/")) mediaType = "audio";
  else if (mime.startsWith("video/")) mediaType = "video";

  return { url: data.secure_url as string, mediaType };
}
