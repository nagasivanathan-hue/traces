import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { canAccessAdminDashboard } from "@/lib/rbac";
import { commitLegacyImport, runLegacyDryRun } from "@/lib/registrations/legacy-import";

const importRequestSchema = z.object({
  mode: z.enum(["dry_run", "commit"]),
  csvText: z.string().min(5).max(2_000_000),
  mapping: z.object({
    fullName: z.string().min(1),
    dob: z.string().min(1),
    mobile: z.string().min(1),
    collegeName: z.string().min(1),
    department: z.string().optional(),
    yearOfStudy: z.string().optional(),
    email: z.string().optional(),
    paymentStatus: z.string().min(1),
    events: z.string().optional(),
    utrReference: z.string().optional(),
  }),
});

export async function POST(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canAccessAdminDashboard });
  if ("response" in gate) return gate.response;
  const user = gate.user;

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = importRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid CSV import payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (parsed.data.mode === "dry_run") {
    const preview = await runLegacyDryRun(parsed.data.csvText, parsed.data.mapping, {
      role: "super_admin",
      userId: user.id,
    });
    return NextResponse.json({ mode: "dry_run", preview });
  }

  const result = await commitLegacyImport(parsed.data.csvText, parsed.data.mapping, {
    role: "super_admin",
    userId: user.id,
    email: user.email,
  });

  return NextResponse.json({ mode: "commit", result }, { status: 201 });
}
