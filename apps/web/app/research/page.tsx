import Link from "next/link";
import type { Metadata } from "next";
import { activeTrials, snapshotDate } from "@uc/evidence";
import { Page } from "@/components/Page";

export const metadata: Metadata = {
  title: "Research",
  openGraph: {
    title: "Ulcerative colitis research",
    images: [{ url: "/og?title=Ulcerative%20colitis%20research", width: 1200, height: 630 }],
  },
};

export default function Research() {
  const count = activeTrials().length;
  return (
    <Page
      title="Research"
      intro="What is currently being studied in ulcerative colitis, drawn from a public snapshot of the clinical trial register."
    >
      <p className="slug text-[var(--ink-soft)]">
        Snapshot taken <span className="timecode">{snapshotDate()}</span>
      </p>

      <p className="mt-6">
        <Link href="/research/whats-new" className="button">
          What&rsquo;s new this month
        </Link>
      </p>

      {count > 0 ? (
        <div className="mt-6 space-y-4">
          <p className="max-w-prose">
            This hub tracks every active ulcerative colitis trial in the snapshot — grouped by the drug or therapy
            mechanism being tested, so you can see where research is concentrated and how far along it is.
          </p>
          <p>
            <Link href="/research/trials" className="button">
              Browse the trials hub
            </Link>
          </p>
        </div>
      ) : (
        <p className="mt-6 max-w-prose border-l-2 border-[var(--signal)] pl-4 text-[var(--signal)]">
          The current snapshot contains no active trials, so there is nothing to browse yet. Check back after the next
          snapshot refresh.
        </p>
      )}
    </Page>
  );
}
