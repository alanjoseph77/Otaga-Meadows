// The player's character: a villager in a yukata with an obi, simple enough for cheap phones.
// makeAvatar(T, look) -> { group, setLook(look), update(dt, speed), setName(text) }
// look: { robe, obi, hair: 'short'|'bun'|'long', hairCol, hat: 'none'|'kasa'|'band' }
// The model stands on y=0, about 1.65 m tall, and faces +z.
export const LOOKS = {
  robe: ['#2f4a7a', '#8a2f3c', '#3f6b4a', '#6b4a7a', '#c9b48a'],
  obi: ['#d9a441', '#c8321f', '#e8e2d0', '#2a2a30'],
  hair: ['short', 'bun', 'long'],
  hairCol: ['#1b1512', '#4a2e1e', '#8a6a4a'],
  hat: ['none', 'kasa', 'band'],
};
export const DEFAULT_LOOK = { robe: LOOKS.robe[0], obi: LOOKS.obi[0], hair: 'short', hairCol: LOOKS.hairCol[0], hat: 'none' };

export function makeAvatar(T, look = DEFAULT_LOOK) {
  const group = new T.Group(), body = new T.Group(); group.add(body);
  const mat = c => new T.MeshStandardMaterial({ color: c, roughness: .85 });
  const skin = mat('#e8c4a2'), dark = mat('#1a1410'), wood = mat('#6b4a30'), white = mat('#efe9dc');
  const robeM = mat(look.robe), obiM = mat(look.obi), hairM = mat(look.hairCol), strawM = mat('#c9a868'), bandM = mat('#e8e2d0');
  const add = (parent, geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };

  // robe: a lathe from the hem up to the neck, a touch wider at the hem like a real yukata
  const prof = [[.0, .1], [.25, .1], [.23, .35], [.19, .7], [.17, .95], [.19, 1.12], [.21, 1.3], [.16, 1.4], [.07, 1.45], [0, 1.45]].map(([r, y]) => new T.Vector2(r, y));
  const robe = add(body, new T.LatheGeometry(prof, 18), robeM, 0, 0, 0); robe.scale.set(1, 1, .82);
  // crossed collar (left over right) and the obi with a bow at the back
  [[-1, .35], [1, -.35]].forEach(([s, a]) => { const c = add(body, new T.BoxGeometry(.05, .34, .02), white, s * .045, 1.28, .165); c.rotation.z = a; });
  add(body, new T.CylinderGeometry(.19, .185, .16, 18), obiM, 0, .98, 0).scale.set(1, 1, .84);
  const bow = add(body, new T.BoxGeometry(.26, .12, .07), obiM, 0, 1.0, -.17); bow.rotation.z = .08;
  // feet in geta, peeking out under the hem
  const feet = [-1, 1].map(s => { const f = new T.Group(); f.position.set(s * .08, 0, 0); body.add(f);
    add(f, new T.BoxGeometry(.09, .04, .22), wood, 0, .03, .02); add(f, new T.BoxGeometry(.075, .05, .16), skin, 0, .075, .02); return f; });
  // arms: wide sleeves swinging from the shoulder, hands at the end
  const arms = [-1, 1].map(s => { const a = new T.Group(); a.position.set(s * .2, 1.33, 0); body.add(a);
    const sl = add(a, new T.CylinderGeometry(.06, .1, .5, 10), robeM, s * .03, -.24, 0); sl.rotation.z = s * .12;
    add(a, new T.SphereGeometry(.045, 10, 8), skin, s * .06, -.52, .01); return a; });
  // head, face and hair
  const head = new T.Group(); head.position.set(0, 1.56, 0); body.add(head);
  add(head, new T.CylinderGeometry(.045, .05, .08, 10), skin, 0, -.1, 0);
  add(head, new T.SphereGeometry(.12, 20, 16), skin, 0, 0, 0).scale.set(1, 1.08, 1);
  [-1, 1].forEach(s => add(head, new T.SphereGeometry(.014, 8, 6), dark, s * .042, .01, .108));
  const hairG = new T.Group(); head.add(hairG);
  const hat = new T.Group(); head.add(hat);
  let tag = null;

  function setLook(l) {
    look = Object.assign({}, DEFAULT_LOOK, l);
    robeM.color.set(look.robe); obiM.color.set(look.obi); hairM.color.set(look.hairCol);
    hairG.clear(); hat.clear();
    // a cap over the top, and the back of the head down to the neck; the face stays clear
    add(hairG, new T.SphereGeometry(.131, 20, 8, 0, Math.PI * 2, 0, Math.PI * .3), hairM, 0, .004, -.004);
    add(hairG, new T.SphereGeometry(.129, 20, 12, Math.PI, Math.PI, 0, Math.PI * .62), hairM, 0, .004, -.006);
    if (look.hair === 'bun') add(hairG, new T.SphereGeometry(.06, 12, 10), hairM, 0, .1, -.1);
    if (look.hair === 'long') add(hairG, new T.BoxGeometry(.22, .3, .06), hairM, 0, -.13, -.1);
    if (look.hat === 'kasa') { add(hat, new T.ConeGeometry(.3, .14, 24, 1, true), strawM, 0, .16, 0).material.side = T.DoubleSide; add(hat, new T.CylinderGeometry(.07, .09, .05, 12), strawM, 0, .1, 0); }
    if (look.hat === 'band') add(hat, new T.TorusGeometry(.124, .016, 6, 24), bandM, 0, .05, 0).rotation.x = Math.PI / 2;
  }
  setLook(look);

  function setName(text) {
    if (tag) { group.remove(tag); tag.material.map.dispose(); tag.material.dispose(); tag = null; }
    if (!text) return;
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
    g.font = '700 54px system-ui,sans-serif'; const w = Math.min(500, g.measureText(text).width + 64);
    g.fillStyle = 'rgba(16,12,28,.78)'; g.beginPath(); g.roundRect((512 - w) / 2, 18, w, 92, 46); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 66);
    tag = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthWrite: false, toneMapped: false }));
    tag.scale.set(1.1, .275, 1); tag.position.set(0, 2.05, 0); group.add(tag);
  }

  // walking: arms and feet swing in step, the body bobs; standing: a slow breath
  let phase = 0, idle = 0;
  function update(dt, speed) {
    const k = Math.min(1, speed / 2.6); phase += dt * (2.2 + speed * 2.4) * (k > .05 ? 1 : 0); idle += dt;
    const sw = Math.sin(phase) * .55 * k;
    arms[0].rotation.x = sw; arms[1].rotation.x = -sw;
    feet[0].position.z = -sw * .22; feet[1].position.z = sw * .22;
    feet[0].position.y = Math.max(0, Math.sin(phase)) * .05 * k; feet[1].position.y = Math.max(0, -Math.sin(phase)) * .05 * k;
    body.position.y = Math.abs(Math.cos(phase)) * .035 * k + Math.sin(idle * 1.6) * .004;
    body.rotation.x = .06 * k; head.rotation.y = Math.sin(idle * .5) * .12 * (1 - k);
  }
  return { group, setLook, update, setName, get look() { return look; } };
}
