// All positions are metres from the middle of the pitch, for a right-hander batting at the top.
// The off side is negative x. A left-hander's field is the same data, drawn mirrored.

export const POSITIONS = {
  'First slip': [-9, -26], 'Second slip': [-17, -24], Gully: [-22, -18], 'Leg slip': [9, -25],
  'Short third': [-15, -31], Third: [-28, -56], 'Backward point': [-26, -14], Point: [-26, -7],
  Cover: [-25, 3], 'Extra cover': [-22, 13], 'Mid-off': [-14, 30], 'Mid-on': [14, 30],
  Midwicket: [24, 5], 'Square leg': [25, -9], 'Backward square leg': [23, -19], 'Short fine leg': [15, -31],
  'Silly point': [-6, -7], 'Short leg': [6, -7], 'Silly mid-off': [-7, 3], 'Silly mid-on': [7, 3],
  'Deep backward point': [-58, -25], 'Deep point': [-62, -9], 'Deep cover': [-61, 12],
  'Deep extra cover': [-51, 36], 'Long-off': [-25, 57], 'Straight hit': [0, 62], 'Long-on': [25, 57],
  'Cow corner': [42, 46], 'Deep midwicket': [57, 25], 'Deep square leg': [62, -6],
  'Deep backward square': [57, -27], 'Long leg': [43, -45], 'Fine leg': [27, -56],
  'Long stop': [0, -62], 'Fly slip': [-15, -46],
}
export const BOWLER_SPOT = [0, 19]
export const KEEPER_SPOT = [0, -25]

export const READY_MADE = {
  'New-ball attack': ['First slip', 'Second slip', 'Gully', 'Backward point', 'Cover', 'Mid-off', 'Mid-on', 'Midwicket', 'Fine leg'],
  Powerplay: ['First slip', 'Third', 'Point', 'Cover', 'Mid-off', 'Mid-on', 'Midwicket', 'Short fine leg', 'Deep square leg'],
  Squeeze: ['Short third', 'Backward point', 'Extra cover', 'Mid-off', 'Short fine leg', 'Deep cover', 'Long-on', 'Deep midwicket', 'Deep backward square'],
  'Spin, five out': ['Point', 'Extra cover', 'Midwicket', 'Short fine leg', 'Deep cover', 'Long-off', 'Long-on', 'Deep midwicket', 'Deep square leg'],
  'Death yorkers': ['Short third', 'Point', 'Extra cover', 'Short fine leg', 'Deep cover', 'Long-off', 'Long-on', 'Deep midwicket', 'Deep square leg'],
  'Death, wide line': ['Third', 'Backward point', 'Cover', 'Deep point', 'Deep extra cover', 'Long-off', 'Midwicket', 'Short fine leg', 'Deep midwicket'],
}

// The 8-over phases are a local rule. Change maxOutside here if your league plays differently.
export const FORMATS = {
  T20: { label: 'T20', phases: [
    { name: 'Powerplay', from: 1, to: 6, maxOutside: 2, start: 'Powerplay' },
    { name: 'Middle', from: 7, to: 15, maxOutside: 5, start: 'Spin, five out' },
    { name: 'Death', from: 16, to: 20, maxOutside: 5, start: 'Death yorkers' }] },
  ODI: { label: 'ODI', phases: [
    { name: 'Powerplay 1', from: 1, to: 10, maxOutside: 2, start: 'New-ball attack' },
    { name: 'Powerplay 2', from: 11, to: 40, maxOutside: 4, start: 'Squeeze' },
    { name: 'Powerplay 3', from: 41, to: 50, maxOutside: 5, start: 'Death yorkers' }] },
  '8Over': { label: '8 over', phases: [
    { name: 'Powerplay', from: 1, to: 1, maxOutside: 2, start: 'Powerplay' },
    { name: 'Rest', from: 2, to: 8, maxOutside: 5, start: 'Death yorkers' }] },
}
export const ROLES = ['Batter', 'Bowler', 'All-rounder', 'Wicketkeeper']

const STUMPS_Y = 10.06
const CIRCLE_RADIUS = 27.43 // 30 yards
const POPPING_CREASE_Y = -8.84
const ROPE = 66

/** The circle is two half circles, one around each middle stump, joined by straight lines. */
export const isOutsideCircle = ([x, y]) =>
  Math.hypot(x, y - Math.max(-STUMPS_Y, Math.min(STUMPS_Y, y))) > CIRCLE_RADIUS

export function insideRope(x, y) {
  const d = Math.hypot(x, y)
  const scale = d > ROPE ? ROPE / d : 1
  return [+(x * scale).toFixed(1), +(y * scale).toFixed(1)]
}

export function positionName([x, y]) {
  let best = ''
  let min = Infinity
  for (const [name, [px, py]] of Object.entries(POSITIONS)) {
    const d = Math.hypot(px - x, py - y)
    if (d < min) { min = d; best = name }
  }
  return best
}

export const placeName = (field, id) =>
  id === field.bowler ? 'Bowler' : id === field.keeper ? 'Wicketkeeper' : positionName(field.at[id])

export function checkField(xi, field, maxOutside) {
  const fielders = xi.filter((id) => id !== field.bowler && id !== field.keeper).map((id) => field.at[id])
  const outside = xi.filter((id) => isOutsideCircle(field.at[id])).length
  const behind = fielders.filter(([x, y]) => x > 0 && y < POPPING_CREASE_Y).length
  const leg = fielders.filter(([x]) => x > 0).length
  const fixes = []
  if (outside > maxOutside) fixes.push(`Bring ${outside - maxOutside} inside the circle.`)
  if (behind > 2) fixes.push(`Move ${behind - 2} in front of square on the leg side.`)
  if (leg > 5) fixes.push(`Move ${leg - 5} to the off side.`)
  return {
    legal: fixes.length === 0,
    missing: 11 - xi.length,
    fixes,
    rules: [
      { label: 'Outside circle', count: outside, max: maxOutside },
      { label: 'Behind square leg', count: behind, max: 2 },
      { label: 'Leg side', count: leg, max: 5 },
    ],
  }
}
