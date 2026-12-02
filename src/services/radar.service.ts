import { z } from "zod";
import { eventRepository } from "@/repositories/event.repository";
import { participantRepository } from "@/repositories/participant.repository";
import { hashAccessToken } from "@/lib/security/tokens";
import { ServiceError } from "./errors";

const RADAR_RADIUS_KM = 2;
const ACTIVE_WINDOW_MS = 15 * 60 * 1000;

export const radarPingSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

function getDistanceBucket(km: number): string {
  if (km <= 0.3) return "Within 300 m";
  if (km <= 0.75) return "Within 750 m";
  if (km <= 1.2) return "Within 1.2 km";
  return "Within 2 km";
}

export interface RadarStatusDto {
  sharing: boolean;
  radiusKm: number;
  santaNearby: boolean;
  santaDistanceBucket: string | null;
  santaSharingLocation: boolean;
  nearbySantasCount: number;
  activeSharersCount: number;
  isDrawn: boolean;
  updatedAt: string;
}

async function resolveParticipantId(
  slug: string,
  participantToken: string | null,
  userId: string | null
) {
  const event = await eventRepository.findEventAuthBySlug(slug);
  if (!event) {
    throw new ServiceError("Event not found", 404, "EVENT_NOT_FOUND");
  }

  let participantId: string | null = null;

  if (participantToken) {
    const session = await participantRepository.findByAccessTokenHash(
      hashAccessToken(participantToken)
    );
    if (session && session.eventId === event.id) {
      participantId = session.id;
    }
  }

  if (!participantId && userId) {
    const byUser = await participantRepository.findInEventByUserId(
      event.id,
      userId
    );
    if (byUser) {
      participantId = byUser.id;
    }
  }

  if (!participantId) {
    throw new ServiceError(
      "Join this event first to use Santa Radar",
      403,
      "PARTICIPANT_REQUIRED"
    );
  }

  return { event, participantId };
}

export const radarService = {
  async pingRadar(
    slug: string,
    coords: { lat: number; lng: number },
    participantToken: string | null,
    userId: string | null
  ): Promise<RadarStatusDto> {
    const { event, participantId } = await resolveParticipantId(
      slug,
      participantToken,
      userId
    );

    const activeSince = new Date(Date.now() - ACTIVE_WINDOW_MS);

    const [, activeSharers, assignedGiverId] = await Promise.all([
      participantRepository.updateLocation(participantId, {
        shareLocation: true,
        lastLat: coords.lat,
        lastLng: coords.lng,
      }),
      participantRepository.listActiveLocationsByEventId(event.id, activeSince),
      event.status !== "OPEN"
        ? participantRepository.findAssignedGiverId(event.id, participantId)
        : Promise.resolve(null),
    ]);

    let santaNearby = false;
    let santaDistanceBucket: string | null = null;
    let santaSharingLocation = false;
    let nearbySantasCount = 0;

    for (const other of activeSharers) {
      if (other.id === participantId) continue;
      if (other.lastLat === null || other.lastLng === null) continue;

      const distKm = haversineKm(
        coords.lat,
        coords.lng,
        other.lastLat,
        other.lastLng
      );

      if (distKm <= RADAR_RADIUS_KM) {
        nearbySantasCount += 1;
      }

      if (assignedGiverId && other.id === assignedGiverId) {
        santaSharingLocation = true;
        if (distKm <= RADAR_RADIUS_KM) {
          santaNearby = true;
          santaDistanceBucket = getDistanceBucket(distKm);
        }
      }
    }

    return {
      sharing: true,
      radiusKm: RADAR_RADIUS_KM,
      santaNearby,
      santaDistanceBucket,
      santaSharingLocation,
      nearbySantasCount,
      activeSharersCount: activeSharers.filter((p) => p.id !== participantId)
        .length,
      isDrawn: event.status !== "OPEN",
      updatedAt: new Date().toISOString(),
    };
  },

  async stopRadar(
    slug: string,
    participantToken: string | null,
    userId: string | null
  ): Promise<void> {
    const { participantId } = await resolveParticipantId(
      slug,
      participantToken,
      userId
    );
    await participantRepository.updateLocation(participantId, {
      shareLocation: false,
    });
  },
};
