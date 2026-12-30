"""The jungle cast and every sprite sequence, written the way Tyler's BrainBuddies spec writes them.

The spec's method (BrainBuddies-spec.txt, "Animal Avatar Animation States" and "Key Prompting
Strategy"): each animal is drawn once in a "clean detailed illustration style", then every frame of a
sequence is a prompt that starts "Same <animal>" and changes only the action, on a transparent
background, saved as <animal>_<sequence>_NN and cycled in order. Frame counts follow the spec where it
states them (idle breathing 4, welcome 6, leaves 6, butterfly 8, sunbeams 4) and scale with the spec's
durations elsewhere (1.5-2 s -> 4 frames, 2.5-3 s -> 6, 3.5-4 s -> 8). The monkey's breathing and
welcome frames are the spec's own prompts; the other animals and sequences follow the same pattern with
each animal's "Core Animation Theme" and trigger gestures from the spec.
"""

# Look: Lucas & Friends (RV AppStudios). Glossy airbrushed 2.5D cartoon, chibi proportions (head about as
# big as the body), huge shiny eyes with large white catchlights, clean soft dark-brown outline, smooth
# gradient shading with a soft rim light, saturated candy colours, soft plush-toy surfaces.
import re

STYLE = (
    "cute chibi cartoon character in the style of a modern preschool kids YouTube cartoon, glossy airbrushed 2.5D look, "
    "smooth soft gradient shading with gentle highlights and a soft rim light, clean soft dark brown outline, "
    "oversized round head about as big as the body, small rounded body, huge shiny eyes with big white sparkle highlights, "
    "rosy cheeks, wide happy open smile, bright saturated candy colors, smooth simplified clean surfaces with no fur strands or hair texture, vector-clean shapes, "
    "full body visible, centered, facing the viewer, plain pure white background, no text, no frame"
)

# id -> (spec name, the description every frame repeats)
CAST = {
    "beaker": ("Curious Monkey", "curious orange monkey with round scientist goggles on his forehead and a small white lab coat, "
               "peach face, long curly tail"),
    "newton": ("Wise Elephant", "wise light blue baby elephant wearing a dark purple graduation cap with a golden tassel, "
               "lavender inner ears, kind patient eyes"),
    "palette": ("Creative Toucan", "creative teal toucan with a big orange beak splattered with colorful paint dots, "
                "lemon yellow chest, standing upright on its two little orange feet"),
    "sage": ("Story Jaguar", "friendly golden jaguar cub with dark spots wearing round reading glasses, peach muzzle, "
             "holding a small storybook"),
    "rhythm": ("Musical Frog", "cheerful mint green frog with big round eyes and a pale yellow belly, sitting on a lily pad"),
    "zen": ("Gentle Sloth", "gentle peach-brown sloth with a calm sleepy smile lying back cozily on its back in a gentle U-shaped reclining pose, head raised slightly on the left facing the viewer, arms relaxed gently on its round belly, and little legs tucked up on the right, floating alone against plain empty white space"),
    "echo": ("Bright Parrot", "bright coral pink parrot with yellow and sky blue wings and a small crest, standing on its two yellow feet"),
    "atlas": ("Strong Gorilla", "gentle big soft purple gorilla with a peach face and chest, kind friendly eyes, flat-footed sturdy standing stance firmly planted on both feet on the ground, relaxed arms"),
    "pixel": ("Clever Chameleon", "clever aqua turquoise chameleon with one single curled tail behind it and big matching symmetrical shiny eyes looking gently forward, standing low on all four turquoise feet"),
    "journey": ("Happy Butterfly", "happy butterfly with a small smiling lavender body, big wings in coral pink, lemon yellow "
                "and soft purple with round spots"),
}

# Per-animal gestures taken from the spec's trigger lines (success, struggle, hint, signature habit).
GESTURE = {
    "beaker": dict(cheer="jumping up with arms raised and a bright joyful smile", big="cheering proudly with both arms open and a joyful smile", nod="clapping his hands warmly",
                   point="pointing forward cleanly with an empty hand and gentle smile", think="tilting his head softly with relaxed curved eyebrows and a gentle smile",
                   wave="waving one arm cleanly with relaxed curved eyebrows and a joyful smile", habit="tilting his head with a friendly warm smile and relaxed hands at his side", demo="pointing happily forward with one empty open hand and a friendly smile"),
    "newton": dict(cheer="raising his trunk high in approval", big="adjusting his graduation cap proudly and trumpeting",
                   nod="giving an approving nod", point="gently tapping forward with his trunk tip",
                   think="touching his trunk to his chin, thinking", wave="waving his trunk hello",
                   habit="slowly swaying his trunk", demo="counting on the tip of his trunk"),
    "palette": dict(cheer="spreading both wings in a graceful flourish", big="splashing colorful paint dots into the air",
                    nod="bowing like an artist", point="tilting its beak forward to point", think="tilting its head curiously with a gentle smile",
                    wave="fluttering one feathered wing hello", habit="fluffing its feathers", demo="nodding its big beak happily toward the viewer"),
    "sage": dict(cheer="pouncing playfully with paws up", big="striking a proud victory pose with the book held high",
                 nod="doing a storyteller bow", point="pointing with one paw", think="peering over its glasses curiously",
                 wave="waving one paw", habit="turning a page of the storybook", demo="opening the storybook toward the viewer"),
    "rhythm": dict(cheer="hopping up happily", big="dancing with both arms up and musical notes around", nod="tapping a foot to a beat",
                   point="pointing forward with one hand", think="tilting its head cheerfully on its lily pad",
                   wave="waving one hand gently on its lily pad", habit="puffing its smooth light-yellow chin in a cheerful smile while sitting calmly on its lily pad", demo="tapping its green lily pad gently"),
    "zen": dict(cheer="smiling slowly with closed eyes while lying back in a gentle curved reclining pose", big="stretching both cozy paws gently open with a big peaceful smile while lying back in a gentle curved reclining pose",
                nod="slowly nodding its raised head while lying back in a gentle curved reclining pose", point="slowly reaching one relaxed paw upward while lying back in a gentle curved reclining pose", think="breathing in slowly with eyes closed while lying back in a gentle curved reclining pose",
                wave="slowly waving one relaxed paw hello while lying back in a gentle curved reclining pose", habit="resting peacefully with a tiny cozy stretch while lying back in a gentle curved reclining pose", demo="slowly taking a calm deep breath while lying back in a gentle curved reclining pose"),
    "echo": dict(cheer="flapping both wings happily", big="spinning with wings wide and feathers fluffed",
                 nod="bobbing its head", point="tilting its beak forward to point", think="tilting its head and listening",
                 wave="fluttering one feathered wing hello", habit="bobbing its head", demo="opening its beak to speak clearly"),
    "atlas": dict(cheer="raising both arms gently in joy while standing planted on both feet", big="flexing both friendly arms proudly while standing planted on both feet",
                  nod="giving a gentle thumbs up while standing firmly on both feet", point="pointing forward carefully with relaxed smile while standing on both feet", think="touching his chin gently with kind relaxed eyes while standing on both feet",
                  wave="waving one big hand warmly while standing firmly on both feet", habit="patting his peach chest softly with both kind hands while standing firmly on both feet", demo="counting calmly on his open fingers while standing firmly on both feet"),
    "pixel": dict(cheer="turning warm sunny yellow with delight, big symmetrical gentle eyes, staying low on all four turquoise feet with one single curled tail", big="showing cheerful rainbow stripes with one single curled tail raised while staying low on all four turquoise feet",
                  nod="giving a gentle happy nod on all four turquoise feet with big symmetrical shiny eyes", point="curling its one single turquoise tail slightly while standing solidly on all four feet", think="tilting its head slightly with matching symmetrical friendly eyes, standing low on all four feet",
                  wave="lifting one small front turquoise foot in a gentle low wave while standing grounded on the other three feet with matching friendly eyes", habit="curling its one single striped tail happily on all four turquoise feet", demo="glowing bright lemon yellow while keeping all four feet planted on the ground with matching gentle eyes"),
    "journey": dict(cheer="fluttering up with wings wide", big="flying in a loop with sparkles trailing", nod="dipping gracefully",
                    point="pointing with one antenna", think="hovering softly with wings half closed",
                    wave="waving one wing tip", habit="opening and closing its wings slowly", demo="floating upward gently"),
}


# ---- Every land's own animals (Tyler, 2026-11-02: "Each environment should have its own animals") -----------------
# Drawn exactly like the jungle cast: same STYLE, same sequences, same frame method. Each row: id -> (spec name,
# the look every frame repeats, body plan, signature habit, demonstration, big celebration, cheer). The body plan
# picks how the animal waves, points and thinks (wings, fins, paws or arms), so no fish is asked to wave a hand.
NATIVES = {
    # Coral Reef
    "shelly": ("Busy Hermit Crab", "busy little coral orange hermit crab living in a swirly peach and lavender seashell, big eyes on short stalks, one bigger claw", "claw", "peeking out of her shell", "tapping a shell with her claw", "doing a happy sideways scuttle dance", "clicking both claws up"),
    "otto": ("Easygoing Sea Otter", "easygoing chocolate brown sea otter with a cream face and whiskers, floating on his back", "paw", "rubbing his paws together", "holding a round pebble on his tummy", "rolling over happily on his back", "clapping his paws"),
    "clementine": ("Bubbly Clownfish", "bubbly bright orange clownfish with three white stripes edged in black, round orange pectoral fins and tail fin, swimming smoothly as a real fish", "fin", "wiggling its orange tail fin happily", "swimming gently forward while fluttering one orange side fin", "doing a joyful tilted swimming loop with fins fluttering", "flicking both orange side fins and tail fin happily"),
    "inky": ("Clever Octopus", "clever soft purple octopus with eight curly tentacles dotted with pink suckers", "tentacle", "waving his tentacles one after another", "pointing with two tentacles at once", "spinning with all eight tentacles out", "raising four tentacles up"),
    # Sky Isles
    "bluebell": ("Sweet Bluebird", "sweet sky blue bluebird with a warm orange chest, standing on its two little brown feet", "wing", "fluffing her feathers", "fluttering one feathered wing", "singing happily with her beak wide open", "flapping both wings"),
    "albert": ("Grand Albatross", "grand white albatross with exactly two long grey feathered wings (one on each side, full wingspan cleanly inside the frame) and a soft pink hooked beak", "wing", "stretching his long wings", "gliding with wings spread", "soaring in a circle", "spreading his huge wings"),
    "hummy": ("Tiny Hummingbird", "tiny emerald green hummingbird with a ruby pink throat, one single long thin beak centered on its face below both eyes, and two symmetrical feathered wings, hovering", "wing", "hovering in place with blurred wings", "pointing with her long beak", "hovering happily with wings wide", "buzzing her wings fast"),
    "gus": ("Friendly Goose", "friendly grey goose with a black neck, a white chin strap and an orange beak", "wing", "waddling in place", "honking with wings half open", "flapping his big wings and honking", "flapping both wings"),
    # Sunny Desert
    "cammie": ("Calm Camel", "calm sandy tan baby camel with one round hump, long eyelashes and a striped saddle blanket", "hoof", "chewing slowly with a long blink", "nodding toward something with her nose", "swaying happily side to side", "lifting one front hoof"),
    "rosie": ("Speedy Roadrunner", "speedy brown and cream speckled roadrunner with a blue crest and a long tail", "wing", "dashing in place", "pointing with her beak", "running fast in a little circle", "jumping up with her crest raised"),
    "finn": ("Gentle Fennec Fox", "gentle cream fennec fox with very big pointy ears and a fluffy tail", "paw", "swivelling his big ears to listen", "tilting his big ears toward something", "pouncing playfully on the spot", "wagging his fluffy tail"),
    "tilly": ("Wise Tortoise", "wise olive green tortoise with a domed honey brown shell patterned in hexagons", "foot", "stretching her neck slowly out of her shell", "drawing in the sand with one foot", "doing a slow happy spin", "lifting her head with a big smile"),
    # Snowy Mountains
    "gracie": ("Brave Mountain Goat", "brave fluffy white mountain goat with small black horns and a little beard", "hoof", "stamping one hoof", "pointing with one front hoof", "leaping high in the air", "hopping on all four hooves"),
    "marty": ("Chatty Marmot", "chatty chubby golden brown marmot with a cream belly and round ears", "paw", "standing up tall on his back legs", "holding up a pine cone", "whistling with paws in the air", "jumping up and down"),
    "luna": ("Quiet Snow Leopard", "quiet pale grey snow leopard cub with soft dark rosettes and a very long fluffy tail", "paw", "curling her long fluffy tail", "patting the snow with one paw", "pouncing playfully forward", "swishing her tail high"),
    "yuki": ("Warm Yak", "warm shaggy dark brown baby yak with curved cream horns and a woven red scarf", "hoof", "shaking snow off her shaggy coat", "nudging something with her nose", "tossing her head happily", "stamping her hooves"),
    # Sunny Savanna
    "mo": ("Alert Meerkat", "alert tan meerkat with dark eye patches standing up tall on its back legs", "paw", "standing up tall and looking around", "pointing with one paw", "doing a happy hop", "raising both paws"),
    "gigi": ("Dreamy Giraffe", "dreamy baby giraffe with golden patches, long neck and small ossicone horns", "hoof", "stretching her long neck up", "nudging with her long neck", "bouncing happily with a big smile", "kicking up one hoof"),
    "ziggy": ("Bouncy Zebra", "bouncy baby zebra with bold black and white stripes and a short spiky mane", "hoof", "kicking up his heels", "tapping the ground with a hoof", "bucking happily with all hooves off the ground", "prancing in place"),
    "leo": ("Proud Lion Cub", "proud golden lion cub with a small fluffy mane starting to grow", "paw", "shaking his small mane", "patting the ground with one paw", "giving a tiny proud roar with paws up", "raising one paw high"),
    # Polar Ice
    "frost": ("Clever Arctic Fox", "crisp snow white arctic fox with a big fluffy tail and dark eyes", "paw", "pouncing nose first", "drawing a line in the snow with a paw", "leaping in an arc", "wagging its fluffy tail"),
    "poppy": ("Perky Puffin", "perky puffin with a black back, white face and a bright orange and yellow striped beak", "wing", "bobbing her bright beak", "pointing with one wing", "flapping her wings fast and hopping", "flapping both wings"),
    "bo": ("Cuddly Polar Bear Cub", "cuddly soft white polar bear cub with a black nose and round ears", "paw", "patting his round tummy", "pointing with one big paw", "sliding happily on his tummy", "raising both paws"),
    "bella": ("Singing Beluga", "singing pearly white baby beluga whale with a round forehead and a gentle smile", "fin", "wiggling her round forehead", "pointing with one flipper", "spinning happily with her flippers out", "flapping both flippers"),
    # Starlit Space
    "lumi": ("Dreamy Luna Moth", "dreamy pale mint green luna moth with long curly tail wings, soft round eye spots and fluffy white body", "wing", "drifting slowly with wings open", "pointing with one antenna", "twirling slowly with wings open", "opening her wings wide"),
    "orbit": ("Wise Owl", "wise soft brown owl with big round golden eyes, ear tufts and a cream speckled chest", "wing", "turning his head slowly", "pointing with one wing", "hooting with wings spread", "fluffing up proudly"),
    "nova": ("Zippy Bat", "zippy little lavender grey fruit bat with big ears and soft wings", "wing", "wrapping her soft wings around herself in a cozy hug", "pointing with one wing tip", "swooping in a loop", "flapping her wings"),
    "twinkle": ("Sparkly Firefly", "sparkly little firefly with a round lemon yellow glowing tail, black body and clear wings", "wing", "flashing her glow on and off", "pointing with one antenna", "flashing a bright happy glow", "buzzing her wings"),
    # Word Waterfall
    "dash": ("Bouncy Dipper", "bouncy round slate grey dipper bird with a short tail", "wing", "bobbing up and down", "pointing with his beak", "hopping with wings flapping", "bobbing fast"),
    "kip": ("Sharp Kingfisher", "sharp blue grey kingfisher with a shaggy crest, white collar, natural blue-grey feathered chest band, and one long straight dark kingfisher beak", "wing", "raising his shaggy crest", "pointing with his long beak", "diving pose with wings back", "flapping both wings"),
    "paddle": ("Quirky Platypus", "quirky brown platypus with a soft grey duck bill, webbed feet and a flat tail", "paw", "patting the water with her flat tail", "pointing with her bill", "wiggling her flat tail happily", "clapping her webbed feet"),
    "sal": ("Determined Salmon", "determined silver and rosy pink salmon with a green back, leaping", "fin", "flicking her tail", "pointing with one fin", "leaping high with a happy curved tail", "wiggling her fins"),
    "ripple": ("Giggly River Otter", "giggly sleek brown river otter with a pale throat, whiskers and a long tail", "paw", "rolling playfully", "holding a smooth river pebble", "sliding forward on her belly", "clapping her paws"),
    "nell": ("Shy Newt", "shy little orange red newt with tiny dark spots and a curly tail", "foot", "wriggling her tail", "pointing with one tiny front foot", "doing a happy little wiggle", "lifting both front feet"),
    # Alphabet Orchard
    "bea": ("Busy Honeybee", "busy fuzzy honeybee with yellow and black stripes, clear wings and short antennae", "wing", "waggle dancing", "pointing with one antenna", "dancing a happy figure eight", "buzzing her wings"),
    "nutmeg": ("Quick Squirrel", "quick red squirrel with tufted ears and a big bushy tail, holding an acorn", "paw", "flicking her bushy tail", "holding up an acorn", "spinning with her tail curled", "jumping up with the acorn"),
    "inchy": ("Careful Inchworm", "careful lime green inchworm with a cream belly and tiny feet", "worm", "bunching up into an arch", "stretching forward to point", "looping into a happy arch", "stretching up tall"),
    "hazel": ("Shy Hedgehog", "shy little brown hedgehog with soft round spines, a cream face and a button nose", "paw", "curling halfway into a ball", "pointing with one tiny paw", "rolling into a ball and popping out", "raising both tiny paws"),
    "dabble": ("Silly Duck", "silly mallard duckling with a green head, white neck ring and an orange bill", "wing", "tipping forward tail up", "pointing with one wing", "flapping both wings excitedly", "flapping both wings"),
    # Storybook Town
    "penny": ("Friendly Pigeon", "friendly soft grey pigeon with a shimmering green and purple neck", "wing", "bobbing her head", "pointing with one wing", "puffing up and cooing", "flapping both wings"),
    "roxie": ("Clever Raccoon", "playful grey raccoon with a black mask and a striped ringed tail", "paw", "rubbing her front paws together", "feeling something with her front paws", "twirling her striped tail", "clapping her paws"),
    "millie": ("Tiny Dormouse", "tiny golden dormouse with big black eyes, round ears and a fluffy tail", "paw", "twitching her whiskers", "holding up a grain of wheat", "doing a tiny happy hop", "raising both paws"),
    "ollie": ("Dramatic Opossum", "dramatic grey opossum with a white face, pink nose and round dark ears", "paw", "taking a theatrical bow", "pointing dramatically", "taking a big bow and leaping up", "throwing his paws wide"),
    "mimi": ("Showy Mockingbird", "showy grey mockingbird with white wing patches and a long tail", "wing", "puffing up to sing", "pointing with one wing", "singing happily with her beak wide open", "flashing her white wing patches"),
    # Discovery Grove
    "dottie": ("Cheerful Ladybug", "cheerful round red ladybug with black spots, a black head and short antennae", "wing", "opening her spotted shell a little", "pointing with one antenna", "flying in a little loop", "fluttering her wings"),
    "clover": ("Quick Rabbit", "soft grey brown rabbit with long ears, a white fluffy tail and a pink nose", "paw", "thumping one back foot", "pointing with one paw", "doing a happy binky hop", "hopping up"),
    "chip": ("Excited Chipmunk", "excited little chipmunk with stripes down his back and puffy cheeks", "paw", "stuffing seeds in his cheeks", "holding up a seed", "doing a happy spin", "jumping up with paws high"),
    "rory": ("Cheery Robin", "cheery brown robin with a bright orange red chest and a yellow beak", "wing", "cocking his head to listen", "pointing with his beak", "singing with wings spread", "flapping both wings"),
    # Tinker Canyon
    "bruno": ("Bold Bighorn Sheep", "bold sturdy bighorn ram with big curly golden horns and a cream muzzle", "hoof", "lowering his curly horns", "pointing with one front hoof", "leaping high into the air with all four hooves tucked", "stamping his hooves"),
    "sunny": ("Laid-back Lizard", "laid-back orange and teal collared lizard with a striped collar and a long tail", "foot", "doing little push-ups", "pointing with one front foot", "doing a happy wiggle with tail up", "lifting both front feet"),
    "ringo": ("Shy Ringtail", "shy tan ringtail with huge dark eyes, big ears and a long black and white ringed tail", "paw", "swishing his ringed tail", "pointing with one paw", "curling his tail in a loop", "raising both paws"),
    "tucker": ("Rhythmic Woodpecker", "rhythmic black and white acorn woodpecker with a red cap and a strong beak", "wing", "bobbing his red-capped head", "pointing with his beak", "bobbing his red-capped head fast to a cheerful beat with wings tucked", "flapping both wings"),
    "patch": ("Excited Pack Rat", "excited fluffy grey pack rat with big round ears and a fuzzy tail, holding a shiny button", "paw", "holding up a shiny find", "showing a shiny button", "tossing shiny things up happily", "clapping her paws"),
    # Rainy Wetlands
    "hattie": ("Poised Heron", "poised great blue heron with blue grey feathers, a long neck and long legs", "wing", "standing on one leg", "pointing with her long beak", "spreading her wings wide", "lifting one wing"),
    "moss": ("Patient Turtle", "patient painted turtle with a dark green shell edged in red and yellow stripes on his face", "foot", "pulling his head in and out of his shell", "pointing with one front foot", "doing a slow happy spin", "lifting his head with a smile"),
    "zip": ("Zippy Dragonfly", "zippy turquoise dragonfly with four long clear wings and big round eyes", "wing", "hovering in place", "pointing with one leg", "darting in a zigzag", "buzzing her wings"),
    "benny": ("Hard-working Beaver", "hard-working brown beaver with two big front teeth and a flat paddle tail", "paw", "slapping his flat tail", "carrying a stick", "lifting his flat tail high", "holding a stick up high"),
}

# How each body plan waves, points and thinks, so every gesture is one the animal can make.
_BODY = {
    "wing": dict(wave="fluttering one feathered wing hello", point="tilting its beak forward to point", think="tilting its head curiously with a gentle smile", nod="nodding its head"),
    "fin": dict(wave="fluttering one smooth rounded side fin", point="tilting its nose forward happily", think="floating still with a curious look", nod="nodding happily"),
    "paw": dict(wave="waving one paw", point="pointing with one paw", think="tapping its chin with a paw", nod="giving a happy nod"),
    "hoof": dict(wave="lifting one front hoof hello", point="pointing with its nose", think="tilting its head thoughtfully", nod="giving a happy nod"),
    "foot": dict(wave="lifting one front foot hello", point="pointing with one front foot", think="tilting its head thoughtfully", nod="giving a slow nod"),
    "claw": dict(wave="waving one claw", point="pointing with one claw", think="tapping its claw thoughtfully", nod="clicking its claws"),
    # An octopus has tentacles, never arms: "arm" moves drew Inky as a two-legged blob in 31 of 62 frames (2026-11-02).
    "tentacle": dict(wave="waving one curly tentacle", point="pointing with the tip of one curly tentacle", think="tapping its head with the tip of one tentacle", nod="nodding happily"),
    "worm": dict(wave="waving its front end hello", point="stretching its front end forward", think="tilting its head thoughtfully", nod="bobbing its head"),
}
for _id, (_name, _look, _body, _habit, _demo, _big, _cheer) in NATIVES.items():
    CAST[_id] = (_name, _look)  # drawn with the same base prompt as the jungle cast
    GESTURE[_id] = dict(cheer=_cheer, big=_big, habit=_habit, demo=_demo, **_BODY[_body])  # its own moves


# Breathing and blinking must barely change the picture (spec: "each frame needs to be different
# enough to suggest movement but similar enough to maintain continuity").
STILL = ("exactly the same pose, head angle, face, the same happy open smile, open eyes and expression as the picture, "
         "no breath clouds, no added effects; ")


_JUNGLE_BODY = {
    "palette": "wing",
    "echo": "wing",
    "journey": "wing",
    "newton": "trunk",
    "pixel": "foot",
    "beaker": "paw",
    "sage": "paw",
    "rhythm": "paw",
    "zen": "paw",
    "atlas": "paw",
}


def _body_plan(a: str) -> str:
    """Return the true anatomy plan for any animal so prompts never ask birds/fish/etc. for human hands."""
    if a in _JUNGLE_BODY:
        return _JUNGLE_BODY[a]
    if a in NATIVES:
        return NATIVES[a][2]
    return "paw"


def sequences(a: str) -> dict[str, list[str]]:
    g = GESTURE[a]
    body = _body_plan(a)
    _STATE_COPY = {
        "wing": dict(
            idle_rest="completely unchanged standing pose with both feathered wings folded calmly at its sides, idle breathing position 1 of 4",
            idle_peak="the chest is gently expanded at peak breath intake, both feathered wings steady at its sides, idle breathing position 3 of 4",
            welcome_end="returning to calm standing pose with both feathered wings folded neatly at its sides, smiling warmly at the viewer, ready to play, welcome frame 6 of 6",
            hint_smile="smiling delightedly with friendly eyes and feathered wings folded neatly, hint frame 4 of 6",
            support_breathe="cheeks gently puffed with a calm deep breath, feathered wings resting calmly at its sides, frame 3 of 8",
            support_relax="relaxed with a soft calm smile, feathered wings resting gently at its sides, frame 4 of 8",
            support_heart="tucking one soft feathered wing gently against its chest kindly, frame 5 of 8",
        ),
        "fin": dict(
            idle_rest="completely unchanged horizontal swimming pose with fins relaxed at its sides, idle breathing position 1 of 4",
            idle_peak="the gill covers and belly gently expanded at peak breath intake, fins steady, idle breathing position 3 of 4",
            welcome_end="returning to calm horizontal swimming pose with fins relaxed gently at its sides, smiling warmly at the viewer, ready to play, welcome frame 6 of 6",
            hint_smile="smiling delightedly with friendly eyes while floating calmly, hint frame 4 of 6",
            support_breathe="cheeks gently puffed with a calm bubble breath, fins relaxed gently at its sides, frame 3 of 8",
            support_relax="relaxed with a soft calm smile, floating level with fins resting, frame 4 of 8",
            support_heart="tucking one side fin gently against its body, frame 5 of 8",
        ),
        "hoof": dict(
            idle_rest="completely unchanged standing pose with all four hooves planted calmly, idle breathing position 1 of 4",
            idle_peak="the chest is gently expanded at peak breath intake, hooves steady, idle breathing position 3 of 4",
            welcome_end="returning to calm standing pose with all four hooves planted, smiling warmly at the viewer, ready to play, welcome frame 6 of 6",
            hint_smile="smiling delightedly with friendly eyes on all four hooves, hint frame 4 of 6",
            support_breathe="cheeks gently puffed with a calm deep breath, standing steady on all four hooves, frame 3 of 8",
            support_relax="relaxed with a soft calm smile, standing comfortably, frame 4 of 8",
            support_heart="lifting one front hoof gently near its chest kindly, frame 5 of 8",
        ),
        "foot": dict(
            idle_rest="completely unchanged grounded pose with feet resting calmly, idle breathing position 1 of 4",
            idle_peak="the chest is gently expanded at peak breath intake, feet steady, idle breathing position 3 of 4",
            welcome_end="returning to calm grounded pose with feet resting neatly, smiling warmly at the viewer, ready to play, welcome frame 6 of 6",
            hint_smile="smiling delightedly with friendly eyes in a calm grounded pose, hint frame 4 of 6",
            support_breathe="cheeks gently puffed with a calm deep breath, grounded calmly, frame 3 of 8",
            support_relax="relaxed with a soft calm smile, grounded comfortably, frame 4 of 8",
            support_heart="tucking one small front foot gently near its chest kindly, frame 5 of 8",
        ),
        "claw": dict(
            idle_rest="completely unchanged standing pose with claws resting calmly, idle breathing position 1 of 4",
            idle_peak="the body is gently lifted at peak breath intake, claws steady, idle breathing position 3 of 4",
            welcome_end="returning to calm pose with claws resting neatly, smiling warmly at the viewer, ready to play, welcome frame 6 of 6",
            hint_smile="smiling delightedly with friendly eyes and claws relaxed, hint frame 4 of 6",
            support_breathe="gentle calm deep breath, claws relaxed at its sides, frame 3 of 8",
            support_relax="relaxed with a soft calm smile, claws resting low, frame 4 of 8",
            support_heart="tucking one claw gently near its shell kindly, frame 5 of 8",
        ),
        "tentacle": dict(
            idle_rest="completely unchanged resting pose with all eight curly tentacles relaxed, idle breathing position 1 of 4",
            idle_peak="the mantle is gently expanded at peak breath intake, tentacles steady, idle breathing position 3 of 4",
            welcome_end="returning to calm resting pose with all eight curly tentacles relaxed, smiling warmly at the viewer, ready to play, welcome frame 6 of 6",
            hint_smile="smiling delightedly with friendly eyes and curly tentacles relaxed, hint frame 4 of 6",
            support_breathe="cheeks gently puffed with a calm deep breath, tentacles relaxed, frame 3 of 8",
            support_relax="relaxed with a soft calm smile, tentacles resting calmly, frame 4 of 8",
            support_heart="curling one tentacle gently over its chest kindly, frame 5 of 8",
        ),
        "worm": dict(
            idle_rest="completely unchanged resting pose on its belly, idle breathing position 1 of 4",
            idle_peak="the soft segmented body gently expanded at peak breath intake, idle breathing position 3 of 4",
            welcome_end="returning to calm resting pose, smiling warmly at the viewer, ready to play, welcome frame 6 of 6",
            hint_smile="smiling delightedly with friendly eyes in a gentle arch, hint frame 4 of 6",
            support_breathe="cheeks gently puffed with a calm deep breath, body relaxed, frame 3 of 8",
            support_relax="relaxed with a soft calm smile, resting calmly, frame 4 of 8",
            support_heart="curling its front segment softly inward in a calm gesture, frame 5 of 8",
        ),
        "trunk": dict(
            idle_rest="completely unchanged standing pose with trunk relaxed gently downward, idle breathing position 1 of 4",
            idle_peak="the chest is gently expanded at peak breath intake, trunk steady, idle breathing position 3 of 4",
            welcome_end="returning to calm standing pose with trunk relaxed, smiling warmly at the viewer, ready to play, welcome frame 6 of 6",
            hint_smile="smiling delightedly with friendly eyes and trunk relaxed, hint frame 4 of 6",
            support_breathe="cheeks gently puffed with a calm deep breath, trunk relaxed downward, frame 3 of 8",
            support_relax="relaxed with a soft calm smile, shoulders down and trunk calm, frame 4 of 8",
            support_heart="curling the tip of its trunk gently against its chest kindly, frame 5 of 8",
        ),
        "paw": dict(
            idle_rest="completely unchanged resting pose with paws relaxed at its sides, idle breathing position 1 of 4",
            idle_peak="the chest is gently fully expanded at peak breath intake, shoulders raised a tiny bit, idle breathing position 3 of 4",
            welcome_end="returning to natural attentive pose with empty paws, smiling warmly at the viewer, ready to play, welcome frame 6 of 6",
            hint_smile="smiling delightedly with friendly eyes, empty paws, frame 4 of 6",
            support_breathe="cheeks gently puffed with a calm deep breath, paws relaxed and empty, frame 3 of 8",
            support_relax="relaxed with a soft calm smile, shoulders down, frame 4 of 8",
            support_heart="placing one soft paw on its heart kindly, frame 5 of 8",
        ),
    }
    sc = _STATE_COPY[body]
    welcome_end = sc["welcome_end"]
    hint_smile = sc["hint_smile"]
    support_breathe = sc["support_breathe"]
    support_heart = sc["support_heart"]
    idle_rest = sc["idle_rest"]
    idle_peak = sc["idle_peak"]
    support_relax = sc["support_relax"]
    return {
        "idle": [STILL + p for p in [
            idle_rest,
            "the chest is slightly expanded, continuing breath cycle, idle breathing position 2 of 4",
            idle_peak,
            "the chest settles back to natural, completing breath cycle, idle breathing position 4 of 4",
        ]],
        "blink": [STILL + "the only change is that both eyes are gently closed in a blink"],
        # The six mouth shapes of lip sync (Rhubarb Lip Sync's A to F, the Preston Blair set), drawn
        # from the base picture with nothing else changing; pack.py composites only the mouth onto
        # the base, so a talking face never shifts (scripts/sprites/pack.py `pack_mouths`).
        "mouth": [STILL.replace("the same happy open smile, ", "") + p for p in [
            "the only change is the mouth: lips gently pressed closed in a calm soft smile, as when saying M",
            "the only change is the mouth: open in a soft happy curved smile showing smooth rounded smile, as when saying EE",
            "the only change is the mouth: gently open in a warm oval smile, as when saying EH",
            "the only change is the mouth: happily wide open in a warm rounded smile, as when saying AH",
            "the only change is the mouth: softly rounded in a gentle oh-smile, as when saying OH",
            "the only change is the mouth: softly puckered in a gentle oo-smile, as when saying OO",
        ]],
        "gesture": [f"beginning {g['habit']}", g["habit"], f"still {g['habit']}, content", "returning to natural position"],
        "welcome": [
            "noticing the child's approach, facing forward with a gentle warm smile, welcome gesture beginning, frame 1 of 6",
            "with a joyful warm smile and relaxed soft curved eyebrows, welcome frame 2 of 6",
            f"{g['wave']}, friendly welcome wave starting, welcome frame 3 of 6",
            f"{g['wave']} in enthusiastic warm greeting, peak greeting position, welcome frame 4 of 6",
            "settling calmly while maintaining a warm friendly smile, welcome gesture completing, welcome frame 5 of 6",
            welcome_end,
        ],
        "demonstrate": [
            "looking gently at the activity with a warm curious smile, demonstration frame 1 of 6",
            f"{g['demo']}, demonstration frame 2 of 6",
            f"{g['demo']}, clearly showing how with a warm smile, demonstration frame 3 of 6",
            f"{g['point']}, inviting the child kindly, demonstration frame 4 of 6",
            "smiling and nodding encouragingly at the viewer, demonstration frame 5 of 6",
            "returning to attentive pose with a gentle smile, ready, demonstration frame 6 of 6",
        ],
        "celebrate1": ["smiling brightly, small celebration frame 1 of 4", f"{g['nod']}, frame 2 of 4",
                       f"{g['nod']} with a happy grin, frame 3 of 4", "settling back happily, frame 4 of 4"],
        "celebrate2": ["bending slightly with warm excitement, celebration frame 1 of 6", f"beginning {g['cheer']}, frame 2 of 6",
                       f"{g['cheer']} at its peak, frame 3 of 6", f"still {g['cheer']}, very happy, frame 4 of 6",
                       "settling back down with a big grin, frame 5 of 6", "in its natural pose again, beaming at the viewer, frame 6 of 6"],
        "celebrate3": ["beaming happily with bright friendly eyes, big celebration frame 1 of 8", "leaning forward eagerly, frame 2 of 8",
                       f"beginning {g['big']}, frame 3 of 8", f"{g['big']}, frame 4 of 8", f"{g['big']} at the peak, frame 5 of 8",
                       f"finishing {g['big']}, frame 6 of 8", "settling cleanly with a joyful wide smile, frame 7 of 8",
                       "proud and happy in natural position, frame 8 of 8"],
        "encourage": ["looking at the viewer with a warm gentle smile, encouragement frame 1 of 4",
                      "giving a soft reassuring nod, frame 2 of 4", f"{g['point']}, frame 3 of 4",
                      "smiling warmly, ready to try again, frame 4 of 4"],
        "hint": ["leaning forward helpfully with a kind warm smile, hint frame 1 of 6", f"{g['think']}, frame 2 of 6",
                 f"{g['think']}, smiling brighter with a gentle idea, frame 3 of 6", hint_smile,
                 f"{g['point']} to show the way, frame 5 of 6", "smiling helpfully at the viewer, frame 6 of 6"],
        "support": ["calm with soft eyes, support frame 1 of 8", "breathing in slowly, chest rising, frame 2 of 8",
                    support_breathe, support_relax,
                    support_heart, f"{g['point']} gently, frame 6 of 8",
                    "giving a warm reassuring smile, frame 7 of 8", "calm and ready together, frame 8 of 8"],
        "attention": [f"{g['wave']} playfully to get attention, frame 1 of 4", f"{g['wave']} higher, frame 2 of 4",
                      "leaning toward the viewer with a playful grin, frame 3 of 4",
                      "returning to its natural pose, smiling at the viewer, frame 4 of 4"],
    }


def base_prompt(a: str) -> str:
    return f"A {CAST[a][1]}, {STYLE}"


# What each animal must keep, named exactly. A generic "outfit" dressed Sage in jackets and shirts (9 of
# 32 re-rolls on 2026-10-17), and Palette lost its toucan beak in 4 of 5, so the identifying parts are spelled out.
BARE = "bare body with no clothes, hats or accessories"
# The props each animal is drawn with stay in every frame: the playtest audit of 2026-10-17 found Pixel,
# Palette, Echo and Zen dropping their branch and Rhythm its lily pad between frames, Palette drawn with a
# narrow black crow's beak in 20 of 61 frames, and Atlas the gorilla given a curly monkey tail in 6.
KEEP = {
    # What each native keeps from its chosen base picture, so no frame drops or adds it (2026-11-02 review of all 57 bases).
    "yuki": f"woven red scarf and an otherwise {BARE}",  # the scarf is in her look
    "kip": f"one long straight dark kingfisher beak centered on its face, shaggy crest, white collar, natural blue-grey feathered chest band, exactly two feathered wings with rounded feather tips (purely bird wings), standing on empty white space with a {BARE}",
    "hummy": f"one single long thin needle beak centered on its face below both eyes, ruby pink throat, emerald green feathers, exactly two symmetrical feathered wings (purely bird wings), hovering cleanly on empty white space with a {BARE}",
    "albert": f"grand white albatross with exactly two long grey feathered wings (one on each side, full wingspan cleanly inside the frame, purely bird wings), soft pink hooked beak, standing cleanly on empty white space with a {BARE}",
    "bluebell": f"sky blue feathers, warm orange chest, small yellow beak, exactly two feathered wings (purely bird wings), standing on two little brown feet on empty white space with a {BARE}",
    "gus": f"grey feathers, black neck band, white chin strap, orange beak, exactly two feathered wings (purely bird wings), standing on two orange webbed feet on empty white space with a {BARE}",
    "rory": f"brown head and wings, bright orange-red chest, white lower belly, yellow beak, exactly two feathered wings (purely bird wings), standing on empty white space with a {BARE}",
    "dabble": f"green mallard head, white neck ring, warm brown chest, orange bill, exactly two feathered wings (purely bird wings), standing on empty white space with a {BARE}",
    "penny": f"soft grey pigeon body, shimmering green-and-purple neck ruff, exactly two feathered wings (purely bird wings), standing on empty white space with a {BARE}",
    "poppy": f"black back, white face, bright orange-and-yellow striped puffin beak, exactly two feathered wings (purely bird wings), standing on empty white space with a {BARE}",
    "orbit": f"soft brown owl feathers, ear tufts, cream speckled chest, golden eyes, exactly two feathered wings (purely bird wings), standing on empty white space with a {BARE}",
    "rosie": f"brown-and-cream speckled roadrunner body, blue crest, long tail, exactly two feathered wings (purely bird wings), standing on empty white space with a {BARE}",
    "mimi": f"soft grey mockingbird body, white wing patches, long raised tail, exactly two feathered wings (purely bird wings), standing on empty white space with a {BARE}",
    "tucker": f"black-and-white acorn woodpecker body, bright red cap, strong dark beak, exactly two feathered wings (purely bird wings), standing alone on empty white space with a {BARE}",
    "sunny": f"striped teal collar marking and an otherwise {BARE}",  # the collared lizard's marking, drawn as a collar
    "nutmeg": f"acorn held in her paws and an otherwise {BARE}",  # the acorn is in her look
    "patch": f"big bushy grey squirrel-like tail (never a thin pink mouse tail), shiny button held in his paws and an otherwise {BARE}",  # the button and the bushy pack-rat tail are in his look
    "clover": f"long floppy lop ears hanging down beside her face (never standing up), round chubby body and a {BARE}",  # a lop bunny
    "hattie": f"blue-grey heron feathers, consistent neck length and crest tufts, long yellow beak, exactly two feathered wings (purely bird wings), standing on empty white space with a {BARE}",
    "dash": f"round slate grey body, short tail, short orange beak, exactly two clean dry feathered wings (purely bird wings), standing cleanly on empty white space with a {BARE}",
    "clementine": f"horizontal swimming clownfish body with orange pectoral fins, dorsal fin, and tail fin, three white stripes edged in black, purely a swimming fish with fins only, and a {BARE}",
    "sal": f"fins and tail, with no legs, feet or hands, and a {BARE}",  # a fish
    "bella": f"flippers and tail, with no legs, feet or hands, and a {BARE}",  # a beluga
    "inchy": f"soft segmented body with tiny stubby legs and no hands, and a {BARE}",  # a caterpillar
    "inky": f"eight curly tentacles with pink suckers that it rests on, no legs, feet or hands, and a {BARE}",  # an octopus, never a blob on two legs
    "beaker": "white lab coat, goggles on its head and no other clothes",
    "newton": f"dark purple graduation cap with a golden tassel and an otherwise {BARE}",
    "sage": "round reading glasses, storybook and a bare spotted body with no clothes or hats",
    "palette": "very big curved bright orange toucan beak covered in colorful paint splatter dots with a black tip "
               f"(the same big orange beak in every view, also from the front), exactly two feathered wings (purely bird wings), standing upright on its two orange feet on empty white space with a {BARE}",
    "echo": f"coral pink feathers, yellow and sky blue wings, small crest, exactly two feathered wings (purely bird wings), two yellow feet standing on empty white space with a {BARE}",
    "pixel": f"one single curled tail behind it, four turquoise feet standing on empty white space and a {BARE}",
    "zen": f"gentle U-shaped reclining body alone on empty white space, relaxed peach-brown paws, gentle sleepy smile, and a {BARE}",
    "rhythm": f"green lily pad it sits on and a {BARE}",
    "atlas": f"tailless gorilla body (gorillas have no tail) and a {BARE}",
}


# How the frame is seen. Asked for a front view, the toucan turned its beak toward the viewer and the
# model drew it as a narrow black crow's beak (6 of 56 frames on 2026-10-17); its base is three-quarter.
VIEW = {
    "palette": "Same three-quarter side view as the picture with the big orange beak pointing to the right, eyes looking at the viewer",
    "clementine": "Same horizontal three-quarter swimming clownfish orientation as the picture (round orange fish head on the left, striped fish body, orange tail fin on the right), big shiny eyes looking happily toward the viewer",
    "zen": "Gentle curved reclining pose alone on empty white space with head turned facing the viewer so both big shiny eyes and calm smile face forward",
}


def frame_prompt(a: str, phrase: str) -> str:
    noun = CAST[a][0].split()[-1].lower()
    # The "frame N of M" counters keep the spec's sequence wording readable in this file, but an image
    # model draws them as lettering, so they are dropped from what is sent.
    action = re.sub(r",?\s*(?:[a-z ]+ )?(?:frame|position) \d+ of \d+", "", phrase).strip(" ,")
    # Naming an "outfit" makes the edit model dress animals that have none (Pixel gained shirts, hats
    # and overalls in 16 of 61 frames on 2026-10-17), so every animal is told exactly what it wears.
    keep = KEEP.get(a, BARE)
    view = VIEW.get(a, "Front view, still facing the viewer")
    space_note = (
        "with clean empty white space all around the swimming fish"
        if a in ("clementine", "sal", "bella")
        else "with clean white space below the feet"
    )
    return (f"Same {noun} with exactly the same design, colors, {keep} and art style, {action}. "
            f"{view}. Keep soft relaxed curved eyebrows, big symmetrical friendly eyes, warm gentle expression, "
            f"and keep the exact same character height and body proportions in the center of the picture {space_note}, "
            # At cfg 1 the negative prompt is never read, and naming an object here, even as "no lightbulbs",
            # makes the edit model draw it: the 2026-12-08 list of "no question marks, no sparkles, ..." put
            # those marks into nearly every redrawn frame. So the empty picture is described, never its absences.
            "keep the same glossy chibi cartoon style, outline and shading, "  # style lock
            "only the single character alone on a pure empty white background.")  # empty picture, said positively


# The jungle environment, as the spec's "Core Jungle Environment Prompts" list it.
# Repainted on 2026-10-17 in the same words as the journey map, so the map, every activity's scene and
# the animals read as one world (the first set was a detailed painterly rainforest next to chibi animals).
BACKGROUND = ("A jungle clearing for a preschool kids game, seen at a gentle three-quarter angle, lush rounded jungle "
              "plants, ferns and big glossy leaves around the edges, a soft leafy canopy along the top, warm sunlight, "
              "a calm open space in the middle. Glossy airbrushed 2.5D cartoon look exactly like a modern preschool kids "
              "YouTube cartoon, smooth soft gradient shading, clean soft dark brown outlines on every object, bright "
              "saturated candy colors, simplified rounded shapes, no text, no animals, no characters, no people")

# One base background per scene: the spec's prompt, plus the place each map station is named for.
SCENES = {
    "journey": "",
    "grove": ", short banana trees with big yellow banana bunches around the clearing and a sandy path",
    "pond": ", a round lily pond with green lily pads and pink water lilies in the clearing",
    "cliffs": ", rocky cliffs with tall green bamboo around the clearing",
    "river": ", a blue jungle river with grey stepping stones through the clearing",
}

# The spec's four sunbeam phases ("Ambient Light Filtering (4 sprites needed)"), drawn on each scene.
SUNBEAMS = [
    "soft sunbeams filtering through jungle canopy, light rays at normal intensity",
    "the same sunbeams slightly brighter, gentle light intensity increase",
    "the same sunbeams at peak brightness, maximum light filtering effect",
    "the same sunbeams returning to normal intensity, completing light cycle",
]


# ---- The world, designed (concept art brief, 2026-10-17) -------------------------------------------------
# Tyler asked for a storybook adventure map "like Dora the Explorer or Adapted Mind": every place is a
# scene the child goes to, and each guide lives IN its place (Rhythm on a lily pad in the pond, Beaker in
# his banana grove). The world is painted first, freely; the app then reads where each place's stage is
# from the chosen painting (worldmap/journey.ts), instead of the painting being squeezed onto a sketch.
# Each place has an empty STAGE in the middle (a platform, a giant lily pad, a ledge, a seesaw log) where
# the animated guide sprite stands, so the animal belongs to the scenery.
WORLD_STYLE = ("Glossy airbrushed 2.5D cartoon look exactly like a modern preschool kids YouTube cartoon, smooth soft "
               "gradient shading, clean soft dark brown outlines on every object, bright saturated candy colors, simplified "
               "rounded chunky shapes, warm sunny light. Absolutely no words, labels, letters or writing anywhere in the picture, no signs, no animals, no characters, no people")
PLACES = {
    "number_meadow": "Banana Grove: a sunny round clearing ringed by tall banana trees heavy with bright yellow banana bunches, "
                     "with an empty round wooden platform stage in the middle of the clearing",
    "fact_forest": "Lily Pond: a large round blue pond with one giant empty green lily pad in its centre, smaller lily pads, "
                   "pink water lilies and cattails at the edge",
    "place_valley": "Tower Cliffs: tall stacked rounded sandstone cliffs with an empty flat grassy ledge halfway up, and tall "
                    "green bamboo stalks beside them",
    "balance_bay": "Seesaw River: a sparkling blue river with round grey stepping stones and an empty wooden log seesaw "
                   "balanced on a mossy rock beside the water",
}
WORLD_MAP = {
    "landscape": ("A storybook adventure map of a jungle for a preschool kids game, like the map in a kids explorer cartoon, "
                  "seen from above at a gentle tilt. A wide winding sandy path enters at the bottom left, visits four big "
                  "clearly separate places and leaves at the right edge. Bottom left: " + PLACES["number_meadow"] + ". Top left: "
                  + PLACES["fact_forest"] + ". Top right: " + PLACES["place_valley"] + ". Bottom right: " + PLACES["balance_bay"]
                  + ". Between the places: lush rounded jungle plants, ferns, flowers, big glossy leaves and a few palm trees, "
                  "a leafy canopy framing the top corners. " + WORLD_STYLE),
    "portrait": ("A tall storybook adventure map of a jungle for a preschool kids game, like the map in a kids explorer cartoon, "
                 "seen from above at a gentle tilt. A wide winding sandy path enters at the bottom and zigzags up through four big "
                 "clearly separate places, one above the other. Bottom: " + PLACES["number_meadow"] + ". Above it: "
                 + PLACES["fact_forest"] + ". Above that: " + PLACES["place_valley"] + ". Top: " + PLACES["balance_bay"]
                 + ". Between the places: lush rounded jungle plants, ferns, flowers and big glossy leaves. " + WORLD_STYLE),
}
# The scene behind each activity: a close-up of the same place, the stage on the left where the guide stands,
# and a calm open middle where the board sits.
WORLD_SCENE = {rid: ("A close-up storybook scene of one place in a jungle for a preschool kids game, eye level. " + place
                     + ". The empty stage is on the left third of the picture; the middle and right are a calm open soft "
                     "space with gentle plants at the edges. " + WORLD_STYLE)
               for rid, place in PLACES.items()}


# ---- Every land painted like the Jungle (Tyler, 2026-11-02: "every environment needs to have the same amount of
# detail that Wonderlings jungle has") -------------------------------------------------------------------------------
# One source of truth: each land's name, mood palette and ambience, and each place's name, stage and props, are read
# from story/lands.ts, so the paintings show exactly the places the story describes. Each land gets the same set the
# Jungle has: an adventure map with every place on one winding path, and a close-up scene per place with an empty
# stage on the left (where the animated guide stands) and a calm open middle (where the board sits).
from pathlib import Path as _Path  # lands.ts lives two folders up

_LANDS_TS = (_Path(__file__).resolve().parents[2] / "story" / "lands.ts").read_text(encoding="utf-8")  # the story's data


def _field(block: str, key: str) -> str:
    """The first string value of `key` in a block of lands.ts, or "" when absent."""
    m = re.search(rf'\b{key}: "((?:[^"\\\\]|\\\\.)*)"', block)  # key: "value", allowing escaped quotes inside
    return m.group(1).replace('\\"', '"') if m else ""


def _lands() -> dict[str, dict]:
    """Every land beyond the Jungle: id -> {name, palette, ambient, places: {place id: {name, stage, props}}}."""
    out: dict[str, dict] = {}
    starts = [m.start() for m in re.finditer(r'\n  \{\n    id: "', _LANDS_TS)]  # each land's opening brace
    for i, start in enumerate(starts):
        block = _LANDS_TS[start:starts[i + 1] if i + 1 < len(starts) else len(_LANDS_TS)]  # one land
        land_id = _field(block, "id")
        if land_id == "jungle":  # the Jungle has its own hand-written prompts above
            continue
        places = {}
        for pm in re.finditer(r'\n      \{\n        id: "(\w+)"', block):  # each place in the land
            pblock = block[pm.start():block.find("\n      },", pm.start())]  # that place's object
            places[pm.group(1)] = {k: _field(pblock, k) for k in ("name", "stage", "props")}
        out[land_id] = {"name": _field(block, "name"), "palette": _field(block, "palette"), "ambient": _field(block, "ambient"), "places": places}
    return out


LANDS = _lands()  # land id -> its painting brief


def _place_text(p: dict) -> str:
    """A place as the painter should see it: its stage only, left empty for the guide (a place's NAME is left out, because
    a named place comes back painted with a lettered sign: 2026-11-02, the reef map read "Stop 1. Shell Beach")."""
    return f"{p['stage'].rstrip('.')}, left empty as a stage"


# Where each place is painted on a land's wide map, in path order, by how many places the land has. The app's stage
# positions (world/landMaps.ts) are measured on the chosen painting; fixing the regions here keeps every place on its
# own part of the picture, far enough from the others for its guide and card, and keeps the path order readable.
SPOTS = {
    4: ["Bottom left", "Top left", "Top right", "Bottom right"],
    5: ["Bottom left", "Top left", "Centre", "Top right", "Bottom right"],
    6: ["Bottom left", "Top left", "Top middle", "Bottom middle", "Bottom right", "Top right"],
}


def land_map(land_id: str) -> str:
    """The adventure map prompt for one land: every place on one wide winding path, each in its fixed region, in the land's
    own colours, painted edge to edge. "Storybook" and "adventure map" drew an open book around the picture (2026-11-02:
    the reef test, then 7 of the first 18 land candidates), so the prompt asks for a landscape seen like a level map."""
    land = LANDS[land_id]  # the brief
    places = list(land["places"].values())  # the places in path order
    spots = SPOTS[len(places)]  # where each one goes
    stops = ". ".join(f"{where}: {_place_text(p)}" for where, p in zip(spots, places))  # each place in its region
    return (f"A cartoon landscape of {land['name'].lower()} for a preschool kids game, seen from above at a gentle tilt like a "
            f"game's level map, the land itself filling the whole picture edge to edge: no book, no paper, no page, no border, no "
            f"frame. A wide winding path enters at the bottom left and visits {len(places)} big clearly separate places in "
            f"order. {stops}. Between the places: rich scenery of the land, {land['ambient'].rstrip('.').lower()}. Colours: "
            f"{land['palette'].rstrip('.').lower()}. " + WORLD_STYLE)


def land_scene(place_id: str) -> str:
    """The close-up scene behind one place's activity: the empty stage on the left third, calm open space beside it."""
    for land in LANDS.values():  # find the land the place is in
        if place_id in land["places"]:
            p = land["places"][place_id]
            return (f"A close-up storybook scene of one place in {land['name']} for a preschool kids game, eye level. "
                    f"{_place_text(p)}. The empty stage is on the left third of the picture; the middle and right are a calm "
                    f"open soft space with gentle scenery at the edges. Colours: {land['palette'].rstrip('.').lower()}. " + WORLD_STYLE)
    raise KeyError(f"no land has a place {place_id}")
