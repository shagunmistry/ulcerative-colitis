import {
  GLOSSARY,
  definitionSources,
  drugsForTopic,
  drugHref,
  getSource,
  linksFor,
  splitTerms,
  type Topic as TopicData,
} from "@uc/evidence";
import Link from "next/link";
import { External } from "./External";
import { Glossary } from "./Glossary";
import { Cite } from "./Page";
import { reportUrl } from "../lib";

const summary = "slug cursor-pointer py-2 text-[var(--ink-soft)] hover:text-[var(--source)]";

/** Adds a sourced definition to each known medical term. */
function gloss(text: string): React.ReactNode {
  return splitTerms(text).map((part, index) => {
    if (typeof part === "string") return part;
    const entry = GLOSSARY[part.term]!;
    return (
      <Glossary key={index} definition={entry.definition} source={getSource(entry.sourceId).journal}>
        {part.text}
      </Glossary>
    );
  });
}

export function Topic({ topic }: { topic: TopicData }) {
  const links = linksFor(topic.id);
  const definitions = definitionSources([topic.plain, ...topic.science]).filter((id) => !topic.sourceIds.includes(id));
  const guides = topic.group === "medicine" ? drugsForTopic(topic.id) : [];
  return (
    <article id={topic.id} className="grid scroll-mt-32 gap-x-10 gap-y-2 py-8 md:grid-cols-[16rem_1fr]">
      <div>
        <h3 className="display text-2xl">{topic.title}</h3>
        {topic.badge && <p className="slug mt-1 text-[var(--sage)]">{topic.badge}</p>}
      </div>
      <div className="max-w-prose">
        <p className="text-lg">{gloss(topic.plain)}</p>
        <p className="mt-3 text-[var(--signal)]">{topic.caveat}</p>
        <details className="mt-4 border-t border-[var(--rule)]">
          <summary className={summary}>The science</summary>
          <ul className="list-disc space-y-2 pb-3 pl-5">
            {topic.science.map((line) => (
              <li key={line}>{gloss(line)}</li>
            ))}
          </ul>
        </details>
        <details className="mt-4 border-t border-[var(--rule)]">
          <summary className={summary}>Sources and further reading</summary>
          <div className="pb-3">
            <Cite ids={topic.sourceIds} />
            {definitions.length > 0 && (
              <>
                <h4 className="slug mt-4">Definitions</h4>
                <Cite ids={definitions} />
              </>
            )}
            {guides.length > 0 && (
              <>
                <h4 className="slug mt-4">Full guide</h4>
                <ul className="mt-1 space-y-1">
                  {guides.map((drug) => (
                    <li key={drug.id} className="text-sm">
                      <Link href={drugHref(drug)} className="text-[var(--source)] underline-offset-4 hover:underline">
                        {drug.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {links.length > 0 && (
              <>
                <h4 className="slug mt-4">Further reading</h4>
                <ul className="mt-1 space-y-1">
                  {links.map((link) => (
                    <li key={link.id} className="text-sm">
                      <External href={link.url}>{link.title}</External>
                      <span className="text-[var(--ink-soft)]"> {link.publisher}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </details>
        <p className="mt-4 text-sm text-[var(--ink-soft)]">
          <External href={reportUrl(topic)}>Report a problem with this topic</External>. Reports on GitHub are public, so
          leave out health details.
        </p>
      </div>
    </article>
  );
}

export function TopicList({ topics }: { topics: TopicData[] }) {
  return (
    <div className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
      {topics.map((t) => (
        <Topic key={t.id} topic={t} />
      ))}
    </div>
  );
}

export function Contents({ topics, label = "On this page" }: { topics: TopicData[]; label?: string }) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-x-6 gap-y-1">
      {topics.map((t) => (
        <a key={t.id} href={`#${t.id}`} className="slug py-1 text-[var(--ink-soft)] hover:text-[var(--source)]">
          {t.title}
        </a>
      ))}
    </nav>
  );
}
