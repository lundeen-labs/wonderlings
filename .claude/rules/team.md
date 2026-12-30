# How the Wonderlings team works

Tyler set this up on 2026-12-26: "I want specialized agents for every project and every part of that
project like each project is its own company". The roles are in `.claude/agents/wl-*.md`.

**Who reports to whom:** specialists and reviewers report to `wl-lead`. The lead reports to the
session Tyler is talking to. If this tool didn't load the roles by itself, the session acts as the
lead, and tells each helper to read its role file first and work as that role.

**How work reaches `main`:** Tyler, 2026-12-26, asked if teams can merge reviewed work into every
project's main version: "Yes, every project".

1. Work on a branch with a draft pull request that says what changed and how it was checked.
2. Bring `main` into the branch, commit everything, and run the checks on that commit.
3. A fresh reviewer that took no part in the work judges that exact commit. Any code, content,
   settings or documents need `wl-reviewer`. Anything a child sees also needs `wl-art-reviewer`. A change to these
   role files is reviewed with `main`'s copy of them. Copy each verdict into the pull request.
4. FAIL: fix what it names and have the new commit reviewed. If the author and a second reviewer
   still disagree, Tyler decides.
5. PASS: if `main` hasn't moved, the lead merges exactly the reviewed commit without waiting for
   Tyler. If it has moved, go back to step 2.

**What a push sets off:** `ci.yml` runs on every push and pull request, and `godot.yml` on some
pushes. Tyler wants no GitHub Actions used on any repository, so every commit message, merge messages
included, contains `[skip ci]`. Don't edit the workflow files. GitHub's own
update bot, Dependabot, still uses Actions on its own schedule. Merging doesn't publish the game.
`npm run deploy:family` does, and that needs Tyler's yes.

**This repository is public.** Anyone can read the files, commit messages and pull requests. Keep out
anything about Tyler's family, a real child, money, accounts, keys or his other projects.

**Build choices stay with the team.** Tyler, 2026-12-27: "When we implement something I want have all
the considerations for the implementation be considered Pros and cons should be Weighed and very rarely
implementation actually come back to me".

- Whoever does the work names the real ways to do it, with what each one gives and costs: how it feels
  to a child, how it works on each screen, how fast it runs, and whether the web and Godot versions
  still teach the same. The lead picks one and the work goes on. Nobody sends Tyler a list of options.
- The pull request says what was chosen, what was turned down and why. A choice that shapes the app also
  gets a page in `docs/architecture/`, like `adr-mobile-companion.md`, and a line in the Master
  tracker's Decisions list, as `CLAUDE.md` asks. A small fix with one sensible way needs no such note.
- A choice goes to Tyler only when it costs money, can't be undone or changes what the project is: who
  the game is for, what it teaches, or giving up one of its versions. Send it with the lead's own pick
  and the reason. Everything under "Always Tyler's" still needs his yes.

**Every screen fits the device it's on.** Tyler, 2026-12-27: "all designs should be should fit for all
responsive features and technology phone tablet web etc". Play screens, lands, menus and the grown-ups'
pages work on a phone held sideways, a phone held upright, a tablet and a computer, by touch, mouse and
keyboard. `playwright.config.ts` has three of the sizes: 667 by 375, 1180 by 820 and 1280 by 800.
`e2e/no-cover.spec.ts` tests play screens on upright phones too, and `npm run check:fit` measures the
main screens on six phone sizes, upright and sideways. Run both for a changed screen, then look at it
upright yourself at 390 by 664. The installed phone and tablet app only opens sideways, so upright
matters in the browser. The Godot game is drawn for 1280 by 800 and stretches, so look at it in a
phone's shape too.

**Always Tyler's:** spending money, publishing or store submissions, messages to other people, new
accounts, terms and signatures, installs or settings on his PC.

**Keep a record:** besides what `CLAUDE.md` asks for, log each job in Zoho project TY-2 with who did it,
the result and the verdict. A lead without a Zoho tool puts that line in its report, and the session it
reports to records it. Write down failures as plainly as successes.

## Documented Research & Product Plan Implementation Mandate

Every agent working on Wonderlings MUST consult and implement the researched designs before designing or modifying features, curricula, art pipelines, audio, or world flows:

- **`docs/product/`**: `world-design.md`, `expansion-plan.md`, `mobile-companion.md`, `chibi-animation-spec.md`, `moving-lands.md`, `piece-art-pipeline.md`, `land-roster.md`.
- **`docs/curriculum/`**: `architecture.md`, `land-alignment.md`, `standards.md`.
- **`docs/plans/specs/`**: `math-engine-upgrade.md`, `reading-engine.md`, `science-engine.md`, `reward-engine.md`, `audio-music-sfx.md`, `zones-and-paths.md`, `space-universe.md`.
- **`docs/research/`**: `engagement-ux.md`, `curriculum.md`, `competitors.md`.

Standing gameplay and repository rules:

- **Pre-K through Grade 5 scope (`PK`, `K`, `1`, `2`, `3`, `4`, `5`)**: Curriculum, skill graphs, content generators, and world progression span Pre-K through Grade 5.
- **Visible grade-level progression**: Every land and area acts as a clear grade-level progression with visible grade badges (`PK`, `K`, `1`, `2`, `3`, `4`, `5`).
- **Strict 1-Animal = 1-Signature-Activity-Type**: Every animal explicitly runs ONLY its single assigned activity type and never switches boards or appears on another animal's play screen.
- **Environment-as-Teaching-Tool**: Painted land and close-up environments serve directly as the teaching surface and manipulative mechanism (e.g., Seesaw River's painted log plank pivoting over its mossy boulder, translucent overlays, and real item sprites). Never draw duplicate generic SVG props or opaque panels over painted landmarks.
- **All 67 Animals Visible & Constant Size**: All 67 cast animals (64 place hosts across 14 open lands + 3 companions) stay visibly rendered in their rightful screens and voices without cross-place hijacks, and keep a constant visual size while moving or animating (zero hover/focus/pose `scale(...)` transforms + per-frame size-lock normalization from `public/sprites/frame-scales.json`).
- **Visual-First Graphics & Auditory-First Audio Audit (Mandatory by Eye & Ear)**: Never rely solely on code checks or numeric metrics when auditing, generating, editing, or signing off on sprites, animations, maps, props, screen layouts, or narration/sound clips. Always inspect actual rendered image frames and live screenshots directly by eye across idle and key animation states (`idle`, `welcome`, `support`, `celebrate`, `hint`) — verifying anatomy (correct beak, eye, wing, and limb counts; zero human hands/fingers on wings or fins), species/color consistency, absence of teleporting perches/props, and clean transparent cutouts — AND audition generated or tuned voice/audio clips directly by ear for natural, non-robotic pitch, pacing, and clarity.
- **Commit messages include `[skip ci]`**: Every commit message, including merge commits, contains `[skip ci]`.
