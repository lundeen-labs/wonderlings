# evidence codes: (strength, short name). Strength is the rating of the source for THIS practice, not of the whole activity.
S,M,T='Strong','Moderate','Thin'
EV={
'rep':(S,'objects, then pictures, then numbers'),'line':(S,'number lines'),'story':(S,'story problems taught by type'),'fluent':(S,'short fluency practice'),
'lang':(S,'math words and explaining'),'steps':(S,'small steps with review'),'check':(S,'checking your own work'),'vis':(S,'drawing the problem'),
'multi':(M,'more than one way to solve'),'frnum':(M,'fractions as numbers'),'frwhy':(M,'why fraction steps work'),'share':(T,'fair sharing'),
'early':(M,'early number steps'),'early2':(T,'early shapes, measuring and data'),'spat':(M,'moving and fitting shapes'),
'snd':(S,'word sounds linked to letters'),'dec':(S,'sounding out and word parts'),'text':(M,'reading real sentences with support'),
'comp':(S,'reading strategies, K to 3rd'),'struct':(M,'how a text is built'),'big':(S,'reading long words, 4th up'),'comp4':(S,'making sense of text, 4th up'),
'inq':(M,'guided investigating'),'cvs':(M,'fair tests, one change at a time'),'wrong':(M,'comparing right and wrong examples'),
'std':(T,'in the standards, little research found')}
# place|grade|verdict K keep, C change, R redo|codes|what the child has to think about|what changed
R='''
Banana Grove|K|C|early line rep|Which basket will have more when we finish? Then count to check.|Adds a walk-along number path to 100 beside the baskets.
Banana Grove|4|K|rep multi|Can this number be made another way? Is every way found?|
Jaguar Rocks|K|K|early rep|How did you see it: 3 and 2, or 4 and 1?|
Toucan Treetops|K|C|early2|What rule did you sort by? Can you sort them a new way?|The child picks the rule, instead of filling baskets with set labels.
Toucan Treetops|3|C|multi lang|Will the next one be even or odd? What makes it always work?|Asks for a guess first, then the reason.
Toucan Treetops|4|C|std lang|What will the 10th one be, without drawing them all?|Jumps ahead to a far step, so copying isn't enough.
Toucan Treetops|5|C|std vis|How do the two patterns compare at every step?|The child says the link between the two rules in a picked sentence.
Hammock Hollow|K|C|rep early fluent|How many are hiding under the leaf?|Adds the hidden-part version, and the written numbers appear beside the coconuts.
Lily Pond|K|K|rep early|What goes with 7 to make ten? How do you know?|
Lily Pond|1|K|rep line multi|Which way was quicker: counting on or making ten?|
Lily Pond|2|C|fluent steps|Which fact that you know helps with this one?|A strategy comes first, then short fluency rounds.
Tower Cliffs|K|K|rep early|How is 14 the same as 10 and 4?|
Tower Cliffs|1|C|rep line|Which is further along, 47 or 74? Why?|Both numbers also go on a number line.
Butterfly Meadow|K|C|early2|Which side will go down?|Guess first, then the scale shows it. Adds a try-it-at-home card.
Parrot Perch|K|C|early2 spat|Where will Echo be after flying behind the log?|The child pictures the move before it happens. Adds a try-it-at-home card.
Seesaw River|1|K|rep lang|Is 5 = 2 + 3 true? Fix the ones that aren't.|
Seesaw River|3|K|rep steps|What must the hidden stone be, and how can you check?|
Seesaw River|5|C|steps check|What changes if the parentheses move?|Opens with one worked by the animal, then compares two versions of the same numbers.
Shell Beach|K|C|story rep|Is this a story about getting more, or having some leave?|The story is acted out whole first, then again with a number missing.
Coral Garden|1|C|story vis|What kind of story is this one?|One kind of story at a time, then mixed. The child names the kind before solving.
Coral Garden|2|C|story vis|What do we need to find out first?|Same, plus a plan step for two-step stories.
Coral Garden|3|C|story vis|What's happening: equal groups, or comparing?|Same, with extra facts the child has to leave out.
Coral Garden|4|C|story vis check|Does this answer make sense for boats, or people?|Same, plus an estimate first and a check after.
Coral Garden|5|C|story vis frwhy|Should the answer be more or less than 1?|Same, plus an estimate first and a check after.
Kelp Forest|1|K|rep line|How could adding help you take away?|
Kelp Forest|2|C|fluent steps|Which adding fact is hiding in this one?|A strategy comes first, then short fluency rounds.
Octopus Cave|1|K|line rep|What changes when you go ten more? What stays the same?|
Kite Ridge|K|C|early2|Which kite is longer if one starts further along?|Guess first, then line the ends up. Adds a try-it-at-home card.
Kite Ridge|1|C|early2 line|Why did your count come out different from mine?|The child fixes a row with gaps in it. Adds a try-it-at-home card.
Kite Ridge|2|C|line std|About how long is it? How close were you?|Guess, then measure. Includes objects that don't start at zero.
Kite Ridge|3|C|std vis|Which holds more: tall and thin, or short and wide?|Guess first. Adds a try-it-at-home card.
Kite Ridge|4|C|line steps|Will there be more centimeters or more meters? Why?|Opens with a worked one, on a two-sided number line.
Kite Ridge|5|C|steps check|Which step should come first?|Opens with a worked one, then the child plans the steps.
Cloud Meadow|K|C|early2|What do you think most birds will say?|The child picks the question and guesses before sorting.
Cloud Meadow|1|C|std lang|How many more? What can't this graph tell us?|Adds a question the graph can't answer.
Cloud Meadow|2|C|std lang|Which graph shows it better?|Same facts in two graphs, and the child picks one and says why.
Cloud Meadow|3|C|std vis|What does one cloud stand for here?|Finds the mistake in a graph with the wrong key.
Cloud Meadow|4|C|std lang|Does the graph back that up, or not?|Judges three claims against one graph.
Cloud Meadow|5|C|std lang|What makes this graph misleading?|Compares an honest graph with a tricky one.
Sundial Peak|1|K|std rep|What will the clock look like in one hour?|
Sundial Peak|2|C|line std|Is it closer to 3 or 4 o'clock?|The clock unrolls into a number line of fives.
Sundial Peak|3|K|line std|Can you get there in fewer jumps?|
Balloon Port|2|K|line rep|Which jump gets you there fastest?|
Oasis|K|C|early2 spat|Will it roll, slide or both?|Guess first, then test. Adds a real-objects hunt at home.
Oasis|5|K|std vis|Which move swaps the two numbers by mistake?|
Dune Ridge|K|C|early2 spat|Will this piece fit if you turn it?|The child pictures the turn before moving. Adds a real-blocks card.
Dune Ridge|1|C|early2 spat|What will these two make together?|Same: guess, then move. Adds a real-blocks card.
Dune Ridge|2|K|std spat|How many squares fit, before we draw them all?|
Cactus Garden|1|C|early2 lang|This one is long and tilted. Is it still a triangle?|Shows odd-looking shapes and near misses, not only perfect ones.
Cactus Garden|2|C|std spat|What shape is it if it has 4 corners?|Shapes are turned and stretched, and the child builds one from clues.
Cactus Garden|3|C|std lang|Is a square also a rectangle?|Always, sometimes or never, with a shape to prove it.
Cactus Garden|4|C|std spat|Where would it fold in half?|Guess the fold, then fold it. Adds a paper-folding card.
Cactus Garden|5|C|std lang|Which family fits both of these?|Always, sometimes or never, with a shape to prove it.
Sunset Tent|1|C|share rep|Is that cut fair? How do you know?|Includes unfair cuts, and fair ones that look different.
Sunset Tent|2|C|share rep|Which is bigger: a half or a third?|Includes unfair cuts, and compares sizes.
Sunset Tent|3|K|frnum rep|Can parts be equal if they aren't the same shape?|
Sunset Tent|4|C|std vis|Is it more or less than a square corner?|Guess first, then measure.
Switchback Trail|K|K|line early|Where will 40 be on the trail?|
Switchback Trail|2|C|rep line|Which digit matters most here?|Numbers also go on a line from 0 to 1,000.
Switchback Trail|3|K|line|Which marker is closer, and what is halfway?|
Switchback Trail|4|C|line rep|About where does it go between 0 and a million?|Numbers also go on a line. Finds the mistake in a comparison.
Switchback Trail|5|C|line rep wrong|Is 0.35 bigger than 0.4?|Decimals go on a line, with a right and a wrong answer side by side.
Pine Hollow|1|K|rep steps|Do we have enough for another bundle?|
Pine Hollow|2|K|rep multi|Which two piles would you add first?|
Snow Lodge|2|C|rep multi steps|Do you need to break a ten this time?|Asks that before solving, and opens with a worked one.
Snow Lodge|3|C|rep steps line|About how much will be left?|Estimate first. Opens with a worked one.
Snow Lodge|4|C|steps check|Does the answer fit your estimate?|Estimate first, then check. The columns of blocks stay on a tap.
Summit Market|2|C|std rep|Can you pay it with fewer coins?|Any right mix of coins counts, then a second way.
Summit Market|5|C|rep wrong check|Where did the dot go wrong?|A right and a wrong price side by side, after an estimate.
Acacia Shade|K|K|early share|Did everyone get the same?|
Acacia Shade|1|K|rep early|Will anyone be left without a partner?|
Acacia Shade|2|K|rep|What changes if you turn the rows into columns?|
Waterhole|3|K|rep line|Are these groups equal?|
Termite Towers|3|K|rep story|Are we finding how many each, or how many groups?|
Termite Towers|4|C|rep steps|What does the leftover mean here?|Opens with a worked one, beside its picture.
Termite Towers|5|C|steps check multi|Is your first guess too big or too small?|Opens with a worked one, then the steps fade out.
Baobab Bridge|3|C|rep fluent multi|Which easy facts make this hard one?|Splitting comes first, then short fluency rounds.
Baobab Bridge|4|C|rep steps|Which part of the picture is missing?|Opens with a worked one, and finds a missing part.
Baobab Bridge|5|C|steps check|Is that answer about the right size?|Opens with a worked one, after an estimate.
Igloo Village|K|C|early2 spat|Which tile fits this gap?|The child pictures the turn before moving. Adds a real-blocks card.
Igloo Village|2|K|std rep|Can you count them without counting every one?|
Igloo Village|3|K|rep std|Can two floors have the same area but different fences?|
Igloo Village|4|C|std steps|What do we know, and what is missing?|Opens with a worked one.
Igloo Village|5|C|rep spat|How many cubes are hidden behind?|Guess first. Adds a real-boxes card.
Puffin Cliffs|1|K|share rep|Is that fair?|
Puffin Cliffs|3|C|frnum rep line|Is one third bigger than one fourth?|Every bar gets a matching spot on the number line.
Puffin Cliffs|4|C|frnum frwhy line|Why doesn't the bottom number change?|Adding is shown as jumps on one number line.
Puffin Cliffs|5|C|frwhy rep|Will half of a third be bigger or smaller?|Guess the size first. The picture explains the rule before the rule is used.
Aurora Pond|3|K|frnum line|Where is three halves?|
Aurora Pond|4|C|frnum line wrong|Is 0.3 or 0.25 bigger?|A right and a wrong answer side by side.
Whale Bay|3|K|frnum rep|How can two fractions be the same amount?|
Whale Bay|4|C|frnum line|Are they more or less than one half?|Uses one half and 1 as landmarks on a number line.
Whale Bay|5|C|frwhy line steps|Why can't we add them yet?|Opens with a worked one, on two matching number lines.
Comet Slide|K|C|inq|What is the problem? What might fix it?|The child picks what "fixed" means, then tries the sketch.
Comet Slide|2|C|inq|Which will go further? What makes you think so?|Guess, test both, then say why one won.
Comet Slide|3|C|inq|What must it do, and what can't we use?|The child sets the goal, then finds which design breaks a limit.
Comet Slide|4|C|inq lang|Which design would you choose, and why?|No single best answer. The child backs a choice with the test results.
Comet Slide|5|K|cvs inq|What is the one thing to change?|
Moon Garden|1|R|inq|What will the moon look like next?|Was sorting cards. Now the child keeps a sky record, spots the pattern and predicts the next night.
Planet Parade|5|C|inq|Which way will it fall on the other side?|Guess first, then test on every side of the planet.
Star Bridge|5|C|inq std|How long will the shadow be at noon?|Guess from the pattern before the graph fills in.
Rhyme Rocks|K|C|std|Which one doesn't rhyme?|Kept short, then moves on to sounds with letters, which has far better evidence.
Rhyme Rocks|3|K|std text|Which one fits this sentence?|
Drum Ledge|K|K|snd|Which word has more beats?|
Drum Ledge|4|C|comp4|What does the writer really mean?|The saying sits in a short story, so the clues are in the text.
Drum Ledge|5|C|comp4|Which words made you feel that?|The child taps the lines that prove it.
Sound Pools|K|C|snd|Where do you hear the /m/?|Letters show on the pools as soon as the child knows them.
Slide Rapids|K|C|snd|What word do these make?|Letters show on the rafts as soon as the child knows them.
Slide Rapids|1|C|snd dec|What word do these sounds make?|Same, with letters from the start.
Swap Spring|K|C|snd|What if /k/ becomes /h/?|One kind of swap at a time, with letters.
Swap Spring|1|C|snd dec|Which sound changed?|One kind of change at a time, with letters.
Swap Spring|2|K|dec|What does the word become without that part?|
Box Bridge|1|C|snd dec|How many sounds, not letters?|Each plank gets its letters after the sound is found.
Letter Garden|K|C|snd dec|Which letter makes that sound?|Blending starts after a few letters, not after all 26.
Tile Workshop|K|K|dec snd|Read it back. Is it a real word?|
Tile Workshop|4|K|big dec|What could "telescope" mean from its parts?|
Tile Workshop|5|K|big dec|Does that meaning fit the sentence?|
Vowel Switch|1|K|dec|What happens to cap with an e?|
Digraph Docks|1|K|dec|Which two letters stick together here?|
Word Ladder|1|K|dec snd|Which one letter has to change?|
Word Ladder|2|K|dec|What does un- do to the word?|
Word Ladder|3|K|dec|Which part tells you the meaning?|
Sight Word Stones|K|R|dec|Which part plays fair, and which part breaks the rule?|Was memorizing whole words. Now the child sounds out the regular part and marks the odd one.
Act-It-Out Stage|K|K|text comp|What happened first?|
Picture Match Market|1|R|dec|Which picture matches the word you read?|Showed the picture first, which invites guessing. Now the word is read first and the pictures come after.
Syllable Mill|1|K|dec|Where would you split it?|
Echo Library|1|C|text comp|Does that make sense? Read it again.|The page is read three times, with a grown-up listening when there is one.
Echo Library|2|C|text comp|What did the character learn?|Same, and the child guesses what comes next before turning the page.
Echo Library|3|K|comp struct|Which words prove it?|
Echo Library|4|C|comp4 struct|What did both writers agree on?|The child builds a one-sentence summary for each part.
Echo Library|5|C|comp4 struct|Which quote proves it best?|Compares a strong quote with a weak one.
Needs Garden|K|R|inq|What will happen if it gets no water?|Was matching cards. Now the child takes one thing away, guesses and watches.
Needs Garden|5|C|inq|What happens if the plants are gone?|Builds the food web, removes one part, then predicts.
Habitat Hills|K|C|inq|Could it live over here? What would it be missing?|Tries an animal in the wrong home and says what's missing.
Habitat Hills|2|C|inq|Which place has more kinds? How sure are you?|Guess, count two places, then compare.
Habitat Hills|3|C|inq|What does this clue tell us about long ago?|Picks the claim that the fossil clues support.
Family Nest|1|R|inq|How are they alike, and how are they different?|Was matching babies to parents. Now the child finds what stays the same and what changes.
Family Nest|3|C|inq|What do all of these life cycles share?|Compares four life cycles instead of ordering one.
Family Nest|4|R|inq|What couldn't it do without that part?|Was naming body parts. Now the child covers one part, guesses and tests.
Seed Trail|2|K|cvs inq|What is the only thing we changed?|
Push Park|K|C|inq|Will a harder push go further?|Guess first, then test.
Push Park|3|C|cvs inq|What will happen if both push the same?|Guess first, and change one thing at a time.
Warm Ledge|K|C|inq|Which rock will be warmer?|Guess first. Adds a try-it-at-home card.
Glow Cave|1|C|inq|Which one will let the light through?|Guess first, then test each.
Glow Cave|4|C|inq|Which code would be easier to read?|The child designs a code, tests it and fixes it.
Drum Hollow|1|C|inq|What do you feel when it's loud?|Guess first. Adds a try-it-at-home card.
Drum Hollow|4|C|cvs inq|Where did the ball's energy go?|Guess first, and change one thing at a time.
Materials Market|2|K|cvs inq|Which is best for a raincoat? What was your test?|
Materials Market|5|C|inq|Will it weigh more, less or the same?|Guess first, then explain with the tiny-particle picture.
Weather Tower|K|C|inq early2|What do you think tomorrow will be like?|Records real weather outside, then predicts.
Weather Tower|3|C|inq|Which place is this, going by its weather?|Uses a year of weather as clues.
Clean-Up Creek|K|C|inq|What would happen if nobody did this?|Adds a cause and effect step after sorting.
Clean-Up Creek|5|C|inq lang|Which plan helps most? What's your proof?|Compares two plans with creek results, then backs one.
Sun & Moon Hill|1|C|inq|Will it be dark at dinner in winter?|Guess first, then check the record.
Water Map Bay|2|C|std spat|Which way would the river flow?|Guess the flow from the map before the water runs.
Water Map Bay|5|C|inq|How much of it could we drink?|Guess first. Usually a surprise.
Washaway Banks|2|C|cvs inq|Which wall will hold? What did you change?|Guess, test two, and change one thing at a time.
Washaway Banks|4|C|inq|Which layer is oldest? How do you know?|Picks the story that fits the clues.
Jaguar Rocks|4|N|std|Is it more by adding, or by times? How can you tell?|New on December 26.
Jaguar Rocks|5|N|std|Does a longer decimal always mean a bigger number?|New on December 26.
Hammock Hollow|1|N|std|Which two would you add first, and why?|New on December 26.
Hammock Hollow|4|N|std|Can you split it another way and still have the same amount?|New on December 26.
Butterfly Meadow|3|N|std|Is it closer to a paper clip or to a big book?|New on December 26.
Butterfly Meadow|5|N|std|What could you take off both sides and keep it level?|New on December 26.
Parrot Perch|3|N|std|What will it look like after a half turn?|New on December 26.
Parrot Perch|5|N|std|How many cubes can't you see?|New on December 26.
Shell Beach|2|N|std|What question could this number sentence answer?|New on December 26.
Shell Beach|4|N|std|Is that answer about right, or way off?|New on December 26.
Octopus Cave|2|N|std|What number is in the middle? Is yours before it or after it?|New on December 26.
Octopus Cave|5|N|std|Is it more or less than one half? How do you know?|New on December 26.
Balloon Port|3|N|std|Which fact you know gets you close?|New on December 26.
Balloon Port|5|N|std|Why is the answer bigger than 3?|New on December 26.
Waterhole|2|N|std|What happens to the total if one more group comes?|New on December 26.
Waterhole|5|N|std|Does each friend get more or less than one melon?|New on December 26.
Sound Pools|2|N|std|What in the spelling tells you the vowel is long?|New on December 26.
Sound Pools|3|N|std|What has to change before "-ing" goes on? Why?|New on December 26.
Box Bridge|2|N|std|Which letters did the little mark take away?|New on December 26.
Box Bridge|4|N|std|Which joining word fits the meaning: because, but or so?|New on December 26.
Letter Garden|1|N|std|Which letters start the same way?|New on December 26.
Letter Garden|4|N|std|Which sentence doesn't belong here?|New on December 26.
Vowel Switch|2|N|std|Does "ow" say what it says in "cow" or in "snow"?|New on December 26.
Vowel Switch|3|N|std|That isn't a word I know. What else could this letter say?|New on December 26.
Digraph Docks|2|N|std|Which letter is keeping quiet?|New on December 26.
Digraph Docks|3|N|std|What does the ending do to the word?|New on December 26.
Sight Word Stones|2|N|std|Which part plays fair, and which part breaks the rule?|New on December 26.
Sight Word Stones|5|N|std|Where would you pause, and why there?|New on December 26.
Act-It-Out Stage|1|N|std|What in the story made you think so?|New on December 26.
Act-It-Out Stage|2|N|std|Who is where now? Did anything change?|New on December 26.
Picture Match Market|3|N|std|Which meaning fits this sentence? What told you?|New on December 26.
Picture Match Market|5|N|std|Which words in the sentence gave it away?|New on December 26.
Syllable Mill|4|N|std|Who or what is it about, and what matters most?|New on December 26.
Syllable Mill|5|N|std|What do you still wonder? Is the answer here?|New on December 26.
Moon Garden|3|N|std|Is the sun moving, or are we?|New on December 26.
Moon Garden|4|N|std|Which side is lit? Where must the sun be?|New on December 26.
Planet Parade|1|N|std|Which way is down for a friend on the other side?|New on December 26.
Planet Parade|3|N|std|Will the heavy one win? What does the slow replay show?|New on December 26.
Star Bridge|K|N|std|Where will the shadow go if the light moves?|New on December 26.
Star Bridge|4|N|std|Where is the gap that stops the light?|New on December 26.
Seed Trail|K|N|std|A plant can't walk. How do you know it's alive?|New on December 26.
Seed Trail|5|N|std|If it isn't the soil, where did all that plant come from?|New on December 26.
Warm Ledge|2|N|std|Can we get it back the way it was?|New on December 26.
Warm Ledge|4|N|std|Does the blanket make heat, or keep it in?|New on December 26.
Sun & Moon Hill|2|N|std|Where will the sun be at lunch?|New on December 26.
Sun & Moon Hill|5|N|std|When is the shadow shortest, and why then?|New on December 26.
'''
X={}
for l in R.strip().split('\n'):
    p,g,v,c,t,ch=l.split('|'); assert (p,g) not in X,(p,g); c=c.split(); assert all(k in EV for k in c),(p,c); assert (v=='K')==(ch==''),(p,g); X[(p,g)]=dict(v=v,codes=c,think=t,change=ch)
# a rating counts only for the grades its source covers
from map import L as _L
_land={(r['place'],r['grade']):r['land'] for r in _L}
RANGE={'check':'45','vis':'45','multi':'45','comp':'K123','snd':'K123','text':'K123','dec':'K123','big':'45','comp4':'45','early':'K','early2':'K'}
for (p,g),x in X.items():
    x['codes']=[c for c in x['codes'] if g in RANGE.get(c,'K12345')] or ['std']
def strength(p,g):
    o=[S,M,T]; 
    ks=[EV[k][0] for k in X[(p,g)]['codes']]; return min(ks,key=o.index)
