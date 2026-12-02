export type EventStatus = "OPEN" | "DRAWN" | "COMPLETED";

export type WishlistPriority = "HIGH" | "MEDIUM" | "LOW";

export type AvatarId = string;

export interface PublicParticipantDto {
  id: string;
  eventId: string;
  name: string;
  avatar: AvatarId | string;
  giftPreferences: string | null;
  joinedAt: string;
  wishlistCount: number;
  hasRevealed?: boolean;
}

export interface PublicExclusionDto {
  id: string;
  eventId: string;
  participantId: string;
  excludedParticipantId: string;
  participantName: string;
  excludedParticipantName: string;
}

export interface PublicEventDto {
  id: string;
  name: string;
  slug: string;
  description: string;
  eventDate: string;
  participationDeadline: string | null;
  giftBudget: number;
  currency: string;
  maxParticipants: number;
  organiserName: string;
  status: EventStatus;
  allowWishlist: boolean;
  requiresJoinCode: boolean;
  createdAt: string;
  participantCount: number;
  participants: PublicParticipantDto[];
}

export interface CompletedPairingDto {
  giverName: string;
  giverAvatar: string;
  receiverName: string;
  receiverAvatar: string;
}

export interface PublicWishlistItemDto {
  id: string;
  participantId: string;
  title: string;
  description: string | null;
  productUrl: string | null;
  priority: WishlistPriority;
  createdAt: string;
}

export interface DrawCodeSlipDto {
  participantId: string;
  participantName: string;
  avatar: string;
  revealCode: string;
}

export interface RevealResultDto {
  eventId: string;
  eventName: string;
  eventSlug: string;
  eventDate: string;
  giftBudget: number;
  currency: string;
  allowWishlist: boolean;
  revealedAt: string;
  recipient: {
    id: string;
    name: string;
    avatar: string;
    giftPreferences: string | null;
    wishlistItems: PublicWishlistItemDto[];
  };
}
