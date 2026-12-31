# Cedar House opening frames

These four AVIFs are renders of the bundled fictional scene. The camera poses
come from `Space.clip(i / 4)` in `src/space.js`. The eight small WebPs in
`../cuts` are previews of the sample lighting cuts. Both sets are included
in the offline HTML by `scripts/build.mjs`.

When changing the scene, furniture defaults or camera path, regenerate these
assets together. To match the opening renders, use the default layout, summer
at 13:00, a 960 × 800 drawing buffer, a 62° vertical field of view and the
normal postprocessing pass. Capture each frame from the WebGL canvas before
the next animation callback. Encode each as a still AVIF (AV1, CRF 31,
4:2:0). For the preview strip, capture the center of each default cut at
49% of its duration in demo shot order and encode at 144 × 100 as WebP.

The viewer crops the wide renders using the live camera's perspective.
Screens that need more source pixels, edited layouts and different lighting
use live renders. The app never fetches these files at runtime.

After building, run `python tests/phone.py chromium` with Playwright and a
display to check both resolutions. Run `python tests/opening.py` with
`TRACE_DIR` set to save the opening frame traces.

The first-paint preview on high-density phones uses `portrait.avif` when
the original opening frame is too small. It is the same default pose at
1040 × 1100 with a 61° vertical field of view, encoded at CRF 46. The
viewer checks the crop against the 80% resolution floor. This image is
only shown during startup and is never substituted for a custom room.
