# Wonderlings for years: the longevity plan

- **Date:** 2026-11-29 · **Status:** synthesis of six research tracks, each revised after an adversarial critique. Design and research only: nothing here changes code, and this is not legal, tax or financial advice. Tyler decides every decision in §2; each has a recommended default.
- **Brief:** Tyler: *"I would love for this game to blow up and stay around for years."* He has the budget to do this properly. The job is to make that real without breaking any non-negotiable, because children's, parents' and teachers' trust is the moat.
- **Tracks (the detail lives there; this page only joins them):**
  - *stores*: `docs/plans/longevity/stores-and-compliance.md` (revision 2): store rules, COPPA, the privacy policy, release process, schools pack.
  - *languages*: `docs/plans/longevity/languages.md` (revision 2): Spanish first, the i18n layer, voices per language.
  - *evidence*: `docs/plans/longevity/evidence-without-tracking.md` (revision 2): proving learning with nothing collected.
  - *sustain*: `docs/plans/longevity/sustainability.md` (revision 3): money, structure, costs.
  - *liveops*: `docs/plans/longevity/living-world.md` (revision 2): how the world grows without FOMO.
  - *engineering*: `docs/plans/longevity/engineering-health.md` (revision 2): CI, saved data, assets, two trunks.
- **Build waves:** `docs/plans/2026-11-29-whole-game-plan.md` did **not exist** when this was written. The roadmap therefore fits around the build waves that do exist, the curriculum's waves 0-5 (`docs/curriculum/architecture.md` §5.3) and the engine specs in `docs/plans/specs/`, on a separate "build" lane. When the whole-game plan lands, re-sequence the build lane and keep the other lanes.
- **Interactive board:** `notebooks/longevity_plan.py` (marimo, DuckDB table `longevity_roadmap` and `longevity_decisions` in `notebooks/research.duckdb`, filters by track, quarter, status and launch blocker). Its `ROADMAP` and `DECISIONS` lists are the source for §2 and §3 below, which were generated from them.
- **Evidence labels** follow the tracks: (R) seen in this repository, (S) from a search summary of a named source, (U) unverified or my judgement. Facts are cited in the track documents, not repeated here.

---

## 1. The strategy on one page

Wonderlings lasts if three things stay true for a decade, on two foundations.

**1. The trust moat: promises anyone can check, and nothing that manipulates.**
- *Privacy you can verify, not just read.* No SDKs, no accounts, no analytics; a build-time CSP with `connect-src 'self'`; an e2e that fails on any outside request (R). Keep it true on every platform: the Android WebView's own metrics off, assets only from the app's own origin, native egress evidence with every release (*stores* G26, *engineering* §3.6).
- *Words that are literally true.* One vetted set of privacy sentences, reused word for word everywhere, with a release gate that greps for absolutes such as "never leaves the device" (*stores* §5.0). Two shipped statements are untrue today: the name sentence and the "anonymous" backup.
- *No manipulation, by test.* "Arrive and stay": nothing opens, closes or counts down by date; no push, streaks, loot or guilt; characters invite honestly and never say they miss the child (*liveops* W1-W10).
- *Things Lundeen Labs owns outright.* A cleared name, consented voices, human-authored core art, a written chain of title (*stores* G1, D8; *sustain* SG16-SG17).
- *Paperwork schools need.* ACR/VPAT, NDPA v2, per-platform privacy statements, before districts' ADA Title II date (2027-04-26) (*stores* §8).

**2. Learning quality that is proven without tracking.**
- The engine already teaches well: CPA, mastery gating, misconception diagnosis, spaced review (R).
- It must record enough to be understood later (Attempt v2, build stamps) and report honestly to grown-ups with measures that move as a child improves, never a raw first-try rate (*evidence* §5.1-5.2).
- Evidence climbs the ESSA tiers through studies run *beside* the product: Tier IV (with a qualitative study) in 2027, Tier III in 2027-28, Tier I or II in 2028-30 paid by Tyler through an independent evaluator, and every result published (*evidence* D4, D9).

**3. A living world that grows without pressure.**
- New lands, areas, stories and seasons arrive once, from their host, and stay forever (*liveops* §6.2).
- The pace is set by engine work, not content: 29 of the 46 unbuilt K-2 areas need the reading or science engine, and most math areas need new activity kinds (*liveops* §6.8). Tier 1 money buys one land a year; Tier 2 buys two plus quarterly drops.
- Rewards follow `docs/plans/specs/reward-engine.md`: a little star per skill that grows when the child remembers, naps visibly, never shrinks (*liveops* §6.4).
- Spanish (`es-419`, US first) is the first new language, as a dimension of the voicepacks spec's packs (*languages*).

**Foundation A: money that outlasts attention.** Tyler's own money is the strongest source, if it is made durable: a written commitment with a reserve, a structure with explicit mission locks, no in-app purchases, website donations, a Classroom Kit for adults, and free channels before paid ones (*sustain* SR1-SR6b). Fixed costs are about $1.5k-$5k a year; people are the real cost.

**Foundation B: engineering that cannot lose a child's progress.** One trunk instead of two; releases rebuilt from a clean checkout with a gate report; saved progress protected against eviction, rollbacks and mid-activity reloads; assets in hashed per-land packs on one origin; the rebuild inputs off a single Windows drive (*engineering*; *stores* G15, G23-G25; *sustain* SG3).

**What "blow up" means here.** Growth comes from parents and teachers passing it on: Teacher Approved, Common Sense, App Store featuring, schools, evidence, Spanish. Children are never the marketing channel.

---

## 2. Decisions Tyler must make

Each row is one decision across all tracks (several tracks had their own version; these merge them). "Decide by" is the roadmap quarter in §3. **L1, L2, L5, L7, L8, L9 and L10 gate a public launch**; the rest shape the year and beyond.

| ID | Decision | Options | Trade-offs | **Recommended default** | Decide by | Tracks |
|---|---|---|---|---|---|---|
| L1 | The name | Keep 'Mathlings' if it clears / rename now | A pending MATHLINGS filing in Class 41 (Spritebox LLC, 2026-04-09) may have priority; a rename is cheapest before stores, press and domains | **Pause new public promotion now; clear US and internationally; keep only if it clears, then file in the entity's name; pick a fallback in parallel** | Q1 (now) | stores D1, G1; sustain SG17, SD15 |
| L2 | Entity and structure | LLC only / 501(c)(3) now / LLC now and founder-funded 501(c)(3) by end 2027 / public benefit corporation / mission-controlled LLC | An LLC keeps SBIR and speed; a nonprofit gives donations, Ad Grants, foundations and permanence, but can still sell its assets, and Tyler's IP gift deducts only at cost basis | **Confirm the LLC exists; LLC for the store launch; 501(c)(3) by end 2027 with explicit mission locks, aiming at 509(a)(2) public-charity status; counsel session first** | Q1 confirm; Q2 counsel; Q3 form | stores D2; sustain SD1, §5.3a |
| L3 | Tyler's funding commitment | Unstated / private / public with a reserve | A public horizon is the strongest trust signal but must be backed by money set aside (FTC Act §5) | **Public, with a segregated reserve or donor-advised fund first; include the evidence budget** | Q1 | sustain SD13, SG5, SG8 |
| L4 | Budget tier and content cadence (one decision) | Tier 1: one land a year plus stories and seasons / Tier 2 (3-5 people, about $400k-$900k a year): two lands a year plus quarterly drops | The limit is engine work (new kinds, reading and science engines), not content; Tier 2 finishes Book 1's math lands in about 3-4 years | **Tier 1 by default; Tier 2 only if Tyler commits the money** | Q1 | sustain SD10; liveops WD1, §6.8 |
| L5 | How grown-ups pay | None / Supporter IAP / website donations only / family unlock | Any IAP puts an 'In-App Purchases' label on both listings and costs the Apple fee waiver; a family unlock breaks M2 | **No store billing products; website donations; in-app donations only after nonprofit approval; delete 'family unlock' from the spec** | Q1 | sustain SD3, SG1 |
| L6 | CI | No hosted CI with local gates and a gate report / fix billing and budget $50 a month / public repo / self-hosted | Tyler said on 2026-11-03 GitHub is for version control only; hosted CI gives third-party-reproducible evidence; a public repo needs a history audit first | **No hosted CI (local gates, pre-push hook, gate report saved with each release) unless Tyler wants it back** | Q1 | engineering D1, §3.1 |
| L7 | The canonical trunk | This branch (reef) / PR #3 (curriculum waves, generator split) / merge both | Every week apart makes the merge harder; PR #3 also carries owner decisions | **Merge both, PR #3's generator layout first, reef re-expressed in it** | Q1 (now) | engineering D11, §3.0 |
| L8 | Web hosting | Firebase with alerts only / alerts plus a billing-disable hook / one hostname on a flat-cost host | Alerts do not cap spend; a public 124 MB file invites denial of wallet; a second hostname breaks the CSP and the privacy e2e | **Alerts plus a disable hook now; move the whole site, or its audio through a same-hostname route, before any press push** | Q1 now; Q3 move | stores D7; sustain SR3; engineering §3.6 |
| L9 | Store posture | Kids 5-and-under / Kids 6-8 / Education only; Families vs mixed audience | Kids Category is 'once in, always in', which locks the non-negotiables in; one age band per app | **Apple Kids 6-8; Google Families 5 and under plus 6-8; organization accounts** | Q2 | stores D3, D4; liveops WD9 |
| L10 | The child's name and voice in v1 | Ship the recorder / hide it in native v1; name in backups by default / out / forced choice | The recorder needs a mic key and a gate; a name in every backup file spreads PII | **Hide the recorder in native v1; a forced 'Include my child's name?' choice on export** | Q1 | stores D5, D15, G22 |
| L11 | Parental gate | Keep a x b (3..9) / harder arithmetic / a x b plus an accessible alternative | Harder arithmetic shuts out grown-ups with dyscalculia or another language | **Keep a x b, add a described press-and-hold alternative, localize it, speak 'ask a grown-up'; a stronger gate for any payment entry or teacher view** | Q2 | stores D14; evidence D13 |
| L12 | Voices | Keep dataset clones / commission finished lines / pay actors for consented cloning-reference licences | Each mascot is a clone of an identifiable volunteer; CC BY covers copyright, not voice rights; per-land parity matters | **Paid, consented cloning-reference licences for the narrator and each land's core cast, in every language, before a marketing push or character licensing** | Q2 | stores D8; languages decision 4; sustain SR9 |
| L13 | Research data | Never / study build only / study code from a consent form / public 'Help improve' button | A public sharing button contradicts M4 and invites files to the support inbox | **Study build or a consent-form study code only; files go to the partner or evaluator, never Lundeen Labs** | Q2 | sustain M4, SD12; evidence D2, D12 |
| L14 | Evidence ambition and money | Tier IV only / Tier III by 2028 / Tier I or II by 2030; SBIR / IES / founder-funded evaluator | IES was cut deeply; Tier IV does not open Section 1003 money; Tyler can pay for a credible evaluation now | **Tier IV in Q2 2027 (with a qualitative study), Tier III in 2027-28, Tier I or II 2028-30 via an independent evaluator Tyler funds; publish everything** | Q2 | evidence D4, D9; sustain SD5 |
| L15 | Several children on one device | Later / before school outreach / never (rely on Shared iPad) | Without profiles a classroom shares one learner model per tablet | **Decide before school outreach; animal-face profiles after asking schools how devices are managed** | Q2 | stores D16; evidence D8, ER8 |
| L16 | Unbuilt lands on the children's map | Show all with the paintbrush / open lands plus the next one / hide | With 29 areas waiting on engines, 'being painted' is a promise many children will never see kept | **Children see open lands plus the next one; the full map on a grown-ups' roadmap page** | Q2 | liveops WD2, WG15 |
| L17 | Reward rules | This plan's first draft / reward-engine.md | Two designs would mean every land invents its own | **Adopt reward-engine.md; naps visible in the den only, never spoken at launch; no 'wait N days' shown** | Q1 | liveops WD7; reward-engine.md |
| L18 | Godot | Parity / freeze / retire | Parity doubles every land; the freeze still needs real steps | **Freeze now with real steps; retire at the next milestone** | Q2 | engineering D2; liveops WD11 |
| L19 | First language and where | Spanish es-419 US-only / US and Mexico / several at once | Mexico needs its own curriculum, law and ratings research | **Spanish es-419, US-only first; Mexico later after research** | Q3 | languages decisions 1, 2, 16 |
| L20 | Bridging two languages | Per-line tap / separation per session or land / grown-up-only co-play / a math-words card | The cited evidence supports keeping languages apart, not concurrent translation | **Separation plus a 'math words in both languages' card; grown-up opt-in co-play** | Q3 | languages decision 6 |
| L21 | What 'dyslexia fonts' means | A named dyslexia font / clear letterforms, size and spacing control / both | Dyslexia fonts showed no benefit; spacing has mixed evidence | **Clear letterforms (Atkinson, Andika for letters being learned) plus a spacing setting** | Q2 | languages decision 15 |
| L22 | Store news channels | Featuring Nominations / In-App Event cards / Google promotional content | An event card published early can notify a child's device | **Featuring Nominations; event cards only on the opening day; no push ever** | Q3 | liveops WD13 |
| L23 | Open-source licence | View-only / engine Apache-2.0 / engine plus curriculum CC BY-SA | Trust and survival vs copies; needs the name cleared and the chain of title | **Engine Apache-2.0 and curriculum CC BY-SA after the name clears and the IP assignment is signed** | Q4 | sustain SD4, SG16 |
| L24 | Grade band | K-2 / K-3 in this app / K-5 | One band per app; the Made for Kids flag locks | **K-3 in this app in the 6-8 band; decide grades 4-5 in 2028** | 2028 | liveops WD9 |

**Rules this synthesis fixed across tracks** (no decision needed; they were contradictions between documents):
- **Persistent storage** follows the voicepacks rule: asked silently at the first launch with sound on in Chromium and WebKit, and in Firefox (which prompts) only from the grown-ups' area, so no browser prompt ever reaches a child (*stores* G25, *engineering* D7, *evidence* EG7, voicepacks §5.1).
- **Raw attempts are kept 24 months**, then folded into persisted Elo and solved snapshots, in one v4 schema bump shipped alone (*evidence* D7, EG13; *engineering* P5).
- **Every byte a device loads comes from the app's own origin.** An asset bucket is a build input, never a runtime host (*engineering* §3.6; *stores* §2.9; *sustain* §6.1).
- **The public app never transmits.** Research data comes only from a study build or a consent-form study code, carried to a research partner (*sustain* M4, SD12; *evidence* §5.4).
- **Packs follow `docs/plans/specs/voicepacks.md`**, with language as one more dimension (*languages* §3.4; *liveops* WR3).
- **Cadence follows the budget tier** (*sustain* SD10 = *liveops* WD1).
- **Godot is frozen at the Jungle** with real steps; no Godot localization (*engineering* D2; *liveops* WR12; *languages* §3.7).

---

## 3. Twelve-month roadmap, by quarter

Quarters run December to November so that the late-July land release and the August back-to-school window sit inside Q3. "Blocker" marks an item that must be done before the public launch of at least one platform. The build lane is context from the curriculum waves, not a commitment made here.

### Q1: Dec 2026 - Feb 2027 (26 items, 8 launch blockers)

| Track | Item | Owner | Status | Blocker | Ref |
|---|---|---|---|---|---|
| stores | Pause new public promotion of the name; attorney clearance search (USPTO TSDR, common law, EUIPO, UKIPO, WIPO) | Tyler + Counsel | not started | **yes** | stores G1, D1; sustain SG17, SD15 |
| stores | Confirm whether the LLC exists; D-U-N-S; organization developer accounts; written IP assignment from Tyler | Tyler + Counsel | decision needed | **yes** | stores D2, G19; sustain §5.3a, SG16 |
| stores | Vetted privacy sentences (§5.0) and a copy gate; fix NameView's sentence | Eng + Content | not started | **yes** | stores §5.0, G4 |
| stores | Forced choice 'Include my child's name?' on export; fix 'anonymous backup' comments | Eng + Content | not started | **yes** | stores G22, D15; evidence EG3 |
| stores | Web release hazards: service worker prompt mode (no mid-activity reload), hashed narration, VersionError catch and blocking handler | Eng | not started | **yes** | stores G23, G24, G15; liveops WR15 |
| stores | Native blockers: hide recorder or add mic key, gate before the name screen, export via Filesystem + Share, WebView MetricsOptOut, privacy manifest | Eng | not started | **yes** | stores G2, G3, G5, G26, G11, D5 |
| stores | Hosting: Blaze with alerts plus a billing-disable hook; security headers on firebase.json | Eng + Tyler | not started | **yes** | stores G7, D7 |
| stores | Persistent storage by the voicepacks rule (Firefox only from the grown-ups' area); Add to Home Screen nudge on iOS Safari | Eng | not started |  | stores G25; engineering P1, D7; evidence EG7 |
| stores | Counsel opinion on age-assurance laws before California AB 1043 (2027-01-01); written significant-change policy | Counsel | not started |  | stores R11 |
| engineering | Integrate the two trunks: name the canonical line, merge order, conflict owner, full gate | Tyler + Eng | decision needed | **yes** | engineering §3.0, rec 0, D11 |
| engineering | CI decision (default: no hosted CI) plus a gate report per release and a pre-push hook | Tyler + Eng | decision needed |  | engineering §3.1, D1 |
| engineering | Port the banana-drag fix (f95f5cd); fix or fixme the phone seesaw; loud visual-test skip | Eng | not started |  | engineering §3.2 |
| engineering | vite 7.3.8 and vitest 4.1.12; supply-chain basics (cooldown, ignore-scripts allow-list, audit signatures) | Eng | not started |  | engineering §3.3, rec 7 |
| sustain | Write the Free Forever pledge with the COPPA clause (publish only after the name clears) | Tyler + Content | not started |  | sustain SR1, SG18 |
| sustain | Written funding commitment and reserve (segregated account or donor-advised fund), evidence budget included | Tyler | decision needed |  | sustain SD13, SG5, SG8 |
| sustain | Second admin on stores, hosting and GitHub billing; key escrow; succession letter | Tyler | not started |  | sustain SG4, SD9 |
| sustain | No in-app purchases; remove the spec's 'family unlock' | Tyler | decision needed |  | sustain SD3, SG1 |
| sustain | Archive rebuild inputs (voices, raw art, model versions, seeds) off the E: drive in two places; restore test | Eng | not started |  | sustain SG3, SR2; engineering §1 item 8 |
| evidence | Attempt v2 fields, build stamps and the lifecycle-to-session attempt summary | Eng | not started |  | evidence ER3, EG1, EG2 |
| evidence | Error boundary, on-device error log (codes, no profile text), WebView process-death handlers | Eng | not started |  | evidence ER5, EG6, EG15 |
| evidence | Visible, spoken 'grown-ups can see your journal' notice | Eng + Content | not started |  | evidence EG14 |
| liveops | Growth rules W1-W10 as tests (date-read scan, banned phrases, id snapshot incl. items) | Eng | not started |  | liveops WR1 |
| liveops | Replace 'I miss you!' with an honest invitation; no novelty claims | Eng + Content | not started |  | liveops WR7, WD6 |
| languages | English fix: spoken_form rewrites U+2212; plan its move to i18n/format.ts | Eng | not started |  | languages rec 1 |
| languages | Pin and mirror Chatterbox code and weights by hash; record the render environment | Eng | not started |  | languages §3.4 |
| build | Curriculum waves 0 and 1a (on PR #3) land on the canonical trunk | Eng | in progress |  | curriculum §5.3; engineering §3.0 |

### Q2: Mar - May 2027 (21 items, 6 launch blockers)

| Track | Item | Owner | Status | Blocker | Ref |
|---|---|---|---|---|---|
| stores | Trust pack: privacy policy (bundled in app), children's notice, support page, accessibility statement; one counsel review | Tyler + Counsel + Content | not started | **yes** | stores R3, G6, G8, §5 |
| stores | TestFlight and Play internal/closed tracks for family testers; Play App Signing with the existing key | Eng + Tyler | not started | **yes** | stores D10, G18 |
| stores | Store listings: Kids 6-8 and Families; Accessibility Nutrition Labels audit; App Review notes | Content | not started | **yes** | stores R5, §6 |
| stores | Native egress evidence each release (iOS App Privacy Report, Android capture); WebKit Playwright project | Eng | not started | **yes** | stores §7.3, G16, G26 |
| stores | Submit to the App Store and Google Play (only once the name has cleared) | Tyler + Eng | not started | **yes** | stores §7 |
| stores | Schools pack before ADA Title II (2027-04-26): VPAT 2.5 INT, NDPA v2, per-platform privacy statements, Chromebook notes | Eng + Tyler | not started |  | stores R9, §8 |
| engineering | Per-land asset packs and asset/precache budget, same origin only (voicepacks spec) | Eng | not started | **yes** | engineering rec 3, §3.6; voicepacks |
| engineering | v4 schema plan (Elo and solved snapshots, error log, profile registry); DB_VERSION only rises | Eng | not started |  | engineering P4, P5; evidence EG13 |
| engineering | Node 24 before Node 22 end of life (2027-04-30) | Eng | not started |  | engineering D9 |
| engineering | Freeze Godot with real steps (pin data, retire drift guard and CI job) | Eng | not started |  | engineering D2; liveops WR12, WG19 |
| sustain | Counsel session on structure: mission locks, 509(a)(2), IP basis, private-foundation rules | Tyler + Counsel | decision needed |  | sustain SD1, §5.3a |
| sustain | Commission consented voice licences for the narrator and core cast; human-authored model sheets | Tyler | not started |  | stores D8; sustain SR9, SD14; languages 4 |
| evidence | Tier IV pack: logic model, annotated bibliography, qualitative study; Digital Promise application | Tyler + Partner | not started |  | evidence ER2, D4 |
| evidence | Find the research partner and an independent evaluator; feasibility pilot (2-4 classrooms) | Tyler | not started |  | evidence ER6, §5.7 |
| evidence | Parent learning report on the device (getting-better measures that move) | Eng + Content | not started |  | evidence ER4, §5.2 |
| evidence | Family playtest protocol and rounds | Tyler + Content | not started |  | evidence ER7, §5.6 |
| liveops | Release moments with three rules; journal News page; grown-up What's new | Eng | not started |  | liveops WR4, §6.2 |
| liveops | Land packs for areas built from existing kinds; count lane A areas first | Eng | not started |  | liveops WR2, §6.8 |
| languages | i18n layer in English with no visible change (catalogs, shown and said forms, html[lang]) | Eng | not started |  | languages rec 1 |
| languages | Test a maintained voice engine and the es-mx-latam finetune on Spanish (licence first) | Eng | not started |  | languages §3.4, decision 4 |
| build | Curriculum wave 1b and the start of wave 2 (number core families) | Eng | planned |  | curriculum §5.3 |

### Q3: Jun - Aug 2027 (11 items, 1 launch blocker)

| Track | Item | Owner | Status | Blocker | Ref |
|---|---|---|---|---|---|
| stores | Public launch: Play staged rollout, App Store phased release, web on the custom domain | Tyler + Eng | not started | **yes** | stores §7.1-7.3 |
| stores | Move the site and its audio to one hostname on a flat-cost host before any press push | Eng | not started |  | stores D7, R7; sustain SR3 |
| engineering | Play target API floor by 2027-08-31 (expected API 37) | Eng | not started |  | stores §7.6 |
| engineering | Toolchain majors branch (vite 8, vitest 5, zod 4, plugin-react 6, happy-dom 21) | Eng | not started |  | engineering rec 7 |
| sustain | Free channels: Teacher Approved, Common Sense review and privacy evaluation, App Store Featuring Nominations | Tyler + Content | not started |  | sustain SR6b; liveops WD13 |
| sustain | Form the 501(c)(3) if SD1 stays (d); move the pledge and reserve | Tyler + Counsel | decision needed |  | sustain SD1, SR4 |
| sustain | Classroom Kit priced pilot in 10-20 schools; child printables free to all | Tyler + Content | not started |  | sustain SR7, §5.6 |
| evidence | Device-local profiles for shared tablets (after asking schools how devices are managed) | Eng | not started |  | evidence ER8; stores D16 |
| liveops | Late-July land release (Tier 1 cadence) | Eng + Content | not started |  | liveops WD1; sustain SD10 |
| languages | Spanish catalogs: professional localizer plus bilingual K-2 educator; first-run language step | Content | not started |  | languages rec 2, 12 |
| build | Curriculum wave 2 continues (Jungle and Reef complete) | Eng | planned |  | curriculum §5.3 |

### Q4: Sep - Nov 2027 (8 items, 0 launch blockers)

| Track | Item | Owner | Status | Blocker | Ref |
|---|---|---|---|---|---|
| stores | Amazon Appstore for Fire Kids tablets (universal build with every pack) | Eng | not started |  | stores D17; voicepacks Q13 |
| engineering | Yearly restore test of the archived rebuild inputs; upkeep calendar | Eng | not started |  | sustain SR2; engineering §7 |
| sustain | Website donations; in-app donations only after nonprofit approval; Ad Grants decision | Tyler + Eng | decision needed |  | sustain SR11, SR6, SD7 |
| evidence | Tier III correlational study, 2027-28 school year, run by the partner or evaluator | Partner | not started |  | evidence ER11 |
| evidence | Class cards by QR, teacher view behind a passcode, no ranking | Eng | not started |  | evidence ER9, EG16 |
| liveops | Quarterly drop: Rainy Season look and short stories (no completion rewards) | Eng + Content | not started |  | liveops WR8 |
| languages | Spanish (es-419) math lands, interface, grown-up area and listings, US-only | Content + Eng | not started |  | languages rec 2, decision 16 |
| build | Curriculum wave 3 starts (measurement, time, data, money) | Eng | planned |  | curriculum §5.3 |

**Dates the roadmap is built around:** California AB 1043 (2027-01-01), ADA Title II for large public entities (2027-04-26), Node 22 end of life (2027-04-30), the Play target-API floor (about 2027-08-31), the US back-to-school window (August), and Android developer verification going global in 2027 (*stores* §10; *engineering* D9).

---

## 4. Launch checklist, per platform

Tick each item before that platform goes public. **[B]** = launch blocker today. IDs point to the track that owns the fix.

### 4.1 Web (PWA on the custom domain)

- [ ] **[B]** The name has cleared (*stores* D1). Until then, no new promotion of the existing `lundeen-labs-mathlings.web.app` site.
- [ ] **[B]** Service worker in prompt mode: updates apply on the map or at a cold start, never mid-activity; e2e "deploy N+1 during an activity" passes (*stores* G23; *liveops* WR15).
- [ ] **[B]** Narration in content-hashed packs; the manifest hash equals the shipped audio (*stores* G24; voicepacks).
- [ ] **[B]** `VersionError` caught with a calm grown-up message; `blocking` handler closes the DB and defers the reload; `DB_VERSION` never decreases (*stores* G15; *engineering* P2-P4).
- [ ] **[B]** Vetted privacy sentences only; copy gate green; "Include my child's name?" forced choice on export (*stores* §5.0, G4, G22).
- [ ] **[B]** Privacy policy (with the website's IP notice and retention policy), children's notice, support page and accessibility statement published and bundled in the app (*stores* G6, G8, §5).
- [ ] **[B]** Hosting: budget alerts plus a billing-disable hook; security headers (`frame-ancestors 'none'`, HSTS, nosniff, Referrer-Policy, Permissions-Policy); before any press push, the site and its audio on one hostname on a flat-cost host (*stores* G7, D7).
- [ ] Persistent storage by the voicepacks rule (silent first-launch call in Chromium and WebKit; Firefox only from the grown-ups' area); Add to Home Screen nudge in iOS Safari tabs; backup reminder (*stores* G25).
- [ ] Privacy e2e on a WebKit project plus Chromium, including a narration-playing path, `framenavigated` and `popup` checks (*stores* G16).
- [ ] Gate report for the release tag saved with the release (*engineering* §3.1).
- [ ] Version visible in the grown-ups' area; CHANGELOG entry (*stores* G17).
- [ ] **[B]** Delete a child: in the grown-ups' area, behind the grown-ups' gate, with a confirm step that names the child, removing that child's database and device-list row only (web; Godot too if it ever ships). Today a child can be added but not removed, so a family cannot take a child's data off the device without clearing the whole site (Tyler, 2026-12-27; *agent-work-log* 2026-12-27 profile answers).

### 4.2 Google Play (Android and ChromeOS)

- [ ] **[B]** Name cleared; organization account with D-U-N-S; the entity owns the IP (*stores* D1, D2, G19).
- [ ] **[B]** Native export works (Filesystem + Share) and re-import verified on a real device (*stores* G5).
- [ ] **[B]** Name screen and any recorder behind the parental gate; recorder hidden in v1 (*stores* G3, D5).
- [ ] **[B]** `android.webkit.WebView.MetricsOptOut` set; Safe Browsing decided; an Android capture shows nothing outbound before the policy says "no internet connections" (*stores* G26).
- [ ] **[B]** Store listing (Families: 5 and under plus 6-8), Data safety "no data collected / shared", IARC rating, tablet screenshots, privacy policy URL (*stores* §6.2).
- [ ] Play App Signing enrolled with the **existing** key as the app signing key (verify first) so family testers can update without losing progress (*stores* D10).
- [ ] Merged-manifest permission diff reviewed (no AD_ID, no location; RECORD_AUDIO only if the recorder ships) (*stores* G10).
- [ ] Backup rules scoped to the WebView storage; attempts retention keeps the backup under quota (*stores* G27).
- [ ] Target API at the current floor (36; 37 expected for 2027-08-31).
- [ ] Staged rollout plan (5-20-50-100%) and a halt runbook; Teacher Approved will review automatically, so seed real installs (*stores* §7.2, R5).
- [ ] Gradle dependencies in the upkeep policy (*engineering* §3.3).

### 4.3 App Store (iPad and iPhone)

- [ ] **[B]** Name cleared; organization account; EU trader details with a business address (*stores* D2).
- [ ] **[B]** Microphone: recorder hidden in native v1, or `NSMicrophoneUsageDescription` added and tested on a device (*stores* G2, D5).
- [ ] **[B]** Native export works on iOS (Capacitor cancels blob: navigations today) (*stores* G5).
- [ ] **[B]** Privacy policy in App Store Connect **and** inside the app (5.1.1(i)); "Data Not Collected" label (*stores* G6, §6.1).
- [ ] **[B]** App privacy manifest; `ITSAppUsesNonExemptEncryption = NO`; arm64 capability (*stores* G11).
- [ ] Kids Category, age band 6-8; age-rating questionnaire answered (4+); App Review notes explain the gate and that there is no login (*stores* D3, §6.1).
- [ ] Accessibility Nutrition Labels declared only after an audit (VoiceOver, Differentiate Without Color, Contrast, Reduced Motion) (*stores* §2.1).
- [ ] iOS App Privacy Report shows 0 domains (*stores* §7.3).
- [ ] TestFlight internal, then external, then phased release over 7 days; "available on Mac" unticked until tested (*stores* D17).
- [ ] A Mac or macOS build minutes budgeted for every release (*engineering* D1; *sustain* §6.1).

### 4.4 Desktop (installed PWA; Godot stays internal)

- [ ] Everything in 4.1 (the installed PWA is the web build).
- [ ] PWA manifest `id: "/"` and `categories: ["education", "kids"]` (*stores* G21).
- [ ] The "keep every land offline" grown-up toggle for classrooms with poor Wi-Fi (*engineering* D6).
- [ ] The Godot Windows build stays internal: no screen reader on its web export, unsigned exe, frozen at the Jungle. If ever shipped, sign it and never offer it to schools (*stores* G20; *engineering* D2).
- [ ] Microsoft Store listing of the PWA only later, with the same privacy policy and an IARC rating (*stores* D17).

---

## 5. Risks

| # | Risk | Likelihood | Impact | Mitigation (owner) | Watch for |
|---|---|---|---|---|---|
| R1 | **The name is taken** (pending Spritebox MATHLINGS filing, Class 41) | Medium (U) | Very high: rename after launch costs listings, ratings, press | Pause promotion, clear internationally, fallback name ready (Tyler + Counsel; *stores* G1) | Attorney's answer; USPTO status |
| R2 | **Two diverged trunks** (this branch vs PR #3) lose work or owner decisions | High | High | Integration plan, canonical line named, conflict owner (Tyler + Eng; *engineering* §3.0) | Weeks since PR #3 last merged |
| R3 | **A child loses progress** (Safari eviction, rollback across a DB bump, mid-activity reload, wrong narration after a re-render) | High on the web today | Very high for trust | G15, G23-G25; prompt-mode SW; hashed packs; one v4 bump (Eng) | Support emails about lost progress |
| R4 | **One person, one machine** (Tyler the only signer; voices and art inputs only on E:) | High | Project-ending | Second admin, key escrow, succession letter, archived inputs with a yearly restore test (Tyler + Eng; *sustain* SG3-SG4) | The first missed platform deadline |
| R5 | **An untrue privacy sentence** spreads into listings and press | Already true in two places | High (FTC Act §5) | Vetted sentences, copy gate (Eng + Content; *stores* §5.0) | Any copy change |
| R6 | **Voice likeness** of cloned volunteer readers once characters are famous | Low now, rising | High for licensing | Paid, consented cloning-reference licences for each land's core cast (Tyler; *stores* D8) | Character licensing or a big marketing push |
| R7 | **The voice engine dies** (Chatterbox retired in August 2026) | Already happened | Medium: every new line and language depends on it | Pin and mirror weights; test a maintained successor before the first Spanish render (Eng; *languages* §3.4) | A GPU or driver change that breaks the pinned environment |
| R8 | **Hosting bill or outage in a viral week** (alerts do not cap; denial of wallet on a 124 MB file) | Medium | Medium-high | Disable hook; per-land packs; one-hostname flat-cost host before press (Eng; *stores* D7) | Daily transfer |
| R9 | **Store rejection** on the reviewer's first tap (recorder, export, name screen before the gate) | High if unfixed | Medium (delays) | Native blockers fixed and device-tested (Eng; *stores* R4) | App Review messages |
| R10 | **Age-assurance and children's privacy law moves** (Texas, Utah, Louisiana, California AB 1043, COPPA website duties) | Certain to change | Medium | Counsel opinion; significant-change policy; stable age rating (Counsel; *stores* R11) | Watch list dates |
| R11 | **Budget does not match ambition** (Tier 2 cadence on Tier 1 money) | Medium | High: broken promises to children about "being painted" lands | Cadence tied to the tier; children see open lands plus the next one (Tyler; *liveops* WD1, WD2) | Slipped releases |
| R12 | **A null or contested study** | Medium (the leaders' record) | Medium | Pre-register, publish everything, design-only claims until then (Partner; *evidence* D9) | Pilot effect estimates |
| R13 | **Supply-chain compromise** of a build or test package tampers with `dist/` | Low-medium | High | Cooldown, ignore-scripts allow-list, audit signatures, `dist/` diff per release (Eng; *engineering* §3.3) | Advisories; new transitive packages |
| R14 | **Weak copyright** in AI-generated art and AI-assisted code | Certain for pure AI output | Medium for licensing and open source | Human-authored model sheets; chain of assignment; counsel note on human authorship (Tyler + Counsel; *sustain* SG7, SG16) | Before SD4 or merchandise |
| R15 | **Classrooms lose progress** on managed Chromebooks that wipe at sign-out, or share one learner model per tablet | Medium | Medium for school adoption | Ask districts how devices are managed; profiles; Shared iPad; honest Chromebook notes (Eng; *stores* §8, D16) | First school pilot |
| R16 | **Growth channels close** (Smart campaigns phasing out of Ad Grants; event cards that notify devices) | Already moving | Low-medium | Free channels first; Featuring Nominations; no tags on the app's origin (Tyler; *sustain* SR6b; *liveops* WD13) | Ad Grants policy pages |

---

## 6. What this synthesis did not do

- It changed no code and committed nothing. The six track files were revised in place; each ends with a critique-response table.
- Several primary pages could not be read from this session (TSDR, support.google.com, ecfr.gov, federalregister.gov, huggingface.co, firebase.google.com directly). Facts that rest on them are marked (S) or (U) in the tracks. Re-checked by search in this synthesis: Firebase budget alerts do not cap spend, vite-plugin-pwa autoUpdate reloads and loses state (its callback is `onNeedRefresh`), Digital Promise's Tier 4 needs a qualitative study, Smart campaigns are being phased out, and the MATHLINGS listing still appears only on a third-party site.
- `docs/plans/2026-11-29-whole-game-plan.md` did not exist; re-sequence the build lane when it does.
