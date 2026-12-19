import type { Metadata } from "next";
import { activeTrials, byMechanism, snapshotDate } from "@uc/evidence";
import { External } from "@/components/External";
import { Page } from "@/components/Page";
import { MechanismMap } from "@/components/research/MechanismMap";
import { PhaseChart } from "@/components/research/PhaseChart";

export const metadata: Metadata = {
  title: "Active trials",
  openGraph: {
    title: "Active ulcerative colitis trials",
    images: [{ url: "/og?title=Active%20ulcerative%20colitis%20trials", width: 1200, height: 630 }],
  },
};

export default function TrialsHub() {
  const trials = activeTrials();
  return (
    <Page
      title="Active trials"
      intro="Every active ulcerative colitis trial in the current snapshot, grouped by the mechanism being tested."
    >
      <p className="max-w-prose border-l-2 border-[var(--signal)] pl-4 text-[var(--signal)]">
        These trials come straight from ClinicalTrials.gov and are not vetted by this site. Joining a trial is a
        decision to make with your care team. <External href="https://clinicaltrials.gov">Browse the source register</External>
      </p>
      <p className="slug mt-5 text-[var(--ink-soft)]">
        Snapshot <span className="timecode">{snapshotDate()}</span>; statuses change — always check the source page.
      </p>

      {trials.length > 0 ? (
        <>
          <section>
            <h2 className="display mt-12 scroll-mt-32 text-3xl">Trials by phase</h2>
            <div className="mt-4">
              <PhaseChart trials={trials} />
            </div>
          </section>

          <section>
            <h2 className="display mt-14 scroll-mt-32 text-3xl">Trials by mechanism</h2>
            <p className="mt-2 max-w-prose text-[var(--ink-soft)]">
              Approved drug classes first, then classes still in the experimental pipeline. Trial counts are in
              parentheses.
            </p>
            <div className="mt-6">
              <MechanismMap groups={byMechanism()} />
            </div>
          </section>
        </>
      ) : (
        <p className="mt-8 max-w-prose text-[var(--ink-soft)]">
          No active trials in the current snapshot. Check back after the next snapshot refresh.
        </p>
      )}
    </Page>
  );
}
