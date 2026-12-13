"""Public URL allowlist and files required in the deployment."""
SCRIPTS = """
p5.min.js dagre.min.js pdf.min.mjs pdf.worker.min.mjs
materials.js tours.js prep.js story-art.js story-motion.js graph.js teaching.js
boards.js lesson.js custom-board.js cue-track.js script-session.js story-board.js board-state.js
live-turns.js controls.js speech.js
""".split()
LICENSES = "p5-license.txt dagre-license.txt pdfjs-LICENSE.txt".split()

PUBLIC = {"/" + name: (name, "application/javascript") for name in SCRIPTS}
PUBLIC.update({"/" + name: (name, "text/plain") for name in LICENSES})
PUBLIC["/"] = ("index.html", "text/html; charset=utf-8")
PUBLIC["/.well-known/agent-card.json"] = ("agent-card.json", "application/json")

# deploy.py generates the public agent card separately.
DEPLOY_FILES = SCRIPTS + LICENSES + """
index.html app.py assets.py director.py visuals.py prep.py domains.py
capabilities.py storyboard.py custom_art.py seed-demo.json art.json sketchbook.json
""".split()
