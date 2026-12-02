import { participantRepository } from "@/repositories/participant.repository";
import { assignmentRepository } from "@/repositories/assignment.repository";
import { hashAccessToken } from "@/lib/security/tokens";
import type { WishlistItemInput } from "@/lib/validations/schemas";
import type { PublicWishlistItemDto, WishlistPriority } from "@/types";
import { ServiceError } from "./errors";

async function requireParticipant(
  accessToken: string | null,
  userId: string | null = null,
  eventId?: string
) {
  if (!accessToken && !userId) {
    throw new ServiceError(
      "Participant pass required to manage your wishlist",
      401,
      "UNAUTHORIZED"
    );
  }
  if (accessToken) {
    const byToken = await participantRepository.findByAccessTokenHash(
      hashAccessToken(accessToken)
    );
    if (byToken) return byToken;
  }
  if (userId) {
    const byUser = await participantRepository.findFullByUserId(
      userId,
      eventId
    );
    if (byUser) return byUser;
  }
  throw new ServiceError("Invalid participant pass", 401, "INVALID_PASS");
}

export const wishlistService = {
  async getWishlistDashboard(
    accessToken: string | null,
    userId: string | null = null,
    eventId?: string
  ) {
    const participant = await requireParticipant(accessToken, userId, eventId);
    const revealed = await assignmentRepository.findRevealedAssignmentByGiverId(
      participant.id
    );

    return {
      participant: {
        id: participant.id,
        name: participant.name,
        avatar: participant.avatar,
        giftPreferences: participant.giftPreferences,
      },
      event: {
        id: participant.event.id,
        name: participant.event.name,
        slug: participant.event.slug,
        eventDate: participant.event.eventDate.toISOString(),
        giftBudget: participant.event.giftBudget,
        currency: participant.event.currency,
        status: participant.event.status,
        allowWishlist: participant.event.allowWishlist,
      },
      myWishlist: participant.wishlistItems.map((item) => ({
        id: item.id,
        participantId: item.participantId,
        title: item.title,
        description: item.description,
        productUrl: item.productUrl,
        priority: item.priority as WishlistPriority,
        createdAt: item.createdAt.toISOString(),
      })),
      recipient: revealed
        ? {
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
          }
        : null,
    };
  },

  async addItem(
    accessToken: string | null,
    input: WishlistItemInput,
    userId: string | null = null,
    eventId?: string
  ): Promise<PublicWishlistItemDto> {
    const participant = await requireParticipant(accessToken, userId, eventId);
    if (!participant.event.allowWishlist) {
      throw new ServiceError(
        "Wishlists are disabled for this event",
        403,
        "WISHLIST_DISABLED"
      );
    }

    const created = await participantRepository.createWishlistItem(
      participant.id,
      {
        title: input.title,
        description: input.description ? input.description : null,
        productUrl: input.productUrl ? input.productUrl : null,
        priority: input.priority,
      }
    );

    return {
      id: created.id,
      participantId: created.participantId,
      title: created.title,
      description: created.description,
      productUrl: created.productUrl,
      priority: created.priority as WishlistPriority,
      createdAt: created.createdAt.toISOString(),
    };
  },

  async removeItem(
    accessToken: string | null,
    itemId: string,
    userId: string | null = null,
    eventId?: string
  ): Promise<void> {
    const participant = await requireParticipant(accessToken, userId, eventId);
    const deleted = await participantRepository.deleteWishlistItem(
      participant.id,
      itemId
    );
    if (deleted.count === 0) {
      throw new ServiceError("Wishlist item not found", 404, "NOT_FOUND");
    }
  },
};
