"use client";

import { useEffect, useState } from "react";
import { withBasePath } from "@/lib/client";
import { cn } from "@/lib/utils";

export function SmartImage({
  src,
  alt,
  className,
  fallback = "/assets/fallback-crop.svg",
  eager = false
}: {
  src?: string | null;
  alt: string;
  className?: string;
  fallback?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const resolved = withBasePath(!src || failed ? fallback : src);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolved}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => {
        if (!failed) setFailed(true);
      }}
      className={cn("h-full w-full object-cover", className)}
    />
  );
}
