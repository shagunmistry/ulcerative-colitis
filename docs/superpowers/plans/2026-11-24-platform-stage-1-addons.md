# Stage 1 Add-ons: PWA, Glossary, Print, OG Images, RSS, Feedback

> **For Hermes:** Use subagent-driven-development skill to implement this plan task-by-task.

**Goal:** Add six quality-of-life features to the UC platform: offline support, glossary tooltips, print styles, social preview images, RSS feed, and topic feedback.

**Architecture:** Most features are client-side only (PWA, glossary, feedback, print). OG images and RSS are build-time generated static files. Glossary data lives in `packages/evidence` alongside other content. No new paid services, no accounts.

**Tech Stack:** Next.js 16, TypeScript, Tailwind 3, React 19, `next-themes`, existing monorepo structure.

---

## Feature 1: PWA / Offline Support

**Goal:** The site works without network after first visit. Topics, static pages, and the simulator shell are cached. Search still works (it's client-side).

**Approach:** `next-pwa` or manual service worker via a `sw.js` in the public directory. Use a `manifest.json` for installability. Cache strategy: stale-while-revalidate for pages, cache-first for static assets.

### Task 1.1: Create manifest.json
**Files:** Create `apps/web/public/manifest.json`

### Task 1.2: Add manifest and theme-color meta to layout
**Files:** Modify `apps/web/app/layout.tsx`

### Task 1.3: Create service worker
**Files:** Create `apps/web/public/sw.js`

### Task 1.4: Register service worker
**Files:** Create `apps/web/components/ServiceWorker.tsx` (client component), modify `apps/web/app/layout.tsx`

### Task 1.5: Verify offline
**Files:** None — manual browser check
- Build, serve, load pages, go offline, verify pages and search still work.

---

## Feature 2: Glossary Tooltips

**Goal:** Medical terms get inline definitions on hover/tap without leaving the page.

**Approach:** A `GLOSSARY` record in `packages/evidence/src/glossary.ts` mapping terms to one-sentence definitions. A `<Glossary>` client component in `apps/web` that wraps text and shows a tooltip on hover (desktop) or tap (mobile). Terms in topic content automatically get tooltips via a markdown-like post-processor or explicit `<Glossary>term</Glossary>` usage.

For Stage 1: keep it simple. A `<Glossary>` component that wraps children and shows a tooltip. Content authors wrap terms manually. Auto-linking can come later.

### Task 2.1: Create glossary data
**Files:** Create `packages/evidence/src/glossary.ts`, modify `packages/evidence/src/index.ts`

### Task 2.2: Create Glossary component
**Files:** Create `apps/web/components/Glossary.tsx`

### Task 2.3: Add glossary terms to topic content
**Files:** Modify `apps/web/components/Topic.tsx` — wrap defined terms. Also add to `apps/web/app/simulator/model/page.tsx` and any other page with medical terms.

### Task 2.4: Test tooltip behavior
**Files:** None — manual browser check
- Hover over terms, verify tooltip appears. Tap on mobile, verify tooltip appears and dismisses on tap-away.

---

## Feature 3: Print Stylesheet

**Goal:** Printed pages look clean: no nav, no footer chrome, all `<details>` expanded, sources rendered as footnotes, readable typography.

**Approach:** A `print.css` file with `@media print` rules. Imported in `globals.css` or `layout.tsx`.

### Task 3.1: Create print stylesheet
**Files:** Create `apps/web/app/print.css`

### Task 3.2: Import print styles
**Files:** Modify `apps/web/app/layout.tsx`

### Task 3.3: Verify print output
**Files:** None — manual browser check
- Print preview each page type (landing, understand, treatments, simulator, model, search). Verify no nav, all details open, sources visible, readable.

---

## Feature 4: OpenGraph Images Per Topic

**Goal:** Sharing a link to any topic page shows a nice preview card with the topic title, badge, and site name.

**Approach:** Build-time generation of static PNG images. Use a simple approach: an API route in Next.js (`/og/route.tsx` using `ImageResponse` from `next/og`) that generates OG images dynamically for any topic. This avoids pre-generating images for every topic but works at share time.

Alternative: since topics are static data, pre-generate them at build time. But dynamic is simpler for now.

### Task 4.1: Create OG image route
**Files:** Create `apps/web/app/og/route.tsx` — dynamic OG image generation using `next/og` `ImageResponse`

### Task 4.2: Add OG metadata to topic pages
**Files:** Modify `apps/web/app/understand/page.tsx`, `apps/web/app/treatments/page.tsx`, `apps/web/app/treatments/other/page.tsx` — add `openGraph` and `twitter` metadata with the OG route URL.

### Task 4.3: Verify OG images
**Files:** None — manual check
- Visit `/og?title=Test&badge=Strong` in browser. Verify image renders. Test with social media debuggers (opengraph.xyz, Twitter Card Validator) after deploy.

---

## Feature 5: RSS/Atom Feed

**Goal:** Patients and researchers can subscribe to topic and trial updates.

**Approach:** Build-time generated `feed.xml` in the public directory. A script in `pipelines/` that reads topics from `@uc/evidence` and generates Atom XML. Run as part of the build or as a manual pipeline.

### Task 5.1: Create RSS generation script
**Files:** Create `pipelines/generate-feed.mjs`

### Task 5.2: Add build step for feed generation
**Files:** Modify `apps/web/package.json` (add prebuild script), or modify `turbo.json`

### Task 5.3: Add feed link to layout
**Files:** Modify `apps/web/app/layout.tsx` — add `<link rel="alternate" type="application/atom+xml" href="/feed.xml">`

### Task 5.4: Verify feed
**Files:** None — manual check
- Run build, check `/feed.xml` renders valid Atom. Validate with W3C Feed Validator or `xmllint`.

---

## Feature 6: Topic Feedback ("Was this clear?")

**Goal:** Readers can thumb-up or thumb-down each topic. Data stays in localStorage. No accounts, no servers.

**Approach:** A `<Feedback>` client component rendered inside each `<Topic>`. Stores `{ [topicId]: "up" | "down" | null }` in localStorage. Shows current vote state. A simple count of votes could be shown locally (just for that user's own record, not aggregated).

### Task 6.1: Create Feedback component
**Files:** Create `apps/web/components/Feedback.tsx`

### Task 6.2: Add Feedback to Topic component
**Files:** Modify `apps/web/components/Topic.tsx` — render `<Feedback topicId={topic.id} />` inside each topic.

### Task 6.3: Verify feedback behavior
**Files:** None — manual browser check
- Vote on topics, reload page, verify votes persist in localStorage. Verify no network requests.

---

## Global Verification

After all features are implemented:

```sh
pnpm test && pnpm typecheck && pnpm build
```

- [ ] All existing tests pass
- [ ] No type errors
- [ ] Build succeeds
- [ ] `pnpm verify:evidence` passes
- [ ] `pnpm verify:links` passes
- [ ] Browser check at 390px and 1440px, both themes: no regressions
- [ ] Each new feature works as described in its verification step
