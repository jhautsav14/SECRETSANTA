import { eventRepository } from "@/repositories/event.repository";
import { participantRepository } from "@/repositories/participant.repository";
import { assignmentRepository } from "@/repositories/assignment.repository";
import {
  decryptJoinCode,
  encryptJoinCode,
  generateRevealCode,
  generateSecureToken,
  hashJoinCode,
  hashOrganiserToken,
} from "@/lib/security/tokens";
import { slugify } from "@/lib/utils";
import type { CreateEventInput, UpdateEventInput } from "@/lib/validations/schemas";
import type {
  CompletedPairingDto,
  EventStatus,
  PublicEventDto,
  PublicExclusionDto,
} from "@/types";
import { ServiceError } from "./errors";

async function createUniqueSlug(name: string): Promise<string> {
  const base = slugify(name);
  if (!(await eventRepository.slugExists(base))) {
    return base;
  }
  for (let i = 2; i <= 50; i++) {
    const candidate = `${base}-${i}`;
    if (!(await eventRepository.slugExists(candidate))) {
      return candidate;
    }
  }
  return `${base}-${generateSecureToken(3)}`;
}

export const eventService = {
  async createEvent(input: CreateEventInput, hostUserId: string | null = null) {
    const eventDate = new Date(input.eventDate);
    if (Number.isNaN(eventDate.getTime())) {
      throw new ServiceError("Invalid exchange date", 400, "INVALID_DATE");
    }

    let participationDeadline: Date | null = null;
    if (input.participationDeadline) {
      const parsed = new Date(input.participationDeadline);
      if (Number.isNaN(parsed.getTime())) {
        throw new ServiceError(
          "Invalid participation deadline",
          400,
          "INVALID_DEADLINE"
        );
      }
      participationDeadline = parsed;
    }

    const slug = await createUniqueSlug(input.name);
    const organiserToken = generateSecureToken(24);
    const organiserTokenHash = hashOrganiserToken(organiserToken);

    let joinCode: string | null = null;
    let joinCodeHash: string | null = null;
    let joinCodeEncrypted: string | null = null;
    if (input.requireJoinCode) {
      joinCode =
        input.joinCode && /^\d{4}$/.test(input.joinCode)
          ? input.joinCode
          : generateRevealCode();
      joinCodeHash = hashJoinCode(joinCode);
      joinCodeEncrypted = encryptJoinCode(joinCode);
    }

    const created = await eventRepository.createEvent({
      name: input.name,
      slug,
      description: input.description ?? "",
      eventDate,
      participationDeadline,
      giftBudget: input.giftBudget,
      currency: input.currency ?? "$",
      maxParticipants: input.maxParticipants,
      organiserName: input.organiserName,
      organiserTokenHash,
      hostUserId,
      joinCodeHash,
      joinCodeEncrypted,
      allowWishlist: input.allowWishlist,
    });

    return {
      event: {
        id: created.id,
        name: created.name,
        slug: created.slug,
        description: created.description,
        eventDate: created.eventDate.toISOString(),
        participationDeadline:
          created.participationDeadline?.toISOString() ?? null,
        giftBudget: created.giftBudget,
        currency: created.currency,
        maxParticipants: created.maxParticipants,
        organiserName: created.organiserName,
        allowWishlist: created.allowWishlist,
        requiresJoinCode: created.joinCodeHash !== null,
        createdAt: created.createdAt.toISOString(),
        status: created.status as EventStatus,
        participantCount: 0,
        participants: [],
      } satisfies PublicEventDto,
      organiserToken,
      joinCode,
    };
  },

  async getPublicEventBySlug(slug: string): Promise<PublicEventDto | null> {
    const event = await eventRepository.findEventBySlug(slug);
    if (!event) return null;

    let effectiveStatus = event.status as EventStatus;
    if (effectiveStatus === "DRAWN" && new Date() >= event.eventDate) {
      await eventRepository.updateEventStatus(event.id, "COMPLETED");
      effectiveStatus = "COMPLETED";
    }

    const revealMap =
      effectiveStatus !== "OPEN"
        ? new Map(
            event.assignments.map((item) => [
              item.giverId,
              item.revealedAt !== null,
            ])
          )
        : new Map<string, boolean>();

    return {
      id: event.id,
      name: event.name,
      slug: event.slug,
      description: event.description,
      eventDate: event.eventDate.toISOString(),
      participationDeadline:
        event.participationDeadline?.toISOString() ?? null,
      giftBudget: event.giftBudget,
      currency: event.currency,
      maxParticipants: event.maxParticipants,
      organiserName: event.organiserName,
      status: effectiveStatus,
      allowWishlist: event.allowWishlist,
      requiresJoinCode: event.joinCodeHash !== null,
      createdAt: event.createdAt.toISOString(),
      participantCount: event.participants.length,
      participants: event.participants.map((p) => ({
        id: p.id,
        eventId: p.eventId,
        name: p.name,
        avatar: p.avatar,
        giftPreferences: p.giftPreferences,
        joinedAt: p.joinedAt.toISOString(),
        wishlistCount: p._count.wishlistItems,
        hasRevealed:
          effectiveStatus !== "OPEN"
            ? revealMap.get(p.id) ?? false
            : undefined,
      })),
    };
  },

  async verifyOrganiser(
    slug: string,
    organiserToken: string | null,
    userId: string | null = null
  ) {
    const event = await eventRepository.findEventAuthBySlug(slug);
    if (!event) {
      throw new ServiceError("Event not found", 404, "EVENT_NOT_FOUND");
    }
    if (userId && event.hostUserId === userId) {
      return event;
    }
    if (!organiserToken) {
      throw new ServiceError(
        "Organiser authorization required",
        401,
        "UNAUTHORIZED"
      );
    }
    const providedHash = hashOrganiserToken(organiserToken);
    if (providedHash !== event.organiserTokenHash) {
      throw new ServiceError(
        "Invalid organiser credentials",
        403,
        "FORBIDDEN"
      );
    }
    return event;
  },

  async isOrganiser(
    slug: string,
    organiserToken: string | null,
    userId: string | null = null
  ): Promise<boolean> {
    const event = await eventRepository.findEventAuthBySlug(slug);
    if (!event) return false;
    if (userId && event.hostUserId === userId) return true;
    if (!organiserToken) return false;
    return hashOrganiserToken(organiserToken) === event.organiserTokenHash;
  },

  async getOrganiserContext(
    slug: string,
    organiserToken: string | null,
    userId: string | null = null
  ): Promise<{ isOrganiser: boolean; shareJoinCode: string | null }> {
    const event = await eventRepository.findEventAuthBySlug(slug);
    if (!event) return { isOrganiser: false, shareJoinCode: null };
    const matched =
      Boolean(userId && event.hostUserId === userId) ||
      Boolean(
        organiserToken &&
          hashOrganiserToken(organiserToken) === event.organiserTokenHash
      );
    if (!matched) {
      return { isOrganiser: false, shareJoinCode: null };
    }
    return {
      isOrganiser: true,
      shareJoinCode: event.joinCodeEncrypted
        ? decryptJoinCode(event.joinCodeEncrypted)
        : null,
    };
  },

  async updateEvent(
    slug: string,
    organiserToken: string | null,
    input: UpdateEventInput,
    userId: string | null = null
  ): Promise<{ event: PublicEventDto; joinCode: string | null }> {
    const authEvent = await this.verifyOrganiser(slug, organiserToken, userId);

    const updateData: Parameters<typeof eventRepository.updateEventById>[1] =
      {};
    if (input.name !== undefined) updateData.name = input.name;
    if (input.description !== undefined)
      updateData.description = input.description;
    if (input.organiserName !== undefined)
      updateData.organiserName = input.organiserName;
    if (input.giftBudget !== undefined) updateData.giftBudget = input.giftBudget;
    if (input.currency !== undefined) updateData.currency = input.currency;
    if (input.maxParticipants !== undefined)
      updateData.maxParticipants = input.maxParticipants;
    if (input.allowWishlist !== undefined)
      updateData.allowWishlist = input.allowWishlist;
    if (input.eventDate !== undefined) {
      const parsed = new Date(input.eventDate);
      if (Number.isNaN(parsed.getTime())) {
        throw new ServiceError("Invalid exchange date", 400, "INVALID_DATE");
      }
      updateData.eventDate = parsed;
    }
    if (input.participationDeadline !== undefined) {
      if (!input.participationDeadline) {
        updateData.participationDeadline = null;
      } else {
        const parsed = new Date(input.participationDeadline);
        if (Number.isNaN(parsed.getTime())) {
          throw new ServiceError(
            "Invalid participation deadline",
            400,
            "INVALID_DEADLINE"
          );
        }
        updateData.participationDeadline = parsed;
      }
    }

    let returnedJoinCode: string | null = null;
    if (input.requireJoinCode !== undefined) {
      if (!input.requireJoinCode) {
        updateData.joinCodeHash = null;
        updateData.joinCodeEncrypted = null;
      } else if (input.joinCode && /^\d{4}$/.test(input.joinCode)) {
        returnedJoinCode = input.joinCode;
        updateData.joinCodeHash = hashJoinCode(input.joinCode);
        updateData.joinCodeEncrypted = encryptJoinCode(input.joinCode);
      } else if (!authEvent.joinCodeHash) {
        returnedJoinCode = generateRevealCode();
        updateData.joinCodeHash = hashJoinCode(returnedJoinCode);
        updateData.joinCodeEncrypted = encryptJoinCode(returnedJoinCode);
      } else if (authEvent.joinCodeEncrypted) {
        returnedJoinCode = decryptJoinCode(authEvent.joinCodeEncrypted);
      }
    } else if (input.joinCode && /^\d{4}$/.test(input.joinCode)) {
      returnedJoinCode = input.joinCode;
      updateData.joinCodeHash = hashJoinCode(input.joinCode);
      updateData.joinCodeEncrypted = encryptJoinCode(input.joinCode);
    }

    await eventRepository.updateEventById(authEvent.id, updateData);
    const updated = await this.getPublicEventBySlug(slug);
    if (!updated) {
      throw new ServiceError("Event not found", 404, "EVENT_NOT_FOUND");
    }
    return { event: updated, joinCode: returnedJoinCode };
  },

  async removeParticipant(
    slug: string,
    organiserToken: string | null,
    participantId: string,
    userId: string | null = null
  ): Promise<void> {
    const authEvent = await this.verifyOrganiser(slug, organiserToken, userId);
    if (authEvent.status !== "OPEN") {
      throw new ServiceError(
        "Cannot remove participants after names are drawn",
        409,
        "EVENT_LOCKED"
      );
    }
    const result = await participantRepository.deleteFromEvent(
      authEvent.id,
      participantId
    );
    if (result.count === 0) {
      throw new ServiceError("Participant not found", 404, "NOT_FOUND");
    }
  },

  async listExclusions(
    slug: string,
    organiserToken: string | null,
    userId: string | null = null
  ): Promise<PublicExclusionDto[]> {
    const authEvent = await this.verifyOrganiser(slug, organiserToken, userId);
    const rows = await eventRepository.listExclusions(authEvent.id);
    return rows.map((row) => ({
      id: row.id,
      eventId: row.eventId,
      participantId: row.participantId,
      excludedParticipantId: row.excludedParticipantId,
      participantName: row.participant.name,
      excludedParticipantName: row.excludedParticipant.name,
    }));
  },

  async addExclusion(
    slug: string,
    organiserToken: string | null,
    participantId: string,
    excludedParticipantId: string,
    userId: string | null = null
  ): Promise<PublicExclusionDto> {
    const authEvent = await this.verifyOrganiser(slug, organiserToken, userId);
    if (authEvent.status !== "OPEN") {
      throw new ServiceError(
        "Reset the draw before changing exclusions",
        409,
        "EVENT_LOCKED"
      );
    }
    if (participantId === excludedParticipantId) {
      throw new ServiceError(
        "A participant cannot exclude themselves",
        400,
        "INVALID_EXCLUSION"
      );
    }

    const [p1, p2] = await Promise.all([
      participantRepository.findInEventById(authEvent.id, participantId),
      participantRepository.findInEventById(authEvent.id, excludedParticipantId),
    ]);
    if (!p1 || !p2) {
      throw new ServiceError(
        "Both participants must belong to this event",
        404,
        "NOT_FOUND"
      );
    }

    try {
      const created = await eventRepository.createExclusion(
        authEvent.id,
        participantId,
        excludedParticipantId
      );
      return {
        id: created.id,
        eventId: created.eventId,
        participantId: created.participantId,
        excludedParticipantId: created.excludedParticipantId,
        participantName: created.participant.name,
        excludedParticipantName: created.excludedParticipant.name,
      };
    } catch {
      throw new ServiceError(
        "This exclusion rule already exists",
        409,
        "DUPLICATE_EXCLUSION"
      );
    }
  },

  async removeExclusion(
    slug: string,
    organiserToken: string | null,
    exclusionId: string,
    userId: string | null = null
  ): Promise<void> {
    const authEvent = await this.verifyOrganiser(slug, organiserToken, userId);
    if (authEvent.status !== "OPEN") {
      throw new ServiceError(
        "Reset the draw before changing exclusions",
        409,
        "EVENT_LOCKED"
      );
    }
    await eventRepository.deleteExclusion(authEvent.id, exclusionId);
  },

  async endEvent(
    slug: string,
    organiserToken: string | null,
    userId: string | null = null
  ): Promise<void> {
    const authEvent = await this.verifyOrganiser(slug, organiserToken, userId);
    if (authEvent.status !== "DRAWN") {
      throw new ServiceError(
        "You can only end an event after names have been drawn",
        409,
        "INVALID_STATE"
      );
    }
    await eventRepository.updateEventStatus(authEvent.id, "COMPLETED");
  },

  async getPublicCompletedPairings(
    slug: string
  ): Promise<CompletedPairingDto[] | null> {
    const event = await eventRepository.findEventAuthBySlug(slug);
    if (!event) return null;
    if (event.status === "DRAWN" && new Date() >= event.eventDate) {
      await eventRepository.updateEventStatus(event.id, "COMPLETED");
      event.status = "COMPLETED";
    }
    if (event.status !== "COMPLETED") {
      return null;
    }
    const rows = await assignmentRepository.listCompletedPairings(event.id);
    return rows.map((row) => ({
      giverName: row.giver.name,
      giverAvatar: row.giver.avatar,
      receiverName: row.receiver.name,
      receiverAvatar: row.receiver.avatar,
    }));
  },

  async getCompletedPairings(
    slug: string,
    organiserToken: string | null,
    userId: string | null = null
  ): Promise<CompletedPairingDto[]> {
    const authEvent = await this.verifyOrganiser(slug, organiserToken, userId);
    if (authEvent.status === "DRAWN" && new Date() >= authEvent.eventDate) {
      await eventRepository.updateEventStatus(authEvent.id, "COMPLETED");
      authEvent.status = "COMPLETED";
    }
    if (authEvent.status !== "COMPLETED") {
      throw new ServiceError(
        "Pairings stay hidden until the event has ended",
        403,
        "EVENT_NOT_ENDED"
      );
    }
    const rows = await assignmentRepository.listCompletedPairings(authEvent.id);
    return rows.map((row) => ({
      giverName: row.giver.name,
      giverAvatar: row.giver.avatar,
      receiverName: row.receiver.name,
      receiverAvatar: row.receiver.avatar,
    }));
  },
};
