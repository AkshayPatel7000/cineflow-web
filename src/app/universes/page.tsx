import type { Metadata } from "next";
import React, { Suspense } from "react";
import { UniversesClient } from "@/components/pages/UniversesClient";
import { LoadingState } from "@/components/StateViews";

export const metadata: Metadata = {
  title: "Shared Universes & Chronology",
  description:
    "Explore shared movie and TV universes in chronological story order or release order, including MCU, Star Wars, The Conjuring, Monsterverse, DCEU, X-Men, and more.",
};

export default function UniversesPage() {
  return (
    <Suspense fallback={<LoadingState message="Loading shared universes…" />}>
      <UniversesClient />
    </Suspense>
  );
}
