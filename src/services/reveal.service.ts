import { assignmentRepository } from "@/repositories/assignment.repository";
import { participantRepository } from "@/repositories/participant.repository";
import { hashAccessToken, hashRevealCode } from "@/lib/security/tokens";
import type { RevealResultDto, WishlistPriority } from "@/types";
import { ServiceError } from "./errors";

function mapRevealedToDto(
  revealed: NonNullable<
    Awaited<ReturnType<typeof assignmentRepository.findRevealedAssignmentByGiverId>>
  >
): RevealResultDto {
  return {
    eventId: revealed.event.id,
    eventName: revealed.event.name,
    eventSlug: revealed.event.slug,
    eventDate: revealed.event.eventDate.toISOString(),
    giftBudget: revealed.event.giftBudget,
    currency: revealed.event.currency,
    allowWishlist: revealed.event.allowWishlist,
    revealedAt: (revealed.revealedAt ?? new Date()).toISOString(),
    recipient: {
      id: revealed.receiver.id,
      name: revealed.receiver.name,
      avatar: revealed.receiver.avatar,
      giftPreferences: revealed.receiver.giftPreferences,
      wishlistItems: revealed.receiver.wishlistItems.map((item) => ({
        id: item.id,
        participantId: item.participantId,
        title: item.title,
        description: item.description,
        productUrl: item.productUrl,
        priority: item.priority as WishlistPriority,
        createdAt: item.createdAt.toISOString(),
      })),
    },
  };
}

export const revealService = {
  async resolveParticipant(
    accessToken: string | null,
    userId: string | null = null,
    eventId?: string
  ) {
    if (accessToken) {
      const byToken = await participantRepository.findByAccessTokenHash(
        hashAccessToken(accessToken)
      );
      if (byToken) return byToken;
    }
    if (userId) {
      return participantRepository.findFullByUserId(userId, eventId);
    }
    return null;
  },

  async revealWithCode(
    accessToken: string | null,
    rawCode: string,
    userId: string | null = null,
    eventId?: string
  ): Promise<RevealResultDto> {
    if (!accessToken && !userId) {
      throw new ServiceError(
        "Please verify your Participant Access Pass first so only you can unlock your code.",
        401,
        "PASS_REQUIRED"
      );
    }

    const participant = await this.resolveParticipant(
      accessToken,
      userId,
      eventId
    );
    if (!participant) {
      throw new ServiceError(
        "Participant pass not recognized. Please check your pass token.",
        401,
        "INVALID_PASS"
      );
    }

    if (participant.event.status === "OPEN") {
      throw new ServiceError(
        "The Secret Santa draw hasn't happened yet for this event.",
        409,
        "NOT_DRAWN_YET"
      );
    }

    const revealCodeHash = hashRevealCode(rawCode);
    const result = await assignmentRepository.consumeRevealCodeAtomically(
      participant.id,
      revealCodeHash
    );

    if (result.status === "INVALID_CODE") {
      throw new ServiceError(
        "That reveal code doesn't match your participant pass. Double-check the 6 characters.",
        403,
        "INVALID_CODE"
      );
    }

    if (result.status === "ALREADY_REVEALED") {
      throw new ServiceError(
        "This secret code has already been revealed and permanently consumed.",
        409,
        "CODE_CONSUMED"
      );
    }

    return mapRevealedToDto(result.data);
  },

  async getAlreadyRevealedMatch(
    accessToken: string | null,
    userId: string | null = null,
    eventId?: string
  ): Promise<RevealResultDto | null> {
    const participant = await this.resolveParticipant(
      accessToken,
      userId,
      eventId
    );
    if (!participant) return null;

    const revealed = await assignmentRepository.findRevealedAssignmentByGiverId(
      participant.id
    );
    if (!revealed) return null;

    return mapRevealedToDto(revealed);
  },

  async revealDirect(
    accessToken: string | null,
    userId: string | null = null,
    eventId?: string
  ): Promise<RevealResultDto> {
    if (!accessToken && !userId) {
      throw new ServiceError(
        "Please sign in with Google first to reveal your match.",
        401,
        "PASS_REQUIRED"
      );
    }

    const participant = await this.resolveParticipant(
      accessToken,
      userId,
      eventId
    );
    if (!participant) {
      throw new ServiceError(
        "Join this event first to reveal your Secret Santa match.",
        401,
        "INVALID_PASS"
      );
    }

    if (participant.event.status === "OPEN") {
      throw new ServiceError(
        "Names have not been drawn yet.",
        409,
        "NOT_DRAWN_YET"
      );
    }

    const revealed = await assignmentRepository.revealByGiverAtomically(
      participant.id
    );
    if (!revealed) {
      throw new ServiceError(
        "No Secret Santa match found for you in this event.",
        404,
        "MATCH_NOT_FOUND"
      );
    }

    return mapRevealedToDto(revealed);
  },
};
