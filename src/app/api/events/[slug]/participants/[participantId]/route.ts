import { NextRequest, NextResponse } from "next/server";
import { eventService } from "@/services/event.service";
import {
  handleApiError,
  resolveCurrentUserId,
  resolveOrganiserToken,
} from "@/lib/utils/api-response";

export async function DELETE(
  req: NextRequest,
  ctx: RouteContext<"/api/events/[slug]/participants/[participantId]">
) {
  try {
    const { slug, participantId } = await ctx.params;
    const event = await eventService.getPublicEventBySlug(slug);
    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }
    const userId = await resolveCurrentUserId();
    const orgToken = await resolveOrganiserToken(req, event.id);
    await eventService.removeParticipant(slug, orgToken, participantId, userId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
