/* Small illustrated scenes for picture frames that have no photo yet. Used by the 3D house and by the editor. */
export const ARTS = [
  { label: 'Sunset walk', sky: ['#f7b27a', '#8a4a78'] },
  { label: 'By the sea', sky: ['#8ec5e8', '#3f7a6a'] },
  { label: 'Rose evening', sky: ['#f2a0b4', '#5a4a90'] },
  { label: 'Golden hour', sky: ['#ffd98a', '#b0603a'] },
  { label: 'Quiet morning', sky: ['#a8d8c0', '#3a5a8a'] },
  { label: 'Violet dusk', sky: ['#d0a8e8', '#503a78'] },
  { label: 'Lake side', sky: ['#f5c09a', '#2f5a70'] },
  { label: 'Red sky', sky: ['#ffb0a0', '#7a3050'] },
]

/** Draw scene number `art` into the box x, y, w, h of a 2D canvas context. */
export function drawArt(g, art, x, y, w, h) {
  const { sky } = ARTS[art] || ARTS[0]
  const u = Math.min(w, h)
  g.save()
  g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y)
  const q = g.createLinearGradient(0, 0, 0, h)
  q.addColorStop(0, sky[0]); q.addColorStop(1, sky[1])
  g.fillStyle = q; g.fillRect(0, 0, w, h)
  g.fillStyle = 'rgba(255,245,220,.85)'
  g.beginPath(); g.arc(w * (0.28 + 0.06 * (art % 8)), h * 0.3, u * 0.1, 0, 7); g.fill()
  g.fillStyle = 'rgba(30,20,45,.45)'
  g.beginPath(); g.moveTo(0, h * 0.75); g.quadraticCurveTo(w * 0.3, h * 0.45, w * 0.55, h * 0.72); g.quadraticCurveTo(w * 0.8, h * 0.5, w, h * 0.7); g.lineTo(w, h); g.lineTo(0, h); g.fill()
  g.fillStyle = 'rgba(20,12,30,.85)'
  ;[-1, 1].forEach((s, k) => {
    g.beginPath(); g.arc(w / 2 + s * u * 0.085, h * 0.58 - k * u * 0.035, u * 0.06, 0, 7); g.fill()
    g.beginPath(); g.ellipse(w / 2 + s * u * 0.085, h * 0.84 - k * u * 0.02, u * 0.085, u * 0.2, 0, 0, 7); g.fill()
  })
  g.restore()
}

const cache = {}
export function artImage(art) {
  if (!cache[art]) {
    const c = document.createElement('canvas')
    c.width = 480; c.height = 360
    drawArt(c.getContext('2d'), art, 0, 0, 480, 360)
    cache[art] = c.toDataURL('image/jpeg', 0.85)
  }
  return cache[art]
}
