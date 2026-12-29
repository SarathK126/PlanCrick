import { useState } from 'react'
import useStore from '../store/useStore'
import { placeName } from '../lib/cricket'
import { addPlayer } from '../lib/plan'
import PlayerForm from './PlayerForm'

export default function Squad() {
  const { players, plan, phase, teams, team, setTeam, selected, select, setTab, change, addSamplePlayers, busy } = useStore()
  const [editing, setEditing] = useState(null) // A player, or {} for a new one
  const field = plan.fields[phase]
  const playing = plan.xi.map((id) => players.find((p) => p.id === id)).filter(Boolean)
  const bench = players.filter((p) => p.teamName === team && !plan.xi.includes(p.id))

  const row = (p, note, action, label) => (
    <div key={p.id} className={`row ${p.id === selected ? 'on' : ''}`}>
      <button className="main" onClick={action} aria-label={label}>
        <i>{p.shirtNumber || '–'}</i><span>{p.name}<small>{note}</small></span>
      </button>
      <button onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`}>Edit</button>
    </div>
  )

  return (
    <>
      <div className="heading">
        <h2>Playing {playing.length} of 11</h2>
        <button onClick={() => setEditing({})}>Add player</button>
      </div>
      {playing.map((p) => row(p, placeName(field, p.id), () => { select(p.id); setTab('field') }, `Select ${p.name}`))}
      {!playing.length && <p>Nobody is on the field yet. Add players, or pick them from the bench below.</p>}
      <div className="heading">
        <h2>Bench</h2>
        <select aria-label="Team" value={team} onChange={(e) => setTeam(e.target.value)}>
          {teams.map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>
      {bench.map((p) => plan.xi.length < 11
        ? row(p, `${p.role}, tap to add`, () => change((x) => addPlayer(x, p.id)), `Add ${p.name} to the field`)
        : row(p, p.role, () => setEditing(p), `Open ${p.name}`))}
      {!bench.length && <p>No {team} players on the bench.</p>}
      {!players.length && <button className="wide" disabled={busy} onClick={addSamplePlayers}>Use a sample squad</button>}
      {editing && <PlayerForm player={editing} onClose={() => setEditing(null)} />}
    </>
  )
}
