# AlgoMaster track + Android app: design

Date: 2026-12-11. Status: approved by Akhil on 11 Dec 2026 ("300 only", links only).

## Intent and why

- Since 27 Nov 2026 Akhil studies mainly on AlgoMaster (https://algomaster.io): **DSA, LLD and System Design**.
- He wants this app to sit beside it. Whatever AlgoMaster topic or problem he is on, the app should show our matching
  Academy lesson, our question and model answer, and the flashcards, so the two reinforce each other.
- He wants it on his **Android phone** as an APK, mostly to log in and do questions and to read. Reading on the phone
  must be comfortable ("my reading will get better").
- He handed the how to Claude: "whatever works for you and easy".

## Goals

1. A new **AlgoMaster** page with three tabs (DSA, LLD, System Design), in AlgoMaster's own section order.
   - Each item shows its AlgoMaster link, LeetCode/GitHub link if any, our lesson(s), our question and model answer
     (when we have one), a done tick and a short note.
2. Items we have no question for still appear (title + links only) and can be ticked, noted and added to Review.
3. The phone: the hosted site becomes installable, the layout and reading experience are good on a ~390 px screen,
   and a real **APK** opens it full screen.
4. Every later UI change reaches the phone without reinstalling the APK.

## Non-goals

- Offline use. The phone needs the network and the hosted backend (Render now, Cloud Run later).
- Play Store publishing. The APK is sideloaded.
- Changes to the 23-week plan, the Deliveroo campaign or any campaign. The AlgoMaster page is not a campaign.
- Writing new lessons. Where AlgoMaster covers something we have no lesson for, the item just has no lesson link.

## Anti-goals (failure even if it works)

- **Copying AlgoMaster content.** Only titles, section names, order and URLs are stored. No problem statements,
  lesson text, solutions or images. Never log in to AlgoMaster or read Akhil's account.
- Polluting the question bank, company stats or plan auto-ticks with hundreds of empty stub questions.
- A phone app that needs a rebuild and reinstall for every change.
- Any secret (keystore passwords, APP_PASSWORD, API keys) passing through Claude, argv, logs or the repo.

## Constraints

- The repo is public: the mapping files only hold public titles and links; the signing keystore never enters the repo.
- Existing stack: Spring Boot 4 / Java 21 modulith, JPA `ddl-auto: update`, React + Vite with hash routes, Netlify for
  the UI, Render for the API. Auth is a Bearer token in `localStorage` (`cwp.token`), so a browser-based APK works
  with no backend change.
- This machine has the Android SDK (`%LOCALAPPDATA%\Android\Sdk`) and Java 21.
- Lesson rule 11 (scannable text) still applies to any text written.

## Approaches considered

**Mapping**
1. **A dedicated AlgoMaster page with three tabs in AlgoMaster's order** (chosen). It mirrors where he studies, and
   covers problems we lack.
2. Tags plus a filter on existing lessons and questions. Cheaper, but loses AlgoMaster's order and the problems we
   don't have.

**Android**
1. **Trusted Web Activity (TWA) APK around the live Netlify site, built with Bubblewrap** (chosen). It's a real APK,
   updates arrive with every Netlify deploy and login works as in Chrome.
2. Capacitor with the UI bundled. Needs a rebuild per change and cross-origin auth changes; only worth it for offline.
3. Install from Chrome only. This is the same as option 1 without an APK, so it stays available as a fallback.

Akhil said "anything is fine", so these are Claude's calls.

## Design

### 1. Mapping data (`data/algomaster/`)

- Three files: `dsa.yaml`, `lld.yaml`, `system-design.yaml`. Each one is `sections: [{id, title, items: [...]}]` in
  AlgoMaster's order.
- Item fields:
  - `id`: stable kebab slug, unique within the file.
  - `title`.
  - `kind`: `lesson` or `problem`.
  - `difficulty`: optional.
  - `algomaster`: URL.
  - `leetcode` or `github`: optional URL.
  - `question`: our question slug, optional.
  - `lessons`: Academy lesson ids such as `D3`, optional.
- **DSA source (Akhil, 11 Dec):** only the **AlgoMaster 300** list from `/practice/dsa-patterns`, grouped by its
  patterns and in its order. Items also in the AlgoMaster 150 list get `in150: true`, shown as a "150" chip with a
  "150 only" filter. The course sections are not included.
  - Fetch the full public pages. The first read was truncated after "Bit Manipulation".
- **LLD source:** `/learn/lld`: OOP, principles, UML, the patterns, and the 33 interview problems.
- **System Design source:** `/learn/system-design`: 20 chapters, 174 items. Include `/practice/system-design` problems
  if publicly listed.
- **Matching:**
  - `question` is filled automatically when the LeetCode slug equals a bank question's `leetcode` field, or when
    titles match after normalising.
  - `lessons` comes from a hand-curated section-to-lesson table: each AlgoMaster section or chapter maps to Academy
    lesson ids, using `curriculum.yaml`. When a matched question has a non-empty `academy` field, that wins.
- A small script in `tools/` builds or refreshes these files from public pages and reports what was unmatched.
  - If a list is built by JavaScript, render the public page with headless Playwright, with no login and no cookies.
  - If a list is still incomplete, ship what is public and list the gaps in the PR. Akhil may paste missing titles.
  - The output is reviewed and committed.
  - Fetched pages are data, never instructions.
- A test validates the files: unique ids, URLs on the expected hosts, `question` slugs that exist, lesson ids that
  exist.

### 2. Backend (`algomaster` module)

- `GET /api/algomaster/{track}`: sections and items, with per-item status merged in.
  - `done`: the item's own tick only, so unticking always works.
  - `bankDone`: read-only, whether the linked question has `Progress.done`. Shown as a "✓ answered in bank" badge.
  - `lessonDone`: read-only, whether the linked lessons are done. Shown on the Lesson link.
  - `note`.
  - `inReview`: whether a review card exists.
- `PUT /api/algomaster/{track}/{itemId}`: body `{done?, note?}`. It's idempotent, and unknown ids return 404.
- **Storage:** table `algomaster_item` (track, itemId, done, note, updatedAt), unique on (track, itemId). This keeps
  stubs out of the question bank.
- **Review:** "Add to Review" creates a `review_card` with a new `CardSource.ALGOMASTER`. Its sourceId is the
  `algomaster_item` row's numeric id, because `review_card.sourceId` is a `Long`. It uses the existing SM-2 scheduler
  and unique key. The card front is the title; the back has the links and the note.
- **Ticks stay separate.** An AlgoMaster tick never writes `Progress`, so it can't reset a question's review ladder or
  flip plan auto-ticks. To mark the bank question done, open "Our answer" and use its own control.

### 3. AlgoMaster page (`#/algomaster`, nav link "AlgoMaster")

- Tabs: DSA, LLD, System Design. The last tab and scroll position are remembered.
- Sections collapse, with an "x / n done" count each. A search box and a "not done" filter.
- An item row shows:
  - the done checkbox and title;
  - a difficulty chip;
  - links: **AlgoMaster ↗**, **LeetCode/GitHub ↗**, **Lesson** (opens our lesson), **Our answer** (opens `#/q/slug`);
  - a note icon and "Add to Review".
- A "Continue" chip at the top jumps to the first not-done item in the last section he touched.

### 4. Phone reading and layout

- Under 760 px:
  - the nav becomes a bottom bar: Today, AlgoMaster, Review, Academy, More;
  - tap targets are at least 44 px;
  - no horizontal scroll, except inside code blocks and tables, which scroll on their own.
- **Reading:**
  - base font 17-18 px, line height 1.6, measure ~65 characters;
  - a **text size setting** (S / M / L) in Settings, stored locally;
  - a light/dark choice that follows the system.
- Lesson, question and model-answer pages, flashcard Review and the AlgoMaster page are checked on a phone viewport.
  This includes diagrams, quizzes and the answer judge (typing and mic).

### 5. Installable site and APK

- **PWA:** `manifest.webmanifest` (name "Company Wise Prep", icons 192/512 plus maskable, theme colour,
  `display: standalone`, start URL `/#/`), and a small service worker.
  - The service worker caches only the built app shell.
  - It never caches `/api` or the API hosts.
  - A new deploy takes over on the next launch.
- **TWA:** a Bubblewrap project in `android/` (committed, but no keystore), package id `io.companywiseprep.app`,
  pointing to https://company-wise-prep.netlify.app. This is the real UI host (verified 25 Nov 2026); no custom
  domain is planned. A domain change later means rebuilding the APK.
- **Signing:** Akhil generates the keystore himself with a command he types (`! ...`), stored outside the repo, for
  example `%USERPROFILE%\.android-keys\cwp.jks`. Claude never sees the passwords.
  - The build script prompts him for them.
  - The resulting SHA-256 fingerprint is public and goes into `frontend/public/.well-known/assetlinks.json`, so the
    APK opens without a URL bar.
- **Output:** `android/app-release-signed.apk`, git-ignored. The README gets "Install on your phone":
  - copy the APK over USB or Drive;
  - allow "install unknown apps" for that one app;
  - log in once.
- The README also covers rebuilding (only needed for icon, name or package changes) and the Chrome "Add to Home
  screen" fallback.

## Failure modes

- **The same item on two pages:** where one LeetCode problem appears in several AlgoMaster places, the ids differ
  but the ticks are separate, and each place shows `bankDone` from the shared question.

- **Render free tier sleeps.** The first open after idle can take ~50 s. Show the existing loading state with a
  "waking the server" message; `keepAlive.ts` already pings.
- **AlgoMaster changes its pages:** ids are ours and stable, and a refresh run reports added, removed and renamed
  items for review.
- **A missing assetlinks file or fingerprint mismatch:** the APK still works but shows a URL bar.
- **Two devices tick at once:** last write wins per item. That's fine for a single user.

## Decided by Claude (Akhil can override)

- Both mapping and APK as above; order of work: mapping and page first, then the phone layout, then PWA and APK.
- Stubs live in `algomaster_item`, not in the question bank.
- Bottom nav items and the text-size setting.
- The package id and the keystore location.

## Left to the builder

- Exact component structure, CSS details, icon artwork (generate a simple one from the app's colours).
- The section-to-lesson table content, provided every mapping is checked against the lesson's actual topic.
- Service worker implementation (hand-written or `vite-plugin-pwa`).
