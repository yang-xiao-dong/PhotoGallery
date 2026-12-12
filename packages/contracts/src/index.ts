export interface GalleryPhoto {
  id: string;
  capturedAt: string | null;
  width: number;
  height: number;
  createdAt: string;
  tags: string[];
  variants: Record<"thumb" | "medium" | "large", string>;
}

export interface GalleryResponse {
  photos: GalleryPhoto[];
}

export interface TagResponse {
  tags: string[];
}

export interface UploadBatchResponse {
  batchId: string;
  photoIds: string[];
  tags: string[];
  status: "draft";
}

export interface PublishResponse {
  photoIds: string[];
  status: "published";
}

export interface ManagedPhoto extends GalleryPhoto {
  status: "draft" | "published";
}

export interface ManagedPhotoResponse {
  photos: ManagedPhoto[];
}

export interface UpdatePhotoTagsResponse {
  photoIds: string[];
  tags: string[];
  mode: "append" | "replace";
}

export interface ArticlePhotoBlock {
  id: string;
  photoId: string;
  position: number;
  title: string;
  caption: string;
  photo: GalleryPhoto;
}

export interface Article {
  id: string;
  title: string;
  introduction: string;
  themeTag: string | null;
  status: "draft" | "published";
  blocks: ArticlePhotoBlock[];
  createdAt: string;
  updatedAt: string;
}

export type PublicArticle = Omit<Article, "status">;

export interface ArticleSummary extends Pick<PublicArticle, "id" | "title" | "introduction" | "themeTag" | "updatedAt"> {
  photoCount: number;
  cover: GalleryPhoto | null;
}
