import Link from "next/link";
import { ArrowLeft, Compass, Sprout } from "lucide-react";
import { Button } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-3xl bg-mist text-forest">
        <Compass className="h-8 w-8" />
      </span>
      <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-leaf">404 · Not found</p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-forest">This field is empty</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-ink/55">
        The page you are looking for may have been sold, moved or never planted. Head back to the marketplace to find
        fresh harvests.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button href="/marketplace">
          <Sprout className="h-4 w-4" /> Browse marketplace
        </Button>
        <Button href="/" variant="secondary">
          <ArrowLeft className="h-4 w-4" /> Back home
        </Button>
      </div>
      <p className="mt-6 text-xs text-ink/40">
        Need help? <Link href="/about" className="font-semibold text-leaf hover:underline">Read about CropConnect</Link>
      </p>
    </div>
  );
}
