"use client";

import { getSource, MEDICINE_PROFILES, resultsFor, sourceUrl, type History } from "@uc/evidence";
import { useState } from "react";
import { External } from "./External";

const CHOICES: { value: History; label: string }[] = [
  { value: "all", label: "Show everyone in the trials" },
  { value: "naive", label: "I have never had an anti-TNF medicine (such as infliximab or adalimumab)" },
  { value: "failed", label: "An anti-TNF medicine did not work, stopped working or caused problems" },
];

export function MedicineResults({ history }: { history: History }) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {MEDICINE_PROFILES.map((medicine) => {
        const { results, gap } = resultsFor(medicine, history);
        return (
          <section key={medicine.id} aria-label={`${medicine.name} results`} className="panel p-5">
            <h3 className="display text-2xl">
              {medicine.name} <span className="text-base text-[var(--ink-soft)]">({medicine.brand})</span>
            </h3>
            <p className="mt-2 text-sm text-[var(--ink-soft)]">{medicine.given}</p>
            {gap && <p className="mt-4 border-l-2 border-[var(--signal)] pl-3 text-sm text-[var(--signal)]">{gap}</p>}
            <ul className="mt-4 divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
              {results.map((r) => (
                <li key={r.week} className="py-4">
                  <p className="slug">
                    {r.measure}, week <span className="timecode">{r.week}</span>
                  </p>
                  <p className="mt-1">
                    <strong className="timecode text-2xl">{r.quoted[0].replace(" percent", "%")}</strong> on the medicine,{" "}
                    <span className="timecode">{r.quoted[1].replace(" percent", "%")}</span> on placebo
                  </p>
                  <p className="mt-1 text-sm text-[var(--ink-soft)]">{r.counted}.</p>
                  <p className="mt-1 text-sm">
                    <External href={sourceUrl(getSource(r.sourceId))}>Source</External>
                  </p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export function MedicineCompare() {
  const [history, setHistory] = useState<History>("all");
  return (
    <>
      <fieldset className="mb-6 max-w-prose">
        <legend className="font-medium">What have you already tried?</legend>
        {CHOICES.map((choice) => (
          <label key={choice.value} className="mt-2 flex items-start gap-3">
            <input
              type="radio"
              name="history"
              className="mt-1.5"
              checked={history === choice.value}
              onChange={() => setHistory(choice.value)}
            />
            <span>{choice.label}</span>
          </label>
        ))}
        <p className="mt-3 text-sm text-[var(--ink-soft)]">Your choice stays on this page. It is not saved or sent.</p>
        <noscript>
          <p className="mt-3 text-sm text-[var(--signal)]">
            Changing this needs JavaScript. The results shown are for everyone in the trials.
          </p>
        </noscript>
      </fieldset>
      <div aria-live="polite">
        <MedicineResults history={history} />
      </div>
    </>
  );
}
