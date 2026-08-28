export function normalizeTag(value: string): string {
  return value.trim().replace(/\s+/g, " ").normalize("NFC");
}

export function normalizeTags(values: string[]): string[] {
  return [...new Set(values.map(normalizeTag).filter(Boolean))];
}
