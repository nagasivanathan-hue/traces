import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { LOOKUP_COOKIE_NAME, verifyLookupSessionToken } from "@/lib/lookup";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
  Pragma: "no-cache",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  if (category !== "music" && category !== "dance") {
    return NextResponse.json(
      { error: "Invalid acknowledgement category." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(LOOKUP_COOKIE_NAME)?.value;
  const session = verifyLookupSessionToken(token);
  if (!session) {
    return NextResponse.json(
      { authenticated: false, available: false },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { authenticated: true, available: false, publicId: session.publicId },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  }

  const record = await withRlsContext(
    { role: "participant", participantId: session.pid },
    async (tx) => {
      const [row] = await tx
        .select({
          publicId: schema.acknowledgements.publicId,
          category: schema.acknowledgements.category,
          originalFilename: schema.acknowledgements.originalFilename,
          uploadedAt: schema.acknowledgements.uploadedAt,
        })
        .from(schema.acknowledgements)
        .where(
          and(
            eq(schema.acknowledgements.participantId, session.pid),
            eq(schema.acknowledgements.category, category)
          )
        )
        .limit(1);
      return row ?? null;
    }
  );

  return NextResponse.json(
    {
      authenticated: true,
      available: Boolean(record),
      publicId: record?.publicId ?? session.publicId,
      category,
      uploadedAt: record?.uploadedAt?.toISOString() ?? null,
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
