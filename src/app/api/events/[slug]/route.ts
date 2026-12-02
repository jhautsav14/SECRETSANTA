import { NextRequest, NextResponse, connection } from "next/server";
import { eventService } from "@/services/event.service";
import { updateEventSchema } from "@/lib/validations/schemas";
import {
  handleApiError,
  resolveCurrentUserId,
  resolveOrganiserToken,
  resolveParticipantToken,
} from "@/lib/utils/api-response";
import { participantService } from "@/services/participant.service";
import { revealService } from "@/services/reveal.service";

export async function GET(
  req: NextRequest,
  ctx: RouteContext<"/api/events/[slug]">
) {
  await connection();
  try {
    const { slug } = await ctx.params;
    const [event, userId] = await Promise.all([
      eventService.getPublicEventBySlug(slug),
      resolveCurrentUserId(),
    ]);
    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    const [orgToken, partToken] = await Promise.all([
      resolveOrganiserToken(req, event.id),
      resolveParticipantToken(req, event.id),
    ]);

    const [orgContext, session, completedPairings, revealedMatch] =
      await Promise.all([
        eventService.getOrganiserContext(slug, orgToken, userId),
        participantService.getSessionByAccessToken(partToken),
        event.status === "COMPLETED"
          ? eventService.getPublicCompletedPairings(slug)
          : Promise.resolve(null),
        event.status !== "OPEN"
          ? revealService.getAlreadyRevealedMatch(partToken, userId, event.id)
          : Promise.resolve(null),
      ]);

    let currentParticipant =
      session && session.eventId === event.id
        ? {
            id: session.id,
            name: session.name,
            avatar: session.avatar,
          }
        : null;

    if (!currentParticipant && userId) {
      const byUser = await participantService.findParticipantInEventByUserId(
        event.id,
        userId
      );
      if (byUser) {
        currentParticipant = {
          id: byUser.id,
          name: byUser.name,
          avatar: byUser.avatar,
        };
      }
    }

    return NextResponse.json({
      event,
      isOrganiser: orgContext.isOrganiser,
      shareJoinCode: orgContext.shareJoinCode,
      currentParticipant,
      completedPairings,
      revealedMatch,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  ctx: RouteContext<"/api/events/[slug]">
) {
  try {
    const { slug } = await ctx.params;
    const existing = await eventService.getPublicEventBySlug(slug);
    if (!existing) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }
    const userId = await resolveCurrentUserId();
    const orgToken = await resolveOrganiserToken(req, existing.id);
    const body = await req.json();
    const parsed = updateEventSchema.parse(body);

    const { event: updated, joinCode } = await eventService.updateEvent(
      slug,
      orgToken,
      parsed,
      userId
    );
    return NextResponse.json({ event: updated, joinCode });
  } catch (error) {
    return handleApiError(error);
  }
}
