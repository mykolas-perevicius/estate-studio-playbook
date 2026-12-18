# Working on Estate Studio

Small, visual changes are especially welcome. Open an issue with the view, hour, season, screen size, operating system and what you expected to see. Use the invented sample or an original test fixture. Please keep real listing media, addresses, access keys and personal project folders out of issues and pull requests.

## Development loop

Use Node 22 or another supported Node version.

```sh
npm ci
npm test
npm run build
npm start
```

The development viewer serves just the built HTML on loopback. Rebuild and refresh after a change. On Windows, the optional native shell uses the same HTML. See the [README](README.md).

- `src/main.js` owns the review state and controls. Keep the first interaction simple.
- `src/ranking.js` implements an immutable ballot. Keep all-pass, all-keep, undo and late arrivals working.
- `src/cues.js` relates chapter positions to the source camera clock. Test both sides of a cut and a film with no chapter data.
- `src/space.js` owns camera movement, pointer picking and substitutions. `src/navigation.js` implements the clearance mask and route search.
- `src/demo.js`, `src/atelier.js` and `src/daylight.js` build the invented home, fixtures, furniture and light.
- `src/import-room.js` reads a self-contained Blender export. Reject external references. `src/model.js` is an optional adapter for a locally hosted, preprocessed scene with baked lighting.
- `src/verify.js` exercises the finished interface in a disposable Windows test profile. It only runs when the native shell starts in check mode.
- `desktop/` contains the Windows source and build script. Keep the browser version usable without it.

For a visual change, review an afternoon and a night scene at desktop and phone width. Try a route around a chair, replace the chair and undo. Verify that one round with no keep votes can be restarted and a round with several positive votes reaches a favorite.

## Releases

Release the invented demo only. Build it in a clean directory. Inspect every output path before publishing, verify the license notices, and check that the page does not need a private server. Do not package a personal browser profile or raw project directory. Verify the downloadable HTML against the release checksum.
