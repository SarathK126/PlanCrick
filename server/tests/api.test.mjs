// Runs against a live server: API_URL=http://localhost:5017 ACCESS_KEY=... node --test server/tests/
import assert from 'node:assert/strict'
import { test } from 'node:test'

const base = process.env.API_URL ?? 'http://localhost:5017'
const key = process.env.ACCESS_KEY ?? ''
const call = async (path, method = 'GET', body, headers = { 'X-Access-Key': key }) => {
  const res = await fetch(base + path, {
    method, headers: { ...headers, ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body),
  })
  const text = await res.text()
  return { status: res.status, headers: res.headers, data: text ? JSON.parse(text) : null }
}
const player = (name) => ({ name, shirtNumber: 7, role: 'Bowler', bowlingStyle: '', handedness: 'Right', teamName: 'API test' })
const plan = (playerId, more = {}) => ({
  name: 'API test', format: 'T20', batterHand: 'R', phaseNotes: ['Full', '', ''],
  positions: [0, 1, 2].map((phase) => ({ playerId, phase, slot: 0, role: 'bowler', x: 1.5, y: 19 })), ...more,
})

test('is up and has its tables', async () => {
  assert.equal((await call('/health')).status, 200)
  assert.equal((await call('/health/ready')).status, 200)
})

test('turns away requests without the right key', { skip: !key }, async () => {
  assert.equal((await call('/api/players', 'GET', undefined, {})).status, 401)
  assert.equal((await call('/api/plans/1', 'DELETE', undefined, { 'X-Access-Key': 'wrong' })).status, 401)
})

test('lets only the listed sites call it', async () => {
  const ask = async (origin) => (await fetch(`${base}/api/plans/1`, {
    method: 'OPTIONS',
    headers: { Origin: origin, 'Access-Control-Request-Method': 'PUT', 'Access-Control-Request-Headers': 'x-access-key,content-type' },
  })).headers.get('access-control-allow-origin')
  assert.equal(await ask('http://localhost:5173'), 'http://localhost:5173')
  assert.equal(await ask('https://example.com'), null)
})

test('saves, updates and deletes a plan', async () => {
  const p = (await call('/api/players', 'POST', player('Plan tester'))).data
  const made = await call('/api/plans', 'POST', plan(p.id))
  assert.equal(made.status, 201)
  const path = `/api/plans/${made.data.id}`

  const changed = await call(path, 'PUT', plan(p.id, { name: 'Renamed', format: 'ODI', batterHand: 'L' }))
  assert.equal(changed.status, 200)
  const read = (await call(path)).data
  assert.equal(read.name, 'Renamed')
  assert.equal(read.batterHand, 'L')
  assert.deepEqual(read.phaseNotes, ['Full', '', ''])
  assert.equal(read.positions.length, 3)
  assert.equal(read.positions[0].x, 1.5)

  assert.equal((await call(path, 'DELETE')).status, 204)
  assert.equal((await call(path)).status, 404)
  assert.equal((await call(path, 'PUT', plan(p.id))).status, 404)
  await call(`/api/players/${p.id}`, 'DELETE')
})

test('refuses bad data', async () => {
  const p = (await call('/api/players', 'POST', player('Bad data tester'))).data
  const one = plan(p.id).positions[0]
  for (const bad of [
    { name: ' ' }, { format: 'Test' }, { batterHand: 'X' }, { positions: [one, one] },
    { positions: [{ ...one, phase: 3 }] }, { positions: [{ ...one, x: 400 }] }, { positions: [{ ...one, playerId: 999999999 }] },
  ]) assert.equal((await call('/api/plans', 'POST', plan(p.id, bad))).status, 400, JSON.stringify(bad))
  assert.equal((await call('/api/players', 'POST', { ...player(''), role: 'Umpire' })).status, 400)
  await call(`/api/players/${p.id}`, 'DELETE')
})

test('takes a deleted player out of saved plans', async () => {
  const p = (await call('/api/players', 'POST', player('Leaver'))).data
  const made = (await call('/api/plans', 'POST', plan(p.id))).data
  assert.equal((await call(`/api/players/${p.id}`, 'DELETE')).status, 204)
  assert.equal((await call(`/api/plans/${made.id}`)).data.positions.length, 0)
  await call(`/api/plans/${made.id}`, 'DELETE')
})
