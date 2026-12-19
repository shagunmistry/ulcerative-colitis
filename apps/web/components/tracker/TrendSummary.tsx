"use client";

import { sourceUrl } from "@uc/evidence";
import { External } from "@/components/External";
import { SELF_CHECK_SOURCE, selfCheck, summarise } from "@/lib/tracker/derive";
import type { Entry } from "@/lib/tracker/types";

const BLOOD_WORD = ["none", "trace", "lots"] as const;
const PAIN_WORD = ["none", "mild", "moderate", "severe"] as const;

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function TrendSummary({ entries }: { entries: Entry[] }) {
  const { avgStools, worstBlood, avgPain, trend } = summarise(entries);
  const { score, label } = selfCheck(entries);

  if (entries.length === 0) {
    return (
      <p className="text-sm text-[var(--ink-soft)]">
        Trends appear here after a few days of check-ins.
      </p>
    );
  }

  const trendText =
    trend === "better"
      ? "you are trending better"
      : trend === "worse"
        ? "you are trending worse"
        : trend === "flat"
          ? "your trend is holding steady"
          : "there is not enough data yet to call a trend";

  return (
    <div className="space-y-3">
      <p>
        In the last 30 days: about <span className="timecode">{round1(avgStools)}</span> stools a day, worst
        bleeding was <em>{BLOOD_WORD[worstBlood]}</em>, pain averaged{" "}
        <em>{PAIN_WORD[Math.min(3, Math.round(avgPain))]}</em>; {trendText}.
      </p>
      <div className="border-t border-[var(--rule)] pt-3">
        <p>
          Self-check score:{" "}
          <span className="timecode">{score === null ? "—" : `${score} of 6`}</span>
        </p>
        <p className="mt-1 text-sm text-[var(--signal)]">{label}</p>
        <p className="mt-2 text-sm">
          Source:{" "}
          <External href={sourceUrl(SELF_CHECK_SOURCE)}>{SELF_CHECK_SOURCE.title}</External>{" "}
          <span className="text-[var(--ink-soft)]">
            {SELF_CHECK_SOURCE.journal}, <span className="timecode">{SELF_CHECK_SOURCE.year}</span>
          </span>
        </p>
      </div>
    </div>
  );
}
