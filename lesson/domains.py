"""Subject packs: shared visual knowledge per school subject.

Each pack tells the models which views suit the subject, how to picture typical
ideas, and which bundled pictures ("motifs") are good stand-ins. Motif values are
names from art.json or sketchbook.json; test_prep.py checks that they exist.
"""

DOMAINS = {
    "general": dict(
        label="General",
        views="Choose the view that fits each moment.",
        guidance="Picture concrete objects plainly. Link ideas with short stated verbs.",
        motifs={},
    ),
    "math": dict(
        label="Mathematics",
        views="Prefer math for equations, functions and fractions, comparison for contrasts, "
              "and story only for word problems with countable objects.",
        guidance="Show quantities exactly as stated and never invent numbers. Fractions in an illustration: "
                 "one round pizza or cake with parts and filled that is cut and has slices taken away. "
                 "Fractions in a math diagram: draw fraction with parts and filled, style cake or pizza. "
                 "Functions: draw plot with points sampled from the stated function, normalized to the "
                 "plotted range, and a text label with the equation. Geometry: compose rect, triangle "
                 "and circle with side or angle labels. Word problems: countable objects, one id each.",
        motifs={"fraction": "birthday cake", "sharing": "pizza", "counting": "red apple",
                "money": "coin", "measuring": "straight ruler", "angles": "triangular ruler",
                "probability": "game die", "time": "alarm clock", "weight": "balance scale",
                "calculation": "abacus"},
    ),
    "biology": dict(
        label="Biology",
        views="Prefer story for organisms, food chains and life processes; graph for explicit "
              "classification or concept maps.",
        guidance="Food chains: one picture per organism, arrows from food to eater labelled with the "
                 "teacher's verb. Life processes such as photosynthesis: the organism plus labelled "
                 "inputs and outputs (sun, water drop, cloud of gas). Cells and microbes: simple schematic "
                 "shapes, never claim scale.",
        motifs={"producer": "seedling", "plant": "herb", "tree": "deciduous tree", "sunlight": "sun",
                "water": "droplet", "herbivore": "rabbit", "predator": "fox", "bird of prey": "eagle",
                "insect": "cricket", "pollinator": "honeybee", "microorganism": "microbe",
                "genetics": "dna", "lab": "microscope", "decomposer": "mushroom"},
    ),
    "geography": dict(
        label="Geography",
        views="Prefer story with the prepared map for places and routes; explain for processes "
              "such as erosion or the water cycle.",
        guidance="Places come from the lesson kit and are shown on a schematic map with approximate "
                 "coordinates and no borders. Landforms and climate: one picture per feature. "
                 "Never draw country outlines or claim exact distances.",
        motifs={"volcano": "volcano", "mountain": "snow-capped mountain", "desert": "desert",
                "island": "desert island", "sea": "water wave", "snow": "snowflake",
                "storm": "cloud with lightning and rain", "navigation": "compass",
                "world": "globe showing asia-australia", "park": "national park"},
    ),
    "history": dict(
        label="History",
        views="Prefer story with objects of the period and the prepared map for journeys; graph "
              "for causes and consequences when asked.",
        guidance="Use objects authentic to the period and place, no anachronisms. Depict people as "
                 "anonymous roles (merchant, monk, soldier), never as real named individuals. Dates and "
                 "periods only as stated by the teacher.",
        motifs={"trade": "money bag", "coins": "coin", "writing": "scroll", "ruler": "crown",
                "empire": "classical building", "fortress": "castle", "warfare": "crossed swords",
                "defence": "shield", "caravan": "two-hump camel", "voyage": "sailboat",
                "cavalry": "horse", "cloth": "thread", "pottery": "amphora", "gems": "gem stone",
                "spices": "hot pepper", "tea": "teacup without handle", "religion": "red paper lantern"},
    ),
    "physics": dict(
        label="Physics",
        views="Prefer story for motion of real objects, explain for fields, waves and circuits, "
              "math for graphs of measurements.",
        guidance="Motion: move the same object over time; push or kick as a short impulse. Never state "
                 "values the teacher did not give. Schematic only, not to scale.",
        motifs={"ball": "soccer ball", "magnetism": "magnet", "electricity": "high voltage",
                "battery": "battery", "light": "light bulb", "heat": "thermometer",
                "machine": "gear", "space": "rocket", "orbit": "satellite"},
    ),
    "chemistry": dict(
        label="Chemistry",
        views="Prefer explain for particles and reactions, comparison for properties, story for "
              "lab demonstrations.",
        guidance="Particles: use particles or circles with labels. Reactions: reactants, arrow, products "
                 "with the teacher's names only. Lab work: equipment pictures.",
        motifs={"experiment": "test tube", "distillation": "alembic", "culture": "petri dish",
                "heating": "fire", "water": "droplet", "salt": "salt", "metal": "gear"},
    ),
}


def domain(key):
    return DOMAINS.get(key) or DOMAINS["general"]


def domain_prompt(key):
    """Compact subject guidance appended to model prompts."""
    d = domain(key)
    text = f"\nSUBJECT {d['label']}. {d['views']} {d['guidance']}"
    if d["motifs"]:
        text += " Picture hints (idea: picture): " + "; ".join(f"{k}: {v}" for k, v in d["motifs"].items()) + "."
    return text


def catalogue():
    return [{"key": k, "label": d["label"]} for k, d in DOMAINS.items()]
