// Pure helpers for the Atom feed. No React, no I/O — fully testable.
import { DIGEST, TOPICS, getSource, sourceUrl, topicHref } from "@uc/evidence";

export function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export interface FeedEntry {
  title: string;
  href: string;
  id: string;
  summary: string;
}

/** Topic entries, then the latest month's digest items. */
export function feedEntries(base: string, digestLimit = 1): FeedEntry[] {
  const topics: FeedEntry[] = TOPICS.map((topic) => {
    const href = `${base}${topicHref(topic)}`;
    return { title: topic.title, href, id: href, summary: topic.plain };
  });
  const digests = [...DIGEST].sort((a, b) => b.month.localeCompare(a.month)).slice(0, digestLimit);
  const digestItems: FeedEntry[] = digests.flatMap((digest) =>
    digest.items.map((item) => {
      const href = `${base}/research/whats-new#${digest.month}`;
      return {
        title: item.title,
        href,
        // unique id per item: the paper's own stable address
        id: sourceUrl(getSource(item.sourceId)),
        summary: item.takeaway,
      };
    }),
  );
  return [...topics, ...digestItems];
}

export function buildFeedXml(base: string, updated: string) {
  const entries = feedEntries(base)
    .map(
      (entry) => `    <entry>
      <title>${escapeXml(entry.title)}</title>
      <link href="${escapeXml(entry.href)}" />
      <id>${escapeXml(entry.id)}</id>
      <updated>${updated}</updated>
      <summary>${escapeXml(entry.summary)}</summary>
    </entry>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Ulcerative Colitis</title>
  <subtitle>Plain-language topics on ulcerative colitis, with sources.</subtitle>
  <link href="${escapeXml(`${base}/feed.xml`)}" rel="self" />
  <link href="${escapeXml(`${base}/`)}" />
  <id>${escapeXml(`${base}/`)}</id>
  <updated>${updated}</updated>
  <author>
    <name>Ulcerative Colitis</name>
  </author>
${entries}
</feed>
`;
}
