import path from "node:path";
import sharp from "sharp";
import { RequestError } from "../domain/request-error.js";

const variantWidths = {
  thumb: 480,
  medium: 1280,
  large: 2560,
} as const;

export type VariantKind = keyof typeof variantWidths;

export interface ImageVariant {
  kind: VariantKind;
  path: string;
  width: number;
  height: number;
}

const formatExtensions: Record<string, string> = {
  avif: ".avif",
  jpeg: ".jpg",
  png: ".png",
  tiff: ".tiff",
  webp: ".webp",
};

export async function detectImageExtension(sourcePath: string): Promise<string> {
  const metadata = await sharp(sourcePath).metadata().catch(() => {
    throw new RequestError("Unsupported or unreadable image.");
  });
  const format = metadata.format === "heif" && metadata.compression === "av1" ? "avif" : metadata.format;
  const extension = format ? formatExtensions[format] : undefined;

  if (!extension || !metadata.width || !metadata.height) {
    throw new RequestError("Unsupported or unreadable image.");
  }

  return extension;
}

export async function createImageVariants(
  sourcePath: string,
  outputDirectory: string,
  rotation = 0,
): Promise<{ width: number; height: number; variants: ImageVariant[] }> {
  const variants: ImageVariant[] = [];

  for (const [kind, width] of Object.entries(variantWidths) as [VariantKind, number][]) {
    const outputPath = path.join(outputDirectory, `${kind}.webp`);
    const image = sharp(sourcePath).rotate();
    if (rotation !== 0) image.rotate(rotation);
    const info = await image
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: kind === "thumb" ? 78 : 84 })
      .toFile(outputPath);

    variants.push({ kind, path: outputPath, width: info.width, height: info.height });
  }

  const mediumVariant = variants.find((variant) => variant.kind === "medium");
  if (!mediumVariant) {
    throw new Error("Medium display variant was not created.");
  }

  return {
    width: mediumVariant.width,
    height: mediumVariant.height,
    variants,
  };
}
