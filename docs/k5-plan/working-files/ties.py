# Ties each activity to the research on its own skill. F: id -> (finding in plain words, who was studied, link)
W='https://ies.ed.gov/ncee/wwc/'
F={
'm_rep':('Objects, then pictures, then numbers help children learn whole numbers and fractions','K to 6th graders struggling with math; federal guide',W+'practiceguide/26'),
'm_line':('Number lines help children compare and work with numbers','K to 6th graders struggling with math; federal guide',W+'practiceguide/26'),
'm_story':('Teaching one kind of story problem at a time, then mixing them, helps','K to 6th graders struggling with math; federal guide',W+'practiceguide/26'),
'm_flu':('Short practice rounds after a strategy is taught build quick, correct facts. The studies used a clock','K to 6th graders struggling with math; federal guide',W+'practiceguide/26'),
'm_steps':('Small steps with worked problems and steady review help','K to 6th graders struggling with math; federal guide',W+'practiceguide/26'),
'p18num':('Early number skills grow in a set order, so teach them in that order','Preschool and kindergarten; federal guide, rated moderate',W+'practiceguide/18'),
'p18geo':('Teach early shapes, measuring and sorting step by step','Preschool and kindergarten; federal guide, rated thin',W+'practiceguide/18'),
'board':('About an hour of number path games improved number sense more than other number games','Low-income preschoolers; experiment','https://eric.ed.gov/?id=EJ861180'),
'share':('Fair sharing is a good way into fractions','K to 8th; federal guide, rated thin',W+'practiceguide/15'),
'frnum':('Teach fractions as numbers, with number lines','K to 8th; federal guide, rated moderate',W+'practiceguide/15'),
'frwhy':('Show why fraction steps work before practicing them','K to 8th; federal guide, rated moderate',W+'practiceguide/15'),
'check':('Checking your own work as you solve helps','4th to 8th; federal guide, rated strong',W+'practiceguide/16'),
'multi':('Seeing more than one way to solve a problem helps','4th to 8th; federal guide, rated moderate',W+'practiceguide/16'),
'we':('Studying worked examples beats only solving problems','55 math studies, elementary to college','https://link.springer.com/content/pdf/10.1007/s10648-023-09745-1.pdf'),
'wrong':('Comparing a wrong decimal answer with a right one beat seeing two right ones','74 children in 4th and 5th; one experiment','https://eric.ed.gov/?id=EJ955374'),
'icue':('Lessons on what the equals sign means beat practice alone, and carried over to new problems','2nd graders of 121 teachers; large experiment','https://informahealthcare.com/doi/full/10.1080/19345747.2022.2144787'),
'alg':('Lessons on patterns, unknowns and rules raised algebra skills from 3rd grade on','3rd to 5th graders in 46 schools; large experiment','https://cadrek12.org/resources/does-early-algebra-matter-effectiveness-early-algebra-intervention-grades-3-5'),
'shape':('Guided play with odd-looking shapes taught the real rules of a shape, and it lasted a week','60 children aged 4 and 5; one experiment','https://templeinfantlab.com/wp-content/uploads/sites/2/2019/06/Fisher_et_al-2013-Child_Development.pdf'),
'len':('Measuring activities taught in the right order beat the same ones out of order','189 kindergartners; one experiment','https://experts.illinois.edu/en/publications/testing-a-theoretical-assumption-of-a-learning-trajectories-appro/'),
'area':('Drawing the full rows and columns of squares helped children understand area best','2nd to 5th graders; three ways compared, number of children not given','https://eric.ed.gov/?id=EJ1196125'),
'unit':('Children build an idea of a unit slowly, by grouping units and changing their size','2nd to 5th graders followed for three years; no comparison group described','https://link.springer.com/article/10.1007/s11858-011-0368-8'),
'spat':('Practice moving and fitting shapes lifts math a little, and real objects work better than screens','29 studies, 3,765 people','https://pmc.ncbi.nlm.nih.gov/articles/PMC9163079/'),
'data':('First graders can choose their own ways to sort and make their own graphs','Three 1st-grade classes; no comparison group','https://files.eric.ed.gov/fulltext/EJ907755.pdf'),
'map':('Children read a map better when they wrote down the clues they used','133 4th graders; two groups compared','https://www.ldeo.columbia.edu/~kastens/pubs/CI2501.pdf'),
'snd':('Teaching sounds together with letters helps children read','Mostly K and 1st; federal guide, rated strong',W+'practiceguide/21'),
'dec':('Sounding out, word parts and building words help children read','K to 3rd; federal guide, rated strong',W+'practiceguide/21'),
'odd':('For odd words, sound out the regular part and point out the part that breaks the rule','K to 3rd; federal guide, rated strong for word reading',W+'practiceguide/21'),
'text':('Reading real sentences every day with help builds smooth reading','K to 3rd; federal guide, rated moderate',W+'practiceguide/21'),
'nrp':('Working on one or two kinds of sound change at a time works best','Mostly K and 1st; National Reading Panel','https://www.nichd.nih.gov/publications/pubs/nrp/findings'),
'nelp':('Few studies taught mainly by rhyming. Adding letters made sound games work better','Preschool and kindergarten; National Early Literacy Panel','https://nichd.nih.gov/publications/pubs/Documents/NELPSummary.pdf'),
'comp':('Teaching reading strategies, like guessing ahead and retelling, helps children understand','K to 3rd; federal guide, rated strong',W+'practiceguide/14'),
'struct':('Teaching how a text is built helps children understand it','K to 3rd; federal guide, rated moderate',W+'practiceguide/14'),
'big':('Teaching long words by their parts helps','4th to 9th graders behind in reading; federal guide, rated strong',W+'practiceguide/29'),
'comp4':('Asking and answering questions and finding the main idea help children make sense of a text','4th to 9th graders behind in reading; federal guide, rated strong',W+'practiceguide/29'),
'morph':('Word part lessons helped spelling (0.38) and reading (0.27) right after teaching','28 studies in primary school','https://link.springer.com/article/10.1007/s10648-024-09953-3'),
'idiom':('Children under 9 often miss sayings, and they understand many more by 9 to 12','60 children in Nairobi, ages 5 to 16; no teaching tested','https://files.eric.ed.gov/fulltext/EJ1316240.pdf'),
'inq':('Investigating works better with guidance than alone','72 studies, many ages','https://research.utwente.nl/en/publications/meta-analysis-of-inquiry-based-learning-effects-of-guidance/'),
'nas':('Children should investigate and explain what they see, with an adult guiding','Preschool to 5th; National Academies expert panel','https://www.nationalacademies.org/read/26215'),
'cvs':('Children can be taught to run a fair test','72 studies; ages not given in the summary','https://www.pedocs.de/volltexte/2017/12696/'),
'eie':('A design-and-test engineering course beat a course without those features, in engineering and science','604 elementary classrooms in 152 schools; large experiment','https://eric.ed.gov/?id=EJ1242807'),
'block':('Building with an adult who asks why helped children reason about what stays standing','183 children aged 5 and 6; one experiment','https://pmc.ncbi.nlm.nih.gov/articles/PMC7372995'),
'cubes':('Testing a set of objects that differ in only a couple of ways made later guesses better','191 children, K to 3rd; one experiment on floating','https://pmc.ncbi.nlm.nih.gov/articles/PMC7385235'),
'pbl':('Project units on adaptation, forces, living things in a place, and weather raised science scores','2,371 3rd graders in 46 schools; large experiment',W+'Study/92570'),
'light4':('Light and energy lessons joined with reading and writing raised science understanding more','94 4th-grade classrooms; two kinds of lessons compared','https://deepblue.lib.umich.edu/handle/2027.42/91115?show=full'),
'lightc':('Classrooms from kindergarten to 4th grade learned about light and shadow by testing it','Classroom examples; no scores reported','https://www.nationalacademies.org/read/10126/chapter/11'),
'moon':('Children learned moon patterns and their cause with sky software and guided questions','21 children aged 7 to 9; no comparison group','https://www.researchgate.net/publication/225771748_Using_a_Planetarium_Software_Program_to_Promote_Conceptual_Change_with_Young_Children'),
'day':('Linking an Earth model to what children see from the ground helped them explain day and night','182 3rd graders; one experiment',W+'Study/89838'),
'adapt':('A picture story taught children how a kind of animal changes to fit its home','Children aged 5 to 8; storybook study','https://eric.ed.gov/?id=EJ1116154'),
'food':('Children often watch one animal and miss effects that travel through the food web','20 children aged 9 to 12; no teaching tested','https://link.springer.com/content/pdf/10.1007/s11165-020-09917-x.pdf'),
'part5':('Weighing water before and after freezing pushed 5th graders to improve their particle drawings','One 5th-grade class of 15 to 18','https://par.nsf.gov/servlets/purl/10501640'),
'partk':('Even kindergartners can start to use simple particle pictures','139 kindergartners; no untaught group','https://concord.org/wp-content/uploads/publications/developing-kindergarten-students-conceptions-of-microscopic-properties-of-matter.pdf'),
'env':('Lessons about climate raise knowledge, but most studies are with older students','53 studies, only two with primary children','https://www.frontiersin.org/articles/10.3389/feduc.2025.1563816/full'),
'line2':('Showing children how far off their guess was fixed their whole number line to 1,000, often after one try','2nd graders; feedback types compared, number of children not given','https://kilthub.cmu.edu/articles/journal_contribution/Representational_change_and_children_s_numerical_estimation_/6617924/1'),
'frgame':('Under 15 minutes of a game that places fractions on a number line cut errors from 18% to 10%. Practice without feedback did not','51 5th graders, plus 26 in 4th and 5th; experiment','https://pmc.ncbi.nlm.nih.gov/articles/PMC5074569'),
'mobile':('After six lessons with a hanging balance, more children solved for unknowns: 44% right at first, 77% at the end','65 5th graders; no comparison group','https://core.ac.uk/download/351642988.pdf'),
'rot8':('A few minutes of on-screen practice turning shapes improved that skill, and missing-number problems a little','250 children around age 8; experiment, tested right after','https://pmc.ncbi.nlm.nih.gov/articles/PMC7379338'),
'spat36':('Ten weeks of lessons on turning, viewing and picturing shapes raised spatial skill more than regular math class','337 3rd to 6th graders in 15 classrooms; two groups compared','https://link.springer.com/10.1186/s41235-018-0147-y'),
'pose':('Teaching people to make up their own math problems makes them better at it (0.72)','26 studies, from kindergarten to teachers','https://stemeducationjournal.springeropen.com/articles/10.1186/s40594-024-00507-1'),
'spell':('Teaching spelling directly helps children spell (0.54)','53 studies, 6,037 students, K to 12th','https://link.springer.com/10.1007/s11145-014-9517-0'),
'hand':('Teaching handwriting makes writing clearer (0.59) and smoother (0.63)','Studies from K to 12th; pooled','https://acuresearchbank.acu.edu.au/item/85wx5/a-comprehensive-meta-analysis-of-handwriting-instruction'),
'sent':('Teach handwriting, spelling and building sentences until they come easily','1st to 6th; federal guide, rated moderate',W+'practiceguide/17'),
'sent2':('Lessons on joining sentences led to smoother, better and longer essays','171 children in 2nd to 4th in Turkey; two groups compared','https://asu.elsevierpure.com/en/publications/the-effect-of-sentence-combining-instruction-with-second-to-fourt'),
'write':('Teach children to plan, draft and revise for different purposes','1st to 6th; federal guide, rated strong',W+'practiceguide/17'),
'flex':('Children taught to fix a word that came out wrong read more odd words, including some new ones','84 children aged 5 to 7; experiment','https://discovery-pp.ucl.ac.uk/id/eprint/1547580/1/Mispronunciation%20correction%2C%20Scientific%20Studies%20of%20Reading%2C%20Hannah%20Dyson%202017.pdf'),
'flu4':('Practice that builds smooth reading, with a purpose, helps','4th to 9th graders behind in reading; federal guide, rated strong',W+'practiceguide/29'),
'act':('Moving toys to act out a story, or picturing it, beat reading it again','Young children; experiments, ages not given in the summary','https://asu.elsevierpure.com/en/publications/activity-and-imagined-activity-can-enhance-young-childrens-readin'),
'ambig':('Lessons on words and sentences with two meanings helped children spot them, and helped on one of two reading tests','46 3rd graders; experiment','https://digitalcommons.providence.edu/education_fac/3'),
'ctx':('Teaching children to work out a word from the text around it helps (0.43)','21 lesson studies; ages not given in the summary','https://acnpsearch.tweb-dev.unibo.it/singlejournalindex/49620475'),
'earth6':('Teaching both why the Earth looks flat and how gravity pulls led more children to a round Earth. Teaching only one did not','132 children aged 6; experiment','https://wrap.warwick.ac.uk/9089'),
'drop':('Children who guessed on screen, then judged whether the fall looked right, learned more about falling than children who did not','139 children aged 8 to 12; experiment','https://searchworks.jioinstitute.edu.in/articles/eric__EJ1011452'),
'moon4':('Children were tested on the moon before and after lessons about it','48 4th graders; no comparison group','https://istardb.org/aerpublications/fourth%E2%80%90grade-elementary-students-conceptions-of-standards%E2%80%90based-lunar-concepts/'),
'shadow':('Lessons built around how a shadow forms helped children explain shadows','Children aged 5 and 6; tested before and after','https://eric.ed.gov/?id=EJ1174636'),
'circ':('On-screen circuits together with real ones taught more than either one alone','66 4th and 5th graders; three groups compared','https://www.utupub.fi/bitstream/10024/77068/1/AnnalesB352Jaakkola.pdf'),
'alive':('Learning that plants move toward what they need led most children to see that plants are alive','5-year-olds; four kinds of lesson compared','https://eric.ed.gov/?id=EJ730303'),
'plant5':('A class dropped the idea that plants are made of soil after growing them without it','One 5th-grade class; teachers\' report','https://www.nsta.org/science-and-children/science-and-children-septemberoctober-2022/how-plants-gain-weight'),
'melt':('About half the children built a steady idea of melting and freezing through guided guessing and testing','91 children aged 5 and 6; no comparison group','https://link.springer.com/10.1007/s10643-019-00937-5'),
'heat4':('Children learned to talk about heat moving from warm to cool, but some still expected the wrong cup to warm up','46 4th graders, five watched closely; no comparison group','https://itn-web.it.liu.se/~konsc16/Haglund_Jeppsson_Schonborn_2015_Post.pdf'),
'path':('Children described the paths of the sun, moon and stars better after moving along with them in a planetarium','63 1st and 2nd graders; no comparison group','https://pure.psu.edu/en/publications/early-elementary-students-development-of-astronomy-concepts-in-th/'),
}
GAP={'ok':'','age':'Studied mostly at other ages.','topic':'No study of this skill found, only of the teaching method.','small':'Small study, or no comparison group.','slow':'The studied children were behind in reading.','blk':'Only one study, about building blocks, not drawing a fix.','noage':"The summary doesn't say how old the children were.",'weak':'The federal guide rates its own evidence thin here.','mix':'The studies mix ages, from kindergarten to teachers.','parts':'The studies had children write whole pieces, not put sentences in place.'}
RAW='''
Banana Grove|K|S|ok|m_line p18num board
Banana Grove|4|T|topic|multi
Jaguar Rocks|K|S|ok|m_rep p18num
Toucan Treetops|K|T|weak|data p18geo
Toucan Treetops|3|M|ok|alg
Toucan Treetops|4|M|ok|alg
Toucan Treetops|5|M|ok|alg
Hammock Hollow|K|S|ok|m_rep p18num
Lily Pond|K|S|ok|m_rep p18num
Lily Pond|1|S|ok|m_line m_flu
Lily Pond|2|S|ok|m_flu
Tower Cliffs|K|S|ok|m_rep
Tower Cliffs|1|S|ok|m_rep m_line
Butterfly Meadow|K|T|topic|p18geo
Parrot Perch|K|T|topic|spat
Seesaw River|1|M|age|icue
Seesaw River|3|M|ok|alg icue
Seesaw River|5|T|topic|we
Shell Beach|K|S|ok|m_story m_rep
Coral Garden|1|S|ok|m_story
Coral Garden|2|S|ok|m_story
Coral Garden|3|S|ok|m_story
Coral Garden|4|S|ok|m_story check
Coral Garden|5|S|ok|m_story check
Kelp Forest|1|S|ok|m_line m_rep
Kelp Forest|2|S|ok|m_flu
Octopus Cave|1|S|ok|m_line m_rep
Kite Ridge|K|M|ok|len
Kite Ridge|1|M|age|len
Kite Ridge|2|T|small|unit
Kite Ridge|3|T|topic|unit
Kite Ridge|4|T|small|unit
Kite Ridge|5|T|small|unit check
Cloud Meadow|K|T|age|data
Cloud Meadow|1|T|small|data
Cloud Meadow|2|T|age|data
Cloud Meadow|3|T|age|data
Cloud Meadow|4|T|age|data
Cloud Meadow|5|T|age|data
Sundial Peak|1|T|topic|m_rep
Sundial Peak|2|T|topic|m_line
Sundial Peak|3|T|topic|m_line
Balloon Port|2|S|ok|m_line
Oasis|K|M|age|shape
Oasis|5|T|topic|spat
Dune Ridge|K|M|age|spat p18geo
Dune Ridge|1|M|age|spat
Dune Ridge|2|M|ok|area
Cactus Garden|1|M|age|shape
Cactus Garden|2|T|age|shape
Cactus Garden|3|T|age|shape
Cactus Garden|4|T|topic|spat
Cactus Garden|5|T|age|shape
Sunset Tent|1|T|ok|share
Sunset Tent|2|T|ok|share
Sunset Tent|3|M|ok|frnum
Sunset Tent|4|T|topic|spat
Switchback Trail|K|S|ok|m_line
Switchback Trail|2|S|ok|m_rep m_line
Switchback Trail|3|S|ok|m_line
Switchback Trail|4|S|ok|m_line m_rep
Switchback Trail|5|S|ok|m_line wrong
Pine Hollow|1|S|ok|m_rep m_steps
Pine Hollow|2|S|ok|m_rep
Snow Lodge|2|S|ok|m_rep m_steps
Snow Lodge|3|S|ok|m_rep m_steps
Snow Lodge|4|S|ok|m_steps check
Summit Market|2|T|topic|m_rep
Summit Market|5|M|ok|wrong m_rep
Acacia Shade|K|M|ok|p18num
Acacia Shade|1|S|ok|m_rep
Acacia Shade|2|S|ok|m_rep
Waterhole|3|S|ok|m_rep
Termite Towers|3|S|ok|m_rep m_story
Termite Towers|4|S|ok|m_rep we
Termite Towers|5|M|ok|we check
Baobab Bridge|3|S|ok|m_flu m_rep
Baobab Bridge|4|S|ok|m_rep we
Baobab Bridge|5|M|ok|we check
Igloo Village|K|M|age|spat
Igloo Village|2|M|ok|area
Igloo Village|3|M|ok|area
Igloo Village|4|T|topic|area check
Igloo Village|5|T|small|unit
Puffin Cliffs|1|T|ok|share
Puffin Cliffs|3|S|ok|m_line frnum
Puffin Cliffs|4|S|ok|m_line frwhy
Puffin Cliffs|5|M|ok|frwhy
Aurora Pond|3|S|ok|m_line frnum
Aurora Pond|4|S|ok|m_line wrong
Whale Bay|3|S|ok|m_line frnum
Whale Bay|4|S|ok|m_line frnum
Whale Bay|5|M|ok|frwhy m_line
Comet Slide|K|M|blk|block
Comet Slide|2|M|ok|eie cubes
Comet Slide|3|M|ok|eie
Comet Slide|4|M|ok|eie
Comet Slide|5|M|ok|cvs eie
Moon Garden|1|T|age|moon
Planet Parade|5|T|topic|inq
Star Bridge|5|T|age|day
Rhyme Rocks|K|T|topic|nelp
Rhyme Rocks|3|T|small|idiom
Drum Ledge|K|S|ok|snd
Drum Ledge|4|T|small|idiom comp4
Drum Ledge|5|T|topic|comp4
Sound Pools|K|S|ok|snd nrp
Slide Rapids|K|S|ok|snd nrp
Slide Rapids|1|S|ok|snd nrp
Swap Spring|K|S|ok|snd nrp
Swap Spring|1|S|ok|snd nrp
Swap Spring|2|S|ok|dec
Box Bridge|1|S|ok|snd nrp
Letter Garden|K|S|ok|snd
Tile Workshop|K|S|ok|dec
Tile Workshop|4|S|slow|big morph
Tile Workshop|5|S|slow|big morph
Vowel Switch|1|S|ok|dec
Digraph Docks|1|S|ok|dec
Word Ladder|1|S|ok|dec
Word Ladder|2|S|ok|dec morph
Word Ladder|3|S|ok|dec morph
Sight Word Stones|K|S|ok|odd
Act-It-Out Stage|K|M|ok|text comp
Picture Match Market|1|S|ok|dec
Syllable Mill|1|S|ok|dec
Echo Library|1|M|ok|text comp
Echo Library|2|S|ok|comp text
Echo Library|3|S|ok|comp struct
Echo Library|4|S|slow|comp4
Echo Library|5|S|slow|comp4
Needs Garden|K|T|topic|nas inq
Needs Garden|5|T|small|food
Habitat Hills|K|T|topic|nas inq
Habitat Hills|2|M|age|pbl
Habitat Hills|3|M|ok|pbl adapt
Family Nest|1|T|topic|nas inq
Family Nest|3|M|ok|pbl adapt
Family Nest|4|T|topic|nas inq
Seed Trail|2|M|noage|cvs
Push Park|K|T|age|pbl
Push Park|3|M|ok|pbl
Warm Ledge|K|T|topic|nas inq
Glow Cave|1|T|small|lightc
Glow Cave|4|M|ok|light4
Drum Hollow|1|T|topic|nas inq
Drum Hollow|4|M|ok|light4 cvs
Materials Market|2|M|ok|cubes cvs
Materials Market|5|T|small|part5 partk
Weather Tower|K|T|age|pbl
Weather Tower|3|M|ok|pbl
Clean-Up Creek|K|T|topic|nas inq
Clean-Up Creek|5|T|age|env
Sun & Moon Hill|1|T|age|day moon
Water Map Bay|2|M|age|map
Water Map Bay|5|T|topic|nas inq
Washaway Banks|2|T|topic|cvs nas
Washaway Banks|4|T|topic|nas inq
Jaguar Rocks|4|S|ok|m_story m_rep
Jaguar Rocks|5|M|ok|wrong
Hammock Hollow|1|S|ok|m_rep
Hammock Hollow|4|M|ok|frwhy m_rep
Butterfly Meadow|3|T|topic|unit
Butterfly Meadow|5|T|small|mobile icue
Parrot Perch|3|M|ok|rot8 spat
Parrot Perch|5|M|ok|spat36
Shell Beach|2|M|mix|pose m_story
Shell Beach|4|S|ok|check m_story
Octopus Cave|2|S|ok|line2 m_line
Octopus Cave|5|S|ok|frgame m_line
Balloon Port|3|S|ok|m_line m_flu
Balloon Port|5|M|ok|frwhy m_line
Waterhole|2|S|ok|m_rep
Waterhole|5|T|weak|share frwhy
Sound Pools|2|S|ok|dec spell
Sound Pools|3|S|ok|dec spell
Box Bridge|2|S|ok|dec
Box Bridge|4|M|ok|sent sent2
Letter Garden|1|M|ok|sent hand
Letter Garden|4|M|parts|write
Vowel Switch|2|S|ok|dec
Vowel Switch|3|M|age|flex dec
Digraph Docks|2|S|ok|dec
Digraph Docks|3|S|ok|dec morph
Sight Word Stones|2|S|ok|odd
Sight Word Stones|5|S|slow|flu4
Act-It-Out Stage|1|S|ok|comp
Act-It-Out Stage|2|S|ok|act comp
Picture Match Market|3|M|ok|ambig
Picture Match Market|5|M|noage|ctx comp4
Syllable Mill|4|S|slow|comp4
Syllable Mill|5|S|slow|comp4
Moon Garden|3|M|ok|day
Moon Garden|4|T|small|moon4 moon
Planet Parade|1|M|ok|earth6
Planet Parade|3|M|ok|drop
Star Bridge|K|T|small|shadow
Star Bridge|4|M|ok|circ
Seed Trail|K|M|ok|alive
Seed Trail|5|T|topic|nas plant5
Warm Ledge|2|T|age|melt
Warm Ledge|4|T|small|heat4
Sun & Moon Hill|2|T|small|path
Sun & Moon Hill|5|T|age|day path
'''
LV={'S':'Strong','M':'Moderate','T':'Thin'}
TIE={}
for l in RAW.strip().split('\n'):
    p,g,s,gap,f=l.split('|'); f=f.split(); assert (p,g) not in TIE and all(k in F for k in f) and gap in GAP,l; TIE[(p,g)]=dict(sure=LV[s],gap=GAP[gap],f=f)
