"use client";

import { useEffect, useState } from "react";

export function useCurrentYear(fallbackYear = 2026): number {
  const [year, setYear] = useState(fallbackYear);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        setYear(new Date().getFullYear());
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return year;
}
