import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { eventRepository } from "@/repositories/event.repository";
import { radarPingSchema, radarService } from "@/services/radar.service";
import {
  handleApiError,
  resolveCurrentUserId,
  resolveParticipantToken,
} from "@/lib/utils/api-response";

export async function POST(
  req: NextRequest,
  ctx: RouteContext<"/api/events/[slug]/radar">
) {
  await connection();
  try {
    const { slug } = await ctx.params;
    const [body, event, userId] = await Promise.all([
      req.json(),
      eventRepository.findEventAuthBySlug(slug),
      resolveCurrentUserId(),
    ]);

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    const parsed = radarPingSchema.parse(body);
    const participantToken = await resolveParticipantToken(req, event.id);

    const radar = await radarService.pingRadar(
      slug,
      parsed,
      participantToken,
      userId
    );

    return NextResponse.json({ radar });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  req: NextRequest,
  ctx: RouteContext<"/api/events/[slug]/radar">
) {
  await connection();
  try {
    const { slug } = await ctx.params;
    const [event, userId] = await Promise.all([
      eventRepository.findEventAuthBySlug(slug),
      resolveCurrentUserId(),
    ]);

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    const participantToken = await resolveParticipantToken(req, event.id);
    await radarService.stopRadar(slug, participantToken, userId);

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
