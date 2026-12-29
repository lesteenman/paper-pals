# Paper Pals

Tablet games for ages 2 to 4. Plain JavaScript on one canvas: no build step, no libraries, no network.
Serve this folder over HTTPS and open it; "Install app" / "Add to Home screen" puts it on the tablet, and it then works offline.

- `js/worlds.js`: the worlds and their games. A new reskin is one entry in a `games` list.
- `js/paint.js`: face paint and make-up: the DESIGNS, the MAKEUP, the free painting game, and tapping who gets painted. `js/close.js`: drawing on a face close up.
- `js/space.js`: the space world, the harder games: numbers in order (Countdown, Stars), the missing number (Gap), mixing paint (Mix, Paintwork). `mix()` says what colour two or three paints make; `SKY` holds the star pictures.
- `js/letters.js`: writing small letters: the 26 shapes with their stroke order (LETTERS), a few different ones each game, and the names of the family (NAMES).
- `js/words.js`: the picture and word that go with each letter, in Dutch and in English.
- `js/family.js`: everyone at home: free play with picture buttons for clothes and actions. It never ends (`endless`), and its card opens it directly.
- `js/bite.js`: the biting mouse: press teeth until it snaps shut.
- `js/pets.js`: the pets' own world: scooping poop, catching flying pets, and helping a scared pet jump onto a train.
- `js/unicorn.js`: the muddy unicorn: it jumps in a mud pool, then soap, rinse, blow-dry, brush, and clips in its mane. The unicorn is drawn here too.
- `js/trains.js`: the train world, for the youngest: tapping trains on many tracks, bears on board, and the big train itself.
- `js/spot.js`: out for a drive: tap what passes by outside the car window. `js/tally.js`: the row of shadows at the top that shows what has been found and what is left.
- `js/food.js`: the kitchen: making a pizza or a cake step by step (the classes in `steps`), and feeding it to everyone at the table. `js/kitchen.js`: the room, the food (FOOD), the tools and the oven. A new topping is one drawing in FOOD and its name in PIZZA_TOPS or CAKE_TOPS (eight each).
- `js/games.js`: the five ways to play (Match, Follow, Maze, Rub, Pop).
- `js/doctor.js`: treat the patient: the illnesses (CASES), what each tool does (STEPS), and how people and pets look ill.
- `js/tools.js`: the doctor's bag and its nine tools.
- `js/routine.js`: the family's morning and evening (shaving, teeth, hair), games of a few steps on one big face. `js/bathroom.js`: the room, its tools and the hair box.
- `js/meter.js`: the bar and the big tick that show how far a rubbing or spraying step is, and when it's done. Use it for every such step.
- `js/props.js`: every object that can be dragged, filled or driven.
- `js/dressup.js`: the dressing-up world: necklaces (free, and finishing a pattern), the wardrobe, and copying a costume from a picture. `js/clothes.js`: every loose piece of clothing (GARMENTS) and what goes with what (`dress`, `wear`, COSTUMES); a new piece is one entry and fits everyone. `js/beads.js`: the beads, and the last necklace made.
- `js/character.js`: the family (`FAMILY`), the cat and dog (`PETS`) and four invented kids (`CAST`, unused). Replace this file to swap them. `app.kid` and `app.pet` in `js/main.js` choose who appears; `host` in `js/worlds.js` is the regular of each world.
- `js/main.js`: home screen, menus, party. `js/core.js`: stage, touch, animation. `js/audio.js`: sounds, and the voice (`speech`), which speaks Dutch or English as chosen with the flags on the home screen.
- `js/slide.js`: sliding menus. `js/update.js` and `sw.js`: working without internet, and updates: complete ones only, never during a game. The date at the bottom left of the home screen is the version; touching it looks for a new one. sw.js finds the files by following the imports.

Tests: serve the folder on port 8123, then `node test/play.cjs OUTDIR 1280 800` plays every game to the end;
add `monkey` for random multi-finger mashing first. `test/back.cjs` checks the back gesture. `test/screens.cjs` takes screenshots.
- `test/icons.cjs` draws the app icons from the characters into `icons/`. Give changed icons a new file name (also in the manifest, `index.html` and `sw.js`): Chrome only updates the icon of an installed app when its address changes.
- `test/family.cjs` presses every button and everyone in the family game, then mashes at random.
- `test/food.cjs` cooks by tapping only, takes a topping off again, and checks that nobody at the table goes without.
- `test/dressup.cjs` puts every piece of clothing on everyone, and tries the beads.
- `test/teeth.cjs` checks the ways to get toothpaste on the brush.
- `test/sloppy.cjs` drags beside the line and past the goal, like small fingers do. `test/rescue.cjs` breaks a game on purpose and checks that the app recovers.
- `test/voice.cjs` switches the voice between Dutch and English, on tablets with and without those voices.
- `test/menus.cjs` slides the menus and changes the screen size. `test/update.cjs` puts new versions online and checks when the app uses them.
