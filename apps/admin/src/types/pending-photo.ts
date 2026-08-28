export interface PendingPhoto {
  id: string;
  file: File;
  previewUrl: string;
  rotation: 0 | 90 | 180 | 270;
}

export function createPendingPhotos(files: File[]): PendingPhoto[] {
  return files.map((file) => ({
    id: `${file.name}-${file.lastModified}-${crypto.randomUUID()}`,
    file,
    previewUrl: URL.createObjectURL(file),
    rotation: 0,
  }));
}
