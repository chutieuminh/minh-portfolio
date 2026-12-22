export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://tranngocminh.io.vn';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || '/api/v1';

/**
 * Development-only mock adapter flag.
 * Production builds NEVER fall back to mock data or synthetic metrics.
 */
export const USE_MOCK_API =
  process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_USE_MOCK_API === 'true';

export const UPLOAD_CONSTRAINTS = {
  maxFiles: 3,
  maxFileSizeBytes: 10 * 1024 * 1024, // 10 MB
  allowedMimeTypes: ['application/pdf', 'image/png', 'image/jpeg'],
  allowedExtensions: ['.pdf', '.png', '.jpg', '.jpeg'],
} as const;

export const PROJECT_MEDIA_CONSTRAINTS = {
  maxImageSizeBytes: 10 * 1024 * 1024, // 10 MB
  maxVideoSizeBytes: 50 * 1024 * 1024, // 50 MB
  allowedImageMimeTypes: ['image/png', 'image/jpeg', 'image/webp'],
  allowedVideoMimeTypes: ['video/mp4', 'video/webm'],
} as const;
