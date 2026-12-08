export type ClassValue = string | number | boolean | null | undefined | ClassValue[];

export function cn(...inputs: ClassValue[]): string {
  const out: string[] = [];
  const walk = (item: ClassValue): void => {
    if (!item && item !== 0) return;
    if (Array.isArray(item)) {
      for (const child of item) walk(child);
    } else if (typeof item === "string" || typeof item === "number") {
      const trimmed = String(item).trim();
      if (trimmed) out.push(trimmed);
    }
  };
  for (const input of inputs) walk(input);
  return out.join(" ");
}
