<div align="center">

# Estate Studio

**Which version of this room would you want to walk into?**

[Open the demo](https://mykolas-perevicius.github.io/estate-studio-playbook/) · [Download the offline viewer](https://github.com/mykolas-perevicius/estate-studio-playbook/releases/latest/download/Estate-Studio.html) · [Get the production prompt](MEGA_PROMPT.md)

[![The Estate Studio film picker showing the original Cedar House sample](art/watch.png)](https://mykolas-perevicius.github.io/estate-studio-playbook/)

</div>

Look at the same room early in the morning and just after sunset. Trade a low linen sofa for an olive one. Walk to the window. Keep the shots you like and run the finalists against each other.

Estate Studio is an MIT-licensed viewer and production playbook for architectural visualization. The demo opens on **Cedar House**, an invented apartment built entirely in code. You can also open videos or a Blender model from your device.

## Try it in a minute

1. **Watch.** Press ↑ to keep a cut and ↓ to pass. Undo with U. Keep more than one and your shortlist goes to a final round.
2. **Light & seasons.** Pick a viewpoint. Compare summer and winter at 5 p.m., then move the clock past sunset. The sky, sun, trees and lamps change together.
3. **Walk through.** Drag to turn, click a clear floor area to walk or use W A S D. Tap a sofa or table to try another design. Use the map to cross the apartment, or start the guided walk.

| Winter night | A different layout |
| :---: | :---: |
| ![Same window in winter at night](art/night.png) | ![Changing the sofa in the live scene](art/furnish.png) |

## Bring a project

| Starting material | First step |
| --- | --- |
| Video files | Select **Library → Add videos**. Compare cuts without uploading them. |
| A Blender scene | [Name the walking surface and furniture groups](ROOMS.md), export a single GLB and open it from the menu. |
| A folder of photographs | [Copy the full production prompt](MEGA_PROMPT.md) into a local coding agent with access to your files and renderer. |
| No source material yet | Open the sample and try the different hours, seasons and furnishings. |

**The browser and the offline renderer do different jobs.** The live 3D room uses Three.js. For photographic film work, the playbook guides a separate reconstruction and Cycles workflow, with camera matching, lighting tests and verified delivery. Photos alone do not establish a complete floor plan. The viewer does not automatically reconstruct a house from images.

Changing a live layout never rewrites a movie. Imported videos stay in the current session. Browser preferences are stored locally where available. The downloadable HTML contains its own demo, code and textures. No account, API key or hosted model is required.

## Run from source

Use Node 22 and a WebGL 2 browser.

```sh
git clone https://github.com/mykolas-perevicius/estate-studio-playbook.git
cd estate-studio-playbook
npm ci
npm test
npm run build
npm start
```

Open [the local viewer](http://127.0.0.1:4173/). For a portable copy, open `dist/index.html` directly. The small development server serves only the built page.

### Windows app

After the web build, use PowerShell on Windows x64 with .NET Framework 4.8 and the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/).

```powershell
.\desktop\build.ps1
& '.\dist\win-x64\Estate Studio.exe'
```

The script downloads a pinned WebView2 SDK package, checks its SHA-512 and builds an ordinary desktop window using the same viewer. No installer or administrator access is needed for the app itself.

## Why light comes first

More samples can clean up noise. They cannot move a vase off the rim of a sink, give a curtain its missing folds or turn off a daylight source that stayed on at midnight. Test one short, repeatable camera move and spend the next block of render time on the most visible problem. The [production prompt](MEGA_PROMPT.md) includes a 16× working budget, a 32× limit, and a way to measure whether the extra time helps.

## Contribute

See the [code map and review checklist](CONTRIBUTING.md) and [privacy notes](SECURITY.md). Use original test fixtures. Please keep client homes, private photographs and personal information off the issue tracker.

[MIT license](LICENSE) for the original code and documentation. The bundled viewer retains the [Three.js license](https://github.com/mrdoob/three.js/blob/r180/LICENSE). Microsoft components are subject to their own terms. Bring media you have permission to use.
