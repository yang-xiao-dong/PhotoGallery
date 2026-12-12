export interface PendingPhoto {
  id: string
  file: File
  rotation: 0 | 90 | 180 | 270
}

let nextLocalId = 0

export function createLocalId() {
  return `local-${++nextLocalId}`
}

export function createPendingPhotos(files: File[]): PendingPhoto[] {
  return files.map((file) => ({ id: createLocalId(), file, rotation: 0 }))
}

export function parseTags(value: string): string[] {
  const tags = value.split(/[,，]/).map((tag) => tag.trim().replace(/\s+/g, ' ').normalize('NFC'))
  return [...new Set(tags.filter(Boolean))]
}
