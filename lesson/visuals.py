"""Small, bounded drawing language for individual movable scene objects."""
import re

INSTRUCTIONS = """
You are the visual illustrator. Follow direction.subjects when present. For each new
subject use its id, quote as label and noun as draw. Reuse visible ids for later actions.
When rendering is sketch, include "sketch" directly in the add operation. Also use it
for unfamiliar objects or distinctive forms without a known icon. Compose a recognizable
silhouette, then a few defining details, back to front. No text, scenery, extra subjects
or invented factual boundaries. A map requires verified data. Never substitute a symbol.
""" + "{SKETCH_FORMAT}"
SKETCH_FORMAT = """Use 2-20 arrays in a local 100 by 100 square. Origin top left, y increases downwards.
Fill most of the square. Coordinates 0..100. Colors are #RRGGBB. Formats:
["oval","#387ACC",50,50,40,25] (center and radii)
["box","#387ACC",10,10,80,40,5] (left,top,width,height,corner radius)
["poly","#387ACC",10,80,50,10,90,80] (filled polygon)
["line","#203344",3,10,50,90,50] (width then point pairs)
["curve","#203344",3,10,50,30,10,70,10,90,50] (width, start, two controls, end)
The entire sketch moves as one actor. Use only visible features of this subject.
"""
INSTRUCTIONS = INSTRUCTIONS.replace("{SKETCH_FORMAT}", SKETCH_FORMAT)

def clean_sketch(parts, minimum=2):
    """The well-formed parts of a model sketch (at most 20), or None when too few survive.
    Diagram parts and outlines may be a single shape (minimum=1); standalone pictures need two."""
    if not isinstance(parts, list):
        return None
    good = [p for p in parts[:40] if valid_sketch([p, p])][:20]
    return good if len(good) >= minimum else None


def valid_sketch(parts):
    if not isinstance(parts, list) or not 2 <= len(parts) <= 20:
        return False
    for part in parts:
        if not isinstance(part, list) or not 5 <= len(part) <= 28:
            return False
        kind, color, *v = part
        if not isinstance(color, str) or not re.fullmatch(r"#[a-fA-F0-9]{6}", color):
            return False
        if not all(type(n) in (float, int) and 0 <= n <= 100 for n in v):
            return False
        if kind == "oval":
            if len(v)!=4 or min(v[2:])<=0:
                return False
        elif kind == "box":
            if len(v)!=5 or min(v[2:4])<=0:
                return False
        elif kind == "poly":
            if len(v)<6 or len(v)%2:
                return False
        elif kind in ("line","curve"):
            if not 0 < v[0] <= 12 or len(v)<5 or len(v)%2!=1 or (kind=="curve" and len(v)!=9):
                return False
        else:
            return False
    return True
