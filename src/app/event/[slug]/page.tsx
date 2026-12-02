import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { eventService } from "@/services/event.service";
import { participantService } from "@/services/participant.service";
import { revealService } from "@/services/reveal.service";
import { userService } from "@/services/user.service";
import {
  getOrganiserTokenFromCookies,
  getParticipantTokenFromCookies,
} from "@/lib/security/tokens";
import { EventDashboard } from "@/components/event/EventDashboard";
import { Skeleton } from "@/components/ui/Badge";

async function EventDashboardLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await paramsPromise;
  const [event, currentUser] = await Promise.all([
    eventService.getPublicEventBySlug(slug),
    userService.getCurrentUser(),
  ]);
  if (!event) {
    notFound();
  }

  const [orgToken, partToken] = await Promise.all([
    getOrganiserTokenFromCookies(event.id),
    getParticipantTokenFromCookies(event.id),
  ]);

  const [orgContext, session, completedPairings, revealedMatch] =
    await Promise.all([
      eventService.getOrganiserContext(slug, orgToken, currentUser?.id ?? null),
      participantService.getSessionByAccessToken(partToken),
      event.status === "COMPLETED"
        ? eventService.getPublicCompletedPairings(slug)
        : Promise.resolve(null),
      event.status !== "OPEN"
        ? revealService.getAlreadyRevealedMatch(
            partToken,
            currentUser?.id ?? null,
            event.id
          )
        : Promise.resolve(null),
    ]);

  let currentParticipant =
    session && session.eventId === event.id
      ? {
          id: session.id,
          name: session.name,
          avatar: session.avatar,
        }
      : null;

  if (!currentParticipant && currentUser) {
    const byUser = await participantService.findParticipantInEventByUserId(
      event.id,
      currentUser.id
    );
    if (byUser) {
      currentParticipant = {
        id: byUser.id,
        name: byUser.name,
        avatar: byUser.avatar,
      };
    }
  }

  return (
    <EventDashboard
      initialEvent={event}
      initialIsOrganiser={orgContext.isOrganiser}
      initialShareJoinCode={orgContext.shareJoinCode}
      initialParticipant={currentParticipant}
      initialPairings={completedPairings}
      initialRevealedMatch={revealedMatch}
      currentUser={currentUser}
    />
  );
}

export default function EventDashboardPage({
  params,
}: PageProps<"/event/[slug]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl px-4 pt-6 space-y-4">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      }
    >
      <EventDashboardLoader paramsPromise={params} />
    </Suspense>
  );
}
