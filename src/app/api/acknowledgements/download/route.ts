import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { hashIpAddress } from "@/lib/audit";
import { loadPrivateAcknowledgementPdf } from "@/lib/acknowledgements/storage";
import { LOOKUP_COOKIE_NAME, verifyLookupSessionToken } from "@/lib/lookup";
import { checkPersistentRateLimit } from "@/lib/rate-limit-db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  if (category !== "music" && category !== "dance") {
    return NextResponse.json({ error: "Invalid acknowledgement category." }, { status: 400 });
  }

  const forwarded = request.headers.get("x-forwarded-for");
  const clientIp = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  const ipHash = hashIpAddress(clientIp) ?? "unknown";
  const limit = await checkPersistentRateLimit({
    bucketKey: `ack-dl:${ipHash}`,
    limit: 30,
    windowSeconds: 300,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many download attempts. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(LOOKUP_COOKIE_NAME)?.value;
  const session = verifyLookupSessionToken(token);
  if (!session) {
    return NextResponse.json(
      { error: "Please verify your Registration ID and Date of Birth first." },
      { status: 401 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Your acknowledgement isn’t available yet. Contact the Help Desk." },
      { status: 404 }
    );
  }

  const row = await withRlsContext(
    { role: "participant", participantId: session.pid },
    async (tx) => {
      const [found] = await tx
        .select()
        .from(schema.acknowledgements)
        .where(
          and(
            eq(schema.acknowledgements.participantId, session.pid),
            eq(schema.acknowledgements.category, category)
          )
        )
        .limit(1);
      return found ?? null;
    }
  );

  if (!row) {
    return NextResponse.json(
      { error: "Your acknowledgement isn’t available yet. Contact the Help Desk." },
      { status: 404 }
    );
  }

  const pdfBytes = await loadPrivateAcknowledgementPdf(row.storageKey);
  if (!pdfBytes) {
    return NextResponse.json(
      { error: "Your acknowledgement isn’t available yet. Contact the Help Desk." },
      { status: 404 }
    );
  }

  const safeFilename = `${row.publicId}-${category}.pdf`.replace(/[^A-Za-z0-9_.-]/g, "");

  return new Response(new Uint8Array(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${safeFilename}"`,
      "Cache-Control": "no-store, no-cache, must-revalidate, private",
      Pragma: "no-cache",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
    },
  });
}
