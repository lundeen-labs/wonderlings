# Build brief: Wonderlings, kindergarten to 5th grade

For the Claude Code session that builds the game (repo lundeen-labs/wonderlings). It stands on its own, and nothing in it needs a file outside the repo. The plan is the Claude Doc "Wonderlings, kindergarten to 5th grade: the plan". This brief is its tab "Build brief", and the 204 activities are its tab "Build brief: activities".

The full list of 204 activities: Build brief: activities

## What Tyler asked for (Dec 26, 2026)

- The game covers kindergarten to 5th grade. Difficulty varies, areas vary, and both progress with the child.
- The animal a child picks is the one that takes part in that child's activities. It reacts every time the child touches something, like a friend.
- The animal guides its subject and its activities, the way a teacher does at school.
- Every activity and the way it gets harder rests on national research on what helps children learn and think, and the game follows it.
- That research is tied to each single animal, and the connection is written down: every animal, its place, and its activities in math, reading and science.

## His standing rules

- No GitHub Actions in any repo.
- Keep the chibi look. Every animal lives in its own place.
- Log everything done, and every message to another agent, in Zoho Projects.
- Every design fits phone, tablet and web.
- Weigh the pros and cons yourself, and bring choices back to him very rarely. Log the reason for each choice. The “Stop and ask” list below still holds.
- Install a tool when the work needs it, and use it only for that.
- Art isn't finished while it still looks wrong.
- The build session makes no pictures and spends nothing. Use the sprites already on main until the new ones are ready.

The repo's own rules (CLAUDE.md, not his words): no timers, no streaks that punish, no leaderboards, no random rewards, praise the work and not the child. Keep them.

## Decided

- Dec 26: each animal keeps one subject. So 33 animals teach math, 16 reading and 18 science, and each place's own animal teaches there. The second half is our reading of his answer, and he was told so. Still pass the teacher's id to the board as a value.
- The 23 animals that had one activity now have three. 46 activities were added, all in the animal's own subject. They are marked NEW in the table.
- Dec 26: Starlit Space teaches science. Build its 14 rows as the table has them. Its current math moves to Mountains (rounding), Sky Isles (elapsed time, line plots) and Jungle (number patterns). Move it before you take it out of Space, and keep each child's progress on those skills.
- Pictures: painted in the Dec 10 look, to the highest standard. The animals thread is painting them now, not the build session. Until they're ready, use main's existing sprites, with the stand-ins listed in step 4.
- Start: approved Dec 26. The wonderlings chat queued steps 1 to 5 to follow step 0, only if its tests pass and no save is lost.
- Dec 26: the generic activities were rewritten around each animal's own body and habits. 172 of the 204 “what the animal does” lines changed. Grade, skill, place, board and research are the same. Where a line says “the child picks”, the animal waits for the child’s tap and then acts on it, right or wrong, the same way each time.
- Dec 27, decided: keep the skill ids as built; before an old backup replaces a child’s progress, ask which child it is for and confirm; add deleting a child behind the grown-ups’ gate before launch; ask a grown-up once for the grade of a child who already plays; show names in the Godot version; a land counts as finished without the ready.\* extras; bring in main’s newest changes, moving lands included.

## Waiting on Tyler

- Whether a grown-up can turn on a one-minute clock for practice rounds. Build the rounds without a clock and leave the switch out until he answers.

## Facts to build on (checked in the code Dec 26; check again before relying on them)

- main is 39bc31c. claude/cool-mayer-anbxg7 is 903685b (your report). Both changed Godot. Grades 4 and 5 exist nowhere.
- main plays 27 skills on 14 boards in the web version. Godot has 7 boards, hand-coded items and locks (`bypass_locks` is false).
- main lost merged work: "no companion", Butterfly Meadow, Parrot Perch, Clean-Up Creek, `hintVoiceFor`, `place_guide.gd`, and the curriculum waves with `content/endless.ts` and `mastery/ladder.ts` (at acf9defc).
- main has 67 finished frames for each of the 67 animals in `public/sprites`: idle 4, blink 1, gesture 4, welcome 6, demonstrate 6, celebrate1 4, celebrate2 6, celebrate3 8, encourage 4, hint 6, support 8, attention 4, mouths 6. The 5,739-job queue would repaint 4,221 of them. Don't run it.
- `SHOW_PLAY_GUIDES` is false since Dec 6, because the guide covered the answer row on a phone.
- All 6,001 hint lines are spoken by Newton.
- One child per device in both saves. No grade is stored.

## Steps

Do step 0, then 1 to 5, then stop.

**Step 0. Join the code.** New branch from origin/main. Restore the dropped Dec 10 commits (5074c9e3 132dc184 46115650 7a41fa11 5ad91b2f), merge claude/cool-mayer-anbxg7, restore the curriculum waves (eaaadd12 to acf9defc). Keep main's 27 live skills, the save rename and migration, and `place_guide.gd` over `pip.gd`. Settle skill ids now: saves key on them. Done when every test on both sides passes and no save is lost.

1. **One activity list.** Turn the 204 activities into one data file: land, place, animal, grade, skill id, skill, standards, board, what the animal does. Web and Godot both read it (`npm run godot:data` stays the export). Add grades 4 and 5 to the grade type. A test fails if a land has no activity for a grade, an animal has no activity, a skill has two homes at the same grade, or a standard code isn't in the list. Six NEW rows have an empty standard on purpose: `ready.turn_flip`, `ready.day_night`, `ready.moon_shapes`, `ready.round_earth`, `ready.shadows` and `ready.sun_path`. They are extras: offer them, never require them, and don't count them when deciding a land is finished. The table's skill ids are proposals: reuse the existing id wherever one fits.
2. **Profiles and saves.** Several children per device. Per child: grade picked, level per skill, attempts, finished lands, read-aloud. Old saves migrate and nothing is dropped, including skills Godot doesn't know yet.
3. **Level and practice rules.** Same rules and same test cases in both engines. Put every number in one constants file. \[E\] means research backs the idea; \[O\] means the number is our own starting value, to tune with real children.
   - Level is in half-grade steps, from K.0 to 5.5, per skill. A land shows the child's level for its own skills only. \[O\]
   - Start: a grown-up picks a grade or "not sure" (then 1st). Six warm-up questions per subject, starting half a grade below the pick: one grade up or down each time, half a grade after the first change of direction. Play begins half a step easier than where it ends. \[O\]
   - Aim for 75 to 85% right on the first try (`SUCCESS_BAND` stays). \[E\] plenty of success keeps children practicing; \[O\] the exact band.
   - Up half a grade: 8 right on the first try with at least 85% right. Down half a grade: 2 different questions in a row missed on the first try, or under 60% after 6. The child never sees a level drop. \[O\]
   - **New skill:** the animal works one example, the child does a near twin, and that repeats once. Then the child works alone. \[E\] worked examples; \[O\] two rounds. Use right examples only. Don't ask for an explanation on a worked example, because that lowered the gain in the pooled studies.
   - **First miss:** say what went wrong and point at the part that matters, and let the child try again. The first miss still never shows the answer. **Second miss on the same question:** the animal works a different, similar question step by step, then the child returns to it. This moves the worked example from the fourth miss to the second, so change `ladderStep` and its test on purpose. \[E\] specific feedback and worked examples; \[O\] the second miss.
   - A miss on two different questions also offers the picture version or the skill underneath. For the 46 NEW rows, the skill underneath is named after "builds on" in their "research change" column; the older rows use the prerequisites already in the code, or need one.
   - **Picking an animal with nothing at the child's level:** open its closest activity, the easier one first. Treat an easier one as review and a harder one as new, with worked examples. \[O\]
   - **Order inside a skill:** objects, then pictures, then numbers, then back to objects on a tap. \[E\]
   - **Mixing:** a new skill is practiced alone for 6 questions, then mixed with look-alike skills the child already has (adding with taking away, area with perimeter). \[E\] in math, though much of that research is on older children; \[O\] the 6. Don't mix new words or new letter sounds with each other.
   - **Learned, step one:** the web rule stays: at least 4 different items right on the first try, one of them hard, and 0.95.
   - **Learned, step two, new:** a check after 7 days with 3 questions, 2 right to pass. Then one question after 21 days and one after 56 days; a miss on either brings back the 3-question check. A failed check makes it a normal skill again, with no loss shown. \[E\] spreading and quizzing; \[O\] every number. Replace the 14-day half-life as the thing that schedules reviews. Keep old saves' review dates.
   - **Review share:** at most 1 question in 5, oldest due first. Work that uses an older skill counts as its review. Skills below the start count as probably known and share this space. \[O\]
   - **Build more than pick:** at least half of the questions have the child make or place the answer instead of tapping one of several. \[E\] recalling beats recognizing; \[O\] the half.
   - **Practice rounds** (facts and words only, and only after step one): about a minute's worth of quick questions, with no clock shown, and the child sees only their own last count. \[E\] short timed practice; the no-clock version is unproven.
   - **Thinking questions:** 1 question in 5 uses the activity's "child thinks" line from the table. They never move the level up or down. \[E\] why and how questions; \[O\] the share.\
Five steps, called by the same name in every land: guess first; show why; compare two; change one thing; find the mistake. K to 1st answers by tapping a picture or moving a piece, with the voice reading it; 2nd to 3rd picks between two or three reasons; 4th to 5th builds the reason from sentence parts.\
"Find the mistake" is for 4th and 5th, after the child can already do the skill. Earlier grades only get mistakes they can see, like a gap in a row. The animal never teaches a wrong rule.
   - Add no coins, prizes or stars for finishing, and praise what the child did. \[E\] The stickers and "You found a new Wonderling" that exist today stay with the children who own them. Don't promise them ahead of the work or count them on screen.
   - `ladder.ts` can be the base for the endless work after a land's last skill. Its tiers are per region, so add grade.
4. **The teacher.** The animal stands in a clear spot on every board and never covers a piece, an answer or a button at 320, 390, 820 and 1180 px wide. Then turn guides back on.
   - New events: tap (with position), pick up, land, slide home, tap on the animal, pause (about 8 s), help, level up, your turn, notebook.
   - The animal starts to move within 100 ms of any touch.
   - Keep reactions small and about the work while the child is thinking: look at the piece, follow it, point. Save tricks and big moves for after the answer. Extras that don't fit the lesson lower learning, and a teacher that reacts to every tap hasn't been studied, so log taps on the animal during a question.
   - It reacts to what the child does, never to whether the board is right before the child finishes. Test this: the same action on a right and a wrong board gives the same reaction.
   - Until new art exists: tap and pick up use attention, land uses gesture, slide home uses encourage, pause uses hint frame 1, level up uses celebrate3.
   - Hints, rereading and the slow breath come from the place's own animal, not Newton, Echo or Zen.
   - By grade: K-1 shows with the child and speaks everything; 2-3 shows one, then "your turn", and reads aloud when asked; 4-5 asks for a guess first, text first with voice on a tap, short celebrations, a real animal fact.
   - Reduced motion and calm mode change the pose without movement.
5. **Jungle, kindergarten to 5th grade.** All 26 Jungle activities in the table, on every board they need. Then stop: Tyler plays it before any other land starts.
6. Then K-2 math, 3rd-grade math, 4th-5th math, reading, science. A land ships only when its art, voices and tests for all six grades pass. Science last: Washington's science standards are a draft until about June 2027.

New boards, 15. The 46 NEW rows need no board beyond these, but word tiles needs a letter-tracing mode, story page needs pieces the child can move, and the test bench needs a slow replay. Math: area grid; fraction bars and fraction line; place-value columns with a number pad for big numbers; graph board; clock, ruler and scale; shape and angle board; map grid; ice-cube stack; place-it scene. Reading: sound board; word tiles; story page. Science: test bench; sort-and-link cards; map and layers.

## Tests for every grade

For each land and each grade: an activity is offered to a child placed there; its answer key is right for every generated item; it can be finished by touch and by keyboard; its words are read aloud; the animal reacts to each event above. Also test: a first miss never shows the answer; a second miss shows a different worked question; a skill isn't "learned for good" before the 7-day check; reviews never pass 1 in 5; thinking questions never change a level; every activity has its thinking line in both engines. Also run made-up children through the level rules: 9 in 10 should settle within about 15 questions, and few should get under 70% right on the first try.

For every land and every screen, in both engines: test a small and a large phone, a tablet and a computer, with phones and tablets both upright and sideways. Nothing is covered, cut off or overlapping, and every button is big enough for a child’s finger.

## Stop and ask

Before anything that spends money, claims in the app or store that the game raises intelligence, publishes, deletes a save or art, or changes a skill id that a shipped save uses. After step 0 if a test fails or a save would be lost. After step 5, always.

## Evidence words in the table

The last column rates whether the skill itself was studied near that grade, then names the findings. Corrected Dec 26: the first version rated the teaching method only and was too high for shapes, measuring, time, money, graphs and much of science.\
Strong: a federal guide rates the method strong and it covers this skill. Moderate: a federal guide rates it moderate, or a study with a comparison group tested the skill near this age. Thin: small studies, other ages, or no study found. Thin activities stay, because the standards ask for the skill. Log their answers first when real children play.\
"Try-at-home card" is one spoken line with one picture made from art the game already has.\
Findings (the per-animal version is the doc's Animal guide tab):

- m\_rep: Objects, then pictures, then numbers help children learn whole numbers and fractions. K to 6th graders struggling with math; federal guide. <https://ies.ed.gov/ncee/wwc/practiceguide/26>
- m\_line: Number lines help children compare and work with numbers. K to 6th graders struggling with math; federal guide. <https://ies.ed.gov/ncee/wwc/practiceguide/26>
- m\_story: Teaching one kind of story problem at a time, then mixing them, helps. K to 6th graders struggling with math; federal guide. <https://ies.ed.gov/ncee/wwc/practiceguide/26>
- m\_flu: Short practice rounds after a strategy is taught build quick, correct facts. The studies used a clock. K to 6th graders struggling with math; federal guide. <https://ies.ed.gov/ncee/wwc/practiceguide/26>
- m\_steps: Small steps with worked problems and steady review help. K to 6th graders struggling with math; federal guide. <https://ies.ed.gov/ncee/wwc/practiceguide/26>
- p18num: Early number skills grow in a set order, so teach them in that order. Preschool and kindergarten; federal guide, rated moderate. <https://ies.ed.gov/ncee/wwc/practiceguide/18>
- p18geo: Teach early shapes, measuring and sorting step by step. Preschool and kindergarten; federal guide, rated thin. <https://ies.ed.gov/ncee/wwc/practiceguide/18>
- board: About an hour of number path games improved number sense more than other number games. Low-income preschoolers; experiment. <https://eric.ed.gov/?id=EJ861180>
- share: Fair sharing is a good way into fractions. K to 8th; federal guide, rated thin. <https://ies.ed.gov/ncee/wwc/practiceguide/15>
- frnum: Teach fractions as numbers, with number lines. K to 8th; federal guide, rated moderate. <https://ies.ed.gov/ncee/wwc/practiceguide/15>
- frwhy: Show why fraction steps work before practicing them. K to 8th; federal guide, rated moderate. <https://ies.ed.gov/ncee/wwc/practiceguide/15>
- check: Checking your own work as you solve helps. 4th to 8th; federal guide, rated strong. <https://ies.ed.gov/ncee/wwc/practiceguide/16>
- multi: Seeing more than one way to solve a problem helps. 4th to 8th; federal guide, rated moderate. <https://ies.ed.gov/ncee/wwc/practiceguide/16>
- we: Studying worked examples beats only solving problems. 55 math studies, elementary to college. <https://link.springer.com/content/pdf/10.1007/s10648-023-09745-1.pdf>
- wrong: Comparing a wrong decimal answer with a right one beat seeing two right ones. 74 children in 4th and 5th; one experiment. <https://eric.ed.gov/?id=EJ955374>
- icue: Lessons on what the equals sign means beat practice alone, and carried over to new problems. 2nd graders of 121 teachers; large experiment. <https://informahealthcare.com/doi/full/10.1080/19345747.2022.2144787>
- alg: Lessons on patterns, unknowns and rules raised algebra skills from 3rd grade on. 3rd to 5th graders in 46 schools; large experiment. <https://cadrek12.org/resources/does-early-algebra-matter-effectiveness-early-algebra-intervention-grades-3-5>
- shape: Guided play with odd-looking shapes taught the real rules of a shape, and it lasted a week. 60 children aged 4 and 5; one experiment. <https://templeinfantlab.com/wp-content/uploads/sites/2/2019/06/Fisher_et_al-2013-Child_Development.pdf>
- len: Measuring activities taught in the right order beat the same ones out of order. 189 kindergartners; one experiment. <https://experts.illinois.edu/en/publications/testing-a-theoretical-assumption-of-a-learning-trajectories-appro/>
- area: Drawing the full rows and columns of squares helped children understand area best. 2nd to 5th graders; three ways compared, number of children not given. <https://eric.ed.gov/?id=EJ1196125>
- unit: Children build an idea of a unit slowly, by grouping units and changing their size. 2nd to 5th graders followed for three years; no comparison group described. <https://link.springer.com/article/10.1007/s11858-011-0368-8>
- spat: Practice moving and fitting shapes lifts math a little, and real objects work better than screens. 29 studies, 3,765 people. <https://pmc.ncbi.nlm.nih.gov/articles/PMC9163079/>
- data: First graders can choose their own ways to sort and make their own graphs. Three 1st-grade classes; no comparison group. <https://files.eric.ed.gov/fulltext/EJ907755.pdf>
- map: Children read a map better when they wrote down the clues they used. 133 4th graders; two groups compared. <https://www.ldeo.columbia.edu/~kastens/pubs/CI2501.pdf>
- snd: Teaching sounds together with letters helps children read. Mostly K and 1st; federal guide, rated strong. <https://ies.ed.gov/ncee/wwc/practiceguide/21>
- dec: Sounding out, word parts and building words help children read. K to 3rd; federal guide, rated strong. <https://ies.ed.gov/ncee/wwc/practiceguide/21>
- odd: For odd words, sound out the regular part and point out the part that breaks the rule. K to 3rd; federal guide, rated strong for word reading. <https://ies.ed.gov/ncee/wwc/practiceguide/21>
- text: Reading real sentences every day with help builds smooth reading. K to 3rd; federal guide, rated moderate. <https://ies.ed.gov/ncee/wwc/practiceguide/21>
- nrp: Working on one or two kinds of sound change at a time works best. Mostly K and 1st; National Reading Panel. <https://www.nichd.nih.gov/publications/pubs/nrp/findings>
- nelp: Few studies taught mainly by rhyming. Adding letters made sound games work better. Preschool and kindergarten; National Early Literacy Panel. <https://nichd.nih.gov/publications/pubs/Documents/NELPSummary.pdf>
- comp: Teaching reading strategies, like guessing ahead and retelling, helps children understand. K to 3rd; federal guide, rated strong. <https://ies.ed.gov/ncee/wwc/practiceguide/14>
- struct: Teaching how a text is built helps children understand it. K to 3rd; federal guide, rated moderate. <https://ies.ed.gov/ncee/wwc/practiceguide/14>
- big: Teaching long words by their parts helps. 4th to 9th graders behind in reading; federal guide, rated strong. <https://ies.ed.gov/ncee/wwc/practiceguide/29>
- comp4: Asking and answering questions and finding the main idea help children make sense of a text. 4th to 9th graders behind in reading; federal guide, rated strong. <https://ies.ed.gov/ncee/wwc/practiceguide/29>
- morph: Word part lessons helped spelling (0.38) and reading (0.27) right after teaching. 28 studies in primary school. <https://link.springer.com/article/10.1007/s10648-024-09953-3>
- idiom: Children under 9 often miss sayings, and they understand many more by 9 to 12. 60 children in Nairobi, ages 5 to 16; no teaching tested. <https://files.eric.ed.gov/fulltext/EJ1316240.pdf>
- inq: Investigating works better with guidance than alone. 72 studies, many ages. <https://research.utwente.nl/en/publications/meta-analysis-of-inquiry-based-learning-effects-of-guidance/>
- nas: Children should investigate and explain what they see, with an adult guiding. Preschool to 5th; National Academies expert panel. <https://www.nationalacademies.org/read/26215>
- cvs: Children can be taught to run a fair test. 72 studies; ages not given in the summary. <https://www.pedocs.de/volltexte/2017/12696/>
- eie: A design-and-test engineering course beat a course without those features, in engineering and science. 604 elementary classrooms in 152 schools; large experiment. <https://eric.ed.gov/?id=EJ1242807>
- block: Building with an adult who asks why helped children reason about what stays standing. 183 children aged 5 and 6; one experiment. <https://pmc.ncbi.nlm.nih.gov/articles/PMC7372995>
- cubes: Testing a set of objects that differ in only a couple of ways made later guesses better. 191 children, K to 3rd; one experiment on floating. <https://pmc.ncbi.nlm.nih.gov/articles/PMC7385235>
- pbl: Project units on adaptation, forces, living things in a place, and weather raised science scores. 2,371 3rd graders in 46 schools; large experiment. <https://ies.ed.gov/ncee/wwc/Study/92570>
- light4: Light and energy lessons joined with reading and writing raised science understanding more. 94 4th-grade classrooms; two kinds of lessons compared. <https://deepblue.lib.umich.edu/handle/2027.42/91115?show=full>
- lightc: Classrooms from kindergarten to 4th grade learned about light and shadow by testing it. Classroom examples; no scores reported. <https://www.nationalacademies.org/read/10126/chapter/11>
- moon: Children learned moon patterns and their cause with sky software and guided questions. 21 children aged 7 to 9; no comparison group. <https://www.researchgate.net/publication/225771748_Using_a_Planetarium_Software_Program_to_Promote_Conceptual_Change_with_Young_Children>
- day: Linking an Earth model to what children see from the ground helped them explain day and night. 182 3rd graders; one experiment. <https://ies.ed.gov/ncee/wwc/Study/89838>
- adapt: A picture story taught children how a kind of animal changes to fit its home. Children aged 5 to 8; storybook study. <https://eric.ed.gov/?id=EJ1116154>
- food: Children often watch one animal and miss effects that travel through the food web. 20 children aged 9 to 12; no teaching tested. <https://link.springer.com/content/pdf/10.1007/s11165-020-09917-x.pdf>
- part5: Weighing water before and after freezing pushed 5th graders to improve their particle drawings. One 5th-grade class of 15 to 18. <https://par.nsf.gov/servlets/purl/10501640>
- partk: Even kindergartners can start to use simple particle pictures. 139 kindergartners; no untaught group. <https://concord.org/wp-content/uploads/publications/developing-kindergarten-students-conceptions-of-microscopic-properties-of-matter.pdf>
- env: Lessons about climate raise knowledge, but most studies are with older students. 53 studies, only two with primary children. <https://www.frontiersin.org/articles/10.3389/feduc.2025.1563816/full>
- line2: Showing children how far off their guess was fixed their whole number line to 1,000, often after one try. 2nd graders; feedback types compared, number of children not given. <https://kilthub.cmu.edu/articles/journal_contribution/Representational_change_and_children_s_numerical_estimation_/6617924/1>
- frgame: Under 15 minutes of a game that places fractions on a number line cut errors from 18% to 10%. Practice without feedback did not. 51 5th graders, plus 26 in 4th and 5th; experiment. <https://pmc.ncbi.nlm.nih.gov/articles/PMC5074569>
- mobile: After six lessons with a hanging balance, more children solved for unknowns: 44% right at first, 77% at the end. 65 5th graders; no comparison group. <https://core.ac.uk/download/351642988.pdf>
- rot8: A few minutes of on-screen practice turning shapes improved that skill, and missing-number problems a little. 250 children around age 8; experiment, tested right after. <https://pmc.ncbi.nlm.nih.gov/articles/PMC7379338>
- spat36: Ten weeks of lessons on turning, viewing and picturing shapes raised spatial skill more than regular math class. 337 3rd to 6th graders in 15 classrooms; two groups compared. <https://link.springer.com/10.1186/s41235-018-0147-y>
- pose: Teaching people to make up their own math problems makes them better at it (0.72). 26 studies, from kindergarten to teachers. <https://stemeducationjournal.springeropen.com/articles/10.1186/s40594-024-00507-1>
- spell: Teaching spelling directly helps children spell (0.54). 53 studies, 6,037 students, K to 12th. <https://link.springer.com/10.1007/s11145-014-9517-0>
- hand: Teaching handwriting makes writing clearer (0.59) and smoother (0.63). Studies from K to 12th; pooled. <https://acuresearchbank.acu.edu.au/item/85wx5/a-comprehensive-meta-analysis-of-handwriting-instruction>
- sent: Teach handwriting, spelling and building sentences until they come easily. 1st to 6th; federal guide, rated moderate. <https://ies.ed.gov/ncee/wwc/practiceguide/17>
- sent2: Lessons on joining sentences led to smoother, better and longer essays. 171 children in 2nd to 4th in Turkey; two groups compared. <https://asu.elsevierpure.com/en/publications/the-effect-of-sentence-combining-instruction-with-second-to-fourt>
- write: Teach children to plan, draft and revise for different purposes. 1st to 6th; federal guide, rated strong. <https://ies.ed.gov/ncee/wwc/practiceguide/17>
- flex: Children taught to fix a word that came out wrong read more odd words, including some new ones. 84 children aged 5 to 7; experiment. <https://discovery-pp.ucl.ac.uk/id/eprint/1547580/1/Mispronunciation%20correction%2C%20Scientific%20Studies%20of%20Reading%2C%20Hannah%20Dyson%202017.pdf>
- flu4: Practice that builds smooth reading, with a purpose, helps. 4th to 9th graders behind in reading; federal guide, rated strong. <https://ies.ed.gov/ncee/wwc/practiceguide/29>
- act: Moving toys to act out a story, or picturing it, beat reading it again. Young children; experiments, ages not given in the summary. <https://asu.elsevierpure.com/en/publications/activity-and-imagined-activity-can-enhance-young-childrens-readin>
- ambig: Lessons on words and sentences with two meanings helped children spot them, and helped on one of two reading tests. 46 3rd graders; experiment. <https://digitalcommons.providence.edu/education_fac/3>
- ctx: Teaching children to work out a word from the text around it helps (0.43). 21 lesson studies; ages not given in the summary. <https://acnpsearch.tweb-dev.unibo.it/singlejournalindex/49620475>
- earth6: Teaching both why the Earth looks flat and how gravity pulls led more children to a round Earth. Teaching only one did not. 132 children aged 6; experiment. <https://wrap.warwick.ac.uk/9089>
- drop: Children who guessed on screen, then judged whether the fall looked right, learned more about falling than children who did not. 139 children aged 8 to 12; experiment. <https://searchworks.jioinstitute.edu.in/articles/eric__EJ1011452>
- moon4: Children were tested on the moon before and after lessons about it. 48 4th graders; no comparison group. <https://istardb.org/aerpublications/fourth%E2%80%90grade-elementary-students-conceptions-of-standards%E2%80%90based-lunar-concepts/>
- shadow: Lessons built around how a shadow forms helped children explain shadows. Children aged 5 and 6; tested before and after. <https://eric.ed.gov/?id=EJ1174636>
- circ: On-screen circuits together with real ones taught more than either one alone. 66 4th and 5th graders; three groups compared. <https://www.utupub.fi/bitstream/10024/77068/1/AnnalesB352Jaakkola.pdf>
- alive: Learning that plants move toward what they need led most children to see that plants are alive. 5-year-olds; four kinds of lesson compared. <https://eric.ed.gov/?id=EJ730303>
- plant5: A class dropped the idea that plants are made of soil after growing them without it. One 5th-grade class; teachers' report. <https://www.nsta.org/science-and-children/science-and-children-septemberoctober-2022/how-plants-gain-weight>
- melt: About half the children built a steady idea of melting and freezing through guided guessing and testing. 91 children aged 5 and 6; no comparison group. <https://link.springer.com/10.1007/s10643-019-00937-5>
- heat4: Children learned to talk about heat moving from warm to cool, but some still expected the wrong cup to warm up. 46 4th graders, five watched closely; no comparison group. <https://itn-web.it.liu.se/~konsc16/Haglund_Jeppsson_Schonborn_2015_Post.pdf>
- path: Children described the paths of the sun, moon and stars better after moving along with them in a planetarium. 63 1st and 2nd graders; no comparison group. <https://pure.psu.edu/en/publications/early-elementary-students-development-of-astronomy-concepts-in-th/>
