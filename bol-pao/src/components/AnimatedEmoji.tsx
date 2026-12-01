"use client";

import { useState } from "react";

const NOTO_BASE = "https://fonts.gstatic.com/s/e/notoemoji/latest";

export function codepointToChar(code: string): string {
  return String.fromCodePoint(...code.split("_").map((part) => Number.parseInt(part, 16)));
}

interface AnimatedEmojiProps {
  readonly code: string;
  readonly label: string;
  readonly size?: number;
}

export function AnimatedEmoji({ code, label, size = 160 }: AnimatedEmojiProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span role="img" aria-label={label} style={{ fontSize: size * 0.8, lineHeight: 1 }}>
        {codepointToChar(code)}
      </span>
    );
  }

  return (
    <picture>
      <source srcSet={`${NOTO_BASE}/${code}/512.webp`} type="image/webp" />
      <img
        src={`${NOTO_BASE}/${code}/512.gif`}
        alt={label}
        width={size}
        height={size}
        onError={() => setFailed(true)}
      />
    </picture>
  );
}
