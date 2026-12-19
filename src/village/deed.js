// The land deed every player signs before their plot is theirs. The wording is a first draft for testing;
// a lawyer should check it before launch (see docs/plan.md, "Land deed").
export const RULES = [
  'One free starter plot per Google account.',
  'The land is part of the game. You get the right to use it in the game; it is not real property and can never be bought, sold or swapped for real money.',
  'Keep it kind: no offensive names, signs or shapes on your plot.',
  'Visit your land. After 60 days away it sleeps and crops wither; after 180 days your house is packed away and the land returns to the village. Come back and you get a new plot and your house again.',
  'The village may move a plot for repairs or changes, with notice, to one the same size or better.',
  'You are 18 or older.',
];
export const PLOT = { no: 'SH-0012', plot: 'Plot 12', district: 'Sakura Hill', size: '16 m × 14 m' };

// Draws the deed (paper, title, details, rules, signature and red seal) into a canvas, 1024 x 712.
export function drawDeed(canvas, d) {
  const W = 1024, H = 712; canvas.width = W; canvas.height = H; const g = canvas.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f4ead2'); gr.addColorStop(1, '#e8d9b5'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(120,90,40,${Math.random() * .06})`; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
  g.strokeStyle = '#8a2f2a'; g.lineWidth = 6; g.strokeRect(22, 22, W - 44, H - 44); g.lineWidth = 2; g.strokeRect(34, 34, W - 68, H - 68);
  g.fillStyle = '#2a1c13'; g.textAlign = 'center';
  g.font = '700 56px Georgia,serif'; g.fillText('Land Deed', W / 2, 108);
  g.font = '400 24px Georgia,serif'; g.fillStyle = '#5a4630'; g.fillText('Granted free by the village of Otaga Meadows', W / 2, 146);
  g.textAlign = 'left'; g.font = '400 24px Georgia,serif'; g.fillStyle = '#2a1c13';
  const P = Object.assign({}, PLOT, d.land); // d.land: { no, plot, district } of a plot bought later
  const rows = [['Deed no.', P.no], ['Holder', d.name || '—'], ['Land', `${P.plot}, ${P.district}`], ['Size', P.size], ['Date', d.date || '—']];
  rows.forEach(([k, v], i) => { g.fillStyle = '#7a6448'; g.fillText(k, 80, 210 + i * 36); g.fillStyle = '#2a1c13'; g.font = '700 24px Georgia,serif'; g.fillText(v, 220, 210 + i * 36); g.font = '400 24px Georgia,serif'; });
  g.font = '400 19px Georgia,serif'; g.fillStyle = '#3a2a1e'; let y = 410;
  RULES.forEach((r, i) => { const words = `${i + 1}. ${r}`.split(' '); let line = ''; words.forEach(w => { if (g.measureText(line + w).width > 640) { g.fillText(line, 80, y); y += 24; line = '   '; } line += w + ' '; }); g.fillText(line, 80, y); y += 30; });
  // signature line and seal
  g.strokeStyle = '#7a6448'; g.lineWidth = 2; g.beginPath(); g.moveTo(760, 600); g.lineTo(960, 600); g.stroke();
  g.fillStyle = '#7a6448'; g.font = '400 18px Georgia,serif'; g.textAlign = 'center'; g.fillText('Signed by the holder', 860, 626);
  if (d.signed) {
    g.fillStyle = '#2a1c13'; g.font = 'italic 34px Georgia,serif'; g.fillText(d.name, 860, 590);
    g.save(); g.translate(860, 470); g.rotate(-.08); g.fillStyle = 'rgba(190,40,30,.88)'; g.strokeStyle = 'rgba(190,40,30,.88)';
    g.lineWidth = 7; g.beginPath(); g.roundRect(-70, -70, 140, 140, 14); g.stroke(); g.lineWidth = 3; g.strokeRect(-58, -58, 116, 116);
    g.font = '700 64px Georgia,serif'; g.textBaseline = 'middle'; g.fillText((d.name || '?').trim().charAt(0).toUpperCase(), 0, -6);
    g.font = '700 15px system-ui,sans-serif'; g.fillText('OTAGA', 0, 42); g.restore();
  }
  return canvas;
}
