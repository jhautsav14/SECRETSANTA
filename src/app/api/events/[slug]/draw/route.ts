import { NextRequest, NextResponse } from "next/server";
import { eventService } from "@/services/event.service";
import { drawService } from "@/services/draw.service";
import {
  handleApiError,
  resolveCurrentUserId,
  resolveOrganiserToken,
} from "@/lib/utils/api-response";

export async function POST(
  req: NextRequest,
  ctx: RouteContext<"/api/events/[slug]/draw">
) {
  try {
    const { slug } = await ctx.params;
    const event = await eventService.getPublicEventBySlug(slug);
    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }
    const userId = await resolveCurrentUserId();
    const orgToken = await resolveOrganiserToken(req, event.id);
    const result = await drawService.runDraw(slug, orgToken, userId);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  req: NextRequest,
  ctx: RouteContext<"/api/events/[slug]/draw">
) {
  try {
    const { slug } = await ctx.params;
    const event = await eventService.getPublicEventBySlug(slug);
    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }
    const userId = await resolveCurrentUserId();
    const orgToken = await resolveOrganiserToken(req, event.id);
    await drawService.resetDraw(slug, orgToken, userId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
