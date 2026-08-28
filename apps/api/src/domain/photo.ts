export const photoStatuses = ["draft", "published"] as const;

export type PhotoStatus = (typeof photoStatuses)[number];

export interface PhotoRecord {
  id: string;
  originalPath: string;
  manifestPath: string;
  capturedAt: string | null;
  width: number;
  height: number;
  rotation: number;
  status: PhotoStatus;
  createdAt: string;
}

export interface PublicPhoto extends PhotoRecord {
  tags: string[];
  variants: Record<"thumb" | "medium" | "large", string>;
}
