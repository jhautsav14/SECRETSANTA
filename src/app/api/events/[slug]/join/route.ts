import { NextRequest, NextResponse } from "next/server";
import { joinEventSchema } from "@/lib/validations/schemas";
import { participantService } from "@/services/participant.service";
import { eventService } from "@/services/event.service";
import { setParticipantTokenCookie } from "@/lib/security/tokens";
import {
  handleApiError,
  resolveOrganiserToken,
} from "@/lib/utils/api-response";
import { userService } from "@/services/user.service";

export async function POST(
  req: NextRequest,
  ctx: RouteContext<"/api/events/[slug]/join">
) {
  try {
    const { slug } = await ctx.params;
    const body = await req.json();
    const parsed = joinEventSchema.parse(body);

    const currentUser = await userService.getCurrentUser();
    const existingEvent = await eventService.getPublicEventBySlug(slug);
    let skipJoinCodeCheck = false;
    if (existingEvent) {
      const orgToken = await resolveOrganiserToken(req, existingEvent.id);
      skipJoinCodeCheck = await eventService.isOrganiser(
        slug,
        orgToken,
        currentUser?.id ?? null
      );
    }

    const result = await participantService.joinEvent(slug, parsed, {
      skipJoinCodeCheck,
      user: currentUser
        ? { id: currentUser.id, email: currentUser.email }
        : null,
    });
    await setParticipantTokenCookie(result.eventId, result.accessToken);

    return NextResponse.json(
      {
        participant: result.participant,
        accessToken: result.accessToken,
        eventSlug: result.eventSlug,
        eventName: result.eventName,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
