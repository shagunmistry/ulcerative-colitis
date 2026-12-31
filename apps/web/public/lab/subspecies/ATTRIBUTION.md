# Strain-level demo: source and terms

This folder holds the annotated abundance table shown on
[the strain-level lab page](/lab/subspecies).

## What the table is

`uc3011_annotated.csv` is the output of one run of the HuMSub pipeline on one public
stool metagenome. It has 256 rows, one per catalogue entry that passed the reporting
threshold, and these columns:

| column | meaning |
| --- | --- |
| `name` | UHGG cluster id, preserved as text with its leading zeros |
| `species` | the catalogue's species label, empty when it has none |
| `f_unique_weighted` | sourmash's weighted share of the sample assigned to the entry |
| `intersect_bp` | bases of the catalogue entry covered by the sample |
| `query_containment_ani` | containment ANI for the match |

The page reads a trimmed copy of the 60 most abundant rows from
`apps/web/lib/lab/subspecies.json`; `pipelines/verify-subspecies.mjs` checks that the
trimmed copy still agrees with this full table.

## Sample and dataset

- Run: [SRR5935887](https://www.ncbi.nlm.nih.gov/sra/?term=SRR5935887)
- BioSample: SAMN07509588, sample C3003C9, subject 3003
- Record: female, age 29, ulcerative colitis, stool, USA, collected 2014-08-28
- Cohort: HMP2 / Integrative Human Microbiome Project (iHMP) IBD cohort
- Citation: Lloyd-Price J, Arze C, Ananthakrishnan AN, et al. Multi-omics of the gut
  microbial ecosystem in inflammatory bowel diseases. *Nature*. 2019;569:655-662.
  [doi:10.1038/s41586-019-1237-9](https://doi.org/10.1038/s41586-019-1237-9),
  PMID 31142855.

The sample record's public fields are the source for the age, sex, disease and
collection details on the page. The pipeline sketch was labelled `uc-3011C9`; that is a
local file name, not the subject id in the public record.

## Method

- sourmash 4.10.0, `sketch dna -p k=51,abund,scaled=1000`
- `gather` against `HuMSub_51_1000.sbt.zip`, `--threshold-bp 15000`
- Pipeline: [SilasK/use_subspecies_catalog](https://github.com/SilasK/use_subspecies_catalog)
- Catalogue: Trickovic M, Kieser SD, Zdobnov EM, Trajkovski M. Subspecies of the human
  gut microbiota carry implicit information for in-depth microbiome research.
  *Cell Host Microbe*. 2025;33:1446-1458.e4.
  [doi:10.1016/j.chom.2025.07.015](https://doi.org/10.1016/j.chom.2025.07.015)
- Catalogue record: [Zenodo 15862096](https://zenodo.org/records/15862096)
- Mirror: [huggingface.co/datasets/shagunmistry/humsub](https://huggingface.co/datasets/shagunmistry/humsub)

## Terms

The HuMSub catalogue is released for non-commercial academic research only, under its
own terms rather than an open licence; see [the data library entry](/data#humsub). The
sample is public iHMP data and remains subject to that project's data-use terms. This
derived table is committed to demonstrate the method on one sample. It is not a
clinical result and must not be used to diagnose, treat or advise anyone.
