# Changelog

What changed on the [live site](https://ulcerative-colitis.vercel.app), newest first.

## 2026-12-31

### Added

- [Newer research](/understand#subspecies): a topic on gut bacteria at the strain, or subspecies,
  level — what the 2025 HuMSub catalogue measures, and why the paper behind it studied colorectal
  cancer rather than ulcerative colitis
- [Data library](/data#humsub): the HuMSub subspecies catalogue, with its non-commercial academic
  terms and the paper it belongs to
- [Strain-level lab](/lab/subspecies): one public stool sample from a person with ulcerative colitis,
  read below the level of species with the HuMSub pipeline — the 32 most abundant subspecies, the
  sample's public provenance, and what one sample cannot show

### Changed

- The [model lab](/lab) and the strain-level lab share tabs, and the top bar's Tools menu gains
  Strain-level lab

### Fixed

- [Eating with ulcerative colitis](/eating) now shows its review status and last-checked date, like
  the other pages that cite sources

## 2026-12-29

### Added

- [Model lab](/lab): a small model trained on a public dataset of endoscopy images,
  shown openly with the numbers it scored on images it never saw, its own stated limits,
  and six sample images from the dataset — including two it gets wrong. It runs only on
  those committed samples and never on an image you bring

### Changed

- The top bar's Tools menu gains Model lab

## 2026-12-20

### Changed

- [When to get help now](/urgent) now speaks to US readers: call 911 and go to the ER in an
  emergency, and your doctor's office, a nurse advice line or urgent care for same-day advice,
  instead of the UK's 999, A&E and 111
- The top bar is regrouped into six items: Understand and Eating sit under a Learn
  menu, and Simulator, Tracker, Journal and Data sit under a Tools menu, with menus
  that open on hover or keyboard focus; a phone keeps every link as a plain list
- The theme switch is now text the size of the other links, level with them, instead
  of a boxed button that hung below the row

## 2026-11-30

### Added

- [Compare medicines](/treatments/compare): vedolizumab and infliximab side by side, with trial results
  by earlier treatment where reported, side effects and warnings from the US labels, Medicare payment
  limits and the makers' cost help
- A country choice in [live trial search](/data/search), showing trials that list a study site there

## 2026-11-27

### Added

- The builder's own story on the [About](/about) page

### Changed

- The [model card](/simulator/model) now says plainly that its numbers were chosen by hand,
  and cites the classification used to name disease extent

## 2026-11-26

### Added

- [My UC Journal](/journal), a prototype that keeps entries on your device, with export,
  import, CSV copy and delete everything
- [Consent terms 0.1](https://github.com/shagunmistry/ulcerative-colitis/tree/main/spec/consent-terms),
  a draft format for terms that travel with exported data
- [Data commons](/commons) vision and roadmap, and a [Get involved](/get-involved) page
- Per-page [clinical review status](/reviewers) and a reviewer checklist
- [About](/about) page
- "Was this helpful?" on content pages
- Counts of five actions with no personal data, Vercel Speed Insights, and a `/stats` page
  that stays unlinked until its numbers are filled in
- Contributing guide, code of conduct, issue and pull request templates
- This changelog, and a citation check that runs on pull requests

### Changed

- The simulator's explanation is now a full [model card](/simulator/model) listing every number
- Outside links are always underlined, the 3D colon is described in words, and the 3D view
  stops gliding when reduced motion is requested
- The privacy page lists everything that is now measured

## 2026-11-25

### Added

- [Data library](/data) with licence, access and citation for each dataset
- [Live search](/data/search) of ClinicalTrials.gov, PubMed and Hugging Face

### Changed

- Feedback votes that nobody received were replaced with a GitHub report link

## 2026-11-24

### Added

- Plain-language topics with sources, trial results, search, further reading and the 3D
  teaching simulator
