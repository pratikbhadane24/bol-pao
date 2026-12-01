"use client";

import { AnimatedEmoji } from "@/components/AnimatedEmoji";

export function StarBurst({ stars }: { readonly stars: number }) {
  return (
    <div className="flex flex-wrap justify-center gap-2" aria-label={`${stars} stars`}>
      {Array.from({ length: stars }, (_, i) => (
        <AnimatedEmoji key={i} code="2b50" label="star" size={48} />
      ))}
    </div>
  );
}
