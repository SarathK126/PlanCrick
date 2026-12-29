import { describe, expect, it } from 'vitest'
import { FORMATS, POSITIONS, READY_MADE, checkField, insideRope, isOutsideCircle, positionName } from './cricket'
import { addPlayer, fromServer, newPlan, readyMadeField, removePlayer, swapPlayer, takeRole, toServer } from './plan'

const squad = Array.from({ length: 13 }, (_, i) => ({
  id: i + 1, name: `Player ${i + 1}`, role: i === 0 ? 'Wicketkeeper' : i > 7 ? 'Bowler' : 'Batter',
}))
const xi = squad.slice(0, 11).map((p) => p.id)

describe('field rules', () => {
  it('names every known position', () => {
    for (const [name, spot] of Object.entries(POSITIONS)) expect(positionName(spot)).toBe(name)
  })
  it('knows the ring from the deep', () => {
    expect(isOutsideCircle(POSITIONS['Mid-off'])).toBe(false)
    expect(isOutsideCircle(POSITIONS.Point)).toBe(false)
    expect(isOutsideCircle(POSITIONS['Long-off'])).toBe(true)
  })
  it('starts every format with a legal field in every phase', () => {
    for (const [format, { phases }] of Object.entries(FORMATS)) {
      const plan = newPlan(squad, { format })
      phases.forEach((p, i) => expect(checkField(plan.xi, plan.fields[i], p.maxOutside).legal).toBe(true))
    }
  })
  it('keeps every ready-made field within five out, two behind square and five on the leg side', () => {
    for (const name of Object.keys(READY_MADE)) {
      expect(READY_MADE[name]).toHaveLength(9)
      expect(checkField(xi, readyMadeField(xi, 11, 1, name), 5).legal).toBe(true)
    }
  })
  it('says how to fix an illegal field', () => {
    const result = checkField(xi, readyMadeField(xi, 11, 1, 'Death yorkers'), 2)
    expect(result.fixes).toEqual(['Bring 3 inside the circle.'])
  })
  it('keeps players inside the rope', () => {
    expect(Math.hypot(...insideRope(500, 500))).toBeCloseTo(66, 0)
  })
})

describe('plans', () => {
  it('survives a trip to the server and back', () => {
    const plan = { ...newPlan(squad, { name: 'Final', hand: 'L' }), id: 4 }
    const row = { ...toServer(plan), id: 4 }
    expect(row.positions).toHaveLength(33)
    expect(fromServer(row)).toEqual(plan)
  })
  it('opens a plan saved before phases existed', () => {
    const plan = fromServer({ id: 1, name: 'Old', format: 'T20', batterHand: 'R', phaseNotes: [], positions: [
      { id: 1, playerId: 5, phase: 0, slot: 0, role: '', x: -25, y: 3 },
      { id: 2, playerId: 6, phase: 0, slot: 0, role: '', x: 0, y: -24 }] })
    expect(plan.xi).toEqual([5, 6])
    expect(plan.fields).toHaveLength(3)
    expect(plan.fields[2]).toMatchObject({ keeper: 6, bowler: 5, at: { 5: [-25, 3] } })
  })
  it('swaps places with the bowler', () => {
    const plan = newPlan(squad)
    const { bowler, at } = plan.fields[0]
    const next = takeRole(plan, 0, 2, 'bowler').fields[0]
    expect(next.bowler).toBe(2)
    expect(next.at[bowler]).toEqual(at[2])
  })
  it('brings in a bench player for every phase', () => {
    const next = swapPlayer(newPlan(squad), 0, 2, 13)
    expect(next.xi).toContain(13)
    for (const f of next.fields) { expect(f.at[13]).toBeDefined(); expect(f.at[2]).toBeUndefined() }
  })
  it('never fields more than 11, and fills an empty job first', () => {
    const plan = newPlan(squad)
    expect(addPlayer(plan, 13)).toBe(plan)
    const back = addPlayer(removePlayer(plan, 1), 12)
    expect(back.xi).toHaveLength(11)
    expect(back.fields[0].keeper).toBe(12)
  })
  it('starts with an empty squad', () => {
    expect(toServer(newPlan([])).positions).toEqual([])
  })
})
