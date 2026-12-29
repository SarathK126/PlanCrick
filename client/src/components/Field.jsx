import { useEffect, useRef, useState } from 'react'
import useStore from '../store/useStore'
import { FORMATS, checkField, insideRope, isOutsideCircle, placeName } from '../lib/cricket'
import { asText, movePlayer } from '../lib/plan'
import { layoutField, toMetres } from '../lib/fieldLayout'

const STEP = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }

export default function Field() {
  const { plan, phase, players, selected, select, change, setFormat, toast } = useStore()
  const svg = useRef(null)
  const drag = useRef(null)
  const [size, setSize] = useState(null)
  const [dragging, setDragging] = useState(null)
  const [labels, setLabels] = useState('position')

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width && height) setSize({ width, height })
    })
    observer.observe(svg.current)
    return () => observer.disconnect()
  }, [])

  const field = plan.fields[phase]
  const { maxOutside } = FORMATS[plan.format].phases[phase]
  const side = plan.hand === 'R' ? 1 : -1
  const player = (id) => players.find((p) => p.id === id)
  const tooManyOut = checkField(plan.xi, field, maxOutside).rules[0].count > maxOutside

  const men = plan.xi.map((id) => {
    const place = placeName(field, id)
    const text = labels === 'name' ? player(id)?.name.split(' ').at(-1) : place
    return { id, place, spot: [field.at[id][0] * side, field.at[id][1]], label: labels === 'none' && id !== selected ? '' : text }
  })
  const view = size && layoutField({ men, selected, ...size })

  const pointer = (id) => ({
    onPointerDown(e) {
      if (e.button) return
      const [px, py] = toMetres(e, svg.current)
      e.currentTarget.setPointerCapture(e.pointerId)
      drag.current = { id, dx: field.at[id][0] * side - px, dy: field.at[id][1] - py, x: e.clientX, y: e.clientY, moved: false }
    },
    onPointerMove(e) {
      const d = drag.current
      if (!d) return
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return
      const [px, py] = toMetres(e, svg.current)
      change((p) => movePlayer(p, phase, id, insideRope((px + d.dx) * side, py + d.dy)), d.moved)
      if (!d.moved) {
        d.moved = true
        select(id)
        setDragging(id)
      }
    },
    onPointerUp() {
      if (drag.current && !drag.current.moved) select(selected === id ? null : id)
      drag.current = null
      setDragging(null)
    },
    onPointerCancel() {
      drag.current = null
      setDragging(null)
    },
    onKeyDown(e) {
      const step = STEP[e.key]
      if (step) {
        const [x, y] = field.at[id]
        select(id)
        change((p) => movePlayer(p, phase, id, insideRope(x + step[0] * side, y + step[1])))
      } else if (e.key === 'Enter' || e.key === ' ') select(selected === id ? null : id)
      else return
      e.preventDefault()
    },
  })

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(asText(plan, phase, (id) => player(id)?.name))
      toast('Field copied as text.')
    } catch {
      toast('Your browser blocked copying.')
    }
  }

  return (
    <section className="field" aria-label="Field">
      <svg ref={svg} viewBox="-73 -73 146 146">
        <Ground side={side} powerplay={maxOutside <= 2} />
        {view && men.map(({ id, place, spot, label }, i) => {
          const isBowler = id === field.bowler
          const isKeeper = id === field.keeper
          const { k, r } = view
          const at = view.labels[id]
          return (
            <g key={i} tabIndex={0} role="button" data-player={id}
              className={`man ${id === selected ? 'selected' : ''} ${id === dragging ? 'dragging' : ''}`}
              style={{ transform: `translate(${spot[0]}px, ${spot[1]}px)` }}
              aria-label={`${player(id)?.name}, ${place}. Arrow keys move.`} {...pointer(id)}>
              <circle r={22 * k} fill="transparent" />
              <circle r={r} cx={2 * k} cy={3 * k} fill="#0b2e16" fillOpacity=".35" />
              <circle r={r} fill={isBowler ? '#a81c2b' : isKeeper ? '#f0cf8e' : '#fff'} strokeWidth={3 * k}
                stroke={tooManyOut && isOutsideCircle(field.at[id]) ? '#d01f31' : 'none'} />
              <circle className="ring" r={r + 3 * k} strokeWidth={3 * k} />
              <text fontSize={view.numberFont} fill={isBowler ? '#fff' : '#14241d'}>{player(id)?.shirtNumber || initials(player(id)?.name)}</text>
              {at && <text className="label" x={at[0]} y={at[1]} fontSize={view.font} strokeWidth={3 * k}>{label}</text>}
            </g>
          )
        })}
      </svg>
      <select className="tl" aria-label="Match format" value={plan.format} onChange={(e) => setFormat(e.target.value)}>
        {Object.entries(FORMATS).map(([id, f]) => <option key={id} value={id}>{f.label}</option>)}
      </select>
      <button className="tr" onClick={() => change((p) => ({ ...p, hand: p.hand === 'R' ? 'L' : 'R' }))}>
        {plan.hand === 'R' ? 'Right-hander' : 'Left-hander'}
      </button>
      <select className="bl" aria-label="Labels" value={labels} onChange={(e) => setLabels(e.target.value)}>
        <option value="position">Positions</option>
        <option value="name">Names</option>
        <option value="none">No labels</option>
      </select>
      <button className="br" onClick={copy}>Copy field</button>
    </section>
  )
}

const initials = (name = '') => name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()

function Ground({ side, powerplay }) {
  return (
    <>
      <defs>
        <clipPath id="ground"><circle r="69" /></clipPath>
        <radialGradient id="light">
          <stop offset=".55" stopColor="#fff" stopOpacity=".09" />
          <stop offset="1" stopColor="#042b10" stopOpacity=".22" />
        </radialGradient>
      </defs>
      <circle r="69" fill="#2f7d43" />
      <g clipPath="url(#ground)" fill="#378a4c">
        {Array.from({ length: 8 }, (_, i) => <rect key={i} x="-70" y={-70 + i * 18} width="140" height="9" />)}
      </g>
      <circle r="69" fill="url(#light)" />
      <circle r="67.6" fill="none" stroke="#fff" strokeWidth=".9" />
      <path d="M-27.4-10A27.4 27.4 0 0 1 27.4-10V10A27.4 27.4 0 0 1-27.4 10Z" stroke="#fff" strokeWidth=".6"
        strokeDasharray="2.4 1.8" fill={powerplay ? 'rgba(255,225,120,.2)' : 'rgba(255,255,255,.07)'} />
      <g className="side"><text x={-46 * side} y="1.6">Off side</text><text x={46 * side} y="1.6">Leg side</text></g>
      <rect x="-1.9" y="-12.6" width="3.8" height="25.2" fill="#dcc08a" />
      <rect x="-1" y="-9" width="2" height="18" fill="#cdae74" />
      <path d="M-1.9-8.8H1.9M-1.9 8.8H1.9M-1.5-10H1.5M-1.5 10H1.5" stroke="#fff" strokeWidth=".3" />
      <path d="M-.4-10.7V-9.6M0-10.7V-9.6M.4-10.7V-9.6M-.4 10.7V9.6M0 10.7V9.6M.4 10.7V9.6" stroke="#5b3413" strokeWidth=".35" />
      <g transform={`scale(${side} 1)`}>
        <circle r="1.5" cx="-1.4" cy="-8.4" fill="#14241d" />
        <rect x="-3.6" y="-8.9" width="1" height="3.6" rx=".4" fill="#f0cf8e" />
      </g>
    </>
  )
}
