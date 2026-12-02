import { NextRequest, NextResponse } from "next/server";
import { wishlistService } from "@/services/wishlist.service";
import { eventService } from "@/services/event.service";
import {
  handleApiError,
  resolveCurrentUserId,
  resolveParticipantToken,
} from "@/lib/utils/api-response";

export async function DELETE(
  req: NextRequest,
  ctx: RouteContext<"/api/wishlist/[itemId]">
) {
  try {
    const { itemId } = await ctx.params;
    const slug = req.nextUrl.searchParams.get("event");
    let eventId: string | undefined;
    if (slug) {
      const event = await eventService.getPublicEventBySlug(slug);
      eventId = event?.id;
    }

    const userId = await resolveCurrentUserId();
    const token = await resolveParticipantToken(req, eventId);
    await wishlistService.removeItem(token, itemId, userId, eventId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
