import crypto from "crypto";
import { eventRepository } from "@/repositories/event.repository";
import { participantRepository } from "@/repositories/participant.repository";
import { assignmentRepository } from "@/repositories/assignment.repository";
import { generateRevealCode, hashRevealCode } from "@/lib/security/tokens";
import type { DrawCodeSlipDto } from "@/types";
import { eventService } from "./event.service";
import { ServiceError } from "./errors";

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface DrawPair {
  giverId: string;
  receiverId: string;
}

/**
 * Pure Secret Santa derangement solver with exclusion support.
 * Uses randomized Minimum Remaining Values (MRV) backtracking to find a valid bijection.
 */
export function computeSecretSantaAssignments(
  participantIds: string[],
  exclusions: Array<{ participantId: string; excludedParticipantId: string }>
): DrawPair[] {
  if (participantIds.length <= 3) {
    throw new ServiceError(
      "More than 3 participants (at least 4) are required to start the Secret Santa game",
      400,
      "TOO_FEW_PARTICIPANTS"
    );
  }

  const excludedMap = new Map<string, Set<string>>();
  for (const id of participantIds) {
    excludedMap.set(id, new Set([id])); // Cannot draw self
  }
  for (const rule of exclusions) {
    excludedMap.get(rule.participantId)?.add(rule.excludedParticipantId);
  }

  // Randomize candidate order per giver
  const candidatesByGiver = new Map<string, string[]>();
  for (const giverId of participantIds) {
    const forbidden = excludedMap.get(giverId)!;
    const allowed = shuffleArray(
      participantIds.filter((candidateId) => !forbidden.has(candidateId))
    );
    if (allowed.length === 0) {
      throw new ServiceError(
        "No valid Secret Santa match exists with the current exclusions",
        409,
        "IMPOSSIBLE_EXCLUSIONS"
      );
    }
    candidatesByGiver.set(giverId, allowed);
  }

  // Sort givers by fewest candidates (MRV heuristic) with randomized tie-breaking
  const orderedGivers = shuffleArray(participantIds).sort(
    (a, b) =>
      candidatesByGiver.get(a)!.length - candidatesByGiver.get(b)!.length
  );

  const usedReceivers = new Set<string>();
  const result = new Map<string, string>();

  function backtrack(index: number): boolean {
    if (index === orderedGivers.length) {
      return true;
    }

    const giverId = orderedGivers[index];
    const candidates = candidatesByGiver.get(giverId)!;

    for (const receiverId of candidates) {
      if (usedReceivers.has(receiverId)) continue;

      usedReceivers.add(receiverId);
      result.set(giverId, receiverId);

      if (backtrack(index + 1)) {
        return true;
      }

      usedReceivers.delete(receiverId);
      result.delete(giverId);
    }

    return false;
  }

  if (!backtrack(0)) {
    throw new ServiceError(
      "Unable to find a valid Secret Santa assignment with these exclusions. Try removing one exclusion rule.",
      409,
      "IMPOSSIBLE_EXCLUSIONS"
    );
  }

  const pairs: DrawPair[] = orderedGivers.map((giverId) => ({
    giverId,
    receiverId: result.get(giverId)!,
  }));

  // Strict post-condition validation before persistence
  validateDrawAssignments(participantIds, pairs, excludedMap);

  return pairs;
}

function validateDrawAssignments(
  participantIds: string[],
  pairs: DrawPair[],
  excludedMap: Map<string, Set<string>>
): void {
  if (pairs.length !== participantIds.length) {
    throw new ServiceError("Invalid assignment count", 500, "DRAW_VALIDATION");
  }
  const givers = new Set<string>();
  const receivers = new Set<string>();

  for (const { giverId, receiverId } of pairs) {
    if (giverId === receiverId) {
      throw new ServiceError("Self-assignment detected", 500, "DRAW_VALIDATION");
    }
    if (excludedMap.get(giverId)?.has(receiverId)) {
      throw new ServiceError("Exclusion rule violated", 500, "DRAW_VALIDATION");
    }
    givers.add(giverId);
    receivers.add(receiverId);
  }

  if (
    givers.size !== participantIds.length ||
    receivers.size !== participantIds.length
  ) {
    throw new ServiceError(
      "Duplicate giver or receiver detected",
      500,
      "DRAW_VALIDATION"
    );
  }
}

async function generateUniqueRevealCode(
  eventId: string,
  batchHashes: Set<string>
): Promise<{ code: string; hash: string }> {
  for (let attempt = 0; attempt < 100; attempt++) {
    const code = generateRevealCode();
    const hash = hashRevealCode(code);
    if (batchHashes.has(hash)) continue;
    const existsInDb = await assignmentRepository.revealCodeHashExists(
      eventId,
      hash
    );
    if (!existsInDb) {
      batchHashes.add(hash);
      return { code, hash };
    }
  }
  throw new ServiceError(
    "Failed to generate unique reveal code",
    500,
    "CODE_GENERATION_FAILED"
  );
}

export const drawService = {
  async runDraw(
    slug: string,
    organiserToken: string | null,
    userId: string | null = null
  ): Promise<{ eventSlug: string; slips: DrawCodeSlipDto[] }> {
    const authEvent = await eventService.verifyOrganiser(
      slug,
      organiserToken,
      userId
    );
    if (authEvent.status !== "OPEN") {
      throw new ServiceError(
        "Names have already been drawn. Reset the draw first if you need to redraw.",
        409,
        "ALREADY_DRAWN"
      );
    }

    const [participants, exclusions] = await Promise.all([
      participantRepository.listByEventId(authEvent.id),
      eventRepository.listExclusions(authEvent.id),
    ]);

    const pairs = computeSecretSantaAssignments(
      participants.map((p) => p.id),
      exclusions.map((e) => ({
        participantId: e.participantId,
        excludedParticipantId: e.excludedParticipantId,
      }))
    );

    const participantById = new Map(participants.map((p) => [p.id, p]));
    const batchHashes = new Set<string>();
    const assignmentsToSave: Array<{
      giverId: string;
      receiverId: string;
      revealCodeHash: string;
    }> = [];
    const slips: DrawCodeSlipDto[] = [];

    for (const pair of pairs) {
      const { code, hash } = await generateUniqueRevealCode(
        authEvent.id,
        batchHashes
      );
      assignmentsToSave.push({
        giverId: pair.giverId,
        receiverId: pair.receiverId,
        revealCodeHash: hash,
      });

      const giver = participantById.get(pair.giverId)!;
      // Never include receiverId in slips returned to organiser!
      slips.push({
        participantId: giver.id,
        participantName: giver.name,
        avatar: giver.avatar,
        revealCode: code,
      });
    }

    try {
      await assignmentRepository.saveDrawAtomically(
        authEvent.id,
        assignmentsToSave
      );
    } catch (err) {
      if (err instanceof Error && err.message === "ALREADY_DRAWN") {
        throw new ServiceError(
          "Names have already been drawn for this event",
          409,
          "ALREADY_DRAWN"
        );
      }
      throw err;
    }

    // Sort slips alphabetically for clean organiser distribution
    slips.sort((a, b) => a.participantName.localeCompare(b.participantName));

    return {
      eventSlug: authEvent.slug,
      slips,
    };
  },

  async resetDraw(
    slug: string,
    organiserToken: string | null,
    userId: string | null = null
  ): Promise<void> {
    const authEvent = await eventService.verifyOrganiser(
      slug,
      organiserToken,
      userId
    );
    await assignmentRepository.resetDrawAtomically(authEvent.id);
  },
};
