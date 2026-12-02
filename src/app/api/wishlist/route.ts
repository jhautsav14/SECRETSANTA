import { NextRequest, NextResponse } from "next/server";
import { wishlistItemSchema } from "@/lib/validations/schemas";
import { wishlistService } from "@/services/wishlist.service";
import { eventService } from "@/services/event.service";
import {
  handleApiError,
  resolveCurrentUserId,
  resolveParticipantToken,
} from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const slug = req.nextUrl.searchParams.get("event");
    let eventId: string | undefined;
    if (slug) {
      const event = await eventService.getPublicEventBySlug(slug);
      eventId = event?.id;
    }

    const userId = await resolveCurrentUserId();
    const token = await resolveParticipantToken(req, eventId);
    const dashboard = await wishlistService.getWishlistDashboard(
      token,
      userId,
      eventId
    );
    return NextResponse.json(dashboard);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const slug = req.nextUrl.searchParams.get("event");
    let eventId: string | undefined;
    if (slug) {
      const event = await eventService.getPublicEventBySlug(slug);
      eventId = event?.id;
    }

    const userId = await resolveCurrentUserId();
    const token = await resolveParticipantToken(req, eventId);
    const body = await req.json();
    const parsed = wishlistItemSchema.parse(body);

    const item = await wishlistService.addItem(token, parsed, userId, eventId);
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
