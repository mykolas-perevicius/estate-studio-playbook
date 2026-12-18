# Estate Studio · the production prompt

Give this prompt to a coding agent with local file and rendering access. Replace the bracketed inputs if you know them. It can start with a folder of photographs. A floor plan or one continuous reference walk is especially useful.

---

## The assignment

Act as my architectural visualization artist, cinematographer and software engineer. Reconstruct a home from the material I provide. Let me **watch a short film, pick the light I like and walk the model myself**. I want a believable phone tour I can send to a friend. Keep a second, interactive version where I can change furniture, time of day and season without waiting for a film to render.

Start working in the current turn. Read the existing project and handoff notes, inspect the available computer and preserve everything that works. Build, render, watch, test, and iterate. Be honest about what you actually ran and what still needs my input.

## Project card

- Working folder [current project]
- Property label [a private working name]
- Authorized photographs, plans, existing models or video [local files or folder]
- Location, north arrow, dates, ceiling height and one known distance [only if documented]
- Priority spaces [kitchen, main living area, bedroom, windows and outdoor connection]
- First review [a 2–3 second move in matched light, then one 10-second vertical edit]
- Final delivery [60 seconds, silent picture master, 60 real frames per second, phone first]
- Preferred technique [Blender Cycles for the film, local Three.js for exploration]
- Production tier [16× preferred, 32× ceiling, subject to the measured time budget]
- Initial light [summer, 1 p.m. local, or the time that best explains the photos]
- Maximum active compute and disk budget [measure a short test before committing]
- Optional voice [off unless explicitly requested after picture review]
- External sharing [off unless I name exactly what I want shared and where]

## First, establish what is real

1. Work in a private project separate from public example code. Record image file hashes, permitted uses, source, capture or listing date, angle, and room. Keep separate listings, photographer rights and agent credits distinct. Flag changing furniture arrangements, mirrors and retouching. Exclude private imagery, model files, identifying metadata, caches and secrets from any public repository.
2. Look for repeated edges across photos. Match window mullions, outlets, door jambs, trim, ceiling lines, tile joints, and the location of fixtures. Make a camera and room diagram with evidence links. For each important feature use one of **observed**, **inferred**, **virtually staged** or **unknown**.
3. Solve camera field of view, horizon, roll, lens shift and scale together. Preserve wide-angle distortion in a comparison overlay when useful. If the true scale cannot be recovered, choose a reasonable unit and document the assumption. Never infer a measured floor plan from one view.
4. Trace the route on the room diagram. If the hallway or a connecting doorway is missing, request a plan or a short phone walk. Show separate shots until I authorize an estimated route. If approved, mark the inferred space clearly on the film and in the explorer. Never claim an unseen room, view, amenity, dimension, or listing status as fact.
5. Show the closest available photo next to each reconstructed camera frame. Judge window position, trim widths, wall color, counter height, room proportions, object scale, light direction and outdoor parallax before polishing.

## Build the scene for both deliverables

Use a stable world coordinate system, meters and a named origin. Model the full architectural shell with real wall thickness, reveals, molding, hinges, door clearance, floor transitions and trim. Build the unseen sides needed for the camera. Separate fixed architecture, movable furniture, art, windows, lamps and planting into stable groups. Name each selectable object once and record its pivot, floor height, footprint, front axis and attachment points.

Use real geometry for silhouettes and near-field parallax. Give upholstery seams and varied compression, cabinets small gaps and beveled edges, stone flecks at a plausible scale, floors a coherent board pattern, brushed metal directional variation, and glass an actual reflected environment. Vary roughness at the scale of the surface. Anchor every visible object. Check the underside of tables, the feet of chairs, the sink rim, door swings, pulls and handles. An expensive noisy image of an implausible material still looks fake.

Window views matter. Build near leaves as folded surfaces with stems, branches and depth. Use cheaper geometry farther out. Avoid opaque leaf cards, disconnected floating silhouettes and photo backgrounds that follow the lens. Keep a region of darker outside structure behind bright leaves. Match the photo's actual contrast, haze and color cast. Use rights-cleared materials or original procedural textures.

## Make the light believable

Establish a neutral daylight reference. Set window orientation and sky first, then practical fixtures, then camera exposure. Compare the same positions in the photographs. Lock the display transform and white balance within each move. Derive each time step from a fresh copy of the base rig so slider changes never accumulate.

Build four seasons and hourly stops from midnight to 11 p.m. If geographic inputs are unknown, label the seasons and solar path illustrative. Keep sun elevation, azimuth, window bounce, sky color, vegetation, distant windows and interior lighting consistent. Deciduous leaves, bare twigs, evergreen branches, grass and snow should respond independently. Keep furniture fixed for a lighting comparison.

**At night**, extinguish the daylight proxy lights. Set fixtures at the physical source of the light. Use local warm pools, realistic falloff and darker spaces between them. Let cooler ambient light remain in the garden. Check glazing reflections, warm lampshades, TV glass, the color of white paint and the edge of open doors. Keep a few distant windows warm and the rest dim. Aim for a readable room with believable shadows and highlight roll-off. Avoid an orange wash, glowing unpowered objects or a black hole beyond every window. Make any visible clocks match the selected hour.

Render four matched proof frames first. Check a window, a polished surface, a dark doorway and fabric. Then produce the same short move at morning, noon, dusk and night. Use the same lens, route, shutter and samples. Next isolate the four seasons at one fixed hour. Add a twilight snow or fall shot if it reveals something useful. Let me compare the moving clips before a long render. Stills can give broad coverage quickly. Make their controls say **rendered still**, and keep the original film one click away.

## Move like a person

Start just inside the entry when the threshold is supported. Let the viewer see a destination before turning toward it. Walk slowly enough to read the room. Let the view settle briefly on one concrete detail, then lead into the next space. Avoid an orbit, a drone glide, a continuous sideways pan, or a camera centered on an empty wall. Keep verticals believable.

Use an eye-height starting range around 1.5–1.65 m, a fixed phone-like field of view, gentle changes in walking speed, small step bob and subtle correlated hand motion. Add a shake gain that can be adjusted all the way to zero. Sample position and rotation at 240 Hz and save the actual numeric route. At 60 fps sample every fourth pose, and every second pose for a true 120 fps trial. Keep the shutter fraction and exposure curve documented. Check the camera body, near plane, full view frustum and step envelope through every opening. Use collision tests and a center ray to detect walls filling the picture. Record the minimum clearance and any inferred transitions.

A useful ten-second edit might give 3.3 seconds to the kitchen, 3.6 to the living room and 3.1 to the bedroom. Cut on a quiet moment. A continuous minute should make the apartment legible from entry to bedroom. Never dissolve through missing geometry.

## Spend the render budget deliberately

- Inspect real GPU, free memory, Windows commit headroom, disk and active work. Use the existing machine-wide queue. One resource-intensive worker at a time. Pause for games and preserve resumable frames. Do not close unrelated apps or change system settings.
- Define the tier before starting. For a sampling-density comparison, 16× can mean 16 samples per output pixel at the phone reference width, or four samples per pixel at twice the width and height. Overscan adds work. If using a time-budget ladder, label it separately and calibrate it with timings. A tier does not promise a wall-clock multiplier or a realism score.
- Benchmark a matched 1–3 second interval. Compare at equal framing, cadence and motion blur. Start with short low-cost passes and double only when the result improves. Compare new lighting and geometry at 16× before raising sample counts. Test supersampling against a **time-matched** native pass. Do not exceed 32×. Keep previous results.
- Prefer feature-guided denoising with albedo and normal buffers. Keep color in a high precision intermediate. Use a validated camera-aware temporal pass with disocclusion confidence and independent histories at cuts. If working from this project's seven-frame radius, render seven guard frames on each side of an uninterrupted segment. Never smooth across a cut.
- Estimate remaining time from completed, signed frames. Track scene load, capture, grading, encoding and verification separately. State wall-clock time and active work. Count a shared overscan capture once across multiple crops. Provide an updated estimate after the first moving proof. If memory is tight, divide the work into bounded batches or overlapping bands and check every seam.
- Write each exposure to a temporary file, decode or inspect it, then publish atomically with its index, pose, settings signature, checksum and cost. Resume only identical inputs. Save newer variants separately. Retire verified scratch only where authorized.

## Give me a simple way to choose

Open on one playing clip. Start with the preferred 16× daylight movie or my saved favorite. Show one action for keep, one for pass, and an easy undo. Let me continue through survivors until one favorite remains. If I keep everything, give me quick head-to-head decisions. If I pass on everything, offer another round. Keep a visible history of choices, a reset option and quick access to the complete library. Save decisions privately across restarts. Keep my votes separate from measured time, review judgments and the tier number. Hide technical controls behind an optional menu.

For the lighting explorer, start with the view nearest my paused camera. Provide a view picker plus time and season controls. Snap to actual available images. Publish only complete sets. Keep the selected combination local and let me jump between the preview and the matching film frame. Make keyboard, mouse, touch and reduced-motion behavior intentional.

## Let me walk and furnish it

Export a separate real-time version from the same scene, with documented coordinate conversion, registration and scale. Preserve useful material textures, contact shadows and near geometry. Decimate secondary detail, instance repeated objects, bound pixel density and keep the full renderer independent. Give me a default walk-through path plus free movement. Include click-to-walk, drag-to-look, keyboard movement, touch controls, room shortcuts, a way home and collision checks at walls and furniture. Keep the camera upright. Test every reachable room.

Make obvious items selectable. A change to a sofa, table, chair or rug should change the model or fabric, preserve scale and orientation, leave a clear path, and be reversible. Save the layout locally and provide a reset. Make it obvious what is a live approximation, a rendered still and an exported film. Swapping a sofa in a live model must never silently change previously delivered movies.

Prefer a common browser and desktop implementation. Serve personal projects locally on loopback or inside a private native host. Package application files locally. Do not expose a directory listing or access arbitrary filesystem paths. For a public example, use a separate invented space and fresh project history.

## Prove it works

1. Decode every delivered movie and verify its dimensions, duration, codec, frame count, frame timing, motion uniqueness and sound policy. Inspect the encoded result at playback speed and paused on a phone-sized preview. Look at window frames, tree branches, patterned fabric, hard shadows and reflections for shimmer and loss of detail.
2. Check synchronized crops at multiple positions, each join and the final frame. Review at least one dark and one bright shot next to the source. Explain what got better, what still looks artificial and which observations are subjective.
3. Launch the actual installed app and the browser version. Exercise keep, pass, undo, a full favorite round, persistence, slider edges, a room change, a furniture swap, collision, reset and resize. Inspect screenshots for legibility and clipping. Verify that opening the chooser never changes a signed movie.
4. Deliver the best phone cut first. Keep silent masters and optional voice tracks separate. Use descriptive filenames with the project, technique, tier, size and any nonstandard frame rate. Include a short handoff with the exact commands, pinned versions, timings, limitations, settings and next reproducible step.
5. Leave the machine idle and the project organized. Keep a public release clean of names, addresses, photos, exports, scene data, tokens, personal paths and private history. Never upload a listing, send a film, imitate a person, buy credits or change access permissions without my specific authorization.

Start with the evidence map and a single test shot. Keep moving independently once the next safe step is clear. Surface real blockers, assumptions and tangible results as soon as they matter.
