import { BOWLER_SPOT, FORMATS, KEEPER_SPOT, POSITIONS, READY_MADE, placeName } from './cricket'

/*
 * A plan in the app:
 * { id, name, format, hand, xi: [playerId], fields: [{ bowler, keeper, at: { playerId: [x, y] }, note }] }
 * fields has one entry per phase of the format. xi holds up to 11 players and is shared by all phases.
 */

export function readyMadeField(xi, bowler, keeper, name, note = '') {
  const at = {}
  if (bowler != null) at[bowler] = [...BOWLER_SPOT]
  if (keeper != null) at[keeper] = [...KEEPER_SPOT]
  xi.filter((id) => id !== bowler && id !== keeper)
    .forEach((id, i) => { at[id] = [...POSITIONS[READY_MADE[name][i % 9]]] })
  return { bowler, keeper, at, note }
}

export function newPlan(players, { format = 'T20', name = 'New plan', hand = 'R', id = null, xi } = {}) {
  const role = (pid) => players.find((p) => p.id === pid)?.role
  if (!xi) {
    const keeper = players.find((p) => p.role === 'Wicketkeeper')
    xi = [keeper, ...players.filter((p) => p !== keeper)].filter(Boolean).slice(0, 11).map((p) => p.id)
  }
  const keeper = xi.find((pid) => role(pid) === 'Wicketkeeper') ?? xi[0] ?? null
  const others = xi.filter((pid) => pid !== keeper)
  const bowlers = others.filter((pid) => role(pid) === 'Bowler')
  const attack = bowlers.length ? bowlers : others
  return {
    id, name, format, hand, xi,
    fields: FORMATS[format].phases.map((phase, i) =>
      readyMadeField(xi, attack.length ? attack[i % attack.length] : null, keeper, phase.start)),
  }
}

const nearest = (at, ids, [x, y]) =>
  ids.reduce((best, id) => {
    const d = Math.hypot(at[id][0] - x, at[id][1] - y)
    return !best || d < best.d ? { id, d } : best
  }, null)?.id ?? null

/** Server plan to app plan. Plans saved before phases existed get their one field in every phase. */
export function fromServer(plan) {
  const format = FORMATS[plan.format] ? plan.format : 'T20'
  const phases = FORMATS[format].phases
  const rows = [...(plan.positions ?? [])].sort((a, b) => a.slot - b.slot || a.id - b.id)
  const xi = [...new Set(rows.map((r) => r.playerId))].slice(0, 11)
  const read = (index) => {
    const mine = rows.filter((r) => r.phase === index && xi.includes(r.playerId))
    return { mine, at: Object.fromEntries(mine.map((r) => [r.playerId, [r.x, r.y]])) }
  }
  const first = read(0)
  const fields = phases.map((phase, i) => {
    const { mine, at } = read(i).mine.length ? read(i) : first
    for (const id of xi) at[id] = [...(at[id] ?? first.at[id] ?? POSITIONS[READY_MADE[phase.start][xi.indexOf(id) % 9]])]
    const keeper = mine.find((r) => r.role === 'keeper')?.playerId ?? nearest(at, xi, KEEPER_SPOT)
    const bowler = mine.find((r) => r.role === 'bowler')?.playerId ??
      nearest(at, xi.filter((id) => id !== keeper), BOWLER_SPOT)
    return { bowler, keeper, at: { ...at }, note: plan.phaseNotes?.[i] ?? '' }
  })
  return { id: plan.id, name: plan.name, format, hand: plan.batterHand === 'L' ? 'L' : 'R', xi, fields }
}

export function toServer(plan) {
  return {
    name: plan.name.trim() || 'Untitled plan',
    format: plan.format,
    batterHand: plan.hand,
    phaseNotes: plan.fields.map((f) => f.note),
    positions: plan.fields.flatMap((field, phase) => plan.xi.map((playerId, slot) => ({
      playerId, phase, slot,
      role: playerId === field.bowler ? 'bowler' : playerId === field.keeper ? 'keeper' : '',
      x: field.at[playerId][0], y: field.at[playerId][1],
    }))),
  }
}

export const editField = (plan, phase, change) =>
  ({ ...plan, fields: plan.fields.map((f, i) => (i === phase ? { ...f, ...change(f) } : f)) })

export const movePlayer = (plan, phase, id, spot) => editField(plan, phase, (f) => ({ at: { ...f.at, [id]: spot } }))

/** Gives a player the bowler or keeper job, swapping places with whoever has it. */
export const takeRole = (plan, phase, id, role) => editField(plan, phase, (f) => {
  const old = f[role]
  if (old == null) return { [role]: id, at: { ...f.at, [id]: [...(role === 'bowler' ? BOWLER_SPOT : KEEPER_SPOT)] } }
  return { [role]: id, at: { ...f.at, [id]: f.at[old], [old]: f.at[id] } }
})

/** Swaps with someone on the field in this phase, or brings in a bench player for every phase. */
export function swapPlayer(plan, phase, out, into) {
  const pick = (id) => (id === out ? into : id === into ? out : id)
  if (plan.xi.includes(into)) {
    return editField(plan, phase, (f) => ({
      bowler: pick(f.bowler), keeper: pick(f.keeper), at: { ...f.at, [out]: f.at[into], [into]: f.at[out] },
    }))
  }
  return {
    ...plan,
    xi: plan.xi.map(pick),
    fields: plan.fields.map((f) => {
      const { [out]: spot, ...at } = f.at
      return { ...f, bowler: pick(f.bowler), keeper: pick(f.keeper), at: { ...at, [into]: spot } }
    }),
  }
}

export function addPlayer(plan, id) {
  if (plan.xi.length >= 11 || plan.xi.includes(id)) return plan
  return {
    ...plan,
    xi: [...plan.xi, id],
    fields: plan.fields.map((f, i) => {
      if (f.keeper == null) return { ...f, keeper: id, at: { ...f.at, [id]: [...KEEPER_SPOT] } }
      if (f.bowler == null) return { ...f, bowler: id, at: { ...f.at, [id]: [...BOWLER_SPOT] } }
      const taken = Object.keys(f.at).map((pid) => placeName(f, Number(pid)))
      const names = READY_MADE[FORMATS[plan.format].phases[i].start]
      const free = names.find((n) => !taken.includes(n)) ?? names[0]
      return { ...f, at: { ...f.at, [id]: [...POSITIONS[free]] } }
    }),
  }
}

export function removePlayer(plan, id) {
  return {
    ...plan,
    xi: plan.xi.filter((x) => x !== id),
    fields: plan.fields.map((f) => {
      const at = { ...f.at }
      delete at[id]
      return { ...f, at, bowler: f.bowler === id ? null : f.bowler, keeper: f.keeper === id ? null : f.keeper }
    }),
  }
}

export function asText(plan, phase, nameOf) {
  const p = FORMATS[plan.format].phases[phase]
  const field = plan.fields[phase]
  return [
    `${plan.name}: ${FORMATS[plan.format].label} ${p.name} (overs ${p.from}-${p.to}), to a ${plan.hand === 'R' ? 'right' : 'left'}-hander`,
    ...plan.xi.map((id) => `${placeName(field, id)}: ${nameOf(id)}`),
    ...(field.note ? [`Plan: ${field.note}`] : []),
  ].join('\n')
}
