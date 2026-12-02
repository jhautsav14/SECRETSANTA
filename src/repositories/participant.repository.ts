import { prisma } from "@/lib/prisma";

export interface CreateParticipantRecordInput {
  eventId: string;
  userId: string | null;
  name: string;
  email: string | null;
  giftPreferences: string | null;
  avatar: string;
  accessTokenHash: string;
}

export interface CreateWishlistItemRecordInput {
  title: string;
  description: string | null;
  productUrl: string | null;
  priority: string;
}

export const participantRepository = {
  async countByEventId(eventId: string): Promise<number> {
    return prisma.participant.count({ where: { eventId } });
  },

  async listByEventId(eventId: string) {
    return prisma.participant.findMany({
      where: { eventId },
      orderBy: { joinedAt: "asc" },
      select: {
        id: true,
        eventId: true,
        name: true,
        avatar: true,
        giftPreferences: true,
        joinedAt: true,
      },
    });
  },

  async createParticipant(data: CreateParticipantRecordInput) {
    return prisma.participant.create({
      data,
      select: {
        id: true,
        eventId: true,
        name: true,
        avatar: true,
        giftPreferences: true,
        joinedAt: true,
      },
    });
  },

  async findByAccessTokenHash(accessTokenHash: string) {
    return prisma.participant.findUnique({
      where: { accessTokenHash },
      select: {
        id: true,
        eventId: true,
        name: true,
        avatar: true,
        giftPreferences: true,
        joinedAt: true,
        event: {
          select: {
            id: true,
            name: true,
            slug: true,
            eventDate: true,
            giftBudget: true,
            currency: true,
            status: true,
            allowWishlist: true,
          },
        },
        wishlistItems: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            participantId: true,
            title: true,
            description: true,
            productUrl: true,
            priority: true,
            createdAt: true,
          },
        },
      },
    });
  },

  async findFullByUserId(userId: string, eventId?: string) {
    return prisma.participant.findFirst({
      where: eventId ? { userId, eventId } : { userId },
      orderBy: { joinedAt: "desc" },
      select: {
        id: true,
        eventId: true,
        name: true,
        avatar: true,
        giftPreferences: true,
        joinedAt: true,
        event: {
          select: {
            id: true,
            name: true,
            slug: true,
            eventDate: true,
            giftBudget: true,
            currency: true,
            status: true,
            allowWishlist: true,
          },
        },
        wishlistItems: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            participantId: true,
            title: true,
            description: true,
            productUrl: true,
            priority: true,
            createdAt: true,
          },
        },
      },
    });
  },

  async findInEventById(eventId: string, participantId: string) {
    return prisma.participant.findFirst({
      where: { id: participantId, eventId },
      select: {
        id: true,
        eventId: true,
        name: true,
        avatar: true,
      },
    });
  },

  async findInEventByUserId(eventId: string, userId: string) {
    return prisma.participant.findFirst({
      where: { eventId, userId },
      select: {
        id: true,
        eventId: true,
        name: true,
        avatar: true,
      },
    });
  },

  async deleteFromEvent(eventId: string, participantId: string) {
    return prisma.participant.deleteMany({
      where: {
        id: participantId,
        eventId,
      },
    });
  },

  async listWishlistItems(participantId: string) {
    return prisma.wishlistItem.findMany({
      where: { participantId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        participantId: true,
        title: true,
        description: true,
        productUrl: true,
        priority: true,
        createdAt: true,
      },
    });
  },

  async createWishlistItem(
    participantId: string,
    data: CreateWishlistItemRecordInput
  ) {
    return prisma.wishlistItem.create({
      data: {
        participantId,
        ...data,
      },
      select: {
        id: true,
        participantId: true,
        title: true,
        description: true,
        productUrl: true,
        priority: true,
        createdAt: true,
      },
    });
  },

  async deleteWishlistItem(participantId: string, itemId: string) {
    return prisma.wishlistItem.deleteMany({
      where: {
        id: itemId,
        participantId,
      },
    });
  },

  async updateLocation(
    participantId: string,
    data: {
      shareLocation: boolean;
      lastLat?: number | null;
      lastLng?: number | null;
    }
  ) {
    return prisma.participant.update({
      where: { id: participantId },
      data: {
        shareLocation: data.shareLocation,
        lastLat: data.shareLocation ? data.lastLat ?? null : null,
        lastLng: data.shareLocation ? data.lastLng ?? null : null,
        locationUpdatedAt: data.shareLocation ? new Date() : null,
      },
      select: {
        id: true,
        shareLocation: true,
        locationUpdatedAt: true,
      },
    });
  },

  async listActiveLocationsByEventId(eventId: string, activeSince: Date) {
    return prisma.participant.findMany({
      where: {
        eventId,
        shareLocation: true,
        lastLat: { not: null },
        lastLng: { not: null },
        locationUpdatedAt: { gte: activeSince },
      },
      select: {
        id: true,
        lastLat: true,
        lastLng: true,
        locationUpdatedAt: true,
      },
    });
  },

  async findAssignedGiverId(eventId: string, receiverId: string) {
    const assignment = await prisma.assignment.findFirst({
      where: { eventId, receiverId },
      select: { giverId: true },
    });
    return assignment?.giverId ?? null;
  },
};
