import useStore from '../store/useStore'
import { FORMATS } from '../lib/cricket'
import { fromServer } from '../lib/plan'

const day = (value) => new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

export default function Plans() {
  const { plans, plan, openPlan, startPlan, copyPlan, deletePlan, busy } = useStore()
  return (
    <>
      <div className="heading"><h2>Saved plans</h2><button onClick={startPlan}>New plan</button></div>
      {plans.map((p) => (
        <div key={p.id} className={`row ${p.id === plan.id ? 'on' : ''}`}>
          <button className="main" onClick={() => openPlan(fromServer(p))}>
            <span>{p.name}<small>{FORMATS[p.format]?.label ?? p.format}, saved {day(p.updatedAt)}</small></span>
          </button>
          <button disabled={busy} onClick={() => copyPlan(p)} aria-label={`Copy ${p.name}`}>Copy</button>
          <button disabled={busy} onClick={() => deletePlan(p)} aria-label={`Delete ${p.name}`}>Delete</button>
        </div>
      ))}
      {!plans.length && <p>No saved plans yet. Set your field, name the plan, then press Save.</p>}
    </>
  )
}
