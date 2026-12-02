import { NextRequest, NextResponse } from "next/server";
import { eventService } from "@/services/event.service";
import { exclusionSchema } from "@/lib/validations/schemas";
import {
  handleApiError,
  resolveCurrentUserId,
  resolveOrganiserToken,
} from "@/lib/utils/api-response";

export async function GET(
  req: NextRequest,
  ctx: RouteContext<"/api/events/[slug]/exclusions">
) {
  try {
    const { slug } = await ctx.params;
    const event = await eventService.getPublicEventBySlug(slug);
    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }
    const userId = await resolveCurrentUserId();
    const orgToken = await resolveOrganiserToken(req, event.id);
    const exclusions = await eventService.listExclusions(
      slug,
      orgToken,
      userId
    );
    return NextResponse.json({ exclusions });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  req: NextRequest,
  ctx: RouteContext<"/api/events/[slug]/exclusions">
) {
  try {
    const { slug } = await ctx.params;
    const event = await eventService.getPublicEventBySlug(slug);
    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }
    const userId = await resolveCurrentUserId();
    const orgToken = await resolveOrganiserToken(req, event.id);
    const body = await req.json();
    const parsed = exclusionSchema.parse(body);

    const exclusion = await eventService.addExclusion(
      slug,
      orgToken,
      parsed.participantId,
      parsed.excludedParticipantId,
      userId
    );
    return NextResponse.json({ exclusion }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  req: NextRequest,
  ctx: RouteContext<"/api/events/[slug]/exclusions">
) {
  try {
    const { slug } = await ctx.params;
    const exclusionId = req.nextUrl.searchParams.get("id");
    if (!exclusionId) {
      return NextResponse.json(
        { error: "Exclusion id is required" },
        { status: 400 }
      );
    }
    const event = await eventService.getPublicEventBySlug(slug);
    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }
    const userId = await resolveCurrentUserId();
    const orgToken = await resolveOrganiserToken(req, event.id);
    await eventService.removeExclusion(slug, orgToken, exclusionId, userId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
