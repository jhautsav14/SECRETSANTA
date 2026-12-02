import { Suspense } from "react";
import { connection } from "next/server";
import { LandingView } from "@/components/landing/LandingView";
import { userService } from "@/services/user.service";

async function HomeContent() {
  await connection();
  const user = await userService.getCurrentUser();
  const events = user ? await userService.listMyEvents(user.id) : [];

  return <LandingView initialUser={user} initialEvents={events} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<LandingView initialUser={null} initialEvents={[]} />}>
      <HomeContent />
    </Suspense>
  );
}
