# Bring your own room

The viewer accepts a local, self-contained Blender export through **More → Open a Blender model**. It reads the file in memory. The sample apartment and a personal model are separate. Use a copy of a file you own or have permission to work with.

## Make a starter

From the source directory, run this in a shell with Blender on your path.

```sh
blender --background --factory-startup --python-exit-code 1 --python examples/room.py -- example.glb
```

[The example](examples/room.py) builds an invented one-level room. Its couch and table are replaceable, and two camera positions are available. The script requires a fresh background process and an unused filename.

## Author a scene in Blender

Work in meters with the walking floor at Z = 0. Use the standard glTF Y-up conversion. Before exporting, apply scale to your display meshes and give objects the following names. For an existing reconstruction, keep the authoring scene untouched and make a separate export copy.

| Object name | Meaning |
| --- | --- |
| `ES_FLOOR` | A single visible floor mesh. The top surface is the walkable region. |
| `ES_WALK` | An optional hidden navigation mesh. If supplied, this replaces the floor as the walking surface. Cut holes for stairwells or inaccessible areas. |
| `ES_BLOCK_Wall01` | An obstacle proxy. Use one narrow box per wall segment and leave the doors open. Each proxy becomes an invisible, axis-aligned obstacle. |
| `ES_VIEW_Entry` | A camera above the walkable surface. Add others like `ES_VIEW_Window`. The first exported view starts the tour. |
| `ES_SLOT_sofa_Lounge` | A replaceable piece. Group cushions, legs and upholstery under one parent with this name. |
| `ES_LEAVES_Canopy` | An optional deciduous mesh. It changes tone and hides in winter. Keep branches separate. |

Choose one of `sofa`, `chair`, `coffee`, `dining`, `bed` or `rug` after `ES_SLOT_`. The last part becomes the label in the picker. Do not nest replaceable groups. Model the piece facing Blender local -Y. Align furniture to the room axes. The viewer measures the group bounds in world space, preserves its footprint and snaps the facing direction to the closest quarter turn. To override the facing direction, add a numeric custom property `estateYaw` with a Y-up angle in degrees.

Use inexpensive preview materials. Bake procedural patterns to embedded base color maps where the look depends on them. Check normals, avoid coincident faces, and lower the polygon count on hardware, stems and upholstery far from the route. Use embedded PNG or JPEG maps. Include punctual lights if you want a warm nighttime source.

## Export

1. Choose **glTF 2.0** in Blender and select binary **GLB**. Include cameras, lights and any custom properties. Keep the named navigation geometry in the export.
2. Use the standard uncompressed mesh format. The small viewer has no external decoder downloads. Keep the file under 256 MB and below five million triangles. A few hundred thousand triangles is a better starting point on a phone.
3. Open the project in Estate Studio. Try each camera, check door clearances, cross the room using the floor map and swap a piece of furniture.
4. If you can walk through a wall, inspect the walk surface and add or adjust its blocker. If a doorway is blocked, keep enough space for the camera body. Test the actual path after every layout change.

## Scope

This is a single-level preview. A camera's position and direction transfer, while the viewer adjusts field of view for the screen. The guided walk connects reachable camera positions over the walk surface. The live clips use a small camera pan, so light is easy to compare. A GLB does not automatically provide a floor plan, site orientation, surveyed scale, or a path-traced film.

Live lighting follows an illustrative daily cycle. Night depends on the light sources you add. Imported cameras and replacement furniture stay in the browser session. The user can reselect the same model to reopen preferences stored in that browser, subject to its storage settings. Existing GLB and video files are read only.
