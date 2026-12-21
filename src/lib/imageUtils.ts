export interface LoadedImageAsset {
  dataUrl: string;
  base64: string;
  mimeType: string;
  filename: string;
  sizeBytes?: number;
}

export function extractBase64FromDataUrl(dataUrl: string): {
  base64: string;
  mimeType: string;
} {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    return { base64: '', mimeType: 'image/jpeg' };
  }
  return {
    mimeType: match[1] || 'image/jpeg',
    base64: match[2] || '',
  };
}

export function readFileAsImageAsset(file: File): Promise<LoadedImageAsset> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (JPG, PNG, or WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const { base64, mimeType } = extractBase64FromDataUrl(dataUrl);
      if (!base64) {
        reject(new Error('Failed to read image data.'));
        return;
      }
      resolve({
        dataUrl,
        base64,
        mimeType,
        filename: file.name,
        sizeBytes: file.size,
      });
    };
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

export async function fetchUrlAsImageAsset(
  url: string,
  filename: string
): Promise<LoadedImageAsset> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load sample image (${response.status}).`);
  }
  const blob = await response.blob();
  const mimeType = blob.type && blob.type.startsWith('image/') ? blob.type : 'image/jpeg';

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const { base64 } = extractBase64FromDataUrl(dataUrl);
      if (!base64) {
        reject(new Error('Failed to encode sample image.'));
        return;
      }
      resolve({
        dataUrl,
        base64,
        mimeType,
        filename,
        sizeBytes: blob.size,
      });
    };
    reader.onerror = () => reject(new Error('Failed to decode sample image.'));
    reader.readAsDataURL(blob);
  });
}

export function triggerImageDownload(dataUrlOrUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrlOrUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
