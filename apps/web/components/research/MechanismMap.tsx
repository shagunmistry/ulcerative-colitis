// Renders every mechanism section for the trials hub, in a fixed order:
// approved classes first, then pipeline (not-yet-approved) classes, then the
// unclassified remainder, demoted into a collapsed <details>. Server component.
import Link from "next/link";
import {
  ANNOTATIONS,
  MECHANISMS,
  TOPICS,
  byMechanism,
  topicHref,
  type ClinicalTrial,
  type Mechanism,
  type MechanismMeta,
} from "@uc/evidence";
import { TrialCard } from "./TrialCard";

const META = new Map(MECHANISMS.map((m) => [m.id, m]));
const NOTE = new Map(ANNOTATIONS.map((a) => [a.nctId, a.note]));

function Section({ meta, trials }: { meta: MechanismMeta; trials: ClinicalTrial[] }) {
  const topic = meta.topicAnchor ? TOPICS.find((t) => t.id === meta.topicAnchor) : undefined;
  return (
    <section id={meta.id} className="scroll-mt-32">
      <h3 className="display text-2xl">
        {meta.label} <span className="timecode align-middle text-base">({trials.length})</span>
      </h3>
      {meta.pipeline && meta.caveat && (
        <p className="mt-2 max-w-prose text-[var(--signal)]">{meta.caveat}</p>
      )}
      {topic && (
        <p className="mt-2 text-sm">
          <Link href={topicHref(topic)} className="text-[var(--source)] underline-offset-4 hover:underline">
            Read the biology: {topic.title}
          </Link>
        </p>
      )}
      <div className="mt-3">
        {trials.map((t) => (
          <TrialCard key={t.nctId} trial={t} note={NOTE.get(t.nctId)} />
        ))}
      </div>
    </section>
  );
}

export function MechanismMap({ groups }: { groups: { cls: Mechanism; trials: ClinicalTrial[] }[] }) {
  const byId = new Map(groups.map((g) => [g.cls, g.trials]));
  const order = (pipeline: boolean): MechanismMeta[] =>
    MECHANISMS.filter((m) => m.id !== "unclassified" && m.pipeline === pipeline);
  const unclassified = byId.get("unclassified") ?? [];
  const unclassifiedMeta = META.get("unclassified")!;

  return (
    <div className="space-y-14">
      {order(false).map((m) => (
        <Section key={m.id} meta={m} trials={byId.get(m.id) ?? []} />
      ))}
      {order(true).map((m) => (
        <Section key={m.id} meta={m} trials={byId.get(m.id) ?? []} />
      ))}
      <details className="border-t border-[var(--rule)] pt-6">
        <summary className="slug cursor-pointer text-[var(--ink-soft)] hover:text-[var(--source)]">
          {unclassifiedMeta.label} — {unclassified.length} not yet classified by mechanism
        </summary>
        <p className="mt-2 max-w-prose text-sm text-[var(--ink-soft)]">
          These active trials were not hand-classified into a drug class (for example observational or registry
          studies). They are listed here for completeness.
        </p>
        <div className="mt-3">
          {unclassified.map((t) => (
            <TrialCard key={t.nctId} trial={t} note={NOTE.get(t.nctId)} />
          ))}
        </div>
      </details>
    </div>
  );
}
