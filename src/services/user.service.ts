import type { User as SupabaseUser } from "@supabase/supabase-js";
import { unstable_rethrow } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { userRepository } from "@/repositories/user.repository";
import type { EventStatus } from "@/types";

export interface AuthenticatedUserDto {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
}

export interface UserEventSummaryDto {
  id: string;
  name: string;
  slug: string;
  eventDate: string;
  giftBudget: number;
  currency: string;
  status: EventStatus;
  participantCount: number;
  isHost: boolean;
  isParticipant: boolean;
  myParticipantName: string | null;
  myAvatar: string | null;
}

function extractUserProfile(sbUser: SupabaseUser) {
  const meta = (sbUser.user_metadata ?? {}) as Record<string, unknown>;
  const fullName =
    (typeof meta.full_name === "string" && meta.full_name) ||
    (typeof meta.name === "string" && meta.name) ||
    sbUser.email?.split("@")[0] ||
    "Secret Santa";
  const avatarUrl =
    (typeof meta.avatar_url === "string" && meta.avatar_url) ||
    (typeof meta.picture === "string" && meta.picture) ||
    null;

  return {
    id: sbUser.id,
    email: sbUser.email || `${sbUser.id}@users.local`,
    name: fullName,
    avatarUrl,
  };
}

export const userService = {
  async syncSupabaseUser(
    sbUser: SupabaseUser
  ): Promise<AuthenticatedUserDto> {
    const profile = extractUserProfile(sbUser);
    return userRepository.upsertUser(profile);
  },

  async getCurrentUser(): Promise<AuthenticatedUserDto | null> {
    try {
      const supabase = await createSupabaseServerClient();
      // Fast local JWT verification via JWKS before hitting remote Auth API
      const { data: claimsData } = await supabase.auth.getClaims();
      const sub = claimsData?.claims?.sub;
      if (typeof sub === "string" && sub) {
        const existing = await userRepository.findById(sub);
        if (existing) return existing;
      }

      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) return null;
      const existing = await userRepository.findById(data.user.id);
      if (existing) return existing;
      return this.syncSupabaseUser(data.user);
    } catch (err) {
      unstable_rethrow(err);
      return null;
    }
  },

  async listMyEvents(userId: string): Promise<UserEventSummaryDto[]> {
    const rows = await userRepository.findEventsForUser(userId);
    return rows.map((row) => {
      const myParticipant = row.participants[0] ?? null;
      return {
        id: row.id,
        name: row.name,
        slug: row.slug,
        eventDate: row.eventDate.toISOString(),
        giftBudget: row.giftBudget,
        currency: row.currency,
        status: row.status as EventStatus,
        participantCount: row._count.participants,
        isHost: row.hostUserId === userId,
        isParticipant: Boolean(myParticipant),
        myParticipantName: myParticipant?.name ?? null,
        myAvatar: myParticipant?.avatar ?? null,
      };
    });
  },
};
