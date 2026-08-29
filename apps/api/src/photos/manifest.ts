import fs from "node:fs/promises";

export interface PhotoManifest {
  version: 1;
  id: string;
  original: string;
  variants: Record<"thumb" | "medium" | "large", string>;
  tags: string[];
  rotation: number;
  status: "draft" | "published";
  capturedAt: string | null;
}

export async function writeManifest(path: string, manifest: PhotoManifest): Promise<void> {
  await fs.writeFile(path, `${JSON.stringify(manifest, null, 2)}\n`, {
    encoding: "utf8",
    flag: "wx",
  });
}

export async function updateManifest(path: string, manifest: PhotoManifest): Promise<void> {
  await fs.writeFile(path, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
}
