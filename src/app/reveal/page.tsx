import { Suspense } from "react";
import { RevealExperience } from "@/components/santa/RevealExperience";
import { Skeleton } from "@/components/ui/Badge";

export default function RevealPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 pt-6 space-y-4">
          <Skeleton className="h-52 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <RevealExperience />
    </Suspense>
  );
}
