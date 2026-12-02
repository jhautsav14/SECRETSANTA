import { Suspense } from "react";
import { connection } from "next/server";
import { CreateEventWizard } from "@/components/event/CreateEventWizard";
import { userService } from "@/services/user.service";

async function CreateEventContent() {
  await connection();
  const user = await userService.getCurrentUser();
  return <CreateEventWizard initialUser={user} />;
}

export default function CreateEventPage() {
  return (
    <Suspense fallback={<CreateEventWizard initialUser={null} />}>
      <CreateEventContent />
    </Suspense>
  );
}
