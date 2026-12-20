// Game sounds and soft music, made on the fly with the engine's own audio (no sound files):
// the engine already plays the night (wind, water, insects, frogs) and footsteps; this adds what the game does.
// sfx(name) plays one effect; music runs a slow pentatonic tune on a koto-like bell, quietly, with rests.
const PENTA = [0, 2, 4, 7, 9];                       // C D E G A
const hz = n => 261.63 * Math.pow(2, n / 12);
const note = k => hz(PENTA[((k % 5) + 5) % 5] + 12 * Math.floor(k / 5));   // k-th step of the scale

let fx = 1, mus = .6, musGain = null, songT = 2, songK = 5, bar = 0;
const S = () => window.__snd && window.__snd();

export function setVolumes(effects, music) { fx = effects; mus = music; if (musGain) musGain.gain.value = .55 * mus; }

export function sfx(name) {
  const s = S(); if (!s || !fx) return; const v = fx;
  switch (name) {
    case 'click': s.hit('bandpass', 2400, 2, .05 * v, .05, 0); break;
    case 'open': s.chime(note(7), .03 * v, .9); break;
    case 'close': s.chime(note(5), .025 * v, .7); break;
    case 'coin': s.chime(note(14), .05 * v, 1.1); s.chime(note(16), .04 * v, 1.2, .07); break;
    case 'buy': s.chime(note(12), .04 * v, 1); s.chime(note(10), .035 * v, 1, .08); break;
    case 'plant': s.thump(150, 70, .18 * v, .18); s.hit('lowpass', 500, 0, .08 * v, .12, .02); break;
    case 'water': s.hit('bandpass', 1300, .7, .08 * v, .55, 0); s.hit('bandpass', 2100, .9, .05 * v, .45, .12); break;
    case 'harvest': [5, 7, 9].forEach((k, i) => s.chime(note(k), .04 * v, 1.4, i * .07)); s.hit('lowpass', 700, 0, .08 * v, .1, 0); break;
    case 'place': s.thump(120, 80, .16 * v, .16); break;
    case 'door': s.hit('lowpass', 420, 0, .12 * v, .3, 0); s.thump(90, 60, .1 * v, .25, .05); break;
    case 'bad': s.thump(140, 90, .1 * v, .2); break;
    case 'goal': [7, 9, 12, 14].forEach((k, i) => s.chime(note(k), .05 * v, 2.2, i * .11)); break;
    case 'level': [5, 7, 9, 10, 12, 14, 17].forEach((k, i) => s.chime(note(k), .055 * v, 2.6, i * .09)); break;
    case 'build': [0, 4, 7, 9, 12].forEach((k, i) => s.chime(note(k + 5), .05 * v, 2.6, i * .14)); s.thump(110, 55, .2 * v, .4); break;
  }
}

// call every frame: a phrase of 4 to 7 notes, then a rest; a low note at the start of each phrase
export function musicFrame(dt) {
  const s = S(); if (!s) return;
  if (!musGain) { musGain = s.ctx.createGain(); musGain.gain.value = .55 * mus; musGain.connect(s.master); }
  if (!mus) return;
  songT -= dt; if (songT > 0) return;
  if (bar <= 0) { bar = 4 + Math.floor(Math.random() * 4); songT = 2.4 + Math.random() * 3; s.chime(note(songK % 5 - 5), .05, 3.2, 0, musGain); return; }
  // a gentle walk up and down the scale, mostly by one step
  const r = Math.random(); songK += r < .4 ? 1 : r < .8 ? -1 : r < .9 ? 2 : -2; songK = Math.max(2, Math.min(13, songK));
  s.chime(note(songK), .045, 2.4, 0, musGain); if (Math.random() < .25) s.chime(note(songK - 2), .03, 2.2, .02, musGain);
  bar--; songT = [.55, .8, .8, 1.1][Math.floor(Math.random() * 4)];
}
