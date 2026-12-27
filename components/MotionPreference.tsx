"use client";

import { useEffect } from "react";

export const MOTION_KEY = "civictrack-motion";

export function applyMotion(reduced: boolean) {
  if (reduced) document.documentElement.dataset.motion = "reduced";
  else delete document.documentElement.dataset.motion;
}

export default function MotionPreference() {
  useEffect(() => {
    try {
      applyMotion(localStorage.getItem(MOTION_KEY) === "reduced");
    } catch {
      // Storage can be unavailable; the system setting still applies.
    }
  }, []);
  return null;
}
