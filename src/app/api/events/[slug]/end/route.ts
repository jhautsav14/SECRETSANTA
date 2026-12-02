import { NextRequest, NextResponse } from "next/server";
import { eventService } from "@/services/event.service";
import {
  handleApiError,
  resolveCurrentUserId,
  resolveOrganiserToken,
} from "@/lib/utils/api-response";

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await ctx.params;
    const event = await eventService.getPublicEventBySlug(slug);
    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }
    const userId = await resolveCurrentUserId();
    const orgToken = await resolveOrganiserToken(req, event.id);
    await eventService.endEvent(slug, orgToken, userId);
    const pairings = await eventService.getCompletedPairings(
      slug,
      orgToken,
      userId
    );
    return NextResponse.json({ status: "COMPLETED", pairings });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await ctx.params;
    const event = await eventService.getPublicEventBySlug(slug);
    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }
    const userId = await resolveCurrentUserId();
    const orgToken = await resolveOrganiserToken(req, event.id);
    const pairings = await eventService.getCompletedPairings(
      slug,
      orgToken,
      userId
    );
    return NextResponse.json({ pairings });
  } catch (error) {
    return handleApiError(error);
  }
}
