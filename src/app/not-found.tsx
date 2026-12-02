import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 pt-10">
      <Card tone="white" className="text-center space-y-4">
        <div className="relative w-36 h-36 mx-auto rounded-[28px] overflow-hidden shadow-clay-soft bg-warm-blush">
          <Image
            src="/illustrations/mystery-gift-box.jpg"
            alt="Gift box"
            fill
            sizes="144px"
            className="object-cover"
          />
        </div>
        <Badge tone="coral">404 · Not Found</Badge>
        <h1 className="font-display text-4xl tracking-wide text-dark-cocoa">
          Santa couldn&apos;t find that page
        </h1>
        <p className="text-sm text-dark-cocoa/70">
          The event link may be misspelled or no longer exists.
        </p>
        <Link href="/" className="block pt-1">
          <Button fullWidth>Back to Home</Button>
        </Link>
      </Card>
    </div>
  );
}
