"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { TOPICS, topicHref } from "@uc/evidence";
import {
  clearItems,
  deserialize,
  loadItems,
  MEDS_KEY,
  QUESTIONS_KEY,
  saveItems,
  serialize,
} from "@/lib/appointment/store";
import type { Med, Question } from "@/lib/appointment/types";
import { clearEntries, loadEntries, saveEntries } from "@/lib/tracker/store";
import { summarise } from "@/lib/tracker/derive";
import type { Entry } from "@/lib/tracker/types";

const topic = (id: string) => topicHref(TOPICS.find((t) => t.id === id)!);

/**
 * Suggested questions are navigation aids, not claims: each links to the
 * site's own topic anchor so the patient can read up before asking.
 */
export const SUGGESTED_QUESTIONS: Array<{ text: string; href: string }> = [
  { text: "What is my current extent of disease?", href: topic("diagnosis") },
  { text: "Should I be on a maintenance medicine?", href: topic("aminosalicylate") },
  { text: "What are the risks and benefits of steroids for me?", href: topic("corticosteroid") },
  { text: "What are we aiming for with my treatment?", href: topic("treatment-goals") },
  { text: "Which symptoms should make me seek help urgently?", href: topic("symptoms") },
];

const BLOOD_WORD = ["none", "trace", "a lot"] as const;

export function AppointmentSheet() {
  const [meds, setMeds] = useState<Med[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [medName, setMedName] = useState("");
  const [medDose, setMedDose] = useState("");
  const [questionText, setQuestionText] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const storage = window.localStorage;
      setMeds(loadItems(MEDS_KEY, storage) as Med[]);
      setQuestions(loadItems(QUESTIONS_KEY, storage) as Question[]);
      setEntries(loadEntries(storage));
    } catch {
      // Storage unavailable (private browsing) — the empty sheet still renders.
    }
    setLoaded(true);
  }, []);

  const saveMeds = (next: Med[]) => {
    setMeds(next);
    try {
      saveItems(MEDS_KEY, window.localStorage, next);
    } catch {
      // Same tolerance as the tracker: state still updates.
    }
  };

  const saveQuestions = (next: Question[]) => {
    setQuestions(next);
    try {
      saveItems(QUESTIONS_KEY, window.localStorage, next);
    } catch {
      // Same tolerance as the tracker.
    }
  };

  const addMed = () => {
    const name = medName.trim();
    const dose = medDose.trim();
    if (!name) return;
    saveMeds([...meds, { name, dose }]);
    setMedName("");
    setMedDose("");
  };

  const addQuestion = (text: string) => {
    const t = text.trim();
    if (!t || questions.some((q) => q.text === t)) return;
    saveQuestions([...questions, { text: t }]);
    setQuestionText("");
  };

  const clearAll = () => {
    if (!window.confirm("Delete all tracker days, medicines and questions on this device? This cannot be undone.")) {
      return;
    }
    try {
      const storage = window.localStorage;
      clearEntries(storage);
      clearItems(MEDS_KEY, storage);
      clearItems(QUESTIONS_KEY, storage);
    } catch {
      // Same tolerance as the tracker.
    }
    setEntries([]);
    setMeds([]);
    setQuestions([]);
  };

  const download = () => {
    const json = serialize({ meds, questions, entries });
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "uc-appointment-sheet.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const importFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const sheet = deserialize(String(reader.result));
      if (!sheet) {
        window.alert("That file is not a valid appointment sheet export.");
        return;
      }
      try {
        const storage = window.localStorage;
        saveItems(MEDS_KEY, storage, sheet.meds);
        saveItems(QUESTIONS_KEY, storage, sheet.questions);
        saveEntries(storage, sheet.entries);
      } catch {
        // Same tolerance as the tracker.
      }
      setMeds(sheet.meds);
      setQuestions(sheet.questions);
      setEntries(sheet.entries);
    };
    reader.readAsText(file);
  };

  const s = summarise(entries, 30);

  return (
    <div className="space-y-8">
      <section aria-label="The last 30 days" className="panel p-5">
        <h2 className="display text-2xl">The last 30 days</h2>
        {!loaded ? null : entries.length === 0 ? (
          <p className="mt-2">No tracked days yet — fill in the tracker to build this summary.</p>
        ) : (
          <p className="mt-2 max-w-prose" data-testid="summary-line">
            About {Math.max(1, Math.round(s.avgStools))} {s.avgStools === 1 ? "stool" : "stools"} a day over the
            last 30 days, worst bleeding was {BLOOD_WORD[s.worstBlood]}
            {s.trend === "none" ? "" : `, and the trend is ${s.trend}`}.
          </p>
        )}
      </section>

      <section aria-label="My medicines" className="panel p-5">
        <h2 className="display text-2xl">My medicines</h2>
        {meds.length === 0 ? (
          <p className="mt-2">No medicines listed yet.</p>
        ) : (
          <table className="mt-3 w-full text-left">
            <thead>
              <tr className="border-b border-[var(--rule)]">
                <th className="py-1 pr-4">Medicine</th>
                <th className="py-1 pr-4">Dose</th>
                <th className="py-1" />
              </tr>
            </thead>
            <tbody>
              {meds.map((m, i) => (
                <tr key={`${m.name}-${i}`} className="border-b border-[var(--rule)]">
                  <td className="py-1 pr-4">{m.name}</td>
                  <td className="py-1 pr-4">{m.dose}</td>
                  <td className="py-1">
                    <button
                      type="button"
                      className="underline underline-offset-4 print:hidden"
                      onClick={() => saveMeds(meds.filter((_, j) => j !== i))}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="mt-3 flex flex-wrap gap-2 print:hidden">
          <input
            className="w-44 rounded border border-[var(--rule)] bg-[var(--paper)] px-2 py-1"
            placeholder="Medicine name"
            value={medName}
            onChange={(e) => setMedName(e.target.value)}
          />
          <input
            className="w-32 rounded border border-[var(--rule)] bg-[var(--paper)] px-2 py-1"
            placeholder="Dose"
            value={medDose}
            onChange={(e) => setMedDose(e.target.value)}
          />
          <button type="button" className="rounded border border-[var(--rule)] px-3 py-1" onClick={addMed}>
            Add
          </button>
        </div>
      </section>

      <section aria-label="My questions" className="panel p-5">
        <h2 className="display text-2xl">My questions</h2>
        {questions.length === 0 ? (
          <p className="mt-2">Tick these in the waiting room before you go in.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {questions.map((q, i) => (
              <li key={`${q.text}-${i}`} className="flex items-baseline gap-3">
                <input type="checkbox" aria-label={q.text} className="mt-1 print:appearance-auto" />
                <span className="flex-1">{q.text}</span>
                <button
                  type="button"
                  className="underline underline-offset-4 print:hidden"
                  onClick={() => saveQuestions(questions.filter((_, j) => j !== i))}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap gap-2 print:hidden">
          <input
            className="min-w-56 flex-1 rounded border border-[var(--rule)] bg-[var(--paper)] px-2 py-1"
            placeholder="A question for your appointment"
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
          />
          <button
            type="button"
            className="rounded border border-[var(--rule)] px-3 py-1"
            onClick={() => addQuestion(questionText)}
          >
            Add
          </button>
        </div>
        <h3 className="mt-5 font-semibold">Suggested questions</h3>
        <p className="mt-1 text-sm">
          Nothing is added automatically — pick the ones you want, and follow the link to read up first.
        </p>
        <ul className="mt-2 space-y-1">
          {SUGGESTED_QUESTIONS.map((q) => (
            <li key={q.text} className="flex items-baseline gap-3">
              <span className="flex-1">
                <Link href={q.href} className="text-[var(--source)] underline underline-offset-4">
                  {q.text}
                </Link>
              </span>
              <button
                type="button"
                className="underline underline-offset-4 print:hidden"
                onClick={() => addQuestion(q.text)}
              >
                Add
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Actions" className="flex flex-wrap gap-3 print:hidden">
        <button type="button" className="rounded border border-[var(--rule)] px-4 py-2" onClick={() => window.print()}>
          Print this sheet
        </button>
        <button type="button" className="rounded border border-[var(--rule)] px-4 py-2" onClick={download}>
          Download my data
        </button>
        <button
          type="button"
          className="rounded border border-[var(--rule)] px-4 py-2"
          onClick={() => fileInput.current?.click()}
        >
          Import
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) importFile(file);
            e.target.value = "";
          }}
        />
        <button type="button" className="rounded border border-[var(--source)] px-4 py-2 text-[var(--source)]" onClick={clearAll}>
          Clear
        </button>
      </section>
    </div>
  );
}
