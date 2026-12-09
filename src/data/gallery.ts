export type GalleryCategory =
  | "previous-editions"
  | "stage"
  | "fine-arts"
  | "dance"
  | "music"
  | "behind-the-scenes"
  | "aftermovies";

export interface GalleryItem {
  id: string;
  src: string;
  alt: string;
  caption?: string;
  year?: string;
  category?: GalleryCategory;
  mediaType?: "image" | "video";
  width: number;
  height: number;
}

/**
 * TODO(owner): Supply approved high-resolution festival memories/photos for the gallery.
 */
export const galleryData: GalleryItem[] = [];
