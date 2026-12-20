"use client";

import {
  DEFAULT_SCENARIO,
  DEFAULT_STRENGTH,
  decodeScenario,
  encodeScenario,
  simulate,
  THERAPIES,
  type TherapyId,
  type Treatment,
} from "@uc/sim";
import { describeColon, montrealExtent } from "@uc/viz3d";
import { PIPELINE_LINKS } from "@/lib/research/links";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { events, once } from "@/analytics";
import { SIM_UI } from "@/simulator-settings";
import { Mucosa } from "./Mucosa";
import { SceneBoundary } from "./SceneBoundary";
import { Timeline } from "./Timeline";

const ColonScene = dynamic(() => import("@uc/viz3d/scene"), {
  ssr: false,
  loading: () => <p className="p-5 text-sm text-[var(--ink-soft)]">Loading the 3D view…</p>,
});


function Slider(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="flex justify-between gap-3 text-sm">
        {props.label}
        <span className="timecode">{props.display}</span>
      </span>
      <input
        type="range"
        className="mt-1 w-full"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
    </label>
  );
}

const percent = (v: number) => `${Math.round(v * 100)}%`;

export function Simulator() {
  const [susceptibility, setSusceptibility] = useState(DEFAULT_SCENARIO.susceptibility);
  const [triggerSize, setTriggerSize] = useState(DEFAULT_SCENARIO.triggers[0]!.size);
  const [triggerDay, setTriggerDay] = useState(DEFAULT_SCENARIO.triggers[0]!.day);
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const [day, setDay] = useState(SIM_UI.startDay);
  const [playing, setPlaying] = useState(false);
  const [segment, setSegment] = useState<string | null>(null);
  // Counted once per visit, when someone first runs or changes the starting scenario.
  const [countRun] = useState(() => once(() => events.simulatorRun("default")));
  const [linkCopied, setLinkCopied] = useState(false);

  // Encoding of the URL param this component was mounted from (if any), so we
  // only rewrite the address bar when the scenario actually moves away from it.
  const sourceRef = useRef<string | null>(null);

  const days = DEFAULT_SCENARIO.days;
  const result = useMemo(
    () => simulate({ days, susceptibility, triggers: [{ day: triggerDay, size: triggerSize }], treatments }),
    [days, susceptibility, triggerDay, triggerSize, treatments],
  );

  // On mount, adopt the scenario from ?s= if it decodes; garbage is ignored.
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("s");
    if (!param) return;
    const decoded = decodeScenario(param);
    if (!decoded) return;
    setSusceptibility(decoded.susceptibility);
    if (decoded.triggers.length > 0) {
      setTriggerDay(decoded.triggers[0]!.day);
      setTriggerSize(decoded.triggers[0]!.size);
    }
    setTreatments(decoded.treatments);
    sourceRef.current = param;
  }, []);

  // Keep ?s= in sync (debounced) whenever the scenario state changes.
  useEffect(() => {
    const encoded = encodeScenario({
      days,
      susceptibility,
      triggers: [{ day: triggerDay, size: triggerSize }],
      treatments,
    });
    if (encoded === sourceRef.current) return;
    const timer = setTimeout(() => {
      window.history.replaceState(null, "", `?s=${encoded}`);
      sourceRef.current = encoded;
    }, 300);
    return () => clearTimeout(timer);
  }, [days, susceptibility, triggerDay, triggerSize, treatments]);

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // Clipboard API unavailable (older browsers, insecure context): fall back.
      const area = document.createElement("textarea");
      area.value = window.location.href;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      document.body.removeChild(area);
    }
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2500);
  };

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setDay((d) => Math.min(days, d + 1)), 1000 / SIM_UI.daysPerSecond);
    return () => clearInterval(timer);
  }, [playing, days]);

  useEffect(() => {
    if (day >= days) setPlaying(false);
  }, [day, days]);

  /** Passes a control's new value on, and counts the run. */
  const run =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      countRun();
      set(value);
    };

  const update = (id: TherapyId, patch: Partial<Treatment>) =>
    setTreatments((list) => list.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const toggle = (id: TherapyId, on: boolean) =>
    setTreatments((list) =>
      on ? [...list, { id, strength: DEFAULT_STRENGTH, startDay: day < days ? day : SIM_UI.lateStartDay }] : list.filter((t) => t.id !== id),
    );

  const reset = () => {
    setSusceptibility(DEFAULT_SCENARIO.susceptibility);
    setTriggerSize(DEFAULT_SCENARIO.triggers[0]!.size);
    setTriggerDay(DEFAULT_SCENARIO.triggers[0]!.day);
    setTreatments([]);
    setDay(SIM_UI.startDay);
    setPlaying(false);
  };

  const now = {
    barrier: result.barrier[day]!,
    microbes: result.microbes[day]!,
    inflammation: result.inflammation[day]!,
    extent: result.extent[day]!,
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0 space-y-6">
        <section aria-label="3D colon" className="panel">
          <p className="sr-only">{describeColon(now.extent, now.inflammation)}</p>
          <div className="relative h-[26rem] sm:h-[34rem]">
            <SceneBoundary>
              <ColonScene extent={now.extent} inflammation={now.inflammation} onSegment={setSegment} />
            </SceneBoundary>
            <div className="pointer-events-none absolute left-4 top-3">
              <p className="display text-2xl" aria-live="polite">
                {montrealExtent(now.extent, now.inflammation)}
              </p>
              <p className="text-sm text-[var(--ink-soft)]">{segment ?? "Drag to turn. Point to name a part."}</p>
            </div>
            <p className="slug pointer-events-none absolute bottom-3 right-4 text-[var(--signal)]">
              Simulated, not a real scan
            </p>
          </div>
          <div className="flex items-center gap-4 border-t border-[var(--rule)] p-4">
            <button
              className="button w-20"
              onClick={() => {
                countRun();
                if (!playing && day >= days) setDay(0);
                setPlaying(!playing);
              }}
            >
              {playing ? "Pause" : "Play"}
            </button>
            <div className="flex-1">
              <Slider
                label="Time"
                min={0}
                max={days}
                step={1}
                value={day}
                display={`day ${day} of ${days}`}
                onChange={(d) => {
                  setPlaying(false);
                  setDay(d);
                }}
              />
            </div>
          </div>
        </section>

        <section className="panel p-5">
          <h2 className="display mb-3 text-2xl">The year so far</h2>
          <Timeline
            result={result}
            treatments={treatments}
            day={day}
            onDay={(d) => {
              setPlaying(false);
              setDay(d);
            }}
          />
        </section>

        <section className="panel p-5">
          <h2 className="display mb-3 text-2xl">
            Inside the lining, day <span className="timecode">{day}</span>
          </h2>
          <Mucosa {...now} />
        </section>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
        <section className="panel space-y-4 p-5">
          <h2 className="display text-2xl">The colon</h2>
          <Slider
            label="Susceptibility"
            min={0}
            max={1}
            step={0.05}
            value={susceptibility}
            display={percent(susceptibility)}
            onChange={run(setSusceptibility)}
          />
          <Slider
            label="Trigger strength (infection, antibiotics)"
            min={0}
            max={1}
            step={0.05}
            value={triggerSize}
            display={percent(triggerSize)}
            onChange={run(setTriggerSize)}
          />
          <Slider
            label="Trigger starts"
            min={0}
            max={SIM_UI.latestTriggerDay}
            step={1}
            value={triggerDay}
            display={`day ${triggerDay}`}
            onChange={run(setTriggerDay)}
          />
          <p className="text-sm text-[var(--ink-soft)]">
            Try low susceptibility: the same trigger flares, then settles.
          </p>
        </section>

        <section className="panel p-5">
          <h2 className="display text-2xl">Treatment</h2>
          <p className="mt-1 text-sm text-[var(--signal)]">
            Strengths are made up to show how each family acts. Do not compare them.{" "}
            <Link href="/treatments" className="text-[var(--source)] underline underline-offset-4">
              See trial results
            </Link>
          </p>
          <ul className="mt-3 divide-y divide-[var(--rule)]">
            {THERAPIES.map((therapy) => {
              const active = treatments.find((t) => t.id === therapy.id);
              return (
                <li key={therapy.id} className="py-3">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      className="mt-1.5"
                      checked={!!active}
                      onChange={(e) => {
                        countRun();
                        toggle(therapy.id, e.target.checked);
                      }}
                    />
                    <span>
                      <span className="font-medium">{therapy.name}</span>
                      <span className="block text-sm text-[var(--ink-soft)]">{therapy.examples}</span>
                    </span>
                  </label>
                  {active && (
                    <div className="mt-3 space-y-3 pl-7">
                      <p className="text-sm">{therapy.mechanism}</p>
                      <Slider
                        label="Strength"
                        min={SIM_UI.minStrength}
                        max={1}
                        step={0.05}
                        value={active.strength}
                        display={percent(active.strength)}
                        onChange={run((strength: number) => update(therapy.id, { strength }))}
                      />
                      <Slider
                        label="Starts"
                        min={0}
                        max={days}
                        step={1}
                        value={active.startDay}
                        display={`day ${active.startDay}`}
                        onChange={run((startDay: number) =>
                          update(therapy.id, {
                            startDay,
                            stopDay: active.stopDay === undefined ? undefined : Math.max(startDay, active.stopDay),
                          }),
                        )}
                      />
                      <Slider
                        label="Stops"
                        min={active.startDay}
                        max={days}
                        step={1}
                        value={active.stopDay ?? days}
                        display={active.stopDay === undefined ? "not stopped" : `day ${active.stopDay}`}
                        onChange={run((stopDay: number) =>
                          update(therapy.id, { stopDay: stopDay >= days ? undefined : stopDay }),
                        )}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <button className="button mt-2 w-full" onClick={reset}>
            Reset everything
          </button>
          <button className="button mt-2 w-full" onClick={share}>
            Share this setup
          </button>
          <p aria-live="polite" className="mt-2 text-center text-sm text-[var(--signal)]">
            {linkCopied ? "Link copied" : ""}
          </p>
        </section>

        <section className="panel p-5">
          <h2 className="display text-2xl">Pipeline classes</h2>
          <p className="mt-1 text-sm text-[var(--signal)]">
            Experimental classes from the trials hub. Each chip switches on the closest stand-in the
            simulator has — illustrative, not the real mechanism.
          </p>
          <ul className="mt-3 space-y-2">
            {PIPELINE_LINKS.map((link) => {
              const active = treatments.some((t) => t.id === link.therapy);
              return (
                <li key={link.mechanism} className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-pressed={active}
                    title={link.note}
                    aria-label={`${link.label}. ${link.note}`}
                    onClick={() =>
                      setTreatments((list) =>
                        active
                          ? list.filter((t) => t.id !== link.therapy)
                          : [...list, { id: link.therapy, strength: DEFAULT_STRENGTH, startDay: SIM_UI.startDay }],
                      )
                    }
                    className="rounded-full border px-3 py-1 text-sm text-[var(--signal)] transition-colors"
                    style={{ borderColor: "var(--signal)" }}
                  >
                    {active ? "● " : "○ "}
                    {link.label}
                  </button>
                  <Link
                    href={link.href}
                    className="text-sm text-[var(--source)] underline underline-offset-4 hover:no-underline"
                  >
                    trials ↗
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </aside>
    </div>
  );
}
