// Someone's face close up, and drawing on it. Units on the face are the head's own, counted from the nose:
// eyes near (55, -29), cheeks near (79, 11), mouth at (0, 32), chin at (0, 76), whoever it is.
import { W } from './core.js';

/** Someone close up: `size` is the scale of the head's own space, whoever it is. Tools and paint use the same scale. */
export const closeUp = (app, size, noseY, o = {}) => { const k = app.kid({ x: W / 2, y: 0, head: size, still: true, ...o }); k.y = noseY - k.at('nose').y; k.update(0); k.size = size; return k; };
/** Draw in stage coordinates, but glued to the head. Call while the person is at rest. */
export const glue = (kid, fn) => {
  const n = kid.at('nose'), [ax, ay] = kid.def.anchors.nose.at, s = kid.size;
  return (c) => { c.save(); c.translate(ax, ay); c.scale(1 / s, 1 / s); c.translate(-n.x, -n.y); fn(c); c.restore(); };
};
/** From the nose, in the head's own units, to the stage. */
export const rel = (kid) => { const n = kid.at('nose'), s = kid.size; return (x, y) => ({ x: n.x + x * s, y: n.y + y * s }); };
/** The outline of the face from the nose, so that paint stays on the skin. */
export function facePath(kid) {
  const w = 132 * kid.def.kid.faceW, h = 122, k = kid.def.kid.cheeks, p = new Path2D();
  p.addPath(new Path2D(`M0,-1C.62,-1 1,-.6 1,-.04C1,.26 ${0.98 * k},.42 ${0.9 * k},.6C${0.76 * k},.9 .4,1.02 0,1.02C-.4,1.02 ${-0.76 * k},.9 ${-0.9 * k},.6C${-0.98 * k},.42 -1,.26 -1,-.04C-1,-.6 -.62,-1 0,-1Z`), new DOMMatrix([w, 0, 0, h, 0, -41.5]));
  return p;
}
