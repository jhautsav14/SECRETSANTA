import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { participantService } from "@/services/participant.service";
import { setParticipantTokenCookie } from "@/lib/security/tokens";
import { handleApiError } from "@/lib/utils/api-response";

const sessionSchema = z.object({
  accessToken: z.string().trim().min(8, "Enter a valid participant access pass"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { accessToken } = sessionSchema.parse(body);
    const participant =
      await participantService.getSessionByAccessToken(accessToken);

    if (!participant) {
      return NextResponse.json(
        { error: "Participant access pass not found" },
        { status: 401 }
      );
    }

    await setParticipantTokenCookie(participant.eventId, accessToken);

    return NextResponse.json({
      participant: {
        id: participant.id,
        name: participant.name,
        avatar: participant.avatar,
        eventSlug: participant.event.slug,
        eventName: participant.event.name,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
