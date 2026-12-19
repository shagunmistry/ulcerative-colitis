"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { EntryForm, localISODate } from "./EntryForm";
import { HistoryChart } from "./HistoryChart";
import { TrendSummary } from "./TrendSummary";
import { redFlags } from "@/lib/tracker/derive";
import { clearEntries, loadEntries, saveEntries } from "@/lib/tracker/store";
import type { Entry } from "@/lib/tracker/types";

export function Tracker() {
  // Entries load in useEffect, never during prerender — localStorage does not
  // exist at build time and the first paint must be the empty state anyway.
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [today, setToday] = useState("");

  useEffect(() => {
    setToday(localISODate());
    try {
      setEntries(loadEntries(window.localStorage));
    } catch {
      setEntries([]);
    }
    setLoaded(true);
  }, []);

  const flags = useMemo(() => redFlags(entries), [entries]);
  const todays = today ? entries.find((e) => e.date === today) ?? null : null;

  const save = (entry: Entry) => {
    setEntries((list) => {
      const next = [...list.filter((e) => e.date !== entry.date), entry].sort((a, b) =>
        a.date < b.date ? -1 : a.date > b.date ? 1 : 0,
      );
      try {
        saveEntries(window.localStorage, next);
      } catch {
        // Storage can be unavailable (private browsing); state still updates.
      }
      return next;
    });
  };

  const clearAll = () => {
    if (!window.confirm("Delete every tracked day on this device? This cannot be undone.")) return;
    try {
      clearEntries(window.localStorage);
    } catch {
      // Same tolerance as save.
    }
    setEntries([]);
  };

  const dayCount = entries.length;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0 space-y-6">
        {flags.length > 0 && (
          <section
            aria-label="Urgent — read this now"
            className="panel border-[var(--source)] p-5 text-[var(--source)]"
          >
            <h2 className="display text-2xl">Your recent days match NHS warning signs</h2>
            <p className="mt-2">The NHS says get help if you have:</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {flags.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className="mt-3">
              <Link href="/urgent" className="underline underline-offset-4">
                When to get help now
              </Link>
            </p>
          </section>
        )}

        <section className="panel p-5">
          <h2 className="display mb-3 text-2xl">{todays ? "Update today" : "Today\u2019s check-in"}</h2>
          {loaded && today ? (
            <EntryForm today={today} existing={todays} onSave={save} />
          ) : (
            <p className="text-sm text-[var(--ink-soft)]">Loading…</p>
          )}
        </section>

        <section className="panel p-5">
          <h2 className="display mb-3 text-2xl">The last 30 days</h2>
          <HistoryChart entries={entries} />
        </section>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
        <section className="panel space-y-3 p-5">
          <h2 className="display text-2xl">Trends</h2>
          <TrendSummary entries={entries} />
        </section>

        <section className="panel space-y-3 p-5">
          <h2 className="display text-2xl">Your data</h2>
          <p className="text-sm text-[var(--ink-soft)]">
            Kept on this device only. Nothing is sent anywhere. {dayCount} {dayCount === 1 ? "day" : "days"}{" "}
            recorded.
          </p>
          <button type="button" className="button w-full" onClick={clearAll} disabled={dayCount === 0}>
            Clear all my data
          </button>
        </section>
      </aside>
    </div>
  );
}
