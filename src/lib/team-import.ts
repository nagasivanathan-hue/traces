import { parseCsvText } from "@/lib/registrations/legacy-import";

export interface StaffCsvMapping {
  name: string;
  designation: string;
  department?: string;
  photoUrl?: string;
  contactConsent?: string;
}

export interface WhitelistedStaffDraft {
  name: string;
  designation: string;
  department: string | null;
  photoUrl: string | null;
  section: "staff";
  isPublic: false;
}

/**
 * Parses Google Form 5 Staff Coordinator responses using a strict field whitelist:
 * name, designation, department, photoUrl ONLY (never imports emails, mobiles, or PII).
 */
export function parseStaffCsvWithWhitelist(
  csvText: string,
  mapping: StaffCsvMapping
): WhitelistedStaffDraft[] {
  const table = parseCsvText(csvText);
  if (table.length < 2) return [];

  const headers = table[0]!;
  const colIdx = new Map<string, number>();
  headers.forEach((h, i) => colIdx.set(h, i));

  const get = (row: string[], col: string | undefined) => {
    if (!col) return "";
    const i = colIdx.get(col);
    return i === undefined ? "" : (row[i] ?? "").trim();
  };

  const drafts: WhitelistedStaffDraft[] = [];
  for (let i = 1; i < table.length; i += 1) {
    const row = table[i]!;
    const name = get(row, mapping.name);
    const designation = get(row, mapping.designation) || "Staff Coordinator";
    const department = get(row, mapping.department) || null;
    const rawPhoto = get(row, mapping.photoUrl);
    const photoUrl = /^https?:\/\//i.test(rawPhoto) || rawPhoto.startsWith("/") ? rawPhoto : null;

    if (!name) continue;
    drafts.push({
      name: name.slice(0, 120),
      designation: designation.slice(0, 120),
      department: department ? department.slice(0, 120) : null,
      photoUrl,
      section: "staff",
      isPublic: false,
    });
  }

  return drafts;
}
