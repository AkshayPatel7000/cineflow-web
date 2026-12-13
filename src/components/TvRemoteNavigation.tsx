"use client";

import { useEffect } from "react";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function isVisible(el: HTMLElement): boolean {
  if (!el || !el.isConnected) return false;
  if (el.getAttribute("aria-disabled") === "true") return false;
  const style = window.getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function isEditableInput(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag === "INPUT") {
    const type = ((el as HTMLInputElement).type || "text").toLowerCase();
    return ["text", "search", "url", "email", "password", "number", "tel"].includes(type);
  }
  return (el as HTMLElement).isContentEditable;
}

function getActiveScope(): HTMLElement {
  const dialogs = document.querySelectorAll<HTMLElement>(
    '[role="dialog"], section.player-panel'
  );
  if (dialogs.length > 0) {
    return dialogs[dialogs.length - 1];
  }
  return document.body;
}

function findNextFocusable(
  current: HTMLElement | null,
  direction: "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight"
): HTMLElement | null {
  const scope = getActiveScope();
  const candidates = Array.from(
    scope.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  ).filter(isVisible);

  if (!candidates.length) return null;
  if (!current || !scope.contains(current)) return candidates[0];

  const curRect = current.getBoundingClientRect();
  const curCx = curRect.left + curRect.width / 2;
  const curCy = curRect.top + curRect.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const el of candidates) {
    if (el === current) continue;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const dx = cx - curCx;
    const dy = cy - curCy;

    let primary = 0;
    let secondary = 0;

    if (direction === "ArrowRight") {
      if (dx <= 8) continue;
      primary = dx;
      secondary = Math.abs(dy);
    } else if (direction === "ArrowLeft") {
      if (dx >= -8) continue;
      primary = -dx;
      secondary = Math.abs(dy);
    } else if (direction === "ArrowDown") {
      if (dy <= 8) continue;
      primary = dy;
      secondary = Math.abs(dx);
    } else if (direction === "ArrowUp") {
      if (dy >= -8) continue;
      primary = -dy;
      secondary = Math.abs(dx);
    }

    const score = primary + secondary * 2.4;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  return best;
}

export function TvRemoteNavigation() {
  useEffect(() => {
    const ua = navigator.userAgent || "";
    const isTv =
      /Web0S|webOS|SmartTV|SMART-TV|Tizen|Android TV|GoogleTV/i.test(ua) ||
      Boolean((window as unknown as { webOS?: unknown }).webOS) ||
      new URLSearchParams(window.location.search).get("tv") === "1";

    if (isTv) {
      document.documentElement.dataset.tv = "true";
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement as HTMLElement | null;

      // LG webOS Back key (461) or BrowserBack
      if (e.keyCode === 461 || e.key === "GoBack" || e.key === "BrowserBack") {
        e.preventDefault();
        const closeBtn = document.querySelector<HTMLElement>(
          '.player-back-btn, [aria-label="Close trailer"], [aria-label="Close search"]'
        );
        if (closeBtn) {
          closeBtn.click();
        } else if (window.history.length > 1) {
          window.history.back();
        }
        return;
      }

      if (
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight"
      ) {
        // Allow left/right caret movement inside text inputs unless at edges
        if (isEditableInput(active)) {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") return;
          // For Up/Down from an input, allow moving out to surrounding UI
        }

        const next = findNextFocusable(active, e.key);
        if (next) {
          e.preventDefault();
          next.focus({ preventScroll: true });
          next.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return null;
}
