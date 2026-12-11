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

export function useDebouncedValue<T>(value: T, delayMs = 350): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
