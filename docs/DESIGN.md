# Ice Cream Party — Game Design & Plan (v1)

*Working title. A Toca Boca–style role-play game: make and decorate an ice cream, then serve it to a family member.*

**Audience:** one 4-year-old (can handle several choices), playing at home.
**Devices:** iPad, iPhone, Android phone.
**Goal for v1:** fun for my kid with minimum effort. Commercial polish comes later, if it turns out promising.

---

## 1. Design principles

1. **No reading needed.** Icons, pictures and voice only. Text appears only in the parent settings.
2. **No score, no failing, no timer.** Every result is "right", and every customer is happy.
3. **One finger does everything.** Pinch and rotate gestures are optional extras, never required (they are hard at age 4).
4. **Big targets.** Touch targets of at least 64 px (≈ 1.5 cm) on a phone. Trays scroll when there are too many items.
5. **Instant feedback.** Every touch gives a sound plus a small wiggle or bounce.
6. **Mistakes are cheap.** A trash can, a big undo button, and "start over".
7. **Open-ended placement.** Items go where the child drops them, with no fixed slots. Soft snapping only stops things from floating in mid-air.

---

## 2. Game flow

```
Title ──► Pick who to serve ──► Make & decorate ──► Serve ──► Eat & react ──► Napkin ──► (again)
 (big ▶)   (19 faces, swipe)     (main screen)       (drag/bell)  (bites/sips)  (wipe face)
                                                     └─ photo to gallery (auto)
```

### 2.1 Title screen
- One big ▶ play button. The first tap also turns on audio, which iOS requires.
- A small ⚙ parent button in a corner. Hold it for 3 seconds to open settings (a simple parental gate).
- A 🖼 gallery button.

### 2.2 Pick a customer
- 19 characters: the family (**Mom, Dad, Brother, Sister, Grandma, Grandpa**) and **13 princess-inspired friends** (original drawings that borrow only hair, dress and colours; no film names anywhere, because the site is public).
- Two rows of cards that slide sideways with a swipe, plus big ‹ › arrow buttons. Tap a face, and that character says hello and comes to the counter.
- The customer **stays visible while the child makes the ice cream**, reacting now and then ("Ooh, sprinkles!"). This is the Tea Party feeling of a guest who is watching.
- Each character has a hidden **favorite flavor**. Using it triggers a special extra-happy reaction. It's a nice surprise and is never required.

### 2.3 Make & decorate (main screen)
Layout: landscape. The ice cream sits in the center, the customer on one side, and a vertical category bar with an item tray on the other.

| Category (icon tab) | v1 items | Interaction |
|---|---|---|
| **Base** | Cone, cup, stick (popsicle), Belgian waffle, milkshake glass | Tap to choose. It can be swapped any time, and the toppings stay on. The milkshake's drink takes the colour of the bottom scoop. |
| **Flavor / scoops** | Vanilla, chocolate, strawberry, mint, blueberry, mango | Tap a flavor, and the tray turns into **one big top-view freezer tray** of it. Scrape the scooper across any part of it three times (each stroke leaves a scoop mark), then drag the full scooper onto the ice cream. Scoops stack and settle. For the **stick**, drag the popsicle into the tray to dip it (up to 4 coloured layers). |
| **Sauce** | Chocolate, strawberry, caramel, eraser | **Pour:** hold the bottle over the ice cream. A stream lands on the top edge, a pool builds up, and holding still makes drips run down the sides. Clipped to the ice cream's shape. |
| **Sprinkles** | Rainbow, chocolate, stars | **Shaker:** tap or drag the shaker over the ice cream to scatter sprinkles. |
| **Toppings** | Cherry, strawberry slice, wafer stick, cookie, gummy bear, marshmallow, chocolate chips, candle, flag, heart candy | Drag from the tray and drop anywhere on the ice cream. If dropped off it, the item bounces and falls away with a "boing". |

**Editing a placed item:** the bubble buttons pop up by themselves right after placing or moving something, and when it is tapped. Toppings: **＋ bigger, − smaller, ↻ turn, 🗑 remove** (up to 3.6× bigger). Scoops: **＋ − 🗑** with 5 sizes; the scoops above move with it and toppings stay on their scoop. Dragging moves it, and dragging it onto the trash can deletes it.

**Global buttons:** ↶ undo (multi-step) · 🧹 start over (asks with a big ✓/✗ icon pair) · 🔔 serve.

### 2.4 Serve
- Drag the finished ice cream to the customer, or tap 🔔.
- The customer reacts: a happy face, a voice line, and an extra reaction for their favorite flavor or for lots of toppings.

### 2.5 Eat
- Each tap on the ice cream is one **bite** (6 in all): a scalloped chunk disappears, with lick / bite / chew sounds, crumbs and a chewing face.
- **Messy face:** every bite leaves an ice cream smear around the mouth, in the colour being eaten.
- **Milkshake:** the ice cream on top is eaten first, then a striped straw pops in and each tap is a slurpy sip (4 sips) until the glass is empty. Sipping leaves a milkshake moustache.
- They end with "Thank you!", hearts and a love face. If the face is messy, a **napkin** appears: drag it over the face to wipe the smears off (a few rubs each). Then come the buttons to make another or choose someone else (or after 7 s anyway).

### 2.6 Gallery
- Just before serving, a snapshot of the ice cream next to the customer is saved automatically.
- The gallery shows photo thumbnails. Tap one to view it full size.
- Saved on the device only (browser storage), last 50 photos.

### 2.7 Parent settings (behind the hold-3-seconds gate)
- 🔊 Sound effects on/off
- 🗣 Voice on/off (separate toggle)
- 🎵 Music on/off (placeholder for later)
- Clear gallery
- *(Later)* Import family photos and voices (see §6)

---

## 3. Sound & voice (English)

**Sound effects (v1):** generated in code with Web Audio (pop, plop, boing, squish, shaker rattle, crunch, sparkle, whoosh, bell). There are no audio files to find or license. They can be swapped for real recorded sounds later.

**Voice (v1):** a short list of lines, played as audio clips.
- **Narrator / item names** when an item is tapped: "Chocolate!", "Cone!", "Sprinkles!". This doubles as gentle vocabulary learning.
- **Customer lines**, about 6–8 per character: hello · watching ("Ooh!", "Yummy colors!") · receiving ("For me? Wow!") · favorite flavor ("My favorite!") · eating ("Mmm!", "Crunchy!") · finished ("Thank you, sweetie!").

**Where the voices come from:**
1. *Placeholder:* the device's built-in text-to-speech, which needs zero effort but sounds robotic and differs between iPhone and Android.
2. **Recommended:** **record the real family** saying their own lines on a phone. It costs nothing and is magical for a 4-year-old (Grandma really says "thank you"). Name the files by line ID, e.g. `voice/grandma_thanks.mp3`, and the game picks them up.
3. *Alternative:* an AI text-to-speech service for consistent character voices.

**iOS notes:** audio starts only after the first tap (handled by the ▶ button). On iPhone the physical silent switch also mutes web audio, so check it first if there's no sound.

---

## 4. Technical plan

### 4.1 Stack (deliberately simple)
- **Plain HTML + JavaScript modules, no build step.** There's nothing to compile, Claude Code can edit it easily, and it is easy to host.
- **Konva.js** (2D canvas library) for dragging, layering, selection, clipping (for sauce) and image export (for the gallery). It's copied into the project, not loaded from the internet.
- **Web Audio API** for sounds and voice playback.
- **localStorage / IndexedDB** for settings and the gallery.
- **PWA files** (manifest + service worker) so it installs to the home screen in full-screen and works offline.
- **No game engine, no backend, no accounts, no analytics, no ads.** That last part also keeps the door open for app-store Kids-category rules later.

### 4.2 Project structure
```
ice-cream-party/
├── index.html
├── manifest.webmanifest        # app name, icons, landscape orientation
├── sw.js                       # offline cache
├── CLAUDE.md                   # instructions for Claude Code
├── docs/DESIGN.md              # this document
├── lib/konva.min.js
├── src/
│   ├── main.js                 # boot, screen switching
│   ├── catalog.js              # list of all items (see 4.3)
│   ├── layout.js               # variable design width, 64 px minimum helpers
│   ├── version.js              # picture version, bump when art changes
│   ├── screens/  title.js, pick.js, kitchen.js (serving/eating live here), gallery.js, settings.js, gear.js
│   ├── game/     icecream.js, eating.js, customer.js, tray.js, scoopstation.js, drag.js, images.js, button.js, fx.js
│   ├── audio/    sfx.js (generated sounds), voice.js
│   └── storage.js              # gallery photos in IndexedDB
├── tools/                      # art generators (run with node; not loaded by the game)
│   ├── char-art.mjs            # shared face/body drawing for all characters
│   ├── make-family.mjs         # Mom, Dad, Sister, Brother
│   └── make-princesses.mjs     # the 13 princess-inspired friends
├── ref_image/                  # PRIVATE family reference photos: git-ignored, never commit
├── drafts/                     # art review pages: git-ignored
└── assets/
    ├── bases/ scoops/ toppings/ sprinkles/ characters/ ui/   # SVG now, PNG later
    └── voice/                                                 # mp3 lines
```

### 4.3 Asset catalog (the key to easy upgrades)
Every item is **one entry in `catalog.js`** pointing to **one picture file**. Swapping code-drawn art for AI-converted drawings later means replacing the file. No code changes.

```js
{ id: "cherry", category: "toppings", image: "assets/toppings/cherry.svg",
  size: 70, voice: "cherry" }
```

**Rules for future art** (for AI-converted drawings and photos):
- Transparent-background PNG, 512×512, subject centered, filling about 80% of the frame.
- The same style for everything (one AI style prompt reused for all items).
- No drop shadows baked in (the game adds its own).

### 4.4 State model
- **Creation:** `{ base, scoops:[{uid, id, x, y, scale}], items:[{uid, id, x, y, scale, rotation, z}], sauceStrokes:[{id, z, points, w}], sprinkles:[{id, c, x, y, r, z}], popsicle:{layers:[...]} }` (see `newState()` in icecream.js)
- **Undo:** a stack of snapshots of that state.
- **Gallery:** a list of `{ date, customer, imagePNG }` in IndexedDB.

### 4.5 Screen sizes
- Landscape on all devices, with a "please turn your phone" picture shown in portrait.
- Everything is laid out in relative units, with one design size of 1600×900 scaled to fit. On phones the tray icons get relatively larger.
- Performance: sprinkles are merged into a single image layer, and toppings are capped at about 80, so older phones stay smooth.

### 4.6 Hosting & installing
1. **During development:** run on the computer with VS Code ("Live Server" extension) or `npx serve`, and test in the browser.
2. **On the devices:** put the code on **GitHub** (Claude Code can do this) and turn on **GitHub Pages**, which is free. Open the link on the iPad or iPhone, then Share → *Add to Home Screen*. On Android: menu → *Install app*.
3. *(Later, optional)* Wrap it with **Capacitor** for TestFlight or Play internal testing, then the app stores. This needs an Apple developer account ($99/yr) and a Google Play account ($25 once).

---

## 5. Milestones

Each milestone ends with a playable version tested on a real device and a saved git commit, so a mistake can always be rolled back.

| # | Milestone | Done when… |
|---|---|---|
| **M0** ✅ | **Setup**: project folder, Konva, git, GitHub Pages | A "Hello" screen opens on the iPad from the home-screen icon |
| **M1** ✅ | **Decorate sandbox**: bases, scoops (stacking), toppings drag & drop, trash, undo | My kid can build and decorate an ice cream |
| **M2** ✅ | **Fun tools**: finger-drawn sauce, sprinkle shaker, select-bubble (＋ − ↻ 🗑), sound effects | It's noisy and satisfying |
| **M3** ✅ | **Family & role-play**: pick customer, watching reactions, serve, bites, voice lines (placeholder TTS), SFX/voice toggles, parent gate | Full loop: pick → make → serve → eat |
| **M4** ✅ | **Polish**: gallery, offline/PWA install, title screen, phone layout check, performance on the oldest device | Plays smoothly on all 3 devices |
| **M6** ✅ | **Family art**: Mom, Dad, Sister, Brother redrawn from traits in private reference photos (style A) | The family recognises themselves |
| **M7** ✅ | **Messy faces + napkin wipe**, auto-showing ＋/− bubbles, scoop sizes, easier taps | Faces get messy and can be cleaned |
| **M8** ✅ | **Pour sauce** instead of drawing it (stream, pool, drips) | Sauce flows and drips |
| **M9** ✅ | **Scoop from a big top-view freezer tray** of the chosen flavour | Child chooses where to scoop |
| **M10** ✅ | **Belgian waffle and milkshake** (eat the top, then sip with a straw) | Both can be made and eaten |
| **M11** ✅ | **13 princess-inspired friends** (style sample approved first) and a swipeable pick screen | All 19 can be picked |
| **M5** | *(Later)* **Personal touch**: recorded family voices, AI-converted art swap, music | — |

Rough effort: about 1–2 evenings per milestone with Claude Code.

---

## 6. Later ideas (not v1)

- **Family photos as characters:** cartoon-ize real family photos with AI. ⚠️ **Privacy:** don't put real family photos in a public GitHub repo or website. Instead, add a parent-only "import photo" option that stores them **on the device only**.
- Background music, with its own toggle.
- Melting over time (drips if you wait too long, just for fun).
- An "order" mode, where the customer shows a picture wish bubble (for when she's older).
- More shops in the same engine: milkshakes, cupcakes, pizza.
- Seasonal toppings (Christmas, Songkran, birthdays).
- **Commercial path:** an illustrator or licensed art, Capacitor app-store build, Kids-category compliance (no third-party ads or analytics, parental gate in front of links and purchases, child-privacy rules like COPPA), and possibly a move to Phaser or Godot if needed.

---

## 7. How to work with Claude Code (for a light-coding parent)

1. Create an empty folder `ice-cream-party`, put `CLAUDE.md` in it and this file at `docs/DESIGN.md`.
2. Open a terminal in that folder and run `claude`.
3. Ask for **one milestone at a time**, e.g.: *"Read docs/DESIGN.md and do milestone M0. Explain each step I need to do myself (like creating the GitHub repo) in simple terms."*
4. After each milestone: test on the iPad, tell Claude Code what felt wrong in plain words ("the scoop is too small to grab", "she keeps dropping toppings off the edge"), then ask it to commit.
5. Your kid is the best tester. Watch where she gets stuck or bored, and turn that into the next request.

---

## 8. Current state (end of M11) — read this before building further

**Status:** M0–M4 and M6–M11 are built and pushed to GitHub Pages. Nothing is planned right now; next could be M5 (personal touch) or anything from section 6. The notes below record what was built and the lessons learned, so a new session does not have to rediscover them.

### 8.1 What exists
- **Flow:** title → pick (19 people, swipe strip, back button) → kitchen → serve → eat (or eat + sip) → napkin if messy → "again" / "someone else". The kitchen has a leave button (with a confirm) back to the pick screen.
- **Kitchen:** 5 bases (cone, cup, popsicle, waffle, milkshake), scoops (pick a flavour, then scrape a big freezer tray), poured sauce, sprinkles (shaker), toppings; edit bubbles that appear by themselves; eraser for sauce and sprinkles; undo, restart, trash. Whatever is placed last stays on top (a shared z counter).
- **Customer:** a character with idle, happy, chew and love faces. They watch, giggle when tapped, have a favorite flavor, eat in six bites (plus four sips for a milkshake), get a messy face, and are wiped clean with the napkin.
- **Gallery:** a JPEG photo (720 px wide) is taken just before serving. Photos are stored in IndexedDB on the device only, keeping the newest 50. Parent settings have a two-tap "Clear gallery".
- **Sound:** SFX are generated with Web Audio. Voices try `assets/voice/<character>_<line>.mp3` first, then device text-to-speech with a per-character pitch and rate. Separate toggles for SFX and voice are in parent settings, reached by holding the gear for 3 seconds (the gear is on the title, pick and kitchen screens).
- **Offline:** `sw.js`. Picture URLs with `?v=` are cache-first. Everything else is network-first with a 3.5 s timeout, falling back to the cache. Old caches are deleted on activate.

### 8.2 Rules and gotchas learned
- **Bump `src/version.js` whenever any picture changes.** Otherwise the iPad keeps showing old art. (Current: 13.)
- **Character art** is generated, not hand-drawn: `node tools/make-family.mjs . assets/characters` (Mom, Dad, Sister, Brother) and `node tools/make-princesses.mjs . assets/characters` (the 13 friends). Both use `tools/char-art.mjs`. To try changes safely, generate into `drafts/...` first and look at them in the browser. Grandma and Grandpa are older hand-made SVGs. A new character needs: pictures for the 4 faces, an entry in `CHARACTERS` (favorite, gender, voiceNo, pitch, rate, optional `mouthY`), and a version bump.
- **Family art:** style A, soft gradients, no outline. The likeness comes from traits in private reference photos in `ref_image/`, which is git-ignored and must never be committed. Review drafts go in `drafts/` (also ignored).
- **Variable width:** the design height is always 900. The width is `view.W` (1600 on iPad, up to 2000 on wide phones), chosen in `layout.js` when a screen opens. The kitchen computes its layout in `makeLayout()`, and it is not rebuilt on resize (so a half-made ice cream is never lost). The other screens are rebuilt when the width changes.
- **64 px minimum:** use `minR()` / `minSize()` from `layout.js` for anything a child taps. Parent controls (the gear) stay small on purpose.
- **Backgrounds:** use `backgroundTiles()` so wide screens are filled.
- **Edit bubbles:** placing or tapping a topping shows ＋ − ↻ 🗑; a scoop shows ＋ − 🗑 (three sizes, `SCOOP_SIZES` in icecream.js; resizing carries the decorations on that scoop along). A tap may wobble 24 real screen px and still count as a tap (`drag.js`).
- **Messy face:** each bite adds a smear around the mouth (`Customer.addMess`); `mouthY` in CHARACTERS says where the mouth is in a picture (default 285). After eating, a napkin wipes them; the end buttons come when clean or after 7 s.
- **One finger only:** `trackPointer` in `drag.js` ignores a second finger. Call `layer.draw()` after re-rendering so hit detection is fresh.
- **Scooping area:** pick a flavour in the tray as before; the tray is then replaced by one big top-view freezer tray of that flavour (`ScoopStation` in scoopstation.js). The child scrapes the scooper across any part of it; each stroke leaves a scoop mark where it was taken. For popsicles the tray is the dip target.
- **Princess-inspired friends:** 13 more customers made by `tools/make-princesses.mjs` (shared drawing code in `tools/char-art.mjs`, also used by `make-family.mjs`). They are original drawings that only borrow hair, dress and colours; their ids are generic (icequeen, ocean, booklover …) and no film names are used anywhere, because the site is public. The pick screen is a sideways-swiping strip of two rows with arrow buttons.
- **Waffle and milkshake bases:** the waffle is an ordinary base. The milkshake glass has a white drink picture (`liquid`) tinted with the bottom scoop's colour and a `straw`. Eating: the ice cream on top is bitten first (6 bites), then the straw pops in and each tap is a sip (`sips`, 4); the drink level is `IceCreamView.shake`. A plain milkshake goes straight to the straw.
- **Poured sauce** is stored as ordinary sauce lines (`sauceStrokes`, with a width `w`): one pool along the top edge (`topSurfaceY`) plus drips and their drops, all added in one undo step (`addSaucePour`). Pouring logic is in kitchen.js (`pourStart` … `flushPour`).
- **Sauce and sprinkles** are clipped to the ice cream with `source-atop` on each node. Eating uses a scalloped `clipFunc` on the ice cream group.
- **Test setup:** `npx serve .`, then use the browser pane with synthetic PointerEvents. `window.game` and `window.kitchen` are exposed for testing. Clean URLs are on, so `.html` is stripped.
- **Safari / iOS:** audio must unlock on the first touch (`unlock()` runs on pointerdown, pointerup and touchend).

### 8.3 Measured performance (desktop browser)
A maxed-out ice cream (10 scoops, 80 toppings, 1,200 sprinkles, 30 sauce strokes) redraws in about 7–12 ms, and a full rebuild takes about 16 ms. The game has been played on the owner's iPad without lag complaints so far. The pick screen now preloads 76 character pictures at start-up; if start-up feels slow on an old phone, load them per screen instead.

### 8.4 Ideas for M5 and beyond
Recorded family voices (drop mp3s into `assets/voice/`), swapping in AI-converted art (the catalog makes this a file swap), background music with its own toggle, and the ideas in section 6.
