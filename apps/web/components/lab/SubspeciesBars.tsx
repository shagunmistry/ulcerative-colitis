"use client";

import { useState } from "react";
import { rowLabel, type SubspeciesRow } from "@/lib/lab/subspecies";

const count = (value: number) => value.toLocaleString("en-US");

/**
 * The abundance figure: one horizontal bar per subspecies, with the overlap and
 * ANI shown on hover, on keyboard focus or pinned by a click. Plain HTML and CSS,
 * so the number on screen is read from the committed table and nothing is fetched.
 */
export function SubspeciesBars({
  rows,
  total,
  assignedFraction,
  shown = 32,
}: {
  rows: SubspeciesRow[];
  total: number;
  assignedFraction: number;
  shown?: number;
}) {
  const [pinned, setPinned] = useState<string | null>(null);
  const charted = rows.slice(0, shown);
  const largest = Math.max(...charted.map((row) => row.fraction));

  return (
    <figure className="mt-6">
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[var(--ink-soft)]">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-5 rounded-sm bg-[var(--source)]" aria-hidden="true" />
          Species name known
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-5 rounded-sm bg-[var(--signal)]" aria-hidden="true" />
          No species name (UHGG cluster)
        </span>
      </div>
      <p className="slug mt-2 text-[var(--ink-soft)]">
        Hover or focus a bar for the overlap and ANI; tap it to pin them.
      </p>

      <ol className="mt-5 grid gap-y-3 lg:grid-cols-2 lg:gap-x-10">
        {charted.map((row, index) => {
          const rank = index + 1;
          const tip = `subspecies-tip-${rank}`;
          const isPinned = pinned === row.cluster;
          const percent = (row.fraction * 100).toFixed(2);
          const width = Math.max((row.fraction / largest) * 100, 1.5);
          return (
            <li key={row.cluster} className="group relative">
              <button
                type="button"
                onClick={() => setPinned(isPinned ? null : row.cluster)}
                aria-expanded={isPinned}
                aria-controls={tip}
                aria-label={`Rank ${rank}: ${rowLabel(row)}, ${percent}% of the sample, ${count(
                  row.intersectBp,
                )} base pairs overlapped at containment ANI ${row.ani.toFixed(3)}. Activate to pin these details.`}
                className="block w-full cursor-pointer rounded-sm text-left"
              >
                <span className="flex items-baseline gap-2">
                  <span className="timecode w-5 shrink-0 text-right text-[0.7rem] text-[var(--ink-soft)]">
                    {rank}
                  </span>
                  <span
                    className={`min-w-0 flex-1 text-sm leading-snug ${
                      row.species ? "" : "text-[var(--ink-soft)]"
                    }`}
                  >
                    {rowLabel(row)}
                  </span>
                  <span className="timecode shrink-0 text-sm">{percent}%</span>
                </span>
                <span className="mt-1 flex pl-7">
                  <span className="h-2 w-full overflow-hidden rounded-sm bg-[var(--surface-2)]">
                    <span
                      className="block h-full rounded-sm"
                      style={{
                        width: `${width}%`,
                        backgroundColor: row.species ? "var(--source)" : "var(--signal)",
                      }}
                    />
                  </span>
                </span>
              </button>
              <div
                id={tip}
                role="tooltip"
                className={`pointer-events-none absolute bottom-full right-0 z-20 mb-1 w-[15rem] max-w-full border border-[var(--rule)] bg-[var(--paper-deep)] p-3 shadow-lg ${
                  isPinned ? "block" : "hidden group-hover:block group-focus-within:block"
                }`}
              >
                <p className="text-sm leading-snug">{rowLabel(row)}</p>
                <p className="slug mt-1 text-[var(--ink-soft)]">
                  Overlap: <span className="timecode text-[var(--ink)]">{count(row.intersectBp)} bp</span>
                </p>
                <p className="slug text-[var(--ink-soft)]">
                  Containment ANI: <span className="timecode text-[var(--ink)]">{row.ani.toFixed(3)}</span>
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      <figcaption className="mt-5 max-w-prose text-sm text-[var(--ink-soft)]">
        The {charted.length} most abundant of <span className="timecode">{count(total)}</span> subspecies. Bar length is{" "}
        <span className="timecode">f_unique_weighted</span>: an abundance-weighted share of the sample&rsquo;s k-mers
        that sourmash assigned uniquely to that entry. Percentages do not add to 100%: only{" "}
        {(assignedFraction * 100).toFixed(1)}% of the sample matched the catalogue at this threshold.
      </figcaption>
    </figure>
  );
}
