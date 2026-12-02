import { prisma } from "@/lib/prisma";

export interface UpsertUserInput {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
}

export const userRepository = {
  async findById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        avatarUrl: true,
      },
    });
  },

  async upsertUser(data: UpsertUserInput) {
    const existingByEmail = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true },
    });
    if (existingByEmail && existingByEmail.id !== data.id) {
      return prisma.user.update({
        where: { email: data.email },
        data: {
          name: data.name,
          avatarUrl: data.avatarUrl,
        },
        select: {
          id: true,
          email: true,
          name: true,
          avatarUrl: true,
        },
      });
    }

    return prisma.user.upsert({
      where: { id: data.id },
      update: {
        email: data.email,
        name: data.name,
        avatarUrl: data.avatarUrl,
      },
      create: data,
      select: {
        id: true,
        email: true,
        name: true,
        avatarUrl: true,
      },
    });
  },

  async findEventsForUser(userId: string) {
    return prisma.event.findMany({
      where: {
        OR: [
          { hostUserId: userId },
          { participants: { some: { userId } } },
        ],
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        slug: true,
        eventDate: true,
        giftBudget: true,
        currency: true,
        status: true,
        hostUserId: true,
        _count: {
          select: { participants: true },
        },
        participants: {
          where: { userId },
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
      },
    });
  },
};
