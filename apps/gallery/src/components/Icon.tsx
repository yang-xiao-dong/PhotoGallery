type IconName = "Aperture" | "Square" | "Grid2x2" | "Columns3" | "ArrowLeft" | "ArrowUpRight" | "ChevronLeft" | "ChevronRight" | "X" | "Expand" | "Images" | "BookOpen" | "RefreshCw" | "ImageOff";

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <use href={`/lucide.svg#${name}`} />
    </svg>
  );
}
