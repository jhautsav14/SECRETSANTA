import { prisma } from "@/lib/prisma";

export interface CreateEventRecordInput {
  name: string;
  slug: string;
  description: string;
  eventDate: Date;
  participationDeadline: Date | null;
  giftBudget: number;
  currency: string;
  maxParticipants: number;
  organiserName: string;
  organiserTokenHash: string;
  hostUserId: string | null;
  joinCodeHash: string | null;
  joinCodeEncrypted: string | null;
  allowWishlist: boolean;
}

export interface UpdateEventRecordInput {
  name?: string;
  description?: string;
  eventDate?: Date;
  participationDeadline?: Date | null;
  giftBudget?: number;
  currency?: string;
  maxParticipants?: number;
  organiserName?: string;
  joinCodeHash?: string | null;
  joinCodeEncrypted?: string | null;
  allowWishlist?: boolean;
}

export const eventRepository = {
  async slugExists(slug: string): Promise<boolean> {
    const existing = await prisma.event.findUnique({
      where: { slug },
      select: { id: true },
    });
    return existing !== null;
  },

  async createEvent(data: CreateEventRecordInput) {
    return prisma.event.create({
      data,
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        eventDate: true,
        participationDeadline: true,
        giftBudget: true,
        currency: true,
        maxParticipants: true,
        organiserName: true,
        joinCodeHash: true,
        status: true,
        allowWishlist: true,
        createdAt: true,
      },
    });
  },

  async findEventBySlug(slug: string) {
    return prisma.event.findUnique({
      where: { slug },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        eventDate: true,
        participationDeadline: true,
        giftBudget: true,
        currency: true,
        maxParticipants: true,
        organiserName: true,
        joinCodeHash: true,
        status: true,
        allowWishlist: true,
        createdAt: true,
        participants: {
          orderBy: { joinedAt: "asc" },
          select: {
            id: true,
            eventId: true,
            name: true,
            avatar: true,
            giftPreferences: true,
            joinedAt: true,
            _count: {
              select: { wishlistItems: true },
            },
          },
        },
        assignments: {
          select: {
            giverId: true,
            revealedAt: true,
          },
        },
      },
    });
  },

  async findEventAuthBySlug(slug: string) {
    return prisma.event.findUnique({
      where: { slug },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        maxParticipants: true,
        participationDeadline: true,
        organiserTokenHash: true,
        hostUserId: true,
        joinCodeHash: true,
        joinCodeEncrypted: true,
        allowWishlist: true,
        giftBudget: true,
        currency: true,
        eventDate: true,
      },
    });
  },

  async updateEventStatus(id: string, status: string) {
    return prisma.event.update({
      where: { id },
      data: { status },
      select: { id: true, status: true },
    });
  },

  async updateEventById(id: string, data: UpdateEventRecordInput) {
    return prisma.event.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        eventDate: true,
        participationDeadline: true,
        giftBudget: true,
        currency: true,
        maxParticipants: true,
        organiserName: true,
        status: true,
        allowWishlist: true,
        createdAt: true,
      },
    });
  },

  async listExclusions(eventId: string) {
    return prisma.exclusion.findMany({
      where: { eventId },
      select: {
        id: true,
        eventId: true,
        participantId: true,
        excludedParticipantId: true,
        participant: { select: { name: true } },
        excludedParticipant: { select: { name: true } },
      },
    });
  },

  async createExclusion(
    eventId: string,
    participantId: string,
    excludedParticipantId: string
  ) {
    return prisma.exclusion.create({
      data: {
        eventId,
        participantId,
        excludedParticipantId,
      },
      select: {
        id: true,
        eventId: true,
        participantId: true,
        excludedParticipantId: true,
        participant: { select: { name: true } },
        excludedParticipant: { select: { name: true } },
      },
    });
  },

  async deleteExclusion(eventId: string, exclusionId: string) {
    return prisma.exclusion.deleteMany({
      where: {
        id: exclusionId,
        eventId,
      },
    });
  },
};
