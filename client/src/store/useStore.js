import { create } from 'zustand'
import { api, setAccessKey } from '../lib/api'
import { FORMATS } from '../lib/cricket'
import { addPlayer, fromServer, newPlan, removePlayer, toServer } from '../lib/plan'
import { samplePlayers } from '../lib/samplePlayers'

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
export const isDirty = (s) => !!s.plan && !same(s.plan, s.saved)
const TEAMS = ['Team 1', 'Team 2']
let toastTimer

const useStore = create((set, get) => {
  /** Runs a server call. Returns its result, or undefined after telling the person what went wrong. */
  const attempt = async (call) => {
    set({ busy: true })
    try {
      return await call()
    } catch (error) {
      if (error.status === 401) set({ status: 'locked' })
      else get().toast(error.message)
      return undefined
    } finally {
      set({ busy: false })
    }
  }
  const show = (plan, extra) => set({ plan, saved: plan, undo: [], redo: [], phase: 0, selected: null, ...extra })
  const teamPlayers = (team = get().team) => get().players.filter((p) => p.teamName === team)

  return {
    status: 'loading', // loading, locked, error or ready
    error: '',
    busy: false,
    players: [],
    plans: [], // As the server sends them
    teams: TEAMS,
    team: TEAMS[0],
    plan: null,
    saved: null,
    undo: [],
    redo: [],
    phase: 0,
    selected: null,
    tab: 'field',
    toastMessage: null,

    toast(text, action) {
      clearTimeout(toastTimer)
      set({ toastMessage: { text, action } })
      toastTimer = setTimeout(() => set({ toastMessage: null }), action ? 7000 : 3500)
    },
    closeToast: () => set({ toastMessage: null }),

    async load() {
      set({ status: 'loading' })
      try {
        const [players, plans] = await Promise.all([api.players(), api.plans()])
        const teams = [...new Set([...TEAMS, ...players.map((p) => p.teamName)])]
        const team = plans.length ? get().team : (teams.find((t) => players.some((p) => p.teamName === t)) ?? TEAMS[0])
        set({ players, plans, teams, team, status: 'ready' })
        // After signing in again, keep what was on screen.
        if (!get().plan) show(plans.length ? fromServer(plans[0]) : newPlan(teamPlayers()))
      } catch (error) {
        set(error.status === 401 ? { status: 'locked' } : { status: 'error', error: error.message })
      }
    },
    unlock(key) {
      setAccessKey(key)
      return get().load()
    },

    setTab: (tab) => set({ tab }),
    setTeam: (team) => set({ team }),
    setPhase: (phase) => set({ phase }),
    select: (id) => set({ selected: id }),

    /** Changes the plan with one undo step. With live, the change joins the step already begun. */
    change(update, live = false) {
      const { plan, undo } = get()
      const next = update(plan)
      if (next === plan) return
      set({ plan: next, ...(live ? {} : { undo: [...undo.slice(-59), plan] }), redo: [] })
    },
    undoChange() {
      const { undo, redo, plan } = get()
      if (undo.length) get().restore({ plan: undo.at(-1), undo: undo.slice(0, -1), redo: [...redo, plan] })
    },
    redoChange() {
      const { undo, redo, plan } = get()
      if (redo.length) get().restore({ plan: redo.at(-1), redo: redo.slice(0, -1), undo: [...undo, plan] })
    },
    restore(state) {
      const { phase, selected, players } = get()
      const known = new Set(players.map((p) => p.id))
      const plan = state.plan.xi.filter((id) => !known.has(id)).reduce(removePlayer, state.plan)
      set({ ...state, plan, phase: Math.min(phase, plan.fields.length - 1), selected: plan.xi.includes(selected) ? selected : null })
    },

    setFormat(format) {
      if (!FORMATS[format]) return
      get().change((p) => newPlan(get().players, { ...p, format }))
      set({ phase: 0 })
    },

    async savePlan() {
      const plan = get().plan
      const body = toServer(plan)
      const row = await attempt(() => (plan.id ? api.updatePlan(plan.id, body) : api.createPlan(body)))
      if (!row) return
      const stamp = (p) => ({ ...p, id: row.id })
      const saved = { ...stamp(plan), name: row.name }
      set((s) => {
        const current = s.plan === plan ? saved : { ...s.plan, id: row.id }
        return {
          saved, plan: current, undo: s.undo.map(stamp), redo: s.redo.map(stamp),
          plans: [row, ...s.plans.filter((p) => p.id !== row.id)],
        }
      })
      get().toast('Plan saved.')
    },
    /** Shows another plan. Unsaved work can be brought back from the message. */
    openPlan(plan) {
      const before = get()
      const lost = before.plan.id || before.undo.length ? isDirty(before) : false
      show(plan, { tab: 'field' })
      if (lost) {
        get().toast('Unsaved changes were set aside.', {
          label: 'Bring back',
          run: () => get().restore({ plan: before.plan, saved: before.saved, undo: before.undo, redo: before.redo }),
        })
      }
    },
    startPlan: () => get().openPlan(newPlan(teamPlayers())),
    async copyPlan(row) {
      const plan = fromServer(row)
      const copy = await attempt(() => api.createPlan(toServer({ ...plan, name: `${plan.name.slice(0, 55)} copy` })))
      if (!copy) return
      set((s) => ({ plans: [copy, ...s.plans] }))
      get().toast('Plan copied.')
    },
    async deletePlan(row) {
      if ((await attempt(() => api.deletePlan(row.id))) === undefined) return
      set((s) => ({
        plans: s.plans.filter((p) => p.id !== row.id),
        ...(s.plan.id === row.id && { plan: { ...s.plan, id: null }, saved: null, undo: s.undo.map((p) => ({ ...p, id: null })), redo: [] }),
      }))
      get().toast('Plan deleted.', {
        label: 'Undo',
        run: async () => {
          const back = await attempt(() => api.createPlan(toServer(fromServer(row))))
          if (back) set((s) => ({ plans: [back, ...s.plans] }))
        },
      })
    },

    async savePlayer(id, input) {
      const player = await attempt(() => (id ? api.updatePlayer(id, input) : api.createPlayer(input)))
      if (!player) return false
      set((s) => ({ players: id ? s.players.map((p) => (p.id === id ? player : p)) : [...s.players, player] }))
      if (!id && get().plan.xi.length < 11) get().change((p) => addPlayer(p, player.id))
      get().toast(id ? 'Player saved.' : `${player.name} added.`)
      return true
    },
    async deletePlayer(id) {
      if ((await attempt(() => api.deletePlayer(id))) === undefined) return false
      const drop = (p) => p && removePlayer(p, id)
      set((s) => ({
        players: s.players.filter((p) => p.id !== id),
        plans: s.plans.map((p) => ({ ...p, positions: p.positions.filter((r) => r.playerId !== id) })),
        plan: drop(s.plan), saved: drop(s.saved), undo: s.undo.map(drop), redo: s.redo.map(drop),
        selected: s.selected === id ? null : s.selected,
      }))
      get().toast('Player removed.')
      return true
    },
    async addSamplePlayers() {
      const team = get().team
      const added = []
      const done = await attempt(async () => {
        for (const p of samplePlayers) added.push(await api.createPlayer({ ...p, teamName: team }))
        return true
      })
      set((s) => ({ players: [...s.players, ...added] }))
      if (done && !get().plan.xi.length) show(newPlan(added, { name: get().plan.name }))
    },
  }
})

export default useStore
