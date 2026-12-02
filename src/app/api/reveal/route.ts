import { NextRequest, NextResponse } from "next/server";
import { revealCodeSchema } from "@/lib/validations/schemas";
import { revealService } from "@/services/reveal.service";
import { eventService } from "@/services/event.service";
import { setParticipantTokenCookie } from "@/lib/security/tokens";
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
    const session = await revealService.resolveParticipant(
      token,
      userId,
      eventId
    );
    if (!session) {
      return NextResponse.json({
        authenticated: false,
        participant: null,
        revealedMatch: null,
      });
    }

    const revealedMatch = await revealService.getAlreadyRevealedMatch(
      token,
      userId,
      eventId
    );

    return NextResponse.json({
      authenticated: true,
      participant: {
        id: session.id,
        name: session.name,
        avatar: session.avatar,
        eventSlug: session.event.slug,
        eventName: session.event.name,
        eventStatus: session.event.status,
      },
      revealedMatch,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = revealCodeSchema.parse(body);

    let eventId: string | undefined;
    if (parsed.eventSlug) {
      const event = await eventService.getPublicEventBySlug(parsed.eventSlug);
      eventId = event?.id;
    }

    const userId = await resolveCurrentUserId();
    const token =
      parsed.accessToken || (await resolveParticipantToken(req, eventId));

    const result = parsed.code
      ? await revealService.revealWithCode(token, parsed.code, userId, eventId)
      : await revealService.revealDirect(token, userId, eventId);

    if (parsed.accessToken) {
      await setParticipantTokenCookie(result.eventId, parsed.accessToken);
    }

    return NextResponse.json({ reveal: result }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
