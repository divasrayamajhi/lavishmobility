import { CmsMediaKind } from '../types/cms';

export const CMS_MEDIA_PREFIX = 'cms-media://';

export interface ProcessedMediaFile {
  dataUrl: string;
  mimeType: string;
  fileName: string;
}

export interface ImageCompressOptions {
  maxWidth: number;
  maxHeight: number;
  quality: number;
  preserveAlpha?: boolean;
}

export type ImageMediaKind = 'hero' | 'vehicle_3d' | 'vehicle_photo' | 'logo' | 'icon';

const IMAGE_PRESETS: Record<ImageMediaKind, ImageCompressOptions> = {
  hero: { maxWidth: 1600, maxHeight: 1000, quality: 0.8, preserveAlpha: false },
  vehicle_3d: { maxWidth: 1280, maxHeight: 900, quality: 0.84, preserveAlpha: true },
  vehicle_photo: { maxWidth: 1280, maxHeight: 900, quality: 0.82, preserveAlpha: false },
  logo: { maxWidth: 520, maxHeight: 200, quality: 0.92, preserveAlpha: true },
  icon: { maxWidth: 256, maxHeight: 256, quality: 0.94, preserveAlpha: true },
};

const MAX_DATA_URL_CHARS = 680_000;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to decode the uploaded image file.'));
    img.src = src;
  });
}

/**
 * Compresses raster images via an offscreen canvas so uploaded assets stay crisp
 * while fitting comfortably inside Firestore's 1 MiB document limit.
 */
export async function processImageUpload(
  file: File,
  kind: ImageMediaKind,
): Promise<ProcessedMediaFile> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'image';

  // Preserve lightweight vector SVGs directly (great for crisp header logos)
  if (file.type === 'image/svg+xml' || safeName.toLowerCase().endsWith('.svg')) {
    const rawSvg = await readFileAsDataUrl(file);
    if (rawSvg.length > 180_000) {
      throw new Error('SVG file is too large (max ~130 KB). Please optimize the SVG or upload PNG/WebP.');
    }
    return {
      dataUrl: rawSvg,
      mimeType: 'image/svg+xml',
      fileName: safeName,
    };
  }

  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, WebP, or SVG).');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);
  const preset = IMAGE_PRESETS[kind];

  let targetW = img.naturalWidth || img.width;
  let targetH = img.naturalHeight || img.height;

  const scale = Math.min(1, preset.maxWidth / Math.max(1, targetW), preset.maxHeight / Math.max(1, targetH));
  targetW = Math.max(1, Math.round(targetW * scale));
  targetH = Math.max(1, Math.round(targetH * scale));

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas is unavailable for image processing.');
  }

  const wantsAlpha = Boolean(preset.preserveAlpha) && (file.type === 'image/png' || file.type === 'image/webp');
  const mimeCandidates = wantsAlpha ? ['image/webp', 'image/png'] : ['image/webp', 'image/jpeg'];

  let attemptW = targetW;
  let attemptH = targetH;
  let quality = preset.quality;

  for (let pass = 0; pass < 5; pass++) {
    canvas.width = attemptW;
    canvas.height = attemptH;
    ctx.clearRect(0, 0, attemptW, attemptH);
    if (!wantsAlpha) {
      ctx.fillStyle = '#05141F';
      ctx.fillRect(0, 0, attemptW, attemptH);
    }
    ctx.drawImage(img, 0, 0, attemptW, attemptH);

    for (const mime of mimeCandidates) {
      const encoded = canvas.toDataURL(mime, quality);
      if (encoded.startsWith(`data:${mime}`) && encoded.length <= MAX_DATA_URL_CHARS) {
        return {
          dataUrl: encoded,
          mimeType: mime,
          fileName: safeName,
        };
      }
    }

    // Step down dimensions and quality if still above size ceiling
    attemptW = Math.max(320, Math.round(attemptW * 0.8));
    attemptH = Math.max(180, Math.round(attemptH * 0.8));
    quality = Math.max(0.55, quality - 0.1);
  }

  throw new Error('Image is too large even after compression. Please choose a smaller image.');
}

/**
 * Validates a custom web font file (.woff2, .woff, .ttf, .otf) with no file size limit.
 */
export function validateFontFile(file: File): { fileName: string; mimeType: string } {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100) || 'custom-font.woff2';
  const lower = safeName.toLowerCase();

  let mimeType = 'font/woff2';
  if (lower.endsWith('.woff2')) {
    mimeType = 'font/woff2';
  } else if (lower.endsWith('.woff')) {
    mimeType = 'font/woff';
  } else if (lower.endsWith('.ttf')) {
    mimeType = 'font/ttf';
  } else if (lower.endsWith('.otf')) {
    mimeType = 'font/otf';
  } else {
    throw new Error('Unsupported font format. Please upload a .woff2, .woff, .ttf, or .otf font file.');
  }

  return { fileName: safeName, mimeType };
}

export function validatePdfFile(file: File): { fileName: string; mimeType: string } {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100) || 'brochure.pdf';
  if (!safeName.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
    throw new Error('Please choose a valid PDF document (.pdf).');
  }
  return { fileName: safeName.toLowerCase().endsWith('.pdf') ? safeName : `${safeName}.pdf`, mimeType: 'application/pdf' };
}

export function validateVideoFile(file: File): { fileName: string; mimeType: string } {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100) || 'video.mp4';
  const lower = safeName.toLowerCase();
  if (lower.endsWith('.mp4') || lower.endsWith('.m4v')) return { fileName: safeName, mimeType: 'video/mp4' };
  if (lower.endsWith('.webm')) return { fileName: safeName, mimeType: 'video/webm' };
  if (lower.endsWith('.mov')) return { fileName: safeName, mimeType: 'video/quicktime' };
  if (lower.endsWith('.ogg') || lower.endsWith('.ogv')) return { fileName: safeName, mimeType: 'video/ogg' };
  if (file.type.startsWith('video/')) {
    return { fileName: `${safeName}.mp4`, mimeType: 'video/mp4' };
  }
  throw new Error('Unsupported video format. Please upload an MP4, WebM, MOV, or OGG video.');
}

/**
 * Validates and encodes a custom web font file (.woff2, .woff, .ttf, .otf) without any file size limit.
 */
export async function processFontUpload(file: File): Promise<ProcessedMediaFile> {
  const { fileName, mimeType } = validateFontFile(file);
  const rawDataUrl = await readFileAsDataUrl(file);
  const commaIdx = rawDataUrl.indexOf(',');
  const base64Part = commaIdx >= 0 ? rawDataUrl.slice(commaIdx + 1) : '';
  const normalizedDataUrl = `data:${mimeType};base64,${base64Part}`;

  return {
    dataUrl: normalizedDataUrl,
    mimeType,
    fileName,
  };
}

export function getFontCssFormat(fileName: string, mimeType?: string): string {
  const lower = (fileName || '').toLowerCase();
  if (lower.endsWith('.woff2') || mimeType === 'font/woff2') return 'woff2';
  if (lower.endsWith('.woff') || mimeType === 'font/woff') return 'woff';
  if (lower.endsWith('.otf') || mimeType === 'font/otf') return 'opentype';
  return 'truetype';
}

export function isCmsMediaRef(value?: string | null): boolean {
  return typeof value === 'string' && value.startsWith(CMS_MEDIA_PREFIX);
}

export function extractCmsMediaId(ref: string): string {
  return ref.slice(CMS_MEDIA_PREFIX.length).trim();
}
