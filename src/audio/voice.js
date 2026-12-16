// Voice lines. Each line is looked up as a recorded clip first:
//     assets/voice/<speaker>_<line>.mp3      (speaker = mom, dad, ... or "narrator")
// If that file does not exist, the device's built-in text-to-speech reads LINES[line] instead.
// So you can drop in real family recordings one by one without touching any code.
// The on/off switch is saved in localStorage ('icp.voice' = 'off' turns voices off).
import { characterById } from '../catalog.js';

const KEY = 'icp.voice';
export const isOn = () => localStorage.getItem(KEY) !== 'off';
export function setOn(on) {
  localStorage.setItem(KEY, on ? 'on' : 'off');
  if (!on) stop();
}

// Text for the placeholder voice. Anything not listed is read from its id ("gummy_bear" -> "gummy bear").
export const LINES = {
  hello: 'Hi sweetie!',
  watch1: 'Ooh!',
  watch2: 'Yummy colors!',
  watch3: 'Wow, so pretty!',
  receive: 'For me? Wow!',
  favorite: 'My favorite!',
  eat1: 'Mmm!',
  eat2: 'Crunchy!',
  eat3: 'Yummy!',
  thanks: 'Thank you, sweetie!',
};
const textFor = (line) => LINES[line] || line.replace(/_/g, ' ');

const missing = new Set(); // clips we already know are not there
let current = null;        // the clip or utterance playing now

export function stop() {
  try { if (current && current.pause) current.pause(); } catch (e) { /* ignore */ }
  current = null;
  try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
}

function speakText(speaker, line) {
  const synth = window.speechSynthesis;
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return;
  const u = new SpeechSynthesisUtterance(textFor(line));
  const c = characterById(speaker);
  u.lang = 'en-US';
  u.pitch = c ? c.pitch : 1.25;
  u.rate = c ? c.rate : 0.95;
  current = u;
  synth.cancel();
  synth.speak(u);
}

// speaker: a character id or 'narrator'. line: a LINES key or an item's voice id.
export function say(speaker, line) {
  if (!isOn() || !line) return;
  stop();
  const url = `assets/voice/${speaker}_${line}.mp3`;
  if (missing.has(url)) { speakText(speaker, line); return; }
  const audio = new Audio(url);
  current = audio;
  const fallback = () => {
    missing.add(url);
    if (current === audio) speakText(speaker, line);
  };
  audio.addEventListener('error', fallback, { once: true });
  const p = audio.play();
  if (p && p.catch) p.catch((err) => { if (err && err.name === 'NotSupportedError') fallback(); });
}
