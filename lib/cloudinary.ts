import "server-only";

import { v2 as cloudinary } from "cloudinary";
import { getCloudinaryEnv } from "@/lib/env";

/**
 * Trả về instance Cloudinary v2 đã cấu hình sẵn từ biến môi trường server-only.
 */
export function getCloudinaryClient() {
  const { cloudName, apiKey, apiSecret } = getCloudinaryEnv();

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return cloudinary;
}

export async function uploadImageToCloudinary(
  file: File,
  folder: string,
  publicId?: string
): Promise<{ secure_url: string; public_id: string }> {
  const client = getCloudinaryClient();
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  return new Promise((resolve, reject) => {
    const uploadStream = client.uploader.upload_stream(
      {
        folder,
        ...(publicId ? { public_id: publicId, overwrite: true } : {}),
        resource_type: "image",
      },
      (error, result) => {
        if (error || !result) {
          return reject(
            error ?? new Error("Upload ảnh lên Cloudinary thất bại.")
          );
        }
        resolve({
          secure_url: result.secure_url,
          public_id: result.public_id,
        });
      }
    );

    uploadStream.end(buffer);
  });
}