# cutaway-video

**Ask how something works. Your coding agent answers with a 3D cutaway video.**

![Four videos side by side: a padlock, a moka pot, a zip and a music box, each opened up while a caption explains it](media/four.webp)

[**Open the four cutaways in your browser**](https://nishida-s-08.github.io/cutaway-video/) and scroll through them.

A skill for Claude Code, and for other agents that read `SKILL.md`. You ask one question. The agent works out the mechanism, writes five lines of narration, builds the object in code, looks at its own frames until they hold up, and exports a vertical video with voice and captions.

- **No Blender, no stock models, no image files, no API keys.** Everything in the videos above is three.js code. You need Node, ffmpeg and Chrome.
- **It looks photographed.** Each frame is drawn 48 times with the light, the lens and the time moved a little. That part is its own project, [long-exposure](https://github.com/nishida-s-08/long-exposure), with a [live demo](https://nishida-s-08.github.io/long-exposure/).
- **The parts really meet.** The skill makes the agent start from numbers: which part touches which, and how far each one travels. In the zip, a script checked that the teeth never overlap.

## Install

```sh
npx skills add nishida-s-08/cutaway-video
```

or, inside Claude Code:

```
/plugin marketplace add nishida-s-08/cutaway-video
/plugin install cutaway-video@cutaway-video
```

or copy the folder yourself:

```sh
git clone https://github.com/nishida-s-08/cutaway-video
cp -R cutaway-video/skills/cutaway-video ~/.claude/skills/
```

Then ask:

> Make a cutaway video: how does a ballpoint pen click?

You can ask in your own language. The narration follows it.

## What to expect

The moka pot, the zip and the music box were made by Claude Code agents that were given only this skill, one question, and a request to judge their own frames harshly. Each took 12 to 15 minutes, with five to seven rounds of looking and fixing. Since then I changed the skill where they reported trouble, and drew the videos again with the newer version.

- A 20 second video takes two to four minutes to draw on an M1 Pro, at 1080x1920 and 24 frames a second.
- The voice is the macOS `say` command. Read Apple's terms before you publish a video with it, or use `--voice none` and add your own. On other systems the video has captions only.
- The agent can be wrong about how something works. It lists the facts it was not sure of at the end. Check them.
- Good subjects are objects with moving parts. People, animals and landscapes are not.

## Try an example without an agent

```sh
cd cutaway-video/skills/cutaway-video
mkdir /tmp/lock && cp template/* examples/lock/* /tmp/lock/ && cd /tmp/lock
npm install
node make.mjs --sheet   # sheet.jpg, one small frame per second, in a few seconds
node make.mjs           # out.mp4
```

The examples are `lock`, `moka`, `zipper` (Japanese captions) and `musicbox` (its tune is worked out from the pins on the cylinder).

[日本語の説明](README.ja.md) · MIT licence

The hosted page counts visits with [GoatCounter](https://www.goatcounter.com/): page path, title, referring site and screen width, without cookies. Copies you host yourself are not counted.
