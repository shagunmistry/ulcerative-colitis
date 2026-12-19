"use client";

import type { Entry } from "@/lib/tracker/types";

/**
 * Inline-SVG trend chart: stools per day as the main line, pain as a dashed
 * overlay, orange dots on days with "lots" of blood. No chart dependency —
 * just scaled polylines over the last 30 entries.
 */

const W = 640;
const H = 220;
const PAD_X = 28;
const PAD_Y = 18;
const MAX_STOOLS = 20;
const MAX_PAIN = 3;

const BLOOD_WORD = ["none", "trace", "lots"] as const;

export function HistoryChart({ entries }: { entries: Entry[] }) {
  const shown = entries.slice(-30);
  if (shown.length === 0) {
    return (
      <p className="text-sm text-[var(--ink-soft)]">
        No days recorded yet — save a check-in and the chart appears here.
      </p>
    );
  }

  const n = shown.length;
  const innerW = W - PAD_X * 2;
  const innerH = H - PAD_Y * 2;
  const x = (i: number) => PAD_X + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const y = (v: number, max: number) => PAD_Y + innerH - (max === 0 ? 0 : (v / max) * innerH);

  const stoolsLine = shown.map((e, i) => `${x(i)},${y(e.stools, MAX_STOOLS)}`).join(" ");
  const painLine = shown.map((e, i) => `${x(i)},${y(e.pain, MAX_PAIN)}`).join(" ");
  const bloodDays = shown.map((e, i) => ({ e, i })).filter(({ e }) => e.blood === 2);

  const first = shown[0]!.date;
  const last = shown[n - 1]!.date;
  const label = `Stools per day over the last ${n} recorded ${n === 1 ? "day" : "days"} (${first} to ${last}), with a pain overlay and orange markers on days with lots of blood.`;

  return (
    <div>
      <div aria-hidden="true">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={label}
          className="w-full"
          style={{ color: "var(--ink)" }}
        >
          {/* gridlines at 0, 10, 20 stools */}
          {[0, 10, 20].map((v) => (
            <line
              key={v}
              x1={PAD_X}
              x2={W - PAD_X}
              y1={y(v, MAX_STOOLS)}
              y2={y(v, MAX_STOOLS)}
              style={{ stroke: "var(--rule)" }}
              strokeWidth={1}
            />
          ))}
          <polyline points={stoolsLine} fill="none" style={{ stroke: "var(--ink)" }} strokeWidth={2} />
          <polyline
            points={painLine}
            fill="none"
            style={{ stroke: "var(--ink-soft)" }}
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />
          {bloodDays.map(({ e, i }) => (
            <circle
              key={e.date}
              cx={x(i)}
              cy={y(e.stools, MAX_STOOLS)}
              r={5}
              style={{ fill: "var(--signal)" }}
            />
          ))}
          <text x={PAD_X} y={12} style={{ fill: "var(--ink-soft)" }} fontSize={11}>
            stools/day (solid) · pain (dashed) · blood = lots: orange dot
          </text>
          <text x={W - PAD_X} y={y(0, MAX_STOOLS) - 4} textAnchor="end" style={{ fill: "var(--ink-soft)" }} fontSize={11}>
            0
          </text>
          <text x={W - PAD_X} y={y(20, MAX_STOOLS) + 12} textAnchor="end" style={{ fill: "var(--ink-soft)" }} fontSize={11}>
            20
          </text>
        </svg>
      </div>
      {/* Screen-reader fallback: real rows, visually quiet but accessible. */}
      <table className="mt-3 w-full text-left text-sm">
        <caption className="sr-only">Recorded days used in the chart, newest last</caption>
        <thead className="text-[var(--ink-soft)]">
          <tr>
            <th scope="col" className="py-1 pr-4">Date</th>
            <th scope="col" className="py-1 pr-4">Stools</th>
            <th scope="col" className="py-1 pr-4">Blood</th>
            <th scope="col" className="py-1">Pain (0–3)</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((e) => (
            <tr key={e.date} className="border-t border-[var(--rule)]">
              <td className="timecode py-1 pr-4">{e.date}</td>
              <td className="py-1 pr-4">{e.stools}</td>
              <td className="py-1 pr-4">{BLOOD_WORD[e.blood]}</td>
              <td className="py-1">{e.pain}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
