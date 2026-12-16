# CLAUDE.md — Ice Cream Party

Kids' role-play game (age 4): make, decorate and serve an ice cream to a family member. The full design is in `docs/DESIGN.md`. Read it before starting any milestone.

## About the owner
- Parent with very limited coding experience. Explain steps the user must do themselves (GitHub, settings, testing on a phone) in plain, numbered instructions.
- Work **one milestone at a time** (M0–M5 in DESIGN.md). At the end, say exactly how to test it and on which device.
- Commit to git after each working milestone or fix, with a clear message.

## Tech rules
- Plain HTML + JavaScript ES modules. **No build step, no npm dependencies at runtime, no frameworks.** Konva.js is vendored in `lib/`.
- No external network calls, analytics, ads, accounts or backend.
- All items come from `src/catalog.js`, with one image file per item in `assets/`. Never hard-code art inside game logic, so art can be swapped later.
- v1 art is simple, flat, cute SVG with soft colors, thick rounded outlines and friendly faces where it fits.
- Landscape layout, designed at 1600×900 and scaled to fit. Touch targets ≥ 64 px on phones.
- One-finger interaction must do everything. Multi-touch is optional only.
- Sound effects are generated with Web Audio in `src/audio/sfx.js`. Voice clips go in `assets/voice/<character>_<line>.mp3`, with device text-to-speech as the fallback. Sound effects and voice have separate on/off toggles saved in localStorage.
- Must work in Safari on iPad and iPhone and in Chrome on Android. Audio starts only after the first user tap.
- No text in the kid-facing UI (icons and voice only). Text is allowed only in parent settings.

## Model reminder (Sonnet vs Opus)
The owner can't judge which model a task needs, so remind them. You cannot switch models yourself, but you can tell the owner when to switch.

- **Default: Sonnet.** Use it for routine work: menus, screens, trays, drag and drop, adding catalog items or art, sounds, settings, small fixes, and text or explanations.
- **Recommend switching to Opus** (one short line at the start of your reply) when the task is one of these:
  - bite or eating masks, keeping sauce inside the ice cream's outline, scoop stacking or settling, undo/state logic
  - iOS Safari or Android-only bugs, audio not playing, performance or lag on phones
  - offline/PWA (service worker) caching problems
  - restructuring several files, or app-store / Capacitor preparation
  - the same bug still present after 2 fix attempts, or a fix that broke something else
- **Recommend switching back to Sonnet** once the hard problem is solved and the next task is routine.
- Format the reminder as: `💡 Model tip: switch to Opus for this — <short reason>.` or `💡 Model tip: you can switch back to Sonnet now.`
- Give the tip only when a switch would help. Don't repeat it every message.

## Testing
- Local: `npx serve .` (or the VS Code Live Server extension), then open in a desktop browser with touch emulation.
- Devices: the GitHub Pages URL, added to the home screen.
