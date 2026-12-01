"use client";

import { useState } from "react";

const TOKENS = ["success", "warning", "destructive", "info", "primary", "primary-strong", "muted-foreground"] as const;

export type MapColors = Record<(typeof TOKENS)[number], string>;

const FALLBACK: MapColors = {
  success: "#22b135",
  warning: "#f7a434",
  destructive: "#e5383f",
  info: "#1676ee",
  primary: "#fdc305",
  "primary-strong": "#916f01",
  "muted-foreground": "#6b7280",
};

function readColors(): MapColors {
  if (typeof document === "undefined") return FALLBACK;
  const style = getComputedStyle(document.documentElement);
  return Object.fromEntries(
    TOKENS.map((token) => [token, style.getPropertyValue(`--${token}`).trim() || FALLBACK[token]]),
  ) as MapColors;
}

export function useMapColors(): MapColors {
  const [colors] = useState(readColors);
  return colors;
}
