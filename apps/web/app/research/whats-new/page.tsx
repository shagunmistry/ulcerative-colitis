import type { Metadata } from "next";
import Link from "next/link";
import { DIGEST, getSource, sourceUrl, type Digest } from "@uc/evidence";
import { External } from "@/components/External";
import { Page } from "@/components/Page";

export const metadata: Metadata = {
  title: "What's new",
  openGraph: {
    title: "What's new in ulcerative colitis research",
    images: [{ url: "/og?title=What%27s%20new", width: 1200, height: 630 }],
  },
};

const monthLabel = (month: string) => {
  const [year, m] = month.split("-").map(Number);
  return new Date(year, m - 1, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
};

function Month({ digest, latest }: { digest: Digest; latest: boolean }) {
  return (
    <section id={digest.month} className="scroll-mt-32">
      <h2 className="display text-3xl">
        {monthLabel(digest.month)}
        {latest && <span className="slug ml-3 align-middle text-[var(--signal)]">latest</span>}
      </h2>
      <ul className="mt-6 space-y-6">
        {digest.items.map((item) => {
          const source = getSource(item.sourceId);
          return (
            <li key={item.sourceId} className="max-w-prose">
              <p className="font-medium">
                <External href={sourceUrl(source)}>{item.title}</External>
              </p>
              <p className="mt-1 text-[var(--ink-soft)]">
                {source.journal}, {source.year}
              </p>
              <p className="mt-2">{item.takeaway}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function WhatsNew() {
  const sorted = [...DIGEST].sort((a, b) => b.month.localeCompare(a.month));
  const [latest, ...archive] = sorted;
  return (
    <Page
      title="What's new"
      intro="Notable ulcerative colitis papers from the past weeks — landmark trials, major reviews and guideline work, in plain language."
      evidence
    >
      <p className="max-w-prose border-l-2 border-[var(--signal)] pl-4 text-[var(--signal)]">
        A hand-picked view, not exhaustive. Read the abstract yourself before drawing conclusions.
      </p>
      <p className="slug mt-5 text-[var(--ink-soft)]">
        <Link href="/research">Back to research</Link>
      </p>

      <div className="mt-8 space-y-14">
        <Month digest={latest} latest />
        {archive.map((digest) => (
          <Month key={digest.id} digest={digest} latest={false} />
        ))}
      </div>
    </Page>
  );
}
