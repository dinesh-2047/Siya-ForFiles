import { canvas } from './render'
export function detect(c) {
  const { width: w, height: h } = c,
    d = c.getContext('2d').getImageData(0, 0, w, h).data
  const best = [Infinity, Infinity, Infinity, Infinity],
    points = [
      [0, 0],
      [100, 0],
      [100, 100],
      [0, 100],
    ]
  for (let y = 0; y < h; y += 3)
    for (let x = 0; x < w; x += 3) {
      const i = (y * w + x) * 4
      if (d[i] + d[i + 1] + d[i + 2] < 575) continue
      const dist = [x + y, w - x + y, w - x + h - y, x + h - y]
      dist.forEach((v, j) => {
        if (v < best[j]) {
          points[j] = [(100 * x) / w, (100 * y) / h]
          best[j] = v
        }
      })
    }
  return points.flat().map(Math.round)
}
/** Map the output rectangle to four user-reviewed corners via a projective transform. */
export function correct(c, s) {
  const { width: w, height: h } = c
  const points = s.corners || [0, 0, 100, 0, 100, 100, 0, 100]
  const [x0, y0, x1, y1, x2, y2, x3, y3] = points.map((v, i) => (v * (i % 2 ? h : w)) / 100)
  const W = Math.round(Math.max(Math.hypot(x1 - x0, y1 - y0), Math.hypot(x2 - x3, y2 - y3))),
    H = Math.round(Math.max(Math.hypot(x3 - x0, y3 - y0), Math.hypot(x2 - x1, y2 - y1)))
  const out = canvas(W, H),
    ctx = out.getContext('2d')
  const src = c.getContext('2d').getImageData(0, 0, w, h).data,
    img = ctx.createImageData(W, H)
  const ax = x1 - x2,
    bx = x3 - x2,
    cx = x0 - x1 + x2 - x3,
    ay = y1 - y2,
    by = y3 - y2,
    cy = y0 - y1 + y2 - y3
  const det = ax * by - bx * ay
  if (Math.abs(det) < 1) throw Error('Adjust the scan corners.')
  const g = (cx * by - bx * cy) / det,
    k = (ax * cy - cx * ay) / det
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const u = x / W,
        v = y / H,
        m = 1 + g * u + k * v
      const sx = Math.floor((x0 + (x1 * (1 + g) - x0) * u + (x3 * (1 + k) - x0) * v) / m)
      const sy = Math.floor((y0 + (y1 * (1 + g) - y0) * u + (y3 * (1 + k) - y0) * v) / m)
      const i = (sy * w + sx) * 4,
        j = (y * W + x) * 4
      const gray = src[i] * 0.3 + src[i + 1] * 0.59 + src[i + 2] * 0.11
      for (let n = 0; n < 3; n++)
        img.data[j + n] =
          s.color === 'Original'
            ? src[i + n]
            : s.color === 'Black & white'
              ? gray > 150
                ? 255
                : 0
              : s.color === 'Clean shadows'
                ? (gray - 75) * 1.9
                : gray
      img.data[j + 3] = 255
    }
  ctx.putImageData(img, 0, 0)
  return out
}
