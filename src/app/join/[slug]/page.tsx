import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { eventService } from "@/services/event.service";
import { participantService } from "@/services/participant.service";
import { userService } from "@/services/user.service";
import { getParticipantTokenFromCookies } from "@/lib/security/tokens";
import { JoinEventForm } from "@/components/event/JoinEventForm";
import { Skeleton } from "@/components/ui/Badge";

async function JoinEventContent({
  paramsPromise,
  searchParamsPromise,
}: {
  paramsPromise: Promise<{ slug: string }>;
  searchParamsPromise: Promise<{ code?: string | string[] }>;
}) {
  await connection();
  const [{ slug }, resolvedSearch] = await Promise.all([
    paramsPromise,
    searchParamsPromise,
  ]);
  const rawCode = Array.isArray(resolvedSearch.code)
    ? resolvedSearch.code[0] ?? ""
    : resolvedSearch.code ?? "";
  const urlJoinCode = rawCode.trim().replace(/\D/g, "").slice(0, 4);

  const [event, currentUser] = await Promise.all([
    eventService.getPublicEventBySlug(slug),
    userService.getCurrentUser(),
  ]);

  if (!event) {
    notFound();
  }

  const [partToken, initialCodeVerified] = await Promise.all([
    getParticipantTokenFromCookies(event.id),
    event.requiresJoinCode && urlJoinCode.length === 4
      ? participantService.verifyJoinCode(slug, urlJoinCode)
      : Promise.resolve(!event.requiresJoinCode),
  ]);

  const session = await participantService.getSessionByAccessToken(partToken);

  let existingParticipant: { name: string; avatar: string } | null =
    session && session.eventId === event.id
      ? { name: session.name, avatar: session.avatar }
      : null;

  if (!existingParticipant && currentUser) {
    const byUser = await participantService.findParticipantInEventByUserId(
      event.id,
      currentUser.id
    );
    if (byUser) {
      existingParticipant = { name: byUser.name, avatar: byUser.avatar };
    }
  }

  // User already authenticated & joined -> go straight to the event dashboard with zero extra clicks
  if (currentUser && existingParticipant) {
    redirect(`/event/${encodeURIComponent(slug)}`);
  }

  return (
    <JoinEventForm
      event={event}
      currentUser={currentUser}
      existingParticipant={existingParticipant}
      initialJoinCode={urlJoinCode}
      initialCodeVerified={initialCodeVerified}
    />
  );
}

export default function JoinEventBySlugPage({
  params,
  searchParams,
}: PageProps<"/join/[slug]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 pt-6 space-y-4">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      }
    >
      <JoinEventContent
        paramsPromise={params}
        searchParamsPromise={searchParams}
      />
    </Suspense>
  );
}
