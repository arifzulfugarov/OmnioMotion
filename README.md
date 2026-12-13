[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## Quick start for teachers

**With an API key, you can generate drawings directly in OmnioMotion.** You can skip ChatGPT, Codex and the JSON copy-and-paste step.

1. Open **Lesson prep** on the hosted board and enter your NVIDIA API key in **Your API key**.
2. Choose a subject and paste your narration or upload a text script.
3. Click **Prepare script** to generate the artwork and timed drawing cues.
4. Review the cues, then click **Start script**. Use **Next cue** to reveal each drawing at your own pace.

**Draw with Codex** is a separate, optional workflow for importing drawings. To try the board without a key, choose **Try seed demo** → **Start script** → **Next cue**.

Use a deployment you trust. The server receives your key and lesson for generation. Click **Clear key** when finished.

## Developer setup for the original source project

Run locally (PowerShell: use `$env:NVIDIA_API_KEY="..."`):

    export NVIDIA_API_KEY=your_key
    python app.py          # then open http://localhost:8080 in Chrome

Deploy to BoxLite Cloud:

    pip install boxlite==0.11.0
    export BOXLITE_API_KEY=your_key NVIDIA_API_KEY=your_key
    python deploy.py

Never put keys in the code or in GitHub.
Not yet verified: the NVIDIA model call and the BoxLite deployment (both need your keys).
Speech uses the browser's recognition; NVIDIA speech-to-text is a later step.

## Teach from a script

1. Open **Lesson prep** and choose a subject. Upload a UTF-8 .txt or .md file or paste narration (up to 20,000 characters).
2. Choose **Prepare script**. The server sends the text to the configured model to prepare artwork, then asks it for up to 60 ordered cues. Check the preview for missing drawings or poorly timed phrases.
3. Choose **Start script**, then **Start teaching** for the microphone or enter narration in the text field. The next phrase appears above the board. **Next cue** plays it manually.
4. Choose **End lesson** to stop recognition and reload the saved workspace. The script, generated kit, cue position and temporary boards live in the tab's memory. Refreshing also discards them. Separately saved freeform boards, kits and PDF context remain available. This does not control retention by speech or model providers.

Playback uses the illustration board. It matches words in order, ignoring case and punctuation. Exact interim matches can draw before a sentence ends. If a final transcript matches a phrase of at least three words within the next two cues, the board catches up with the intervening drawings. Speech revisions cannot undo a drawing. Use the manual button for paraphrases or missed phrases. Off-script speech does not invoke the model. Choose **Prepare visuals** instead for freeform teaching.

Preparation takes an additional model call. The browser preloads pictures and dispatches scripted actions locally, including motion, travel, links, highlights, state changes and fractions. Missing artwork falls back to text. Browser speech recognition may still require a network connection.

## Code map

| Responsibility | Files |
| --- | --- |
| HTTP, model access and freeform planning | `app.py`, `director.py` |
| Subject guidance, artwork and kit construction | `domains.py`, `capabilities.py`, `prep.py`, `visuals.py` |
| Script prompt and validation | `storyboard.py` |
| Cue matching and temporary session | `cue-track.js`, `script-session.js` |
| Browser input and freeform turns | `controls.js`, `speech.js`, `live-turns.js` |
| Boards, snapshots and undo | `boards.js`, `board-state.js` |
| SVG rendering, motion and kit placement | `story-board.js`, `story-art.js`, `story-motion.js`, `prep.js` |
| Canvas, graphs and built-in tours | `lesson.js`, `graph.js`, `tours.js` |
| Static file allowlist and deployment | `assets.py`, `deploy.py` |

Browser files are classic scripts sharing a global scope. Keep their load order in `index.html`. To add an animation, extend the prompt and validation in `storyboard.py`, then handle the action in `script-session.js` or `runStep` in `story-motion.js`. New lessons use data and require no code edits.

Run the offline suite from the project directory.

    python3 -m unittest
    node test_script.cjs
    node test_prep.cjs
    node test_solar.cjs
    node test_water.cjs

## Artwork
OpenMoji (https://openmoji.org), CC BY-SA 4.0. art.json is adapted from it and shared under the same licence.

## Teaching with Auto
Leave Auto selected and speak or type. The Visual Director selects Illustration,
Simulation, Concept graph, Comparison or Mathematics, then draws and updates
the lesson memory. The dropdown can override the next explanations until you
select Auto again. Examples are local and open a fresh board if needed.
Try “The Moon revolves around Earth”, “Make it slower”, then “Compare their sizes”.
Use Undo or say “go back” to restore the previous turn.

## Lesson prep (subjects and lesson kits)
Open **Lesson prep**, choose a subject (Mathematics, Biology, Geography, History, Physics,
Chemistry or General) and describe the lesson, for example "I will talk about the Silk Road,
its path, silk, tea, spices and religions". **Prepare visuals** asks the configured model once for
a lesson kit: the things you are likely to name, the words you might use for each, a picture
for each, and for geography or history approximate places and a route. Pictures come from the
bundled library; anything without one gets a sketch generated once during prep. Review the list
and remove what you won't teach. The kit is saved in this browser and kept by New lesson.

While teaching, a sentence that names kit items draws them instantly from the prepared artwork.
Each turn then makes one model call that directs and draws together, using the kit to understand
misheard words (for example "Chan gun" for Chang'an). The model can reveal places, add a place
that is missing from the kit (with approximate coordinates), draw routes, put pictures at places,
and move actors along a route. Kit places appear only once you name them, and links only once
you state them. With a prepared lesson, turns take about 3 to 10 seconds with the default model.
Map points are model-suggested coordinates; check them in the review list. No borders are drawn.

Prep also runs a rules agent. It reads the plan and the finished kit against the board's capability
catalogue (`capabilities.py`: objects and actions, plus optional map, divisible wholes and physics),
switches on the capabilities the lesson needs, and writes short rules for this lesson, such as which
kit id stands for which idea and how it changes. The rules appear in the prep dialog and can be edited.
For a lesson about one system whose parts sit at fixed positions (a body, a plant, a cell, a machine), prep
also drafts a **layout**: an outline with each part drawn at its place, the order things move through it, and
the "mover" that travels. Parts appear when the teacher names them, and the mover travels through them; the
browser does both instantly from the prepared kit, before any model call.

Live turns use a fast model (`LIVE_MODEL`, default `nvidia/nemotron-3.5-super-vl-120b-a12b`) with a short
prompt and schema-shaped JSON output (`response_format: json_schema`), about 1-2 s per sentence. If it has not
started answering within `LIVE_FIRST_TOKEN_S` seconds (default 6), the turn falls back to `MODEL`. A live turn is
never retried: valid operations are shown at once, and pictures missing from the library are sketched
afterwards through `/api/art` without holding up the lesson. Sentences that queue up while the board is
busy are sent together as one turn. Lesson prep keeps using `MODEL`.

For anything no fixed capability covers, the agent defines lesson **states**: a concept that changes
(ice → water → steam, seed → sprout → plant) gets ordered states with a picture each and the phrases
that signal them, and the board changes that same object when the teacher describes the change.
The agent can also merge concepts that are only parts or forms of another (a slice of the pizza).
The live prompt is assembled from the generic catalogue, the selected capabilities, any states and
these rules; no lesson topic is written in the code. Without a prepared lesson every capability is offered.

Subject packs live in `domains.py`: preferred views, drawing guidance and picture hints such as
fractions as cake or pizza slices. Without a kit, the built-in food chain, solar system and
water cycle demos in `tours.js` run as before.

Tests: `python3 -m unittest test_prep test_visuals` and `node test_prep.cjs`.

## Shared lesson memory
The browser saves one lesson per origin under `livepen.teaching.v1`.
Open Agent memory → Open earlier work to load a copy of a previous Story,
Explain or Graph workspace. The old storage entries remain untouched.
The Agent memory panel shows the summary, remembered objects and recent narration.
The drawing request includes this context. Avoid sensitive narration on shared devices.
The saved story includes text and drawing data, without audio or API keys.

- Type `clear` to empty the canvas while keeping the story, or `remove Max` to hide Max.
- Undo restores the previous canvas and memory together for up to 20 turns in the current page session.
- New lesson clears all saved boards, shared memory and undo history.
- Memory keeps up to 12 recent inputs and 40 entities. The drawing model is prompted
  to summarize older narration after eight inputs. Summary quality depends on model output.

## Sketchbook artwork
Eight original illustrations in sketchbook.json take priority over OpenMoji.
Their outlines are generated offline with Rough.js 4.6.6 (MIT, roughjs-LICENSE.txt).
To rebuild after editing sketchbook.cjs, run `node sketchbook.cjs` with that
version of roughjs installed. Running the app only requires the generated JSON.

Illustration animates character parts and supports walk, run and hop on move operations.

## Simulation
Select Simulation and try the Examples menu. These examples run locally without a key.
Select an example to open a diagram (Undo restores it). Speak or type
follow-ups using your configured model. Pause freezes lesson motion while you teach.
The p5.js board uses Canvas 2D and accepts structured drawing operations only.
It supports shapes, connected boxes, schematic plots, fractions, particle flow and
nested orbits. Check generated explanations before class. Motion is illustrative,
without a physical simulation or quantitative scale.

The vendored p5.js 1.11.3 library is distributed under the LGPL (p5-license.txt).
Source: https://github.com/processing/p5.js/tree/v1.11.3

## Graph mode
Select Concept graph for a directed concept map. Try Examples → Water cycle or describe
relationships. Click a concept to isolate its immediate connections, then click
again or click the background to reset. Pause stops the flow along arrows.
Dagre 1.1.5 handles layout
locally (dagre-license.txt). Short labels and small graphs work best.

### Teaching one step at a time
Auto follows the narration. Try “Today we are talking about food chains”,
“Imagine grass”, then “Grass is eaten by a grasshopper”. A topic can be
remembered without changing the drawing. Pauses after phrases such as
“is eaten by” wait for the next input. Ask explicitly for a complete example
when you want the agent to fill in the steps. The local pause rules and
illustrated feeding labels are English. Other phrasing depends on the model.


## Lesson boards
Use + Board to keep the current drawing and open a blank board. Use the board
menu, arrows, or “go to board 2” to revisit a drawing. All boards share memory.
Auto keeps the active board as a single composition for related teaching moments. Changing the view rebuilds that
board in place. Undo restores the previous version. Use Overview to see saved subjects
and their explicit links across boards. Click a subject to focus, zoom to inspect,
and close the map to continue teaching. Matching ids and labels share a node.

## Illustration sequences
The agent can schedule up to 16 timed steps per response, including simultaneous
actions. The browser resolves positions from object bounds and target ids.
Stop cancels the turn. Gestures are schematic, and artwork still comes from the
existing illustration library. Actions are not a physical or anatomical simulation.

## Narration and readability
New concept labels and link labels in illustrations, simulations and graphs are
checked against the current utterance and visible objects. Use short, explicit
phrases. Paraphrases may be skipped. Math and comparison rows use their own
formats. To ask for elaboration, say “Show the complete diagram of …”.
Connected diagrams use automatic routing with separate spaces for icons and
labels. Spatial simulations such as orbits retain their own positioning.

## Visual Director
Paste a lesson into the input and press Enter. Each sentence is queued separately.
Open Visual Director to see the action, topic, objective, cue and view.
The director uses the configured model. Listening and holding need no artist call.
Existing actors can execute validated Director steps directly. Other drawings use a second model call and at most one retry if no usable visual command was produced. Long scripts may
take longer, use more tokens and hit provider limits. Local topic filters run first.
Actions use the current object ids. Story movement can continue while the next
sentence is processed. Stop clears the queue and stops movement. New lesson
clears all saved boards. The director can request a new board for an unrelated
lesson. Use Undo to return to the last saved teaching moment.

## Lesson PDF
Choose Lesson PDF, select a text-based PDF and enable context. Live Pen indexes
text locally and sends up to three matching excerpts per teaching turn to the
configured model. Check Visual Director for the matched page numbers.
Text is background context only. The artist draws from spoken instructions.
No images or PDF pages are rendered on the board. No OCR is performed.
New lesson retains context. Remove PDF clears the local text index but does
not retract previously sent passages. Uses bundled Mozilla PDF.js 5.6.205
under Apache 2.0 (pdfjs-LICENSE.txt).

### Live illustration

In Illustration mode (also available through Auto), the Director can identify new
subjects by a phrase from the current speech and assign each a stable ID. The
artist can compose a subject from local Canvas shapes when an exact icon is
unavailable. The browser keeps the geometry with the board and sends only a
compact object description on later turns. Missing planned subjects get one
repair attempt before a partial drawing is reported. Geographic outlines need
verified boundary data, which is currently unavailable.

Run the offline regression cases with `python3 -m unittest test_visuals`.


## Running locally

The current version requires an authenticated Codex CLI installation. OpenAI API support and isolated sandbox environments are planned.

## Our vision

Make complex ideas easier to understand by connecting what children hear with what they see. Technology should support teachers, not replace them.

## License

OmnioMotion's original source code is licensed under the
[MIT License](LICENSE).

Copyright © 2026 OmnioMotion contributors.

Third-party libraries and artwork retain their respective licenses.
OpenMoji artwork and its adaptations are licensed under CC BY-SA 4.0.
