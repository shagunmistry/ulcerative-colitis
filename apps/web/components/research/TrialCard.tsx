// One active trial: title, phase badge, status, sponsor, dates, enrollment,
// ClinicalTrials.gov source link, and an optional hand-curated mechanism note.
// Server component.
import type { ClinicalTrial } from "@uc/evidence";
import { External } from "@/components/External";

const STATUS_LABELS: Record<string, string> = {
  RECRUITING: "Recruiting",
  ACTIVE_NOT_RECRUITING: "Active, not recruiting",
  ENROLLING_BY_INVITATION: "Enrolling by invitation",
  NOT_YET_RECRUITING: "Not yet recruiting",
};

const PHASE_LABELS: Record<ClinicalTrial["phase"], string> = {
  "1": "Phase 1",
  "2": "Phase 2",
  "3": "Phase 3",
  "4": "Phase 4",
  combined: "Combined phases",
  "n/a": "No phase",
};

export function TrialCard({ trial, note }: { trial: ClinicalTrial; note?: string }) {
  const { nctId, title, phase, status, sponsor, startedOn, completesOn, enrollment } = trial;
  return (
    <article className="border-b border-[var(--rule)] py-4 first-of-type:border-t">
      <h4 className="max-w-prose text-base">{title}</h4>
      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--ink-soft)]">
        <span className="rounded border border-[var(--rule)] px-1.5 py-0.5 text-[var(--ink)]">{PHASE_LABELS[phase]}</span>
        <span>{STATUS_LABELS[status] ?? status}</span>
        <span>{sponsor}</span>
      </p>
      {(startedOn || completesOn || enrollment !== undefined) && (
        <p className="mt-1 text-sm text-[var(--ink-soft)]">
          {startedOn && (
            <>
              Started <span className="timecode">{startedOn}</span>
              {completesOn && ". "}
            </>
          )}
          {completesOn && (
            <>
              Estimated completion <span className="timecode">{completesOn}</span>
              {enrollment !== undefined && ". "}
            </>
          )}
          {enrollment !== undefined && (
            <>
              <span className="timecode">{enrollment}</span> participants (target)
            </>
          )}
        </p>
      )}
      {note && <p className="slug mt-1 text-[var(--ink-soft)]">Mechanism note: {note}</p>}
      <p className="mt-1 text-sm">
        <External href={`https://clinicaltrials.gov/study/${nctId}`}>{nctId}</External>
      </p>
    </article>
  );
}
