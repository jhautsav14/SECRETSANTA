import { Suspense } from "react";
import { WishlistView } from "@/components/wishlist/WishlistView";
import { Skeleton } from "@/components/ui/Badge";

export default function WishlistPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 pt-6 space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      }
    >
      <WishlistView />
    </Suspense>
  );
}
