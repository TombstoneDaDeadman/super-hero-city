# Super Hero City

A browser-based superhero game, played with keyboard and mouse or a PlayStation 4 controller. Everything is made in code with three.js r180, which is included in `site/lib`.

- **The city:** 1,379 buildings (1,112 can be entered), an underground subway, an elevated sky rail, a festival pier, and four times of day.
- **Eight playable characters:** Atlas, the Speedster, Blackline (`vigil` in the code), Sigil (the magic wielder, `magic` in the code), Elastic Man, Thor, Freya and Odin, each with their own powers.
- **Things to do:** missions, and robberies and attacks that break out while you explore. Atlas, Thor and Odin can also fly to the Moon and the Sun.
- **The trailer:** `trailer/` holds the sets, shots and edit of "The Fall of Asgard".

## Run it

Serve the `site` folder with any web server and open it, for example `npx serve site`. Opening `index.html` straight from disk does not work, because browsers block code modules there.

## Where things are

- `site/js/plan.js`: streets, blocks and lots
- `site/js/build.js`: land, buildings, bridge
- `site/js/interiors.js`: rooms and furniture
- `site/js/transit.js`: subway and sky rail
- `site/js/shaders.js`: materials and time of day
- `site/js/props.js`: trees, lamps, traffic, street detail
- `site/js/cars.js`: car bodies
- `site/js/doors.js`: swinging doors
- `site/js/relief.js`: 3D ledges, piers, window units and pipes on the fronts near the camera
- `site/js/clutter.js`: rooftop equipment and street furniture
- `site/js/post.js`: contact shadows, wet reflections, film look, city-wide sun shadow
- `site/js/player.js`: movement, collisions, camera
- `site/js/shore.js`: sea wall, promenade, paths and rocks. `site/js/harbor.js`: Lantern Pier, halls, stalls, marina, boats, gulls. `site/js/rides.js`: the rides. `site/js/fireworks.js`: the fireworks
- `site/js/heroes.js`: the eight characters and their powers
- `site/js/figure.js`: hero bodies, capes and poses. `pose()` runs every frame: each state (idle, run, fly, glide, stand, a blow ...) only writes target numbers into `P`; changes between states are smoothed by `Blend`, planted feet are places on the ground that the legs reach for, and breathing, landing, blows received and follow-through are springs added at the end
- `site/js/motion.js`: the tools for that, without any game state: `Blend`, `Spring`, step length and foot path for any speed (`cadence`, `foot`), legs that reach a point (`solve`), how each hero stands (`STAND`) and the small habits they have while idle (`DO`, `HABITS`). `node anim.mjs OUTDIR 320x400 hero:scene ...` films them on a plain floor (`STILL=1` for contact sheets only; scenes in `V`, `do-NAME` for a habit); `node film.mjs OUT.mp4 960x540 4 street|park|asgard` films the people
- `site/js/vigilhero.js`, `vigilhero-data.js`, `coat.js`: Blackline in his comic suit and the cloth of his long coat; made by `herobake/` from `design-vigilante.png` (`sculpt_vigilante.py body|coat|head`, `paint_vigilante.py`, `pack_vigilante.py`)
- `site/js/magichero.js`, `magichero-data.js`: Sigil, the magic wielder, in the comic suit, with an uneven coat (a second cut of `coat.js`) and a swinging ponytail; made by `herobake/` from `design-magic.png` (`sculpt_magic.py body|coat|head|hair`, `paint_magic.py`, `pack_magic.py`)
- `site/js/music.js`: background music, two tracks in `site/music/` taking turns softly; levels off, quiet, soft, louder. Test: `node musictest.mjs`.
- `site/js/stretchhero.js`: Elastic Man as the comic draws him (data from `herobake/*_stretch.py`). `site/js/elastic.js`: his one power, a body that stretches: arms, big fist, sword, hammer, whip, shield, long legs, growing tall. Test: `stretchtest.js` at 160x90.
- `site/js/thor.js`: Thor's lightning: chain lightning, bolts from the sky, travelling as lightning, charged throws. `site/js/weather.js`: the weather, one step fiercer each time: rain, thunderstorm, hurricane, then snow, hailstorm, blizzard (`MODES`; wet streets and lying snow are in `shaders.js`). `site/js/wind.js`: the tornado that follows his eyes (it carries people, `p.air` in `people.js`, and enemies up to 15 m tall) and the gale from his hands. Test: `windtest.js` at 160x90. `site/js/thorhero.js`, `thorhero-data.js`: Thor as drawn on `herobake/design-thor.png` (`sculpt_thor.py body|kilt|plates|head`, `paint_thor.py`, `pack_thor.py`). Test: `thortest.js` at 160x90.
- `site/js/powerhero.js`, `powerhero-data.js`: the Powerhouse in his comic suit; the data file is made by `herobake/` (Python: numpy, scipy, scikit-image, opencv, fast-simplification; run cut.py, then paint.py and `sculpt.py 1`, then pack.py) from `herobake/design-powerhouse.png`. The hero menu and Controls menu switch back to the stand-in. Test: `node shot.mjs index.html 160x90 @suittest.js`
- `site/js/bodies.js`: loose objects that can be lifted, thrown and knocked about
- `site/js/people.js`: what the city's civilians do: pavements, crossings, scenes, fear and cheering. `site/js/asgard-folk.js`: the same for Asgard
- `site/js/wardrobe.js`, `people-data.js`: how all of them look. Sculpted pieces (heads, hair, clothes, shoes, bags, armour) are put together into persons (`citizen`, `asgardian`), painted and bent in the shader. Within about 15 m (`setReach`, `NC`) a person is drawn piece by piece; further off, and for every shadow, as one light figure of about 1,000 triangles. The pieces are made by `herobake/sculpt_people.py` and packed by `herobake/pack_people.py` (needs numpy, scipy, scikit-image, fast-simplification; half a minute). Movement: `BEND` in the shader; `ease()` changes softly from one pose number to the next, `loiter()` picks what somebody does while waiting. Before the fall they bow to Odin and the guards kneel (`revere` in `asgard-folk.js`, poses 19 to 22; test `@bowtest.js`). Pictures: `node folks.mjs` (people alone), `./peopleshots.sh OUTDIR` (in the game)
- `site/js/water.js`: waves, ripples, splashes
- `site/js/lightning.js`: every lightning bolt in the game. Bolts are grown by halving, branch, and stay tied to a hand, a hammer or an enemy. Test: `moortest.js` at 160x90 (beams and lightning start on the body in every movement)
- `site/js/freya.js`: Freya's powers: arrows that find their target, charged divine shots, Tears of Gold, the falcon cloak, her two cats, Foresight, and the slain that strengthen the next arrow. `freyahero.js`, `freyahero-data.js`: her comic look (`herobake/*_freya.py`). `bow.js`, `bow-data.js`: bow, quiver and arrows from `herobake/design-freya-bow.png` and `design-freya-quiver.png` (`paint_bow.py`). `cat-data.js`: a cat (`sculpt_cat.py`). Test: `freyatest.js` at 160x90
- `site/js/sigil.js`: Sigil's five spells: binding roots, gravity well, mirror selves, lotus bloom, spirit form. The table `SPELLS` holds their names, buttons and rest times; the keyboard, controller and power list read it. Enemies that take a copy or her empty body for her go through `decoy` (missions.js). `sigillook.js`: how it all looks, and `Twin`, a second picture of a figure. Test: `sigiltest.js`
- `site/js/odin.js`: Odin's powers: Gungnir (throw, line of enemies, return), the Word, the ravens, his flock, portals, the four runes (`RUNES`), and what the Ut-Gar take from him (`S.power`, `utgar`, `might`). A story mission locks him with `HERO.odin.locked`. `runes.js`: the rune drawings, rings, dome and ice. `wildhunt.js`, `hunt-data.js`: the Wild Hunt (`herobake/sculpt_hunt.py`). `spear.js`, `spear-data.js`: Gungnir (`herobake/paint_spear.py`). `ravens.js`: ravens. `odinhero.js`, `odinhero-data.js`: his look from Triune's sheet (`herobake/*_odin.py`). Test: `odintest.js`, three parts.
- `site/js/portal.js`: Freya's and Odin's portals. They lead to realms only, never to another place in the city; Midgard leads back to where the last one was opened on the ground. Freya needs firm ground, Odin opens them in the air and in space too (`airSpot`; an end out there keeps its place in `p`). Two ends that stay open until the opener presses the button again (`shut`), a picture of the other side in the shader, and walking through for every hero. Where they lead is the list `GATES` in `main.js`; a new realm needs a line there, one in `REALM` and a picture. Test: `portaltest.js` at 160x90 and `airportaltest.js`.
- `site/js/worldtree.js`: the World Tree, where they choose the realm: Triune's picture (`site/img/yggdrasil.webp`) with the places in `NODES`, moved through with either stick, the D-pad, the arrow keys or the mouse. A realm is dimmed until `GATES` has a line for it; several lines with one realm are versions (Triangle, E)
- `site/js/hammer.js`, `hammer-data.js`: Thor's hammer from `herobake/design-hammer.png` (`paint_hammer.py`). `Thor.hammer(true or false)` in `thor.js` gives or takes it; a mission can call it too
- `site/js/fx.js`: dust, sparks, smoke, beams
- `site/js/melee.js`: four-hit combos per hero, charged fists
- `site/js/missions.js`: one mission per hero, the street fight, enemies, health
- `site/js/events.js`: what happens between missions: robberies, muggings and gangs near the player, and timed attacks on a district (war machines, gun drones, rifts, a Colossus). `LEVELS` holds how often and how strong for Quiet, Normal and Intense; the player chooses under Controls, and the Mission menu has Look for trouble. Events run inside `missions.js` (`open`), with the same enemies
- `site/js/garmoves.js`: how everything built with `gar()` moves: timed poses for each attack (the blow lands at time 0), a walk with planted feet, small idle habits, springs on every joint.
- `site/js/bridge.js`, `bridge-data.js`: the Atlas bridge fight, the first playable piece of the story (Mission menu as Atlas, "Story: the bridge"). Waves are generators with a checkpoint each; every number to tune and every spoken line is in `bridge-data.js`. What was won is kept under `shc-story`, apart from the best times. Test: `bridgetest.js` holds a player that plays it (replace MODE with play or lose, LIMIT with seconds, UNTIL with false or a condition to stop at, AFTER with 0); `node pageshot.mjs` is `shot.mjs` with the bars on the picture.
- `site/js/police.js`: the police. Officers (`cop`, `copf` in thugs.js plus the uniform here), calls (`send`: a car drives over with its siren, two officers get out, take cover, handcuff whoever lies there and take them away), officers at the station and beside parked cars, and `trust()`: light heroes are thanked, Blackline is ordered to stop and run after. They open fire (`S.hunt`, `escalate`, `fire`) after a last warning if he keeps moving, in about 6 of 10 cases where he killed someone, and at once when he attacks them (`ears` in bodies.js tells them); he loses them by staying out of sight for 6 seconds. The Asgardians puzzle them. What they say is in `LINES`. `roads.js` is the net of streets that they and the getaway car drive on. The police cars are in cars.js (`patrol`, `LIV`) and props.js (`parkedPolice`, `squad`, `dismiss`). Test: `@policetest.js` (replace ALL with a part to run them side by side); pictures: `node policeshots.mjs 1.5 [names]`.
- `site/js/thorfoe.js`: Thor as the stranger who comes through the tear after the bridge fight (no hammer, everything else, weakened): his moves as tables for `garmoves.js`, his guard, what he chooses, and the weather and wild tornado that turn with him. He borrows the player's detailed Thor (`borrow` and `giveBack` in figure.js). The scene itself (`stranger` in bridge.js) is the arrival, three rounds with a checkpoint each, the blow Atlas has to take, and a defeat that cannot be avoided. Numbers under `thor` in `bridge-data.js`. Mission menu as Atlas, "Story: the stranger". `bridgetest.js` modes `thor`, `thor8` to `thor10` (start later), `thorlose`, `thoridle`. His rounds are won by holding him until everybody is out: the bar `Evacuated` (`share`), a hint per round (`M.how`) and `Guard broken 1 of 2` (`M.pipName`) say so.
- Getting people out: `Pe.evacuate(x,z,r)` makes everybody within r run for the edge and lets nobody in until `Pe.evacuate()`, `Pr.shutOff(x,z,r)` does the same for traffic, `Pe.focus(x,z)` fills another street with people for a scene, `Pe.call('worker'|'police',x,z)` brings somebody with a job (`crew` in wardrobe.js: vest, hard hat, police cap).
- `site/js/field.js`: the Atlas Field: brace, store, release. Always on for Atlas.
- `site/js/gar.js`, `utgar.js`: the Ut-Gar as enemies. None is smaller than the trees (8.6 m); `meld()` makes one the size of a building out of the ash of the fallen, `absorb()` lets one climb into it. Any mission can use them. `utgar-data.js` is made by `herobake/game_utgar.py`.
- `site/js/wilds.js`: giant wolves, winged hunters, trolls on foot and the lindworm, each with a mind of its own (`wolf()`, `hunter()`, `troll()`, `worm()`; `skin()` for a body, `stock()` and `warm()` prepare them ahead). `foeskin.js` draws them; `wolf-data.js`, `hunter-data.js`, `troll-data.js`, `worm-data.js`, `mech-data.js` are made by `herobake/sculpt_foes.py`.
- `site/js/thugs.js`: ten street criminals with masks and weapons, and the war machines. `equip()` gives one a role from `ROLE` (bat, knife, gun, shield and so on); `march()` in `missions.js` acts it out.
- `site/js/foemoves.js`: how troopers, machines and criminals move: stance, habits while waiting, steps, wind-up, blow and follow-through (`BLOW`), and the joint springs `spring()` and `glide()` that the creatures use too.
- `site/js/voices.js`: growl, howl, screech, roar and bite, made in code.
- `site/js/beast.js`: the war lizard.
- `site/js/asgard.js`: Asgard, a realm of its own, fetched and built the first time Freya opens a portal there. The lie of the land (`level`), the wall, bridges, lower courts, great hall, palace, root of Yggdrasil, and three states of the same place (`STATES`: before the fall, fallen, healing); each piece belongs to a set, and `SHOW` says which state shows it. A mission can call `As.set(1)` and `toAsgard(state, place)`. `asgard-mat.js`: stone, gold, paving, cracks, sky, mist, fire. `asgard-kit.js`: building blocks (arches, roofs, dragons, balustrades). `realm.js`: makes a realm ready while the game goes on, so that a portal never stops the picture. Every new realm goes through it: write the builders as generators that `yield` between small jobs, run them with `slices`, then call `warm`, which sends shapes and shaders to the graphics card beforehand. `asgard-trim.js`: small stonework (window tracery, brackets, balusters, ridge leaves) that kits note with `put` and `row` and that is drawn near the viewer only. `asgard-statues.js` and its data file: warriors, Valkyries and Odin, sculpted in `herobake/asgard-statues.mjs` and baked by `python3 herobake/statues.py` (node, numpy, fast-simplification). `asgard-folk.js`: townsfolk and guards. In space.js it is `S.mode` 4. Test: `asgardtest.js` (three parts, see its first lines)
- `site/js/space.js`: the climb through the clouds, the Earth, space and the way to the Moon, the Sun and back. Only Atlas (the powerhouse) and Thor get past the clouds (`S.free`); `land()` sets down whoever comes through a portal
- `site/js/drive.js`: the drivers: pace, gaps, reactions, lane changes (check: `@traffictest.js`)
- `site/js/park.js`: how people use the park: paths, lawns, groups, benches (check: `@parktest.js`)
- `site/js/sun.js`: the Sun's boiling ground, corona and arches of fire
- `site/js/moon.js`: the Moon's craters, ground, boulders and footprints
- `site/js/pad.js`: PlayStation 4 controller. **One layout for every hero** (Triune's choice): each button has one job. X up, Circle down or dodge, Square melee, Triangle hands, R2 attack from afar, L2 protect or focus (held), R1 travel, L1 held plus a face button four special powers, D-pad up call, D-pad down change yourself. The jobs are names (`melee`, `fire`, `aim`, `a3`, `tri`, `s1` to `s4`, `call`, `self`) that `press()` in `heroes.js` turns into each hero's power; `keys` in `HERO` describes them, `KEYS` in `main.js` names the buttons. A new power takes a free place in this layout, never a button of its own
- `site/js/main.js`: game loop, menus, keyboard, mouse and touch
- `trailer/`: `kit.js` (Asgard, the void, the Ut-Gar swarm), `shots.js` (every shot), `film.mjs` (films shots to pictures: `node trailer/film.mjs OUTDIR 1920x816 SHOT ...`), `cut.py` (edit, captions, title: `python3 trailer/cut.py FRAMES MUSIC OUT.mp4`)
- `docs`: the city and mission guide for story writing (PDF), and the scripts that build it from the game's map
- `production-pictures`: numbered pictures of each stage

## Tests

These need Node, Playwright and Google Chrome. Some paths at the top of the scripts are set for the machine they were written on.

- `node padtest.mjs`: controller
- `node shot.mjs index.html 640x360 @tests.js`: doors, stairs, lifts, flight, traffic
- `node roam.mjs 45 1`: three robot walkers roam the city and report any place they stick, sink or get thrown (seconds, seed)
- `node shot.mjs index.html 160x90 @audit.js`: lists visible things at body height with nothing solid behind them
- `node intcheck.mjs`: every interior
- `./views.sh shots/a [names]`: fixed camera spots for before and after pictures
- `node ui.mjs`: computer and phone screens

Hero tests: `@glidetest.js` checks steering in the glide, `@movetest.js` walls, leaps off them, Elastic Man's flat glide and Blackline's cord downwards (pictures: `hero.mjs`, names mv_*). `node shot.mjs index.html 160x90 @herotest.js`, `climb.js` for climbing, `node roam.mjs 45 SEED HERO` for random walks as hero 0 to 3, `node hero.mjs OUTDIR 1920x1080 [names]` for a picture of every power.

Missions: `missiontest.js` holds a player that plays each mission (replace ONLY with the hero, LIMIT with seconds). Waterfront: `node shot.mjs index.html 160x90 @piertest.js` walks the pier and takes every ride. Space: `node shot.mjs index.html 160x90 @spacetest.js` flies to the Moon and home, and `@suntest.js` to the Sun and home (change '1' to '2' or '3' in it for sunset and night). City events: `@crimetest.js` (how often crimes come at each step of the slider, the getaway car, the bomb) and `@eventtest.js` (every hero against every kind, about a minute; replace ALL with one hero to run them side by side, and `self.PART` with a list such as `['wolves','worm']` for only those; three browsers at once at most) and `node eventshots.mjs 1.5 [numbers]` for pictures. Fighting: `@meleetest.js` wins the street fight with every hero and checks the eye beams. `@locktest.js` checks the vigilante's automatic targeting (`lock` in heroes.js). `node studio.mjs OUTDIR 1200x1600 [hero, view or hero-view]` takes the heroes' reference pictures on a plain backdrop. `node hud.mjs OUTDIR` takes pictures with the on-screen display.

## Sound effects

Enter the city, then open Controls (H) and choose Effects. Off, Quiet, Normal (default) and Loud are saved separately from Music. Press U to cycle music levels. Sound starts after user interaction. Serve the entire site folder, including site/sfx.

The 31 MP3 assets were edited from original Sound generations. Ambient loops are crossfaded. The effects mixer in site/js/sound.js handles playback, level changes, stereo positioning, distance, thunder delay and limits on overlapping sounds. Nearby traffic and rail cars, altitude, shelter, park and harbor locations, speed, weather and hero state drive the mix. Individual actions call Sfx.cue for local feedback or Sfx.at for world sounds.

To audition, walk through Midtown, fly above traffic, and visit Lantern Pier. Try Atlas's beams, Blackline's pistols, and Thor's B weather cycle and right-click sky bolt. Start a street fight to compare swings with contact. The music test checks both sets of audio requests.
