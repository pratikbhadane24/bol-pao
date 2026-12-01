"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { parseLang } from "@/content";
import { OnboardingView } from "@/features/onboarding/OnboardingView";

function OnboardInner() {
  const params = useSearchParams();
  const kind = params.get("kind") === "stroke" ? "stroke" : "child";
  return <OnboardingView kind={kind} lang={parseLang(params.get("lang"))} />;
}

export default function OnboardPage() {
  return (
    <Suspense>
      <OnboardInner />
    </Suspense>
  );
}
