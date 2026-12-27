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

**Always Tyler's:** spending money, publishing or store submissions, messages to other people, new
accounts, terms and signatures, installs or settings on his PC.

**Keep a record:** besides what `CLAUDE.md` asks for, log each job in Zoho project TY-2 with who did it,
the result and the verdict. A lead without a Zoho tool puts that line in its report, and the session it
reports to records it. Write down failures as plainly as successes.
