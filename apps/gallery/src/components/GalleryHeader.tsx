interface GalleryHeaderProps { photoCount: number; selectedTag?: string }
export function GalleryHeader({ photoCount, selectedTag }: GalleryHeaderProps) {
  return <header className="gallery-header"><div><p>PERSONAL PHOTOGRAPH ARCHIVE</p><h1>光落下的地方</h1></div><div className="gallery-context"><strong>{selectedTag ?? "尚无主题"}</strong><span>{photoCount.toString().padStart(2, "0")} 张照片</span></div></header>;
}
