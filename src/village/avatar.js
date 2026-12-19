// Villagers: the player, shopkeepers and people walking the market. Real human bodies (male or female)
// from human.js, dressed in a kimono top with an obi, and a hakama (men) or a long flowered robe (women).
// makeAvatar(T, look, { q }) -> { group, setLook(look), update(dt, speed), setName(text), look }
// look: { body: 'female'|'male', robe, obi, hair: 'short'|'bun'|'long', hairCol, hat: 'none'|'kasa'|'band' }
// q: detail (lower is finer): 1.8 for you, 3 for villagers. The model stands on y = 0 and faces +z.
import { cloneBody, poser } from './human.js';

export const LOOKS = {
  body: ['female', 'male'],
  robe: ['#2f4a7a', '#8a2f3c', '#3f6b4a', '#6b4a7a', '#c9b48a'],
  obi: ['#d9a441', '#c8321f', '#e8e2d0', '#2a2a30'],
  hair: ['short', 'bun', 'long'],
  hairCol: ['#1b1512', '#4a2e1e', '#8a6a4a'],
  hat: ['none', 'kasa', 'band'],
};
export const DEFAULT_LOOK = { body: 'female', robe: LOOKS.robe[1], obi: LOOKS.obi[0], hair: 'bun', hairCol: LOOKS.hairCol[0], hat: 'none' };
// saves from before there was a choice of body: long hair or a bun means a woman
const bodyOf = l => l.body || (l.hair === 'bun' || l.hair === 'long' ? 'female' : 'male');

export function makeAvatar(T, look = DEFAULT_LOOK, opt = {}) {
  const q = opt.q || (matchMedia('(pointer:coarse)').matches ? 3.6 : 3), group = new T.Group();
  let c = null, update = () => {}, tag = null, sex = null;
  const strawM = new T.MeshStandardMaterial({ color: '#c9a868', roughness: .9, side: T.DoubleSide }), bandM = new T.MeshStandardMaterial({ color: '#e8e2d0', roughness: .9 });
  const hat = new T.Group();

  function setLook(l) {
    look = Object.assign({}, DEFAULT_LOOK, l); look.body = bodyOf(Object.assign({}, l));
    if (look.body !== sex) { sex = look.body; if (c) group.remove(c.root);
      c = cloneBody(T, sex === 'female', q); group.add(c.root); update = poser(T, c); c.head.add(hat); }
    const col = new T.Color(), set = (k, v) => (c.parts[k] || []).forEach(m => m.color.set(v));
    set('robe', look.robe); set('obi', look.obi); set('hair', look.hairCol); set('hakama', col.set(look.robe).multiplyScalar(.35).offsetHSL(0, -.1, -.02));
    set('hairHi', col.set(look.hairCol).offsetHSL(0, 0, .06));
    // the flowered robe: the pattern is in the vertex colours, so they take the robe colour
    if (c.robe) { const a = c.robe.geometry.attributes.color, petal = c.robe.geometry.userData.petal, base = new T.Color(look.robe), light = base.clone().lerp(new T.Color('#fff4ea'), .55);
      for (let i = 0; i < a.count; i++) { const k = petal[i] ? light : base; a.setXYZ(i, k.r, k.g, k.b); } a.needsUpdate = true; }
    c.bun.visible = look.hair === 'bun'; c.long.visible = look.hair === 'long';
    hat.clear();
    if (look.hat === 'kasa') { const k = new T.Mesh(new T.ConeGeometry(.3, .13, 28, 1, true), strawM); k.position.y = .25; k.castShadow = true; hat.add(k); }
    if (look.hat === 'band') { const b = new T.Mesh(new T.TorusGeometry(.091, .011, 6, 28), bandM); b.position.y = .125; b.rotation.x = Math.PI / 2; hat.add(b); }
  }
  setLook(look);

  function setName(text) {
    if (tag) { group.remove(tag); tag.material.map.dispose(); tag.material.dispose(); tag = null; }
    if (!text) return;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const g = cv.getContext('2d');
    g.font = '700 54px system-ui,sans-serif'; const w = Math.min(500, g.measureText(text).width + 64);
    g.fillStyle = 'rgba(16,12,28,.78)'; g.beginPath(); g.roundRect((512 - w) / 2, 18, w, 92, 46); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 66);
    tag = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), depthWrite: false, toneMapped: false }));
    tag.scale.set(1.1, .275, 1); tag.position.set(0, 2.12, 0); group.add(tag);
  }
  return { group, setLook, update: (dt, speed) => update(dt, speed), setName, get look() { return look; } };
}
