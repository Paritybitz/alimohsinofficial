/**
 * A tileable washi fibre texture, drawn once on a 2D canvas: long kozo
 * fibres, short pulp flecks and fine grain. White marks on black; the
 * paper shader reads the red channel as "fibre density".
 */
export function makeFibreCanvas(size = 512, seed = 7): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  let s = seed
  const rand = () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }

  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, size, size)

  // Draw a shape at every wrapped offset so the tile repeats seamlessly.
  const wrapped = (draw: (dx: number, dy: number) => void) => {
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) draw(dx, dy)
  }

  // Long fibres: gently curved, mostly running one way like hand-made paper.
  ctx.lineCap = 'round'
  for (let i = 0; i < 420; i++) {
    const x = rand() * size
    const y = rand() * size
    const len = 18 + rand() ** 2 * 120
    const angle = (rand() - 0.5) * 1.4 + (rand() < 0.3 ? Math.PI / 2 : 0)
    const bend = (rand() - 0.5) * len * 0.6
    const ex = x + Math.cos(angle) * len
    const ey = y + Math.sin(angle) * len
    const cx = (x + ex) / 2 + Math.cos(angle + Math.PI / 2) * bend
    const cy = (y + ey) / 2 + Math.sin(angle + Math.PI / 2) * bend
    ctx.strokeStyle = `rgba(255,255,255,${0.08 + rand() * 0.28})`
    ctx.lineWidth = 0.35 + rand() * 0.9
    wrapped((dx, dy) => {
      ctx.beginPath()
      ctx.moveTo(x + dx, y + dy)
      ctx.quadraticCurveTo(cx + dx, cy + dy, ex + dx, ey + dy)
      ctx.stroke()
    })
  }

  // Pulp flecks.
  for (let i = 0; i < 1400; i++) {
    const x = rand() * size
    const y = rand() * size
    const r = 0.3 + rand() ** 3 * 1.8
    ctx.fillStyle = `rgba(255,255,255,${0.05 + rand() * 0.2})`
    wrapped((dx, dy) => {
      ctx.beginPath()
      ctx.ellipse(x + dx, y + dy, r * (1 + rand()), r, rand() * Math.PI, 0, Math.PI * 2)
      ctx.fill()
    })
  }

  // Fine grain.
  const image = ctx.getImageData(0, 0, size, size)
  const data = image.data
  for (let i = 0; i < data.length; i += 4) {
    const g = rand() * 26
    data[i] = Math.min(255, data[i] + g)
    data[i + 1] = data[i]
    data[i + 2] = data[i]
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}
