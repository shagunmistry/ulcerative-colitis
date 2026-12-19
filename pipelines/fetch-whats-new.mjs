// Queries PubMed E-utilities for recent ulcerative colitis papers (last 60 days)
// and writes a shortlist to packages/evidence/data/whats-new.json, sorted newest first.
// Node 24+, global fetch only.
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const EUTILS = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";
const RETMAX = 50;
const DAYS = 60;

const isoDaysAgo = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
};

const decode = (s) =>
  s
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

const minDate = isoDaysAgo(DAYS);
const term = `ulcerative colitis AND (clinical trial[pt] OR review[pt] OR systematic review[pt]) AND ("${minDate}"[PDAT] : "3000"[PDAT])`;

// 1. esearch: get recent PMIDs
const searchUrl = `${EUTILS}/esearch.fcgi?db=pubmed&retmode=json&retmax=${RETMAX}&sort=pub_date&term=${encodeURIComponent(term)}`;
const searchRes = await fetch(searchUrl);
if (!searchRes.ok) throw new Error(`esearch returned ${searchRes.status}`);
const search = await searchRes.json();
const ids = search?.esearchresult?.idlist ?? [];
if (!ids.length) throw new Error("esearch returned no PMIDs — check the query or date window");

// 2. esummary: titles, journals, dates in one call
const summaryRes = await fetch(`${EUTILS}/esummary.fcgi?db=pubmed&retmode=json&id=${ids.join(",")}`);
if (!summaryRes.ok) throw new Error(`esummary returned ${summaryRes.status}`);
const summary = await summaryRes.json();

const shortlist = ids
  .map((pmid) => {
    const r = summary?.result?.[pmid];
    if (!r) return null;
    const [year, month] = [r.pubdate?.match(/\d{4}/)?.[0], r.pubdate?.match(/([A-Za-z]{3}|\d{2}) /)?.[1]];
    return {
      pmid: String(pmid),
      title: decode(r.title ?? ""),
      journal: r.fulljournalname || r.source || "",
      pubDate: r.pubdate || "",
      url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
    };
  })
  .filter((x) => x && x.title && x.journal && x.pubDate)
  .sort((a, b) => b.pubDate.localeCompare(a.pubDate))
  .slice(0, RETMAX);

const out = {
  fetchedOn: new Date().toISOString().slice(0, 10),
  shortlist,
};

const dest = resolve(process.cwd(), "packages/evidence/data/whats-new.json");
mkdirSync(dirname(dest), { recursive: true });
writeFileSync(dest, JSON.stringify(out, null, 2) + "\n");
console.log(`Wrote ${shortlist.length} shortlisted papers to ${dest} (fetched on ${out.fetchedOn}).`);
