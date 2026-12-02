import { prisma } from "@/lib/prisma";

export interface AssignmentCreateInput {
  giverId: string;
  receiverId: string;
  revealCodeHash: string;
}

export const assignmentRepository = {
  async revealCodeHashExists(
    eventId: string,
    revealCodeHash: string
  ): Promise<boolean> {
    const existing = await prisma.assignment.findUnique({
      where: {
        eventId_revealCodeHash: {
          eventId,
          revealCodeHash,
        },
      },
      select: { id: true },
    });
    return existing !== null;
  },

  async saveDrawAtomically(
    eventId: string,
    assignments: AssignmentCreateInput[]
  ) {
    return prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({
        where: { id: eventId },
        select: { status: true },
      });

      if (!event) {
        throw new Error("EVENT_NOT_FOUND");
      }

      if (event.status !== "OPEN") {
        throw new Error("ALREADY_DRAWN");
      }

      const existingCount = await tx.assignment.count({
        where: { eventId },
      });

      if (existingCount > 0) {
        throw new Error("ALREADY_DRAWN");
      }

      await tx.assignment.createMany({
        data: assignments.map((item) => ({
          eventId,
          giverId: item.giverId,
          receiverId: item.receiverId,
          revealCodeHash: item.revealCodeHash,
        })),
      });

      await tx.event.update({
        where: { id: eventId },
        data: { status: "DRAWN" },
      });
    });
  },

  async resetDrawAtomically(eventId: string) {
    return prisma.$transaction(async (tx) => {
      await tx.assignment.deleteMany({ where: { eventId } });
      await tx.event.update({
        where: { id: eventId },
        data: { status: "OPEN" },
      });
    });
  },

  /**
   * Atomically verifies ownership + code hash and permanently consumes the one-time reveal code.
   * Uses a conditional update inside a transaction to prevent repeated and concurrent reveals.
   */
  async consumeRevealCodeAtomically(giverId: string, revealCodeHash: string) {
    return prisma.$transaction(async (tx) => {
      const assignment = await tx.assignment.findFirst({
        where: {
          giverId,
          revealCodeHash,
        },
        select: {
          id: true,
          revealedAt: true,
          eventId: true,
        },
      });

      if (!assignment) {
        return { status: "INVALID_CODE" as const };
      }

      if (assignment.revealedAt !== null) {
        return { status: "ALREADY_REVEALED" as const };
      }

      const now = new Date();
      const updated = await tx.assignment.updateMany({
        where: {
          id: assignment.id,
          giverId,
          revealCodeHash,
          revealedAt: null,
        },
        data: {
          revealedAt: now,
        },
      });

      if (updated.count !== 1) {
        return { status: "ALREADY_REVEALED" as const };
      }

      const revealed = await tx.assignment.findUnique({
        where: { id: assignment.id },
        select: {
          revealedAt: true,
          event: {
            select: {
              id: true,
              name: true,
              slug: true,
              eventDate: true,
              giftBudget: true,
              currency: true,
              allowWishlist: true,
            },
          },
          receiver: {
            select: {
              id: true,
              name: true,
              avatar: true,
              giftPreferences: true,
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
          },
        },
      });

      if (!revealed) {
        return { status: "INVALID_CODE" as const };
      }

      return {
        status: "REVEALED" as const,
        data: revealed,
      };
    });
  },

  /**
   * Direct reveal for authenticated/session participant without requiring a 4-digit reveal code.
   */
  async revealByGiverAtomically(giverId: string) {
    return prisma.$transaction(async (tx) => {
      const assignment = await tx.assignment.findFirst({
        where: { giverId },
        select: { id: true, revealedAt: true },
      });

      if (!assignment) {
        return null;
      }

      if (assignment.revealedAt === null) {
        await tx.assignment.updateMany({
          where: { id: assignment.id, giverId, revealedAt: null },
          data: { revealedAt: new Date() },
        });
      }

      return tx.assignment.findUnique({
        where: { id: assignment.id },
        select: {
          revealedAt: true,
          event: {
            select: {
              id: true,
              name: true,
              slug: true,
              eventDate: true,
              giftBudget: true,
              currency: true,
              allowWishlist: true,
            },
          },
          receiver: {
            select: {
              id: true,
              name: true,
              avatar: true,
              giftPreferences: true,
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
          },
        },
      });
    });
  },

  /**
   * Only returns the recipient details AFTER the giver has already consumed their reveal code.
   * Unrevealed assignments are never returned.
   */
  async findRevealedAssignmentByGiverId(giverId: string) {
    return prisma.assignment.findFirst({
      where: {
        giverId,
        revealedAt: { not: null },
      },
      select: {
        revealedAt: true,
        event: {
          select: {
            id: true,
            name: true,
            slug: true,
            eventDate: true,
            giftBudget: true,
            currency: true,
            allowWishlist: true,
          },
        },
        receiver: {
          select: {
            id: true,
            name: true,
            avatar: true,
            giftPreferences: true,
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
        },
      },
    });
  },

  /**
   * Returns ONLY whether each giver has opened their reveal code (never receiverId or code hash).
   */
  async listRevealProgressByEventId(eventId: string) {
    return prisma.assignment.findMany({
      where: { eventId },
      select: {
        giverId: true,
        revealedAt: true,
      },
    });
  },

  /**
   * Only returns final Secret Santa pairings AFTER the event has ended (status === "COMPLETED").
   */
  async listCompletedPairings(eventId: string) {
    return prisma.assignment.findMany({
      where: {
        eventId,
        event: { status: "COMPLETED" },
      },
      select: {
        giver: { select: { name: true, avatar: true } },
        receiver: { select: { name: true, avatar: true } },
      },
    });
  },
};
