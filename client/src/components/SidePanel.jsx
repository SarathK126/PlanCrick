import useStore from '../store/useStore'
import { FORMATS, POSITIONS, READY_MADE, checkField, placeName } from '../lib/cricket'
import { editField, movePlayer, readyMadeField, removePlayer, swapPlayer, takeRole } from '../lib/plan'
import PlanText from './PlanText'

export default function SidePanel() {
  const { plan, phase, selected, change } = useStore()
  const field = plan.fields[phase]
  const check = checkField(plan.xi, field, FORMATS[plan.format].phases[phase].maxOutside)

  return (
    <aside className={`side-panel ${selected ? 'has-selected' : ''}`}>
      {selected && <SelectedPlayer />}
      <section className="check" aria-live="polite">
        <h2 className={check.legal ? '' : 'bad'}>{check.legal ? 'Legal field' : 'No-ball field'}</h2>
        {!check.legal && <p>{check.fixes.join(' ')}</p>}
        {check.missing > 0 && <p>{11 - check.missing} of 11 players on the field.</p>}
        <div className="rules">
          {check.rules.map((r) => (
            <div key={r.label}><span>{r.label}</span><b className={r.count > r.max ? 'bad' : ''}>{r.count} of {r.max} max</b></div>
          ))}
        </div>
      </section>
      <section className="more">
        <h2>Ready-made fields</h2>
        <div className="chips">
          {Object.keys(READY_MADE).map((name) => (
            <button key={name} onClick={() => change((p) => editField(p, phase, (f) => readyMadeField(p.xi, f.bowler, f.keeper, name, f.note)))}>
              {name}
            </button>
          ))}
        </div>
        <label>Bowling plan for this phase
          <PlanText as="textarea" key={phase} rows={3} maxLength={300} value={field.note}
            placeholder="e.g. Hard length outside off, slower ball into the pitch"
            update={(p, note) => editField(p, phase, () => ({ note }))} />
        </label>
      </section>
    </aside>
  )
}

function SelectedPlayer() {
  const { plan, phase, players, team, selected, select, change } = useStore()
  const field = plan.fields[phase]
  const place = placeName(field, selected)
  const hasRole = selected === field.bowler || selected === field.keeper
  const player = players.find((p) => p.id === selected)
  const bench = players.filter((p) => p.teamName === team && !plan.xi.includes(p.id))
  const onField = players.filter((p) => plan.xi.includes(p.id))

  return (
    <section className="selected-player">
      <div className="heading">
        <div><h2>{player?.name}</h2><small>{place}</small></div>
        <button onClick={() => select(null)}>Done</button>
      </div>
      <div className="two">
        <label>Position
          <select value={place} disabled={hasRole}
            onChange={(e) => change((p) => movePlayer(p, phase, selected, [...POSITIONS[e.target.value]]))}>
            {(hasRole ? [place] : Object.keys(POSITIONS)).map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <label>Player here
          <select value={selected} onChange={(e) => {
            const id = Number(e.target.value)
            change((p) => swapPlayer(p, phase, selected, id))
            select(id)
          }}>
            <optgroup label="Swap with">{onField.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>
            {bench.length > 0 && <optgroup label="From the bench">{bench.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>}
          </select>
        </label>
      </div>
      <div className="three">
        <button disabled={hasRole} onClick={() => change((p) => takeRole(p, phase, selected, 'bowler'))}>Make bowler</button>
        <button disabled={hasRole} onClick={() => change((p) => takeRole(p, phase, selected, 'keeper'))}>Make keeper</button>
        <button onClick={() => { change((p) => removePlayer(p, selected)); select(null) }}>To bench</button>
      </div>
    </section>
  )
}
