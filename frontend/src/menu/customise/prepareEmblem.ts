import type { EmblemUpload } from '@shared/settings';

export const MAX_FILE_MEGABYTES = 10;
export const ACCEPTED_TYPES = 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml';

const MAX_FILE_BYTES = MAX_FILE_MEGABYTES * 1024 * 1024;
const MAX_SOURCE_PIXELS = 100_000_000;
const EMBLEM_SIDE = 768;
const MAX_NAME_LENGTH = 255;
const SVG_TYPE = 'image/svg+xml';

const TYPES_BY_EXTENSION: Readonly<Record<string, string>> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: SVG_TYPE,
};

export type ImageProblem = 'type' | 'size' | 'dimensions' | 'read';

export class ImageError extends Error {
  constructor(readonly problem: ImageProblem) {
    super(`Image rejected: ${problem}`);
  }
}

function imageType(file: File): string | null {
  if (ACCEPTED_TYPES.split(',').includes(file.type)) return file.type;
  if (file.type) return null;
  const extension = file.name.split('.').at(-1)?.toLowerCase() ?? '';
  return TYPES_BY_EXTENSION[extension] ?? null;
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('The file could not be read'));
    reader.readAsDataURL(blob);
  });
}

function load(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The file is not an image'));
    image.src = url;
  });
}

function draw(
  source: CanvasImageSource,
  { naturalWidth, naturalHeight }: HTMLImageElement,
  scale: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is unavailable');
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function normalise(blob: Blob): Promise<HTMLCanvasElement> {
  const image = await load(await toDataUrl(blob));
  const { naturalWidth, naturalHeight } = image;
  if (naturalWidth * naturalHeight > MAX_SOURCE_PIXELS) throw new ImageError('dimensions');
  const fit = EMBLEM_SIDE / Math.max(naturalWidth, naturalHeight);
  if (blob.type === SVG_TYPE) return draw(image, image, fit);
  const bitmap = await createImageBitmap(blob);
  try {
    return draw(bitmap, image, Math.min(1, fit));
  } finally {
    bitmap.close();
  }
}

async function encode(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('The image could not be encoded');
  return new Uint8Array(await blob.arrayBuffer());
}

export async function prepareEmblem(file: File): Promise<EmblemUpload> {
  const type = imageType(file);
  if (!type) throw new ImageError('type');
  if (file.size > MAX_FILE_BYTES) throw new ImageError('size');
  try {
    const canvas = await normalise(new Blob([file], { type }));
    return {
      name: file.name.slice(0, MAX_NAME_LENGTH),
      ratio: canvas.width / canvas.height,
      png: await encode(canvas),
    };
  } catch (error) {
    throw error instanceof ImageError ? error : new ImageError('read');
  }
}
