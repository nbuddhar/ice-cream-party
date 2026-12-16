// M0 "Hello" screen: proves that Konva loads, scaling to 1600x900 works,
// and one-finger touch works. Real screens arrive in later milestones.

const DESIGN_W = 1600;
const DESIGN_H = 900;

const container = document.getElementById('game');
const stage = new Konva.Stage({ container: 'game', width: DESIGN_W, height: DESIGN_H });
const layer = new Konva.Layer();
stage.add(layer);

// Fit the 1600x900 design area into whatever the window size is.
function fit() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const scale = Math.min(w / DESIGN_W, h / DESIGN_H);
  stage.width(w);
  stage.height(h);
  layer.scale({ x: scale, y: scale });
  layer.position({ x: (w - DESIGN_W * scale) / 2, y: (h - DESIGN_H * scale) / 2 });
}
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', fit);
fit();

// Background
layer.add(new Konva.Rect({ x: 0, y: 0, width: DESIGN_W, height: DESIGN_H, fill: '#ffd6e7' }));

// A simple ice cream made from shapes (the real art will come from catalog.js later).
const icecream = new Konva.Group({ x: DESIGN_W / 2, y: 470 });
icecream.add(new Konva.Line({
  points: [-110, 0, 110, 0, 0, 300], closed: true,
  fill: '#f2b56b', stroke: '#8a5a2b', strokeWidth: 10, lineJoin: 'round',
}));
icecream.add(new Konva.Circle({
  x: 0, y: -20, radius: 130, fill: '#ff9ec7', stroke: '#c0457f', strokeWidth: 10,
}));
icecream.add(new Konva.Circle({ x: -40, y: -40, radius: 12, fill: '#4a2a3a' }));
icecream.add(new Konva.Circle({ x: 40, y: -40, radius: 12, fill: '#4a2a3a' }));
icecream.add(new Konva.Arc({
  x: 0, y: -10, innerRadius: 30, outerRadius: 30, angle: 140, rotation: 20,
  stroke: '#4a2a3a', strokeWidth: 10, lineCap: 'round',
}));
layer.add(icecream);

const hello = new Konva.Text({
  x: 0, y: 60, width: DESIGN_W, align: 'center',
  text: 'Hello!', fontSize: 130, fontStyle: 'bold', fontFamily: 'system-ui, sans-serif', fill: '#7a4a63',
});
layer.add(hello);

// Tap the ice cream: it wiggles. (Confirms one-finger touch works.)
let busy = false;
function wiggle() {
  if (busy) return;
  busy = true;
  new Konva.Tween({
    node: icecream, duration: 0.15, rotation: 8, easing: Konva.Easings.EaseInOut,
    onFinish() {
      new Konva.Tween({
        node: icecream, duration: 0.6, rotation: 0, easing: Konva.Easings.ElasticEaseOut,
        onFinish() { busy = false; },
      }).play();
    },
  }).play();
}
icecream.on('pointerdown', wiggle);
