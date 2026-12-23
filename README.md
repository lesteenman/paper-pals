# Paper Pals

Tablet games for ages 2 to 4. Plain JavaScript on one canvas: no build step, no libraries, no network.
Serve this folder over HTTPS and open it; "Install app" / "Add to Home screen" puts it on the tablet, and it then works offline.

- `js/worlds.js`: the worlds and their games. A new reskin is one entry in a `games` list.
- `js/paint.js`: face paint and make-up: the DESIGNS, the MAKEUP, the free painting game, and tapping who gets painted. `js/close.js`: drawing on a face close up.
- `js/bite.js`: the biting mouse: press teeth until it snaps shut.
- `js/pets.js`: the pets' own world: scooping poop, catching flying pets, and helping a scared pet jump onto a train.
- `js/trains.js`: the train world, for the youngest: tapping trains on many tracks, bears on board, and the big train itself.
- `js/games.js`: the five ways to play (Match, Follow, Maze, Rub, Pop).
- `js/doctor.js`: treat the patient: the illnesses (CASES), what each tool does (STEPS), and how people and pets look ill.
- `js/tools.js`: the doctor's bag and its nine tools.
- `js/props.js`: every object that can be dragged, filled or driven.
- `js/character.js`: the family (`FAMILY`), the cat and dog (`PETS`) and four invented kids (`CAST`, unused). Replace this file to swap them. `app.kid` and `app.pet` in `js/main.js` choose who appears; `host` in `js/worlds.js` is the regular of each world.
- `js/main.js`: home screen, menus, party. `js/core.js`: stage, touch, animation. `js/audio.js`: sounds.

Tests: serve the folder on port 8123, then `node test/play.cjs OUTDIR 1280 800` plays every game to the end;
add `monkey` for random multi-finger mashing first. `test/back.cjs` checks the back gesture. `test/screens.cjs` takes screenshots.
- `test/sloppy.cjs` drags beside the line and past the goal, like small fingers do. `test/rescue.cjs` breaks a game on purpose and checks that the app recovers.
