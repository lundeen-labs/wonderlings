/**
 * The research findings the activity table's evidence field names (the brief's "Evidence words in the table"):
 * 78 findings, each one sentence in the brief's words and its source. A row's `evidence.findings` holds these keys.
 * Ratings: Strong, a federal guide rates the method strong and it covers this skill; Moderate, a federal guide
 * rates it moderate, or a study with a comparison group tested the skill near this age; Thin, small studies,
 * other ages, or no study found.
 */

export interface Finding {
  /** What was found, for whom, and how it was studied. */
  says: string;
  source: string;
}

export const FINDINGS = {
  m_rep: {
    says: "Objects, then pictures, then numbers help children learn whole numbers and fractions. K to 6th graders struggling with math; federal guide.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/26",
  },
  m_line: {
    says: "Number lines help children compare and work with numbers. K to 6th graders struggling with math; federal guide.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/26",
  },
  m_story: {
    says: "Teaching one kind of story problem at a time, then mixing them, helps. K to 6th graders struggling with math; federal guide.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/26",
  },
  m_flu: {
    says: "Short practice rounds after a strategy is taught build quick, correct facts. The studies used a clock. K to 6th graders struggling with math; federal guide.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/26",
  },
  m_steps: {
    says: "Small steps with worked problems and steady review help. K to 6th graders struggling with math; federal guide.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/26",
  },
  p18num: {
    says: "Early number skills grow in a set order, so teach them in that order. Preschool and kindergarten; federal guide, rated moderate.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/18",
  },
  p18geo: {
    says: "Teach early shapes, measuring and sorting step by step. Preschool and kindergarten; federal guide, rated thin.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/18",
  },
  board: {
    says: "About an hour of number path games improved number sense more than other number games. Low-income preschoolers; experiment.",
    source: "https://eric.ed.gov/?id=EJ861180",
  },
  share: {
    says: "Fair sharing is a good way into fractions. K to 8th; federal guide, rated thin.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/15",
  },
  frnum: {
    says: "Teach fractions as numbers, with number lines. K to 8th; federal guide, rated moderate.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/15",
  },
  frwhy: {
    says: "Show why fraction steps work before practicing them. K to 8th; federal guide, rated moderate.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/15",
  },
  check: {
    says: "Checking your own work as you solve helps. 4th to 8th; federal guide, rated strong.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/16",
  },
  multi: {
    says: "Seeing more than one way to solve a problem helps. 4th to 8th; federal guide, rated moderate.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/16",
  },
  we: {
    says: "Studying worked examples beats only solving problems. 55 math studies, elementary to college.",
    source: "https://link.springer.com/content/pdf/10.1007/s10648-023-09745-1.pdf",
  },
  wrong: {
    says: "Comparing a wrong decimal answer with a right one beat seeing two right ones. 74 children in 4th and 5th; one experiment.",
    source: "https://eric.ed.gov/?id=EJ955374",
  },
  icue: {
    says: "Lessons on what the equals sign means beat practice alone, and carried over to new problems. 2nd graders of 121 teachers; large experiment.",
    source: "https://informahealthcare.com/doi/full/10.1080/19345747.2022.2144787",
  },
  alg: {
    says: "Lessons on patterns, unknowns and rules raised algebra skills from 3rd grade on. 3rd to 5th graders in 46 schools; large experiment.",
    source: "https://cadrek12.org/resources/does-early-algebra-matter-effectiveness-early-algebra-intervention-grades-3-5",
  },
  shape: {
    says: "Guided play with odd-looking shapes taught the real rules of a shape, and it lasted a week. 60 children aged 4 and 5; one experiment.",
    source: "https://templeinfantlab.com/wp-content/uploads/sites/2/2019/06/Fisher_et_al-2013-Child_Development.pdf",
  },
  len: {
    says: "Measuring activities taught in the right order beat the same ones out of order. 189 kindergartners; one experiment.",
    source: "https://experts.illinois.edu/en/publications/testing-a-theoretical-assumption-of-a-learning-trajectories-appro/",
  },
  area: {
    says: "Drawing the full rows and columns of squares helped children understand area best. 2nd to 5th graders; three ways compared, number of children not given.",
    source: "https://eric.ed.gov/?id=EJ1196125",
  },
  unit: {
    says: "Children build an idea of a unit slowly, by grouping units and changing their size. 2nd to 5th graders followed for three years; no comparison group described.",
    source: "https://link.springer.com/article/10.1007/s11858-011-0368-8",
  },
  spat: {
    says: "Practice moving and fitting shapes lifts math a little, and real objects work better than screens. 29 studies, 3,765 people.",
    source: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9163079/",
  },
  data: {
    says: "First graders can choose their own ways to sort and make their own graphs. Three 1st-grade classes; no comparison group.",
    source: "https://files.eric.ed.gov/fulltext/EJ907755.pdf",
  },
  map: {
    says: "Children read a map better when they wrote down the clues they used. 133 4th graders; two groups compared.",
    source: "https://www.ldeo.columbia.edu/~kastens/pubs/CI2501.pdf",
  },
  snd: {
    says: "Teaching sounds together with letters helps children read. Mostly K and 1st; federal guide, rated strong.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/21",
  },
  dec: {
    says: "Sounding out, word parts and building words help children read. K to 3rd; federal guide, rated strong.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/21",
  },
  odd: {
    says: "For odd words, sound out the regular part and point out the part that breaks the rule. K to 3rd; federal guide, rated strong for word reading.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/21",
  },
  text: {
    says: "Reading real sentences every day with help builds smooth reading. K to 3rd; federal guide, rated moderate.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/21",
  },
  nrp: {
    says: "Working on one or two kinds of sound change at a time works best. Mostly K and 1st; National Reading Panel.",
    source: "https://www.nichd.nih.gov/publications/pubs/nrp/findings",
  },
  nelp: {
    says: "Few studies taught mainly by rhyming. Adding letters made sound games work better. Preschool and kindergarten; National Early Literacy Panel.",
    source: "https://nichd.nih.gov/publications/pubs/Documents/NELPSummary.pdf",
  },
  comp: {
    says: "Teaching reading strategies, like guessing ahead and retelling, helps children understand. K to 3rd; federal guide, rated strong.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/14",
  },
  struct: {
    says: "Teaching how a text is built helps children understand it. K to 3rd; federal guide, rated moderate.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/14",
  },
  big: {
    says: "Teaching long words by their parts helps. 4th to 9th graders behind in reading; federal guide, rated strong.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/29",
  },
  comp4: {
    says: "Asking and answering questions and finding the main idea help children make sense of a text. 4th to 9th graders behind in reading; federal guide, rated strong.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/29",
  },
  morph: {
    says: "Word part lessons helped spelling (0.38) and reading (0.27) right after teaching. 28 studies in primary school.",
    source: "https://link.springer.com/article/10.1007/s10648-024-09953-3",
  },
  idiom: {
    says: "Children under 9 often miss sayings, and they understand many more by 9 to 12. 60 children in Nairobi, ages 5 to 16; no teaching tested.",
    source: "https://files.eric.ed.gov/fulltext/EJ1316240.pdf",
  },
  inq: {
    says: "Investigating works better with guidance than alone. 72 studies, many ages.",
    source: "https://research.utwente.nl/en/publications/meta-analysis-of-inquiry-based-learning-effects-of-guidance/",
  },
  nas: {
    says: "Children should investigate and explain what they see, with an adult guiding. Preschool to 5th; National Academies expert panel.",
    source: "https://www.nationalacademies.org/read/26215",
  },
  cvs: {
    says: "Children can be taught to run a fair test. 72 studies; ages not given in the summary.",
    source: "https://www.pedocs.de/volltexte/2017/12696/",
  },
  eie: {
    says: "A design-and-test engineering course beat a course without those features, in engineering and science. 604 elementary classrooms in 152 schools; large experiment.",
    source: "https://eric.ed.gov/?id=EJ1242807",
  },
  block: {
    says: "Building with an adult who asks why helped children reason about what stays standing. 183 children aged 5 and 6; one experiment.",
    source: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7372995",
  },
  cubes: {
    says: "Testing a set of objects that differ in only a couple of ways made later guesses better. 191 children, K to 3rd; one experiment on floating.",
    source: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7385235",
  },
  pbl: {
    says: "Project units on adaptation, forces, living things in a place, and weather raised science scores. 2,371 3rd graders in 46 schools; large experiment.",
    source: "https://ies.ed.gov/ncee/wwc/Study/92570",
  },
  light4: {
    says: "Light and energy lessons joined with reading and writing raised science understanding more. 94 4th-grade classrooms; two kinds of lessons compared.",
    source: "https://deepblue.lib.umich.edu/handle/2027.42/91115?show=full",
  },
  lightc: {
    says: "Classrooms from kindergarten to 4th grade learned about light and shadow by testing it. Classroom examples; no scores reported.",
    source: "https://www.nationalacademies.org/read/10126/chapter/11",
  },
  moon: {
    says: "Children learned moon patterns and their cause with sky software and guided questions. 21 children aged 7 to 9; no comparison group.",
    source: "https://www.researchgate.net/publication/225771748_Using_a_Planetarium_Software_Program_to_Promote_Conceptual_Change_with_Young_Children",
  },
  day: {
    says: "Linking an Earth model to what children see from the ground helped them explain day and night. 182 3rd graders; one experiment.",
    source: "https://ies.ed.gov/ncee/wwc/Study/89838",
  },
  adapt: {
    says: "A picture story taught children how a kind of animal changes to fit its home. Children aged 5 to 8; storybook study.",
    source: "https://eric.ed.gov/?id=EJ1116154",
  },
  food: {
    says: "Children often watch one animal and miss effects that travel through the food web. 20 children aged 9 to 12; no teaching tested.",
    source: "https://link.springer.com/content/pdf/10.1007/s11165-020-09917-x.pdf",
  },
  part5: {
    says: "Weighing water before and after freezing pushed 5th graders to improve their particle drawings. One 5th-grade class of 15 to 18.",
    source: "https://par.nsf.gov/servlets/purl/10501640",
  },
  partk: {
    says: "Even kindergartners can start to use simple particle pictures. 139 kindergartners; no untaught group.",
    source: "https://concord.org/wp-content/uploads/publications/developing-kindergarten-students-conceptions-of-microscopic-properties-of-matter.pdf",
  },
  env: {
    says: "Lessons about climate raise knowledge, but most studies are with older students. 53 studies, only two with primary children.",
    source: "https://www.frontiersin.org/articles/10.3389/feduc.2025.1563816/full",
  },
  line2: {
    says: "Showing children how far off their guess was fixed their whole number line to 1,000, often after one try. 2nd graders; feedback types compared, number of children not given.",
    source: "https://kilthub.cmu.edu/articles/journal_contribution/Representational_change_and_children_s_numerical_estimation_/6617924/1",
  },
  frgame: {
    says: "Under 15 minutes of a game that places fractions on a number line cut errors from 18% to 10%. Practice without feedback did not. 51 5th graders, plus 26 in 4th and 5th; experiment.",
    source: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5074569",
  },
  mobile: {
    says: "After six lessons with a hanging balance, more children solved for unknowns: 44% right at first, 77% at the end. 65 5th graders; no comparison group.",
    source: "https://core.ac.uk/download/351642988.pdf",
  },
  rot8: {
    says: "A few minutes of on-screen practice turning shapes improved that skill, and missing-number problems a little. 250 children around age 8; experiment, tested right after.",
    source: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7379338",
  },
  spat36: {
    says: "Ten weeks of lessons on turning, viewing and picturing shapes raised spatial skill more than regular math class. 337 3rd to 6th graders in 15 classrooms; two groups compared.",
    source: "https://link.springer.com/10.1186/s41235-018-0147-y",
  },
  pose: {
    says: "Teaching people to make up their own math problems makes them better at it (0.72). 26 studies, from kindergarten to teachers.",
    source: "https://stemeducationjournal.springeropen.com/articles/10.1186/s40594-024-00507-1",
  },
  spell: {
    says: "Teaching spelling directly helps children spell (0.54). 53 studies, 6,037 students, K to 12th.",
    source: "https://link.springer.com/10.1007/s11145-014-9517-0",
  },
  hand: {
    says: "Teaching handwriting makes writing clearer (0.59) and smoother (0.63). Studies from K to 12th; pooled.",
    source: "https://acuresearchbank.acu.edu.au/item/85wx5/a-comprehensive-meta-analysis-of-handwriting-instruction",
  },
  sent: {
    says: "Teach handwriting, spelling and building sentences until they come easily. 1st to 6th; federal guide, rated moderate.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/17",
  },
  sent2: {
    says: "Lessons on joining sentences led to smoother, better and longer essays. 171 children in 2nd to 4th in Turkey; two groups compared.",
    source: "https://asu.elsevierpure.com/en/publications/the-effect-of-sentence-combining-instruction-with-second-to-fourt",
  },
  write: {
    says: "Teach children to plan, draft and revise for different purposes. 1st to 6th; federal guide, rated strong.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/17",
  },
  flex: {
    says: "Children taught to fix a word that came out wrong read more odd words, including some new ones. 84 children aged 5 to 7; experiment.",
    source: "https://discovery-pp.ucl.ac.uk/id/eprint/1547580/1/Mispronunciation%20correction%2C%20Scientific%20Studies%20of%20Reading%2C%20Hannah%20Dyson%202017.pdf",
  },
  flu4: {
    says: "Practice that builds smooth reading, with a purpose, helps. 4th to 9th graders behind in reading; federal guide, rated strong.",
    source: "https://ies.ed.gov/ncee/wwc/practiceguide/29",
  },
  act: {
    says: "Moving toys to act out a story, or picturing it, beat reading it again. Young children; experiments, ages not given in the summary.",
    source: "https://asu.elsevierpure.com/en/publications/activity-and-imagined-activity-can-enhance-young-childrens-readin",
  },
  ambig: {
    says: "Lessons on words and sentences with two meanings helped children spot them, and helped on one of two reading tests. 46 3rd graders; experiment.",
    source: "https://digitalcommons.providence.edu/education_fac/3",
  },
  ctx: {
    says: "Teaching children to work out a word from the text around it helps (0.43). 21 lesson studies; ages not given in the summary.",
    source: "https://acnpsearch.tweb-dev.unibo.it/singlejournalindex/49620475",
  },
  earth6: {
    says: "Teaching both why the Earth looks flat and how gravity pulls led more children to a round Earth. Teaching only one did not. 132 children aged 6; experiment.",
    source: "https://wrap.warwick.ac.uk/9089",
  },
  drop: {
    says: "Children who guessed on screen, then judged whether the fall looked right, learned more about falling than children who did not. 139 children aged 8 to 12; experiment.",
    source: "https://searchworks.jioinstitute.edu.in/articles/eric__EJ1011452",
  },
  moon4: {
    says: "Children were tested on the moon before and after lessons about it. 48 4th graders; no comparison group.",
    source: "https://istardb.org/aerpublications/fourth%E2%80%90grade-elementary-students-conceptions-of-standards%E2%80%90based-lunar-concepts/",
  },
  shadow: {
    says: "Lessons built around how a shadow forms helped children explain shadows. Children aged 5 and 6; tested before and after.",
    source: "https://eric.ed.gov/?id=EJ1174636",
  },
  circ: {
    says: "On-screen circuits together with real ones taught more than either one alone. 66 4th and 5th graders; three groups compared.",
    source: "https://www.utupub.fi/bitstream/10024/77068/1/AnnalesB352Jaakkola.pdf",
  },
  alive: {
    says: "Learning that plants move toward what they need led most children to see that plants are alive. 5-year-olds; four kinds of lesson compared.",
    source: "https://eric.ed.gov/?id=EJ730303",
  },
  plant5: {
    says: "A class dropped the idea that plants are made of soil after growing them without it. One 5th-grade class; teachers' report.",
    source: "https://www.nsta.org/science-and-children/science-and-children-septemberoctober-2022/how-plants-gain-weight",
  },
  melt: {
    says: "About half the children built a steady idea of melting and freezing through guided guessing and testing. 91 children aged 5 and 6; no comparison group.",
    source: "https://link.springer.com/10.1007/s10643-019-00937-5",
  },
  heat4: {
    says: "Children learned to talk about heat moving from warm to cool, but some still expected the wrong cup to warm up. 46 4th graders, five watched closely; no comparison group.",
    source: "https://itn-web.it.liu.se/~konsc16/Haglund_Jeppsson_Schonborn_2015_Post.pdf",
  },
  path: {
    says: "Children described the paths of the sun, moon and stars better after moving along with them in a planetarium. 63 1st and 2nd graders; no comparison group.",
    source: "https://pure.psu.edu/en/publications/early-elementary-students-development-of-astronomy-concepts-in-th/",
  },
} as const satisfies Readonly<Record<string, Finding>>;

export type FindingId = keyof typeof FINDINGS;
