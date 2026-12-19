import { DRUGS, getSource, sourceUrl, drugHref, type Drug, type DrugFact } from "@uc/evidence";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { External } from "@/components/External";
import { Page } from "@/components/Page";

const byId = new Map(DRUGS.map((d) => [d.id, d]));

export const dynamicParams = false;

export function generateStaticParams() {
  return DRUGS.map((d) => ({ id: d.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const drug = byId.get(id);
  if (!drug) return {};
  const title = `${drug.title}`;
  return {
    title,
    openGraph: {
      title,
      images: [{ url: `/og?title=${encodeURIComponent(title)}`, width: 1200, height: 630 }],
    },
  };
}

function Fact({ fact }: { fact: DrugFact }) {
  const source = getSource(fact.sourceId);
  return (
    <li>
      {fact.fact}{" "}
      <External href={sourceUrl(source)}>{source.title}</External>
    </li>
  );
}

function DrugPage({ drug }: { drug: Drug }) {
  const sourceIds = [
    ...new Set([
      drug.onset,
      ...drug.monitoring,
      ...(drug.tapering ? [drug.tapering] : []),
      ...(drug.vaccines ? [drug.vaccines] : []),
    ].map((f) => f.sourceId)),
  ];
  return (
    <article className="max-w-prose space-y-10">
      <section>
        <h2 className="slug">Time to effect</h2>
        <ul className="mt-2 space-y-2">
          <Fact fact={drug.onset} />
        </ul>
      </section>
      <section>
        <h2 className="slug">Monitoring and safety checks</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5">
          {drug.monitoring.map((m) => (
            <Fact key={m.fact} fact={m} />
          ))}
        </ul>
      </section>
      {drug.tapering && (
        <section>
          <h2 className="slug">Coming off it</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <Fact fact={drug.tapering} />
          </ul>
        </section>
      )}
      {drug.vaccines && (
        <section>
          <h2 className="slug">Vaccines</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <Fact fact={drug.vaccines} />
          </ul>
        </section>
      )}
      <p className="max-w-prose border-l-2 border-[var(--signal)] pl-4 text-[var(--signal)]">
        General information about a drug family, not advice about you. Never start, stop or change a treatment
        yourself — talk to your care team first. See the <Link href="/disclaimer" className="underline">disclaimer</Link>.
      </p>
      <section>
        <h2 className="slug">Sources</h2>
        <ul className="mt-2 space-y-1">
          {sourceIds.map((id) => {
            const source = getSource(id);
            return (
              <li key={id} className="text-sm">
                <External href={sourceUrl(source)}>{source.title}</External>
                <span className="text-[var(--ink-soft)]">
                  {" "}
                  {source.journal}, <span className="timecode">{source.year}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>
      <nav aria-label="Back to medicines">
        <Link href="/treatments" className="slug inline-block text-[var(--ink-soft)] hover:text-[var(--source)]">
          ← All medicines
        </Link>
      </nav>
    </article>
  );
}

export default async function TreatmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const drug = byId.get(id);
  if (!drug) notFound();
  const siblings = DRUGS.filter((d) => d.id !== drug.id);
  return (
    <Page
      evidence
      title={drug.title}
      intro={`A sourced guide to this medicine family: how fast it works, what gets monitored, and what to discuss with your care team.`}
    >
      <DrugPage drug={drug} />
      <h2 className="display mt-14 text-2xl">Other drug guides</h2>
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
        {siblings.map((d) => (
          <li key={d.id}>
            <Link
              href={drugHref(d)}
              className="slug py-1 text-[var(--ink-soft)] hover:text-[var(--source)]"
            >
              {d.title}
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  );
}
