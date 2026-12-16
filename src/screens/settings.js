// Parent settings: the only screen with text. Opened by holding the gear for 3 seconds.
import { UI } from '../catalog.js';
import { getImage } from '../game/images.js';
import { trackPointer } from '../game/drag.js';
import { popIn, bounce } from '../game/fx.js';
import * as sfx from '../audio/sfx.js';
import * as voice from '../audio/voice.js';

const FONT = 'Arial, Helvetica, sans-serif';

// layer: a Konva layer to draw on (it is cleaned up again on close)
export function openSettings(stage, layer, onClose) {
  const g = new Konva.Group();
  const dim = new Konva.Rect({ width: 1600, height: 900, fill: 'rgba(90,40,70,0.55)' });
  const panel = new Konva.Rect({
    x: 400, y: 150, width: 800, height: 600, cornerRadius: 48, fill: '#fff',
    shadowColor: '#a0406a', shadowOpacity: 0.3, shadowBlur: 30, shadowOffsetY: 12,
  });
  g.add(dim, panel);
  g.add(new Konva.Text({ x: 400, y: 190, width: 800, align: 'center', text: 'Parent settings', fontFamily: FONT, fontStyle: 'bold', fontSize: 54, fill: '#6b3a55' }));

  const row = (y, label, isOn, setOn, play) => {
    g.add(new Konva.Text({ x: 460, y: y + 26, text: label, fontFamily: FONT, fontSize: 46, fill: '#6b3a55' }));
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
    sw.on('pointerdown', (e) => {
      trackPointer(stage, e.evt, {
        onEnd: (p, s, moved, cancelled) => {
          if (cancelled) return;
          setOn(!isOn());
          paint();
          bounce(sw, 1.08);
          if (play) play();
        },
      });
    });
    g.add(sw);
    paint();
  };
  row(300, 'Sound effects', sfx.isOn, sfx.setOn, () => sfx.play('pop'));
  row(430, 'Voice', voice.isOn, voice.setOn, () => voice.say('narrator', 'hello'));
  g.add(new Konva.Text({
    x: 460, y: 560, width: 680, lineHeight: 1.3, fontFamily: FONT, fontSize: 30, fill: '#9a7b8c',
    text: 'Voices use the device speech. To use recorded voices, put mp3 files in assets/voice/ (for example mom_hello.mp3).',
  }));

  // big round "done" button
  const done = new Konva.Group({ x: 800, y: 700 });
  done.add(new Konva.Circle({ radius: 64, fill: '#fff', shadowColor: '#a0406a', shadowOpacity: 0.25, shadowBlur: 14, shadowOffsetY: 5 }));
  done.add(new Konva.Image({ image: getImage(UI.yes), x: -44, y: -44, width: 88, height: 88 }));
  const close = () => { g.destroy(); layer.draw(); if (onClose) onClose(); };
  done.on('pointerdown', (e) => {
    trackPointer(stage, e.evt, { onEnd: (p, s, moved, cancelled) => { if (!cancelled) close(); } });
  });
  g.add(done);

  layer.add(g);
  popIn(panel);
  layer.draw();
  return close;
}
