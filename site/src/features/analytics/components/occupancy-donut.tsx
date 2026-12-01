"use client";

import { OCCUPANCY_LABELS } from "@/lib/transit/transit-labels";
import type { Occupancy } from "@/lib/transit/transit-schemas";

import type { OccupancyCounts } from "../schemas/analytics-schemas";

const RADIUS = 52;
const STROKE = 18;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 2;

const SEGMENTS: { key: keyof OccupancyCounts; status: Occupancy; className: string; dot: string }[] = [
  { key: "available", status: "available", className: "stroke-success", dot: "bg-success" },
  { key: "nearlyFull", status: "nearly_full", className: "stroke-warning", dot: "bg-warning" },
  { key: "full", status: "full", className: "stroke-destructive", dot: "bg-destructive" },
];

export function OccupancyDonut({ counts, unit = "trips" }: { counts: OccupancyCounts; unit?: string }) {
  const total = counts.available + counts.nearlyFull + counts.full;
  const percent = (value: number) => (total === 0 ? 0 : Math.round((value / total) * 1000) / 10);
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <svg viewBox="0 0 140 140" className="size-44 shrink-0 -rotate-90" role="img" aria-label={`Occupancy distribution of ${total} ${unit}`}>
        <circle cx="70" cy="70" r={RADIUS} fill="none" strokeWidth={STROKE} className="stroke-muted" />
        {total > 0
          ? SEGMENTS.map((segment) => {
              const value = counts[segment.key];
              const length = (value / total) * CIRCUMFERENCE;
              const visible = Math.max(0, length - (value === total ? 0 : GAP));
              const dash = `${visible} ${CIRCUMFERENCE - visible}`;
              const element =
                value > 0 ? (
                  <circle
                    key={segment.key}
                    cx="70"
                    cy="70"
                    r={RADIUS}
                    fill="none"
                    strokeWidth={STROKE}
                    className={segment.className}
                    strokeDasharray={dash}
                    strokeDashoffset={-offset}
                  >
                    <title>{`${OCCUPANCY_LABELS[segment.status].label}: ${value} ${unit} (${percent(value)}%)`}</title>
                  </circle>
                ) : null;
              offset += length;
              return element;
            })
          : null}
        <g className="rotate-90" style={{ transformOrigin: "70px 70px" }}>
          <text x="70" y="68" textAnchor="middle" className="fill-foreground text-[22px] font-bold">
            {total}
          </text>
          <text x="70" y="86" textAnchor="middle" className="fill-muted-foreground text-[10px]">
            {unit}
          </text>
        </g>
      </svg>
      <ul className="grid w-full gap-2 text-sm">
        {SEGMENTS.map((segment) => (
          <li key={segment.key} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <span aria-hidden className={`size-2.5 rounded-full ${segment.dot}`} />
              {OCCUPANCY_LABELS[segment.status].label}
            </span>
            <span className="tabular-nums">
              <span className="font-semibold">{counts[segment.key]}</span>
              <span className="ml-2 text-muted-foreground">{percent(counts[segment.key])}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
