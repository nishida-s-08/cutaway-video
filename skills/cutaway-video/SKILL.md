---
name: cutaway-video
description: Make a short 3D cutaway video that shows how something works, from one question ("how does a lock know its key?") or from the user's own STL file. Writes five lines of narration, builds the object in three.js, renders it with soft light and real materials, adds voice and captions, and exports an mp4. Use when asked for a 3D explainer, a cutaway, or a "how it works" video of an object, a machine, a product or a process. Not for editing footage, talking heads or realistic people.
---

# Cutaway video: one question in, one 3D video out

No stock models, no Blender. If the user has a 3D file of the thing, read "From an STL file" below first. Otherwise you write the scene as code; `long-exposure.js` draws each frame 48 times with the light, lens and time moved a little, which is what makes it look photographed.
Talk to the user, and write the narration, in the user's language.

## Before you start
1. Check: `node -v` (20 or later), `ffmpeg -version`, and that Google Chrome is installed. If something is missing, name it and stop. Do not install programs yourself.
2. Make a folder `cutaway-<topic>/` in the working directory and copy everything in this skill's `template/` into it (if the name is taken, add `_2`). Never edit `template/`. Run `npm install` there (three and puppeteer-core).
3. Read one example, the nearest to your subject: `examples/lock/` (a mechanism in a flat cut), `examples/moka/` (a round thing cut open, water, steam, flames), `examples/zipper/` (cloth, many equal parts, Japanese captions), `examples/musicbox/` (gears, a sound that follows the picture), `examples/cylinder/` (parts from an STL file, air). They are the quality to aim for.

## 1. The story: `story.json`
Five lines, 20 to 25 seconds in all. `{ "text": "...", "scene": "name", "hold": 0.4 }`, each scene name used once. `hold` is optional: seconds of quiet after the line. Give the last line 1 to 1.5.
- Line 1 asks the question over the whole object, already moving. Lines 2 to 4 show one event each. Line 5 comes back to the whole object and answers.
- One line = one thing to see. Aim for 10 words, 14 at most: a caption row holds about 22 letters and three rows cover the picture. Japanese: 28 characters at most, in phrases of up to 15 that end in 、 or 。, because captions break there.
- Write what happens, in order, the way you would say it to one person: who or what moves, then what that causes. Each line follows from the one before it.
  - Every line has a subject and a verb. Not "Inside, a Y shape." but "Pulling the slider bends the two rows apart."
  - Name the thing, not "it" or "the other side". Call the same part by the same word in every line.
  - Show a part first, name it after. Skip any term the viewer does not need.
  - The last line says the last thing that happens. No summary ("so that is why..."), no moral, no clever turn of phrase.
  - Read it aloud once. If someone hearing it for the first time would have to stop and think, rewrite it.
- Before you write, work out the real mechanism in numbers: which part touches which, how far each one travels, what stops it. Derive positions from those numbers in code, so parts meet because they must, not because you nudged them. For parts that must fit into each other, export their outlines and check in node that they never overlap (`scene.js` can be imported there if `document` is used only inside `build`).
- Facts you are not sure of go in the final report, marked "please check".

## 2. The scene: `scene.js`
```js
import * as THREE from 'three'
import { look, roundBox, rod } from './studio.js'
export const studio = { center: [0, 1, 0], radius: 8 }   // everything visible, and everything that casts a shadow, fits in this ball
export default function build({ scene, cam, at }) {      // at.name = { from, to } in seconds
  // build once
  // your time functions and a table of camera shots: see template/scene.js
  return (t) => {                                        // t in seconds. Move things, place the camera
    return { focus: 12, aperture: 0.1 }                  // distance that stays sharp, lens size
  }
}
```
**The function of `t` must depend on `t` only.** It is called dozens of times per frame, not in order, for motion blur. No `Math.random`, no clock, no counters, no "previous position". For scatter use `const rnd = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x) }`. Time everything from `at.<scene>.from` and `.to`, never from typed seconds, because the voice decides the lengths. Let the key event of a line happen at least 1.2 s into it, when the camera has settled. Everything has to be in `scene.js` or in other `.js` files beside it.

**Do not add lights.** `studio` sets them: `sun: { from: [x,y,z], power: 3, size: 0.09 }` (size: how soft its shadows are), `sky: { power: 2.6, top, side, ground, low: -0.35 }`, `exposure: 1`, `shadow: 3072` for finer shadows, `boxes` (the soft boxes metal reflects, `[x, y, z, width, height, brightness]`), `room: { wall: '#3a3b39' }` (what metal reflects between them).
**Metal shows only what it reflects.** If it goes black, raise `room.wall` and add a box on the side it faces: low `[0, -5, 9, 16, 5, 1.1]`, high at the back `[0, 9, -8, 14, 6, 2.2]`. A wide flat sheet of metal is one even grey: dish it slightly or give it a step.
The sky light is what darkens corners. A lamp, a flame or molten metal is a `MeshBasicMaterial` with a colour a little above 1, such as `new THREE.Color(1.7, 0.8, 0.2)`; it glows. Much brighter washes out to white. For arrows and markers use a normal material with some `emissive`.

Every mesh needs `castShadow = receiveShadow = true` (not glass, water, flames or thin overlay lines).

### Materials: always from `look`
`look.steel()` `look.brass()` `look.turned()` (fine rings from a lathe) `look.milled()` (a sawn metal face) `look.castIron()` `look.anodised(colour)` `look.painted(colour)` `look.matte(colour)` `look.wood(colour)`. Each takes `(colour, { roughness, along, ... })`; `along: 'x' | 'y' | 'z'` turns the wood grain or the brush marks to run along that axis of the shape (planks lying toward the camera: `along: 'z'`). For anything else: `worn(new THREE.MeshPhysicalMaterial({...}), { scale, colour, shine, bump, fine, grain })`, which adds patches of colour, uneven shine and fine bumps. `look.*` takes those options too, to calm a surface in a close-up: `look.milled('#ddd', { bump: 0.001, colour: 0.02 })`. Sizes assume an object about 5 units tall: build at that size.
- Very glossy things (roughness under 0.2) show the separate exposures as dots. Stay above it, clearcoat too.
- Wood on camera: build frames and mouldings from pieces along the grain, so no end grain shows.
- Cloth: draw the weave on a canvas, use it as `map` and `bumpMap`, and move it with `texture.offset` set from `t`.
- A cut face is a different material from the outside (`milled`, or the raw inside of the thing). That is what makes a cutaway readable.
- Two or three bright colours, only on the parts the narration talks about. Everything else keeps the colour of its material.
- Glass and water: `MeshPhysicalMaterial({ transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false })`. `transmission` is slow and noisy here, avoid it.

### Shapes
- Nothing has a razor edge. Use `roundBox(w, h, d, bevel)` and `rod(radius, height, bevel)` in place of BoxGeometry and CylinderGeometry; give `ExtrudeGeometry` a small bevel (`bevelSize: b, bevelThickness: b, bevelOffset: -b`).
- Turned parts (bottles, pins, knobs, wheels): `LatheGeometry`. Double a point in the profile to keep an edge crisp.
- To cut something open, make it in two halves at z = 0 and slide the front one away on screen. This one move explains more than any caption. The cut face is light in colour, with a thin rim of the outside material.
  - Flat things: a slab with the hollow in its outline.
  - Round things: write the wall as a closed loop of `[radius, height]`, then `turned(loop, { half: 'back' })`, `turned(loop, { half: 'front' })` and `cutFace(loop)`. The template does it. Curves need 15 points or more, or they look faceted.
  - No clipping planes: they leave paper-thin shells. (`import-stl.mjs` cuts the triangles themselves and closes the cut.)
- Water in a cut vessel: a flat front face just behind the cut (z = -0.012, opacity 0.65, darker toward the bottom), a half ring for the surface, a thin bright line where they meet. Derive all levels from one number, the volume that has moved.
- A long thing that runs past (a belt, a zip, a tape): keep the working part still at the origin and let the rest flow by. Rows of equal parts: `InstancedMesh`, with `frustumCulled = false`.
- A part that bends: morph targets, they work with `look`. Fast shaking: 30 Hz or more, the motion blur draws it.
- To point at an edge or a gap, lay a thin glowing tube along it.
- Your own geometry looks like chrome or goes black when its triangles are wound the wrong way.
- Put the object somewhere: a bench, a wall, a shelf. Large plain surfaces need planks, tiles or a seam. Run the table and the wall well past the picture, or black gaps show when the camera moves.
- Never place two faces at the same depth. Leave 0.01.
- Only three itself can be imported (nothing from `examples/jsm`).

### From an STL file
For something the user has designed: `import-stl.mjs` cuts every part through the middle and closes the cuts, `parts-in-scene.js` puts them in the scene. Read `examples/cylinder/`.
```
node import-stl.mjs part.stl y z     # cut square to y, z points up. Writes parts.js and prints a table of the parts
```
- **STL only.** For STEP, IGES or a CAD program's own format, ask the user to export an assembly as one STL file, in the assembled position, binary, fine. Do not install a converter.
- Choose the up axis so that a long thing stands upright, because the picture is tall. The longest side becomes 4 units. The file's middle becomes the origin and `z = 0` is the cut.
- The table lists the parts, largest first: corner, size, area of the cut. Match each number to a part by its size and place. If you cannot tell two apart, give them different bright colours, draw a still and look, or ask the user. An STL file has no names, colours or movement: **ask the user what moves, how far, and what drives it.** Do not guess for a real product.
- `import data from './parts.js'`, then `place(data.parts[2], { skin: look.painted('#8b979b'), cut: look.milled('#a3adb0'), back: still, front })`. `back` and `front` are groups. Slide `front` away to open the thing. A moving part goes in its own group: move the group.
- Give neighbouring parts different cut colours, or the picture is one grey area. Leave the part the story is about whole (`back` and `front` both its own group): a piston and its rings read better uncut.
- Millimetres to the scene: `(value - data.middle[n]) * data.scale`, with n = 0, 1, 2 for the picture's x, y, z. Use the sizes in the file for every distance.
- A spring: scale its group along its axis from the end that stands still. It squeezes the wire a little too, which only shows close up.
- A part that turns about an axis lying in the picture (a screw on its side) leaves the cutting plane as it turns: use `spinner`, which cuts it again for each angle. One that turns about z can turn with its group.
- "NOT CLOSED" or "CUT BROKEN" in the table: that part has gaps, and its cut may be missing. Draw it, and if it shows, ask for a better export. Parts that share an edge may come as one.
- Everything the STL lacks (a stand, a pipe, air, oil) you build as usual.
- The file may be confidential. Never upload it, commit it or copy it anywhere but the working folder, and say in the report that `parts.js` contains the shape.

### Camera
Start wide, move in for lines 2 to 4, come back for line 5. Ease between shots over about 1.2 s while the line begins. Always drift a little (1 to 2 degrees over a shot). `fov` 25 to 35. Focus on the part being talked about; `aperture` about 1% of the distance to it. On a tall picture keep the subject in the upper three quarters: the captions sit at 80% of the height.

## 3. Look, fix, look again (do not skip)
```
node make.mjs --sheet          # sheet.jpg, one small frame per second, a few seconds of work
node make.mjs --still 6.5,12   # full-size frames
```
Open the pictures and look. First the sheet, then a still from every scene, then five or six stills 0.1 s apart through each fast movement. Fix and repeat until all of this is true:
- With the captions covered, you can tell what the object is and what happens in each scene.
- What the line names is on screen, large, and not behind something else, while the line is spoken.
- Nothing floats, pokes through its neighbour, or jumps. Parts that push each other touch.
- No part of the picture is flat plastic, burnt white or lost in black.
- Nothing shows before its time (the lock is not open before the key turns).
Expect four to eight rounds. The first version is never good enough: usual faults are parts too small in the picture, a bare background, and mechanisms that do not touch.

## 4. Export
If the thing makes a sound, export its event times from `scene.js` and write a `sound.mjs` that turns them into a wav: `export default (times, file) => {...}`. `make.mjs` finds it and mixes it under the voice. `examples/musicbox/` does this.

`node make.mjs` writes `out.mp4` (1080x1920). It takes two to four minutes for 20 seconds of video on an M1 Pro, so run it in the background. `--size 1920x1080` for wide, `--voice none` for no speech, `--no-captions`, `--samples 96` if dark areas look noisy. The voice is the macOS `say` command; without it the captions are timed by length. Then take one last sheet from the file itself and look: `ffmpeg -y -loglevel error -i out.mp4 -vf "fps=1,scale=216:-1,tile=8x4" -frames:v 1 final.jpg`.

Report briefly: where the file is and how long, what is still weak, the facts to check, and that the terms of the system voice should be checked before publishing.

## Never
- Publish or send the video.
- Copy a real brand, a character, or a living person's likeness.
- Claim numbers, effects or prices the user did not give you.
