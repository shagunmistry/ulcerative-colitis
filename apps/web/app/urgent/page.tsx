import Link from "next/link";
import { URGENT, getSource, sourceUrl } from "@uc/evidence";
import { External } from "@/components/External";
import { Page } from "@/components/Page";

export const metadata = { title: "Urgent" };

const h2 = "display mt-8 text-2xl";

export default function Urgent() {
  const source = getSource(URGENT.sourceId);
  return (
    <Page title="When to get help now" intro="Calm, clear signs that ulcerative colitis needs urgent attention.">
      <div className="max-w-prose space-y-3">
        <h2 className={h2}>Emergency — call for help</h2>
        <p>Call 911 (US) or your local emergency number, or go to the emergency room (ER), if you have:</p>
        <ul className="list-disc space-y-1 pl-5">
          {URGENT.emergency.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <h2 className={h2}>See a doctor urgently</h2>
        <p>Ask for a same-day appointment, call your doctor's office or a nurse advice line, or go to urgent care, if you have:</p>
        <ul className="list-disc space-y-1 pl-5">
          {URGENT.urgent.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p>
          Source: <External href={sourceUrl(source)}>{source.title}</External>{" "}
          <span className="text-[var(--ink-soft)]">
            {source.journal}, <span className="timecode">{source.year}</span>
          </span>
        </p>
        <p className="text-[var(--signal)]">
          This page adapts NHS (UK) guidance on when to get help, with US emergency numbers and services, not a
          diagnosis. If you are unsure how bad your symptoms are, get medical help rather than wait.
        </p>
        <p>
          <Link href="/disclaimer" className="underline underline-offset-4 hover:text-[var(--source)]">
            Read our full disclaimer
          </Link>
        </p>
      </div>
    </Page>
  );
}
