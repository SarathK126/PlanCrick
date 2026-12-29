const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')
const KEY = 'plancrick-access-key'

const storage = {
  get: () => { try { return localStorage.getItem(KEY) || '' } catch { return '' } },
  set: (value) => { try { localStorage.setItem(KEY, value) } catch { /* Kept for this visit only */ } },
}
let accessKey = storage.get()

export function setAccessKey(value) {
  accessKey = value
  storage.set(value)
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

async function request(path, { method = 'GET', body } = {}) {
  let res
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers: {
        ...(accessKey && { 'X-Access-Key': accessKey }),
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0)
  }
  if (res.status === 204) return null

  const isJson = res.headers.get('content-type')?.includes('json')
  const data = isJson ? await res.json() : null
  if (res.ok && isJson) return data
  if (res.ok) throw new ApiError('This site is not connected to its server. Set VITE_API_URL and redeploy.', 0)

  const detail = data?.errors ? Object.values(data.errors).flat().join(' ') : data?.detail
  throw new ApiError(detail || 'The server had a problem. Try again in a moment.', res.status)
}

export const api = {
  players: () => request('/players'),
  createPlayer: (p) => request('/players', { method: 'POST', body: p }),
  updatePlayer: (id, p) => request(`/players/${id}`, { method: 'PUT', body: p }),
  deletePlayer: (id) => request(`/players/${id}`, { method: 'DELETE' }),
  plans: () => request('/plans'),
  createPlan: (p) => request('/plans', { method: 'POST', body: p }),
  updatePlan: (id, p) => request(`/plans/${id}`, { method: 'PUT', body: p }),
  deletePlan: (id) => request(`/plans/${id}`, { method: 'DELETE' }),
}
