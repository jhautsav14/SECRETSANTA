import { NextRequest, NextResponse } from "next/server";
import { createEventSchema } from "@/lib/validations/schemas";
import { eventService } from "@/services/event.service";
import { setOrganiserTokenCookie } from "@/lib/security/tokens";
import { handleApiError, resolveCurrentUserId } from "@/lib/utils/api-response";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createEventSchema.parse(body);
    const userId = await resolveCurrentUserId();
    const { event, organiserToken, joinCode } =
      await eventService.createEvent(parsed, userId);

    await setOrganiserTokenCookie(event.id, organiserToken);

    return NextResponse.json(
      { event, organiserToken, joinCode },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
