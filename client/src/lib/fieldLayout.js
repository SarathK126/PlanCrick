const VIEW = 146 // Metres across the drawing

/**
 * Works out sizes for the screen and puts each label where it covers no player and no other label.
 * men: [{ id, spot: [x, y], label }], with x already mirrored for a left-hander.
 */
export function layoutField({ men, selected, width, height }) {
  const k = VIEW / Math.min(width, height) // Metres per pixel
  const big = Math.min(width, height) > 460
  const r = (big ? 15 : 12) * k
  const font = (big ? 14.5 : 12.5) * k
  const edgeX = (width * k) / 2
  const edgeY = (height * k) / 2
  const boxes = men.map(({ spot: [x, y] }) => [x - r, y - r, x + r, y + r])
  const labels = {}

  const order = men.map((m, i) => ({ ...m, i })).sort((a, b) => (b.id === selected) - (a.id === selected))
  for (const { id, i, label, spot: [x, y] } of order) {
    if (!label) continue
    const w = label.length * font * 0.47
    const h = font * 1.05
    const options = [[0, r + h * 0.62], [0, -r - h * 0.62], [r + w / 2 + 2 * k, 0], [-r - w / 2 - 2 * k, 0]]
    const box = ([dx, dy]) => [x + dx - w / 2, y + dy - h / 2, x + dx + w / 2, y + dy + h / 2]
    const fits = (o) => {
      const b = box(o)
      return b[0] > -edgeX && b[2] < edgeX && b[1] > -edgeY && b[3] < edgeY &&
        !boxes.some((q, j) => j !== i && b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])
    }
    const place = options.find(fits) ?? (id === selected ? options[0] : null)
    if (place) {
      boxes.push(box(place))
      labels[id] = place
    }
  }
  return { k, r, font, numberFont: (big ? 15 : 13) * k, labels }
}

/** Screen point to metres on the drawing. */
export function toMetres(event, svg) {
  const rect = svg.getBoundingClientRect()
  const k = VIEW / Math.min(rect.width, rect.height)
  return [(event.clientX - rect.left - rect.width / 2) * k, (event.clientY - rect.top - rect.height / 2) * k]
}
