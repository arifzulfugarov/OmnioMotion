"""What the board can draw: a catalogue of operations, independent of any lesson topic.

Lesson-specific behaviour is not written here. During lesson prep a rules agent reads the
teacher's plan and kit, selects the optional capabilities the lesson needs and writes
rules for that lesson (prep.py). The live prompt is assembled from those selections.
Examples use placeholders such as <id>; never topic names.
"""

# The live turn's contract: short on purpose, since every token here costs time while the teacher waits.
LIVE_CORE = """Board 1000x600. Operations (fields not needed may be omitted):
add {"op":"add","id":"<id>","draw":"<picture name>","label":"<words the teacher used>","x":0-1000,"y":0-600,"s":80-280,"anim":"still|walk|fly|float|bounce"}
move {"op":"move","id":"<id>","x":..,"y":..} or {"op":"move","id":"<id>","target":"<id>","relation":"on|beside|above|inside"}
remove {"op":"remove","id":"<id>"}
link {"op":"link","id":"<id>","from":"<id>","to":"<id>","label":"<teacher's verb>"}
sequence {"op":"sequence","steps":[{"id":"<id>","action":"approach|move|stop|eat|consume|jump|fall|turn","target":"<id>","ms":1200}]}
For a kit concept use its exact id; its picture is attached for you, so draw may be omitted.
Reuse visible ids from canvas; never re-add them. Place new things where they do not overlap."""

# Always available for illustrated (story) turns.
CORE = {
    "story": """Canvas 1000x600, ground near y=520. Operations, one JSON object per line:
{"op":"add","id":"<id>","draw":"<picture name>","x":<0-1000>,"y":<0-600>,"s":<size 80-320>,"anim":"<anim>"}
{"op":"move","id":"<id>","x":<x>,"y":<y>,"anim":"<anim>"}
{"op":"remove","id":"<id>"}
{"op":"link","id":"<id>","from":"<id>","to":"<id>","label":"<short verb the teacher used>"}
{"op":"scene","name":"meadow|sea|night"} only for an explicitly narrated setting.
anim is still, idle, walk, run, hop, fly, float, sway, bounce, spin or rain: what the thing is doing.
Create actors and destinations first, then play every narrated action in order as a sequence:
{"op":"sequence","steps":[{"id":"<id>","action":"approach","target":"<id>","anim":"walk","ms":1300},{"id":"<id>","action":"stop","ms":400}]}
Step actions: approach, follow, flee, move, stop, wait, bend, drink, eat, consume, sit, stand, jump,
fall, turn, point. Use target for relative motion or x,y for absolute movement; parallel:true starts a
step together with the previous one. Use consume only for an item actually disappearing.
Position with target and relation on add or move: above, below, beside, left, right, inside, on, under,
behind, in_front or head. Compose like an illustrator: main things big (s 200-280), sky things high,
others on the ground, no overlap. Draw the number of things said, each with its own id. Send only
changes; never re-add a visible id. Prefer moving or linking what is visible over adding pictures.
Use short generic picture names and anonymous figures.""",
}

# Optional capabilities a lesson's rules agent may switch on.
OPTIONAL = {
    "layout": dict(
        summary="A prepared diagram of one system (a body, plant, cell, machine or building) with its parts at fixed spots; parts appear when named and things travel between them in order.",
        text="""LAYOUT capability: the browser draws the prepared diagram; its parts are places. Never add parts as pictures.
Show a part when the teacher names it: {"op":"place","id":"<part id>"}.
Move a visible thing through parts in the order said: sequence step {"id":"<id>","action":"travel","along":["<part id>","<part id>"],"ms":2500}.
Put a picture on a part: {"op":"add","id":"<id>","at":"<part id>"}. Mark a path: {"op":"route","path":["<part id>","<part id>"]}."""),
    "map": dict(
        summary="Schematic map with places (approximate coordinates, no borders), routes, pictures placed at places, and actors travelling along places.",
        text="""MAP capability: the browser draws a schematic map. Places, countries and regions are never pictures or subjects.
Reveal a place when the teacher names it, even if speech recognition garbled the name: {"op":"place","id":"<place id>"}.
A named place missing from the kit needs a label and approximate coordinates: {"op":"place","id":"<id>","label":"<name>","lat":<lat>,"lon":<lon>}.
Draw a path the teacher describes, through places in order: {"op":"route","path":["<place id>","<place id>"]}.
Put a picture at its place instead of x,y: {"op":"add","id":"<id>","draw":"<picture name>","at":"<place id>"}.
Move a visible actor through places: sequence step {"id":"<id>","action":"travel","along":["<place id>","<place id>"],"ms":4000}."""),
    "divisible": dict(
        # Label flags the renderer draws; each is accepted only once the teacher says its name.
        spoken_flags=["numerator", "denominator"],
        summary="A whole drawn as one round object cut into equal slices; slices can be taken away or returned, with an optional written fraction and numerator/denominator labels.",
        text="""DIVISIBLE capability: a whole that is split into equal parts is ONE round object, never single-part pictures.
Add it whole: {"op":"add","id":"<id>","draw":"<picture name>","parts":1,"filled":1}.
Cut it: {"op":"move","id":"<id>","parts":<n>}. Change how many parts remain: {"op":"move","id":"<id>","filled":<k>}.
Show the written fraction: "fraction":"left" (parts remaining) or "fraction":"taken" (parts removed).
Label the fraction's parts only when the teacher says the word: "numerator":true, "denominator":true.
parts and filled are the current state; change them only when the narration changes them."""),
    "physics": dict(
        summary="Floors and surfaces, pushes and kicks as short impulses, continued uniform motion and stopping.",
        # Spoken words that license this capability's built-in props.
        licenses={"surface": ["floor", "surface", "ground", "road"],
                  "foot": ["kick", "kicking", "kicked"], "shoe": ["kick", "kicking", "kicked"]},
        text="""PHYSICS capability: a floor, road or flat surface is draw "surface" with the spoken phrase as label; its
baseline is y=480 and objects rest on it with relation "on" and target the surface id. Resting objects use
anim "still". A push or kick is a short impulse: sequence step {"id":"<moved id>","action":"impulse","target":"<limb or tool id>"}.
For a kick add draw "foot" with label "kick" and anim "still" next to the moving subject first.
Continued uniform motion is action "coast" with signed horizontal speed in canvas units per second; "stop" stops.
Leave open space ahead of a moving actor. Do not label conditions, laws or forces."""),
}

# Lesson states: defined per lesson by the prep agent, for anything no fixed capability covers.
STATES = """STATES capability: some kit concepts list states, each with words that signal it. When the
teacher describes the concept changing into a state, change the SAME object instead of adding another:
{"op":"move","id":"<concept id>","state":"<state name>"}. The prepared picture for the state is attached
automatically. Only use listed state names, and only when new_words describe that change."""

# Pictures the renderer draws itself rather than from the picture library.
BUILT_IN = {"surface", "grass", "grasshopper", "shade tree", "seated student", "apple", "red apple", "green apple"}
# Spoken names that mean a library picture with another name.
PICTURE_ALIASES = {"football": "soccer ball", "football ball": "soccer ball"}

# Per-view notes for the diagram artist.
VIEW_NOTES = {
    "comparison": "Use only pair rows, starting with a header.",
    "math": "Use a mathematical visualization with labeled quantities.",
}
VIEW_CHANGED = "The view changed. Rebuild relevant subjects on an empty canvas using add."


def capability_text(features, states=False):
    """Prompt text for the core story capability plus the selected optional ones."""
    return "\n".join([CORE["story"], *(OPTIONAL[f]["text"] for f in features if f in OPTIONAL),
                      *([STATES] if states else [])])


def licenses(features):
    """Built-in prop name -> spoken words that license it, for the enabled capabilities."""
    out = {}
    for f in features:
        for prop, words in OPTIONAL.get(f, {}).get("licenses", {}).items():
            out.setdefault(prop, set()).update(words)
    return out


def spoken_flags(features):
    return {flag for f in features for flag in OPTIONAL.get(f, {}).get("spoken_flags", [])}


def catalogue():
    """What the rules agent may choose from."""
    return {name: c["summary"] for name, c in OPTIONAL.items()}
