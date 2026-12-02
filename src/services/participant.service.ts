import { eventRepository } from "@/repositories/event.repository";
import { participantRepository } from "@/repositories/participant.repository";
import {
  generateSecureToken,
  hashAccessToken,
  hashJoinCode,
} from "@/lib/security/tokens";
import type { JoinEventInput } from "@/lib/validations/schemas";
import type { PublicParticipantDto } from "@/types";
import { ServiceError } from "./errors";

export const participantService = {
  async verifyJoinCode(slug: string, code: string): Promise<boolean> {
    const event = await eventRepository.findEventAuthBySlug(slug);
    if (!event) {
      throw new ServiceError("Event not found", 404, "EVENT_NOT_FOUND");
    }
    if (!event.joinCodeHash) return true;
    const cleaned = code.trim().replace(/\D/g, "");
    if (cleaned.length !== 4) return false;
    return hashJoinCode(cleaned) === event.joinCodeHash;
  },

  async joinEvent(
    slug: string,
    input: JoinEventInput,
    options?: {
      skipJoinCodeCheck?: boolean;
      user?: { id: string; email: string } | null;
    }
  ) {
    const event = await eventRepository.findEventAuthBySlug(slug);
    if (!event) {
      throw new ServiceError("Event not found", 404, "EVENT_NOT_FOUND");
    }

    if (event.status !== "OPEN") {
      throw new ServiceError(
        "Secret Santa names have already been drawn for this event",
        409,
        "EVENT_LOCKED"
      );
    }

    if (options?.user?.id) {
      const existingByUser = await participantRepository.findInEventByUserId(
        event.id,
        options.user.id
      );
      if (existingByUser) {
        throw new ServiceError(
          "You have already joined this Secret Santa event",
          409,
          "ALREADY_JOINED"
        );
      }
    }

    if (event.joinCodeHash && !options?.skipJoinCodeCheck) {
      const cleaned = (input.joinCode ?? "").trim().replace(/\D/g, "");
      if (cleaned.length !== 4 || hashJoinCode(cleaned) !== event.joinCodeHash) {
        throw new ServiceError(
          "Incorrect 4-digit event code",
          403,
          "INVALID_JOIN_CODE"
        );
      }
    }

    if (
      event.participationDeadline &&
      new Date() > event.participationDeadline
    ) {
      throw new ServiceError(
        "The participation deadline for this event has passed",
        409,
        "DEADLINE_PASSED"
      );
    }

    const currentCount = await participantRepository.countByEventId(event.id);
    if (currentCount >= event.maxParticipants) {
      throw new ServiceError(
        "This event has reached its maximum number of participants",
        409,
        "EVENT_FULL"
      );
    }

    const accessToken = generateSecureToken(24);
    const accessTokenHash = hashAccessToken(accessToken);

    const created = await participantRepository.createParticipant({
      eventId: event.id,
      userId: options?.user?.id ?? null,
      name: input.name,
      email: input.email ? input.email : options?.user?.email ?? null,
      giftPreferences: input.giftPreferences ? input.giftPreferences : null,
      avatar: input.avatar,
      accessTokenHash,
    });

    const participant: PublicParticipantDto = {
      id: created.id,
      eventId: created.eventId,
      name: created.name,
      avatar: created.avatar,
      giftPreferences: created.giftPreferences,
      joinedAt: created.joinedAt.toISOString(),
      wishlistCount: 0,
    };

    return {
      eventId: event.id,
      eventSlug: event.slug,
      eventName: event.name,
      participant,
      accessToken,
    };
  },

  async getSessionByAccessToken(accessToken: string | null) {
    if (!accessToken) return null;
    const hash = hashAccessToken(accessToken);
    return participantRepository.findByAccessTokenHash(hash);
  },

  async findParticipantInEventByUserId(eventId: string, userId: string) {
    return participantRepository.findInEventByUserId(eventId, userId);
  },
};
