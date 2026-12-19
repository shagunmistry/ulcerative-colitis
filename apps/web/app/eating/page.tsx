import { EATING, type EatingSection } from "@uc/evidence";
import type { Metadata } from "next";
import Link from "next/link";
import { Cite, Page } from "@/components/Page";

export const metadata: Metadata = {
  title: "Eating",
  openGraph: {
    title: "Eating with ulcerative colitis",
    images: [{ url: "/og?title=Eating%20with%20ulcerative%20colitis", width: 1200, height: 630 }],
  },
};

const summary = "slug cursor-pointer py-2 text-[var(--ink-soft)] hover:text-[var(--source)]";

function EatingArticle({ section }: { section: EatingSection }) {
  return (
    <article id={section.id} className="grid scroll-mt-32 gap-x-10 gap-y-2 py-8 md:grid-cols-[16rem_1fr]">
      <div>
        <h2 className="display text-2xl">{section.title}</h2>
      </div>
      <div className="max-w-prose">
        <p className="text-lg">{section.plain}</p>
        <p className="mt-3 text-[var(--signal)]">{section.caveat}</p>
        <details className="mt-4 border-t border-[var(--rule)]">
          <summary className={summary}>The science</summary>
          <ul className="list-disc space-y-2 pb-3 pl-5">
            {section.science.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
        <details className="mt-4 border-t border-[var(--rule)]">
          <summary className={summary}>Sources and further reading</summary>
          <div className="pb-3">
            <Cite ids={section.sourceIds} />
            {section.related && section.related.length > 0 && (
              <>
                <h3 className="slug mt-4">Read more on this site</h3>
                <ul className="mt-1 space-y-1">
                  {section.related.map((r) => (
                    <li key={r.href} className="text-sm">
                      <Link href={r.href} className="text-[var(--source)] underline-offset-4 hover:underline">
                        {r.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </details>
      </div>
    </article>
  );
}

export default function Eating() {
  return (
    <Page
      evidence
      title="Eating with ulcerative colitis"
      intro="Food affects how you feel day to day, but it does not cause or heal colitis. What helps during a flare differs from what helps in remission. Keep prescribed treatment going either way."
    >
      <nav aria-label="On this page" className="flex flex-wrap gap-x-6 gap-y-1">
        {EATING.map((e) => (
          <a key={e.id} href={`#${e.id}`} className="slug py-1 text-[var(--ink-soft)] hover:text-[var(--source)]">
            {e.title}
          </a>
        ))}
      </nav>
      <h2 className="sr-only">Guide</h2>
      <div className="mt-4 divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
        {EATING.map((e) => (
          <EatingArticle key={e.id} section={e} />
        ))}
      </div>
    </Page>
  );
}
