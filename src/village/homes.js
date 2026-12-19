// The 9 homes a player can own, in level order, each shown on its own plot beside the walk.
// Homes in level order along the walk. plot: which plot beside the path; z: where the house stands; w,d,acz: the gravel round it.
export const HOMES = [
  { plot: 0, kind: 'hut', z: -1.6, w: 4.6, d: 5.3, acz: -.95, label: ['HOME 1', 'Small hut', 'Free · starter home'] },
  { plot: 1, kind: 'farm', z: -1.5, w: 8.2, d: 7.4, acz: -.55, bed: false, label: ['HOME 2', 'Farmhouse', '5,000 coins · Level 5'] },
  { plot: 2, kind: 'lantern', z: -1.6, w: 5.6, d: 5.8, acz: -.95, label: ['HOME 3', 'Lantern cottage', '8,000 coins · Level 7'] },
  { plot: 3, kind: 'machiya', z: -.4, w: 5.6, d: 8.3, acz: -.25, bed: false, label: ['HOME 4', 'Town house', '12,000 coins · Level 10'] },
  { plot: 4, kind: 'tea', z: -1.9, w: 5, d: 5.8, acz: -.85, label: ['HOME 5', 'Tea house', '20,000 coins · Level 15'] },
  { plot: 5, kind: 'veranda', z: -1.6, s: .78, w: 7.4, d: 7.9, acz: -.55, bed: false, label: ['HOME 6', 'Veranda house', '25,000 coins · Level 18'] },
  { plot: 6, kind: 'big', z: -1.4, s: .76, opt: { gateZ: 6.9 }, w: 8.8, d: 6.6, acz: -1.0, bed: false, label: ['HOME 7', 'Big house', '50,000 coins · 2 x 2 plots'] },
  { plot: 7, kind: 'pavilion', z: -1.5, s: .76, w: 8.2, d: 6.8, acz: -1.0, bed: false, top: true, label: ['HOME 8', 'Two-roof pavilion', '80,000 coins · Level 25'] },
  { plot: 8, kind: 'kura', z: -1.2, w: 3.6, d: 3.6, acz: -1.2, label: ['EXTRA', 'Storehouse', '3,000 coins · more bag space'] },
].map(h => Object.assign({ cam: [0, 2, 8], look: [0, 1, 0] }, h));
