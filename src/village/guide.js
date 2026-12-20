// The goal guide: a gold arrow that bobs above whatever your current goal needs (a bed, a shop, your door),
// with a soft ring on the ground. It glows with the garden's bloom. set([x, y, z]) or set(null) to hide it.
export function makeGuide() {
  const T = window.__THREE, S = window.__scene, g = new T.Group(); g.visible = false; S.add(g);
  const gold = new T.MeshBasicMaterial({ color: '#ffd66b', transparent: true, opacity: .95 });
  const arrow = new T.Group(); g.add(arrow);
  const head = new T.Mesh(new T.ConeGeometry(.22, .38, 4), gold); head.rotation.x = Math.PI; head.rotation.y = Math.PI / 4; arrow.add(head);
  const shaft = new T.Mesh(new T.BoxGeometry(.11, .34, .11), gold); shaft.position.y = .34; arrow.add(shaft);
  const ring = new T.Mesh(new T.RingGeometry(.55, .66, 40), new T.MeshBasicMaterial({ color: '#ffd66b', transparent: true, opacity: .55, side: T.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; g.add(ring);
  let t = 0, h = 2;
  return {
    set(p, height = 2) { if (!p) { g.visible = false; return; } g.visible = true; g.position.set(p[0], p[1], p[2]); h = height; },
    frame(dt) { if (!g.visible) return; t += dt; arrow.position.y = h + Math.sin(t * 3) * .12; arrow.rotation.y = t * 1.2;
      ring.position.y = .06; const k = (t * .8) % 1; ring.scale.setScalar(.7 + k * .7); ring.material.opacity = .6 * (1 - k); },
    get visible() { return g.visible; },
  };
}
