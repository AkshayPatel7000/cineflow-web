import React from "react";
import type { Metadata } from "next";
import { SettingsClient } from "@/components/pages/SettingsClient";

export const metadata: Metadata = {
  title: "Settings",
  description:
    "Customize CineFlow theme, playback preferences, and manage local cache and watch history.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/settings" },
};

export default function SettingsPage() {
  return <SettingsClient />;
}
