import Link from "next/link";
import { External } from "@/components/External";
import { Cite, Page } from "@/components/Page";
import { LabNav } from "@/components/lab/LabNav";
import { StandingNote } from "@/components/lab/StandingNote";
import { SubspeciesBars } from "@/components/lab/SubspeciesBars";
import { validateSubspecies } from "@/lib/lab/subspecies";
import subspeciesFile from "@/lib/lab/subspecies.json";
import { pageMetadata } from "@/meta";

export const metadata = pageMetadata(
  "Strain-level lab",
  "One public ulcerative colitis stool sample, read below the level of species with HuMSub: the abundance figure, its provenance, and what one sample cannot show.",
  "subspecies",
);

const HUGGING_FACE = "https://huggingface.co/datasets/shagunmistry/humsub";
const PIPELINE = "https://github.com/SilasK/use_subspecies_catalog";
const SRA = "https://www.ncbi.nlm.nih.gov/sra/?term=SRR5935887";
const TABLE = "/lab/subspecies/uc3011_annotated.csv";

const h2 = "display mt-14 scroll-mt-32 text-3xl";
const prose = "mt-3 max-w-prose";
const SHOWN = 32;

const count = (value: number) => value.toLocaleString("en-US");
const percent = (value: number, places = 1) => `${(value * 100).toFixed(places)}%`;

function Empty() {
  return (
    <Page
      title="One stool sample, at strain level"
      intro="A public ulcerative colitis stool sample, read below the level of species by the HuMSub pipeline."
    >
      <LabNav current="subspecies" />
      <p className="mt-8 max-w-prose border-l-2 border-[var(--signal)] pl-4 text-[var(--signal)]">
        The committed abundance table is missing or not in the shape this page expects, so the figure is hidden. The
        page shows nothing rather than numbers that cannot be traced back to that table.
      </p>
      <p className="mt-4 max-w-prose text-[var(--ink-soft)]">
        The source table is public at{" "}
        <a href={TABLE} className="underline underline-offset-4">
          {TABLE}
        </a>
        , with its provenance in{" "}
        <a href="/lab/subspecies/ATTRIBUTION.md" className="underline underline-offset-4">
          the attribution file
        </a>
        .
      </p>
    </Page>
  );
}

export default function SubspeciesLab() {
  const data = validateSubspecies(subspeciesFile);
  if (!data) return <Empty />;

  const { sample, source, rows } = data;
  const labelShare = sample.unlabeled / sample.subspecies;
  const unnamedShare = sample.unlabeledFraction / sample.assignedFraction;

  return (
    <Page
      content="/lab/subspecies"
      title="One stool sample, at strain level"
      intro="A single public stool sample from a person with ulcerative colitis, sorted below the level of species by the HuMSub pipeline. The point is to show what the method measures, not to say anything about ulcerative colitis in general."
    >
      <LabNav current="subspecies" />

      <section>
        <h2 className={h2}>What this is</h2>
        <p className={prose}>
          The sample is the whole public sequencing run <span className="timecode">{sample.run}</span>:{" "}
          <span className="timecode">{count(sample.readPairs)}</span> read pairs,{" "}
          <span className="timecode">{count(Math.round(sample.archiveBytes / 1e6))} MB</span> gzipped, collected for
          the HMP2 / Integrative Human Microbiome Project (iHMP) IBD cohort. Its reads were compared with HuMSub, a
          catalogue that groups gut genomes below the level of species.{" "}
          <span className="timecode">{count(sample.subspecies)}</span> catalogue entries had enough overlapping
          sequence to report; the {Math.min(rows.length, SHOWN)} most abundant are charted here.
        </p>
        <p className={prose}>
          Nothing here was selected to make a point about ulcerative colitis. It is one public UC stool run put
          through a method built for research, so the figure, the labels and the gaps are all visible at once.
        </p>
        <StandingNote className="mt-6" />
      </section>

      <section>
        <h2 className={h2}>The numbers</h2>
        <div className="mt-6 border border-[var(--rule)] bg-[var(--paper-deep)] p-5">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
            <div>
              <dt className="slug text-[var(--ink-soft)]">Subspecies</dt>
              <dd className="timecode mt-1 text-2xl text-[var(--source)]">{count(sample.subspecies)}</dd>
              <dd className="mt-1 text-xs text-[var(--ink-soft)]">
                entries with at least {count(source.thresholdBp)} bp of overlap
              </dd>
            </div>
            <div>
              <dt className="slug text-[var(--ink-soft)]">Assigned</dt>
              <dd className="timecode mt-1 text-2xl text-[var(--source)]">{percent(sample.assignedFraction)}</dd>
              <dd className="mt-1 text-xs text-[var(--ink-soft)]">
                of the sample&rsquo;s abundance-weighted k-mers; the rest matched nothing at this threshold
              </dd>
            </div>
            <div>
              <dt className="slug text-[var(--ink-soft)]">Read pairs</dt>
              <dd className="timecode mt-1 text-2xl text-[var(--source)]">{count(sample.readPairs)}</dd>
              <dd className="mt-1 text-xs text-[var(--ink-soft)]">
                {count(sample.readPairs * 2)} reads, both mates, as deposited
              </dd>
            </div>
            <div>
              <dt className="slug text-[var(--ink-soft)]">Archive</dt>
              <dd className="timecode mt-1 text-2xl text-[var(--source)]">
                {count(Math.round(sample.archiveBytes / 1e6))} MB
              </dd>
              <dd className="mt-1 text-xs text-[var(--ink-soft)]">of gzipped FASTQ for this run</dd>
            </div>
          </dl>
          <p className="mt-5 max-w-prose border-t border-[var(--rule)] pt-4 text-sm">
            <span className="slug text-[var(--ink-soft)]">Label coverage: </span>
            <span className="timecode">{sample.unlabeled}</span> of <span className="timecode">{sample.subspecies}</span>{" "}
            entries ({percent(labelShare)}) have no species label at all, and they carry{" "}
            <span className="timecode">{percent(unnamedShare)}</span> of the assigned abundance.{" "}
            <span className="timecode">{sample.genusOnly}</span> more are named only to genus. Label coverage is
            partial, and the more abundant entries are the ones most often unnamed.
          </p>
        </div>
      </section>

      <section>
        <h2 className={h2}>The figure</h2>
        <p className={prose}>
          Each bar is one subspecies and its share of the sample. The length is an estimate of relative abundance in
          the sequenced DNA, not a count of living bacteria, and it is scaled to the largest bar rather than to a
          fixed axis. The two colours mark whether the catalogue could put a species name on the entry.
        </p>
        <SubspeciesBars
          rows={rows}
          total={sample.subspecies}
          assignedFraction={sample.assignedFraction}
          shown={SHOWN}
        />
      </section>

      <section>
        <h2 className={h2}>Where the sample comes from</h2>
        <p className={prose}>
          The run is public and its sample record carries the demographic and disease fields below. The iHMP study
          followed people over time; this page uses one stool metagenome from that cohort and nothing else.
        </p>
        <dl className="mt-6 grid gap-x-8 gap-y-4 border border-[var(--rule)] bg-[var(--paper-deep)] p-5 sm:grid-cols-2">
          <div>
            <dt className="slug text-[var(--ink-soft)]">Run</dt>
            <dd className="timecode mt-1 break-all">
              <External href={SRA}>{sample.run}</External>
            </dd>
          </div>
          <div>
            <dt className="slug text-[var(--ink-soft)]">Sample record</dt>
            <dd className="timecode mt-1 break-all">
              {sample.sampleName} / {sample.biosample}
            </dd>
          </div>
          <div>
            <dt className="slug text-[var(--ink-soft)]">Subject</dt>
            <dd className="mt-1">
              <span className="timecode">{sample.subject}</span>, {sample.sex}, age{" "}
              <span className="timecode">{sample.age}</span>
            </dd>
          </div>
          <div>
            <dt className="slug text-[var(--ink-soft)]">Condition in the record</dt>
            <dd className="mt-1">{sample.condition}</dd>
          </div>
          <div>
            <dt className="slug text-[var(--ink-soft)]">Sample</dt>
            <dd className="mt-1">
              {sample.bodySite}, {sample.assay}
            </dd>
          </div>
          <div>
            <dt className="slug text-[var(--ink-soft)]">Sequencer</dt>
            <dd className="mt-1">{sample.platform}</dd>
          </div>
          <div>
            <dt className="slug text-[var(--ink-soft)]">Collected</dt>
            <dd className="mt-1">
              <span className="timecode">{sample.collectedOn}</span>, {sample.country}
            </dd>
          </div>
          <div>
            <dt className="slug text-[var(--ink-soft)]">Cohort</dt>
            <dd className="mt-1">{sample.cohort}</dd>
          </div>
        </dl>
        <p className="mt-4 max-w-prose text-sm text-[var(--ink-soft)]">
          <span className="slug">Naming note: </span>
          the run&rsquo;s public record names the sample <span className="timecode">{sample.sampleName}</span> and the
          subject <span className="timecode">{sample.subject}</span>. The pipeline sketch file was labelled{" "}
          <span className="timecode">{sample.pipelineName}</span>. The demographic and disease fields above come from
          the public sample record, not from the local file name.
        </p>
        <div className="mt-6 max-w-prose">
          <p className="text-sm">
            <span className="slug text-[var(--ink-soft)]">Dataset citation: </span>
            Lloyd-Price J, Arze C, Ananthakrishnan AN, et al. Multi-omics of the gut microbial ecosystem in
            inflammatory bowel diseases. <em>Nature</em>. 2019;569:655-662.{" "}
            <External href="https://doi.org/10.1038/s41586-019-1237-9">doi:10.1038/s41586-019-1237-9</External>.
          </p>
          <Cite ids={["ihmp-2019", "sra-srr5935887"]} />
        </div>
      </section>

      <section>
        <h2 className={h2}>How it was measured</h2>
        <p className={prose}>
          Sourmash <span className="timecode">4.10.0</span> sketched the paired reads with{" "}
          <span className="timecode">k=51</span>, abundance weighting and{" "}
          <span className="timecode">scaled=1000</span>, then gathered them against the HuMSub k=51 index with a{" "}
          <span className="timecode">{count(source.thresholdBp)}</span> bp minimum overlap. Those two commands are:
        </p>
        <pre
          tabIndex={0}
          role="region"
          aria-label="The sourmash commands used for this sample"
          className="mt-3 max-w-full overflow-x-auto border border-[var(--rule)] bg-[var(--paper-deep)] p-4 text-xs leading-relaxed"
        >
          <code>{`sourmash sketch dna \\
  -p k=51,abund,scaled=1000 \\
  SRR5935887_1.fastq.gz \\
  SRR5935887_2.fastq.gz \\
  -o uc3011.sig

sourmash gather uc3011.sig \\
  HuMSub_51_1000.sbt.zip \\
  --threshold-bp 15000 \\
  -o uc3011.csv`}</code>
        </pre>
        <p className={prose}>
          The pipeline follows{" "}
          <External href={PIPELINE}>use_subspecies_catalog</External>, and the catalogue is the one released with
          Trickovic et al. (2025). The catalogue holds{" "}
          <span className="timecode">{count(sample.catalogueSignatures)}</span> signatures;{" "}
          <span className="timecode">{count(sample.overlappingSignatures)}</span> had sequence overlapping this
          sample, and the greedy gather reported the <span className="timecode">{sample.subspecies}</span> rows above
          the threshold. Species labels were added by the pipeline&rsquo;s annotation step; an empty label means it
          had no species name to give.
        </p>
        <p className={prose}>
          The catalogue and two simulated test samples are{" "}
          <External href={HUGGING_FACE}>mirrored on Hugging Face</External>. The original record, with its
          non-commercial academic terms, is the HuMSub entry in the{" "}
          <Link href="/data#humsub" className="text-[var(--source)] underline underline-offset-4">
            data library
          </Link>
          . This page only reports derived abundance numbers from the public run above.
        </p>
        <div className="mt-6 max-w-prose">
          <p className="text-sm">
            <span className="slug text-[var(--ink-soft)]">Catalogue and code: </span>
          </p>
          <Cite ids={["humsub-paper", "humsub-code", "humsub-data"]} />
        </div>
        <p className="mt-6 max-w-prose text-sm">
          The full <span className="timecode">{count(source.rows)}</span>-row annotated table is public at{" "}
          <a href={TABLE} className="text-[var(--source)] underline underline-offset-4">
            {TABLE}
          </a>
          . Every percentage on this page is recomputed from it; the committed copy&rsquo;s sha256 is{" "}
          <span className="timecode break-all">{source.tableSha256}</span>. The provenance and licence for that table
          are in{" "}
          <a href="/lab/subspecies/ATTRIBUTION.md" className="text-[var(--source)] underline underline-offset-4">
            its attribution file
          </a>
          .
        </p>
      </section>

      <section>
        <h2 className={h2}>What this cannot tell you</h2>
        <div className="mt-6 border-l-2 border-[var(--signal)] bg-[var(--paper-deep)] p-5 sm:p-6">
          <ul className="max-w-prose list-disc space-y-4 pl-5">
            <li>
              <strong>One sample, one person.</strong> This is a single stool sample from one
              29-year-old female participant with ulcerative colitis. There is no healthy comparison here and no second
              UC sample. It cannot show what is typical in UC, what differs from a healthy gut, or whether any
              subspecies causes, predicts or tracks disease. Abundance is not cause.
            </li>
            <li>
              <strong>The paper behind the method studied colorectal cancer, not UC.</strong> HuMSub&rsquo;s disease
              analysis is in colorectal cancer. This page borrows the catalogue and pipeline to demonstrate them on a
              public UC sample; it does not replicate, extend or contradict that paper&rsquo;s cancer findings, and it
              says nothing about cancer risk.
            </li>
            <li>
              <strong>Most of what was measured has no species name.</strong>{" "}
              <span className="timecode">{sample.unlabeled}</span> of <span className="timecode">{sample.subspecies}</span>{" "}
              entries ({percent(labelShare)}) are UHGG-only clusters with no species label, and they hold{" "}
              <span className="timecode">{percent(unnamedShare)}</span> of the assigned abundance. A named bar means
              the catalogue could label that cluster, not that the organism is harmful or helpful. Label coverage is
              partial.
            </li>
            <li>
              <strong>This is research-grade, not a clinical test.</strong> Strain-level profiling has no validated
              role in diagnosing UC, choosing a treatment or monitoring it. Do not expect it from a stool test, and do
              not change anything on the basis of this page.
            </li>
            <li>
              <strong>A percentage is not a cell count.</strong> The estimate depends on DNA extraction, library
              preparation, the catalogue, the k-mer size and the overlap threshold. A different pipeline or database
              would give different numbers from the same stool.
            </li>
          </ul>
          <p className="mt-5 max-w-prose text-sm">
            The plain-language topic on{" "}
            <Link href="/understand#subspecies" className="text-[var(--source)] underline underline-offset-4">
              gut bacteria at the strain level
            </Link>{" "}
            explains what HuMSub measures and why the cancer finding is not a UC finding. Read the{" "}
            <Link href="/disclaimer" className="text-[var(--source)] underline underline-offset-4">
              disclaimer
            </Link>{" "}
            for what this site does and does not offer.
          </p>
        </div>
      </section>
    </Page>
  );
}
