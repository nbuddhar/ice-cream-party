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

// ---- picking the most natural-sounding voice on the device
// Device voices vary a lot: modern "Natural / Neural / Premium / Enhanced" ones sound far better
// than the old built-in ones. We rank what is installed and give each family member their own.
const FEMALE = /samantha|ava\b|allison|susan|victoria|karen|moira|tessa|serena|zira|aria|jenny|hazel|emma|joanna|salli|kendra|kimberly|ivy|libby|sonia|natasha|catherine|fiona|nicky|stephanie|zoe/i;
const MALE = /daniel|alex\b|oliver|aaron|arthur|gordon|david|mark\b|guy\b|ryan|matthew|joey|justin|george|james|thomas|rishi|lee\b|brian|russell|eric|christopher|tom\b|evan|nathan/i;
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred\b|junior|ralph|kathy|princess|grandma|grandpa|rocko|shelley|sandy|flo\b|eddy|reed\b|robot/i;

export function scoreVoice(v) {
  let s = 0;
  if (/natural|neural|online/i.test(v.name)) s += 60;
  if (/premium|enhanced|siri/i.test(v.name)) s += 40;
  if (/google/i.test(v.name)) s += 15;
  if (genderOf(v.name)) s += 10;
  if (/compact/i.test(v.name)) s -= 25;
  if (/^en[-_]US/i.test(v.lang)) s += 6; else if (/^en[-_](GB|AU|IE|ZA|IN)/i.test(v.lang)) s += 3;
  if (v.localService) s += 4;
  return s;
}

// 'f', 'm' or null (unknown) from a voice's name
export function genderOf(name) {
  if (/female|woman/i.test(name)) return 'f';
  if (/\bmale\b|\bman\b/i.test(name)) return 'm';
  if (FEMALE.test(name)) return 'f';
  if (MALE.test(name)) return 'm';
  return null;
}

// Best English voices for a gender ('f' or 'm'), best first. Voices of unknown gender are skipped.
export function rankVoices(list, gender) {
  return list
    .filter((v) => /^en/i.test(v.lang) && !NOVELTY.test(v.name) && genderOf(v.name) === gender)
    .sort((a, b) => scoreVoice(b) - scoreVoice(a));
}

let allVoices = [];
function loadVoices() {
  try { allVoices = (window.speechSynthesis && window.speechSynthesis.getVoices()) || []; } catch (e) { allVoices = []; }
}
if (window.speechSynthesis) {
  loadVoices();
  window.speechSynthesis.addEventListener && window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
}

function voiceFor(c) {
  const gender = c ? c.gender : 'f';
  const pool = rankVoices(allVoices, gender);
  if (pool.length) return pool[Math.min(c ? c.voiceNo : 0, pool.length - 1)];
  // no voice we can tell the gender of: any decent English one
  const any = allVoices.filter((v) => /^en/i.test(v.lang) && !NOVELTY.test(v.name)).sort((a, b) => scoreVoice(b) - scoreVoice(a));
  return any[0] || null;
}

const jitter = (amount) => (Math.random() * 2 - 1) * amount;

function speakText(speaker, line) {
  const synth = window.speechSynthesis;
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return;
  const text = textFor(line);
  const u = new SpeechSynthesisUtterance(text);
  const c = characterById(speaker);
  const v = voiceFor(c);
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
  // A little change from one saying to the next, and a lift for excited lines, so it is less flat.
  const excited = /!$/.test(text) ? 1 : 0;
  u.pitch = (c ? c.pitch : 1.1) + jitter(0.05) + excited * 0.07;
  u.rate = (c ? c.rate : 0.95) + jitter(0.04) + excited * 0.03;
  u.volume = 1;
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
