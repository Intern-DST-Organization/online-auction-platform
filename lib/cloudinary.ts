import 'server-only';

import { v2 as cloudinary } from 'cloudinary';
import { getCloudinaryEnv } from '@/lib/env';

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
