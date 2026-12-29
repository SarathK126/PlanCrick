import useStore, { isDirty } from '../store/useStore'
import PlanText from './PlanText'

export default function TopBar() {
  const s = useStore()
  const dirty = isDirty(s)
  return (
    <header className="top">
      <h1>PlanCrick</h1>
      <PlanText className="plan-name" aria-label="Plan name" maxLength={60} value={s.plan.name}
        update={(plan, name) => ({ ...plan, name })} />
      <small className="state">{!s.plan.id ? 'Not saved yet' : dirty ? 'Unsaved changes' : 'Saved'}</small>
      <button onClick={s.undoChange} disabled={!s.undo.length}>Undo</button>
      <button onClick={s.redoChange} disabled={!s.redo.length}>Redo</button>
      <button className="primary" onClick={s.savePlan} disabled={s.busy}>Save</button>
    </header>
  )
}
