import path from "node:path";

export function toPortableRelativePath(root: string, target: string): string {
  const relativePath = path.relative(root, target);

  if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
    throw new Error("Managed photo path escaped the configured data directory.");
  }

  return relativePath.split(path.sep).join("/");
}
