// Parent settings: the only screen with text. Opened by holding the gear for 3 seconds.
import { UI } from '../catalog.js';
import { getImage } from '../game/images.js';
import { trackPointer } from '../game/drag.js';
import { popIn, bounce } from '../game/fx.js';
import * as sfx from '../audio/sfx.js';
import * as voice from '../audio/voice.js';
import { view } from '../layout.js';
import { countPhotos, clearPhotos } from '../storage.js';

const FONT = 'Arial, Helvetica, sans-serif';
const INK = '#6b3a55';

// A tap on node calls fn (finger lifted on it, not dragged away).
function onTap(stage, node, fn) {
  node.on('pointerdown', (e) => {
    trackPointer(stage, e.evt, { onEnd: (p, s, moved, cancelled) => { if (!cancelled) fn(); } });
  });
}

// layer: a Konva layer to draw on (it is cleaned up again on close)
export function openSettings(stage, layer, onClose) {
  const ox = (view.W - 1600) / 2; // the panel is laid out for 1600 wide and centred
  const g = new Konva.Group({ x: ox });
  const dim = new Konva.Rect({ x: -ox, width: view.W, height: 900, fill: 'rgba(90,40,70,0.55)' });
  const panel = new Konva.Rect({
    x: 400, y: 90, width: 800, height: 700, cornerRadius: 48, fill: '#fff',
    shadowColor: '#a0406a', shadowOpacity: 0.3, shadowBlur: 30, shadowOffsetY: 12,
  });
  g.add(dim, panel);
  g.add(new Konva.Text({ x: 400, y: 125, width: 800, align: 'center', text: 'Parent settings', fontFamily: FONT, fontStyle: 'bold', fontSize: 54, fill: INK }));

  const row = (y, label, isOn, setOn, after) => {
    g.add(new Konva.Text({ x: 460, y: y + 24, text: label, fontFamily: FONT, fontSize: 46, fill: INK }));
    const sw = new Konva.Group({ x: 1000, y });
    const track = new Konva.Rect({ width: 150, height: 90, cornerRadius: 45 });
    const knob = new Konva.Circle({ y: 45, radius: 36, fill: '#fff', shadowColor: '#000', shadowOpacity: 0.25, shadowBlur: 6, shadowOffsetY: 2 });
    sw.add(track, knob);
    const paint = () => {
      const on = isOn();
      track.fill(on ? '#5fd17a' : '#c9c1cc');
      knob.x(on ? 105 : 45);
      layer.batchDraw();
    };
    onTap(stage, sw, () => { setOn(!isOn()); paint(); bounce(sw, 1.08); if (after) after(); });
    g.add(sw);
    paint();
  };
  row(225, 'Sound effects', sfx.isOn, sfx.setOn, () => sfx.play('pop'));
  row(345, 'Voice', voice.isOn, voice.setOn, () => voice.say('narrator', 'hello'));

  // Clear gallery: needs two taps, so it is not done by accident.
  const clear = new Konva.Group({ x: 460, y: 470 });
  const clearBg = new Konva.Rect({ width: 690, height: 90, cornerRadius: 45, fill: '#ffeef5', stroke: '#ffb3cf', strokeWidth: 3 });
  const clearText = new Konva.Text({ width: 690, height: 90, align: 'center', verticalAlign: 'middle', fontFamily: FONT, fontSize: 38, fill: INK, text: 'Clear gallery' });
  clear.add(clearBg, clearText);
  g.add(clear);
  let photos = 0, armed = false;
  const label = () => {
    clearText.text(armed ? 'Tap again to delete all photos' : `Clear gallery (${photos} photo${photos === 1 ? '' : 's'})`);
    clearBg.fill(armed ? '#ffd0df' : '#ffeef5');
    layer.batchDraw();
  };
  countPhotos().then((n) => { photos = n; label(); });
  onTap(stage, clear, async () => {
    if (!photos) { bounce(clear, 1.04); return; }
    if (!armed) { armed = true; label(); return; }
    await clearPhotos();
    photos = 0; armed = false; label();
    sfx.play('whoosh');
  });

  g.add(new Konva.Text({
    x: 460, y: 590, width: 690, lineHeight: 1.3, fontFamily: FONT, fontSize: 28, fill: '#9a7b8c',
    text: 'Photos stay on this device only. Voices use the device speech; to use recorded voices, put mp3 files in assets/voice/ (for example mom_hello.mp3).',
  }));

  // big round "done" button
  const done = new Konva.Group({ x: 800, y: 790 });
  done.add(new Konva.Circle({ radius: 64, fill: '#fff', shadowColor: '#a0406a', shadowOpacity: 0.25, shadowBlur: 14, shadowOffsetY: 5 }));
  done.add(new Konva.Image({ image: getImage(UI.yes), x: -44, y: -44, width: 88, height: 88 }));
  const close = () => { g.destroy(); layer.draw(); if (onClose) onClose(); };
  onTap(stage, done, close);
  g.add(done);

  layer.add(g);
  popIn(panel);
  layer.draw();
  return close;
}
