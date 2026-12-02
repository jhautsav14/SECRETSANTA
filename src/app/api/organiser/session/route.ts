import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eventService } from "@/services/event.service";
import { setOrganiserTokenCookie } from "@/lib/security/tokens";
import { handleApiError } from "@/lib/utils/api-response";

const organiserSessionSchema = z.object({
  slug: z.string().trim().min(1),
  organiserToken: z.string().trim().min(8),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { slug, organiserToken } = organiserSessionSchema.parse(body);

    const authEvent = await eventService.verifyOrganiser(slug, organiserToken);
    await setOrganiserTokenCookie(authEvent.id, organiserToken);

    return NextResponse.json({ ok: true, slug: authEvent.slug });
  } catch (error) {
    return handleApiError(error);
  }
}
