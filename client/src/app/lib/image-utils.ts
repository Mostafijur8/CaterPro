const MAX_IMAGE_DIMENSION = 1280;
const MAX_DATA_URL_LENGTH = 900_000;
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;

function loadImageSource(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error('Could not read this image. Please choose a JPG, PNG, WebP, or GIF file.'));
    image.src = src;
  });
}

function renderImage(
  image: HTMLImageElement,
  dimension: number,
  quality: number,
): string {
  const scale = Math.min(1, dimension / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Your browser could not process this image. Please try another file.');
  }

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const webp = canvas.toDataURL('image/webp', quality);
  if (webp.startsWith('data:image/webp')) {
    return webp;
  }

  // Fall back to JPEG with a white background when WebP encoding is unavailable.
  context.globalCompositeOperation = 'destination-over';
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Reads a locally selected image, resizes it to a sensible web size, and
 * returns a compressed data URL that can be stored as an image source.
 */
export async function fileToImageDataUrl(file: File): Promise<string> {
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPG, PNG, WebP, or GIF).');
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('This image is larger than 15 MB. Please choose a smaller file.');
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const image = await loadImageSource(objectUrl);
    let dimension = MAX_IMAGE_DIMENSION;
    let quality = 0.84;
    let dataUrl = '';

    for (let attempt = 0; attempt < 7; attempt += 1) {
      dataUrl = renderImage(image, dimension, quality);
      if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
        return dataUrl;
      }

      quality = Math.max(0.5, quality - 0.1);
      if (attempt >= 2) {
        dimension = Math.max(360, Math.round(dimension * 0.75));
      }
    }

    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function isImageDataUrl(value: string): boolean {
  return value.startsWith('data:image/');
}
