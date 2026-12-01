import { sanitizeSvgContent } from '../db/crypto';

export type ImageUploadKind = 'banner' | 'logo' | 'crest' | 'photo';

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/svg+xml',
]);

const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024; // 8MB

function getMaxDimension(kind: ImageUploadKind): number {
  return kind === 'banner' ? 1200 : 512;
}

function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read SVG file.'));
    reader.readAsText(file);
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Invalid or corrupted image file.'));
    img.src = src;
  });
}

export async function processUploadedImage(
  file: File,
  kind: ImageUploadKind
): Promise<string> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error('INVALID_MIME');
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('FILE_TOO_LARGE');
  }

  let rawDataUrl: string;
  if (file.type === 'image/svg+xml') {
    const rawSvg = await readFileAsText(file);
    const sanitized = sanitizeSvgContent(rawSvg);
    if (!sanitized.toLowerCase().includes('<svg')) {
      throw new Error('INVALID_SVG');
    }
    const encoded = btoa(unescape(encodeURIComponent(sanitized)));
    rawDataUrl = `data:image/svg+xml;base64,${encoded}`;
  } else {
    rawDataUrl = await readFileAsDataUrl(file);
  }

  const img = await loadImage(rawDataUrl);
  const maxDim = getMaxDimension(kind);

  let targetWidth = img.naturalWidth || img.width;
  let targetHeight = img.naturalHeight || img.height;

  if (targetWidth > maxDim || targetHeight > maxDim) {
    if (targetWidth >= targetHeight) {
      targetHeight = Math.max(1, Math.round((targetHeight * maxDim) / targetWidth));
      targetWidth = maxDim;
    } else {
      targetWidth = Math.max(1, Math.round((targetWidth * maxDim) / targetHeight));
      targetHeight = maxDim;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return rawDataUrl;
  }

  ctx.clearRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const webp = canvas.toDataURL('image/webp', 0.85);
  if (webp.startsWith('data:image/webp')) {
    return webp;
  }
  return canvas.toDataURL('image/png');
}
