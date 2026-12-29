import useStore from '../store/useStore'
import { FORMATS, checkField } from '../lib/cricket'

export default function PhaseTabs() {
  const { plan, phase, setPhase } = useStore()
  return (
    <div className="phases" role="group" aria-label="Innings phase">
      {FORMATS[plan.format].phases.map((p, i) => {
        const { legal } = checkField(plan.xi, plan.fields[i], p.maxOutside)
        return (
          <button key={p.name} aria-pressed={i === phase} style={{ flexGrow: p.to - p.from + 6 }} onClick={() => setPhase(i)}>
            {p.name}
            <small className={legal ? '' : 'bad'}>
              {!legal ? 'Not legal' : p.from === p.to ? `Over ${p.from}` : `Overs ${p.from}–${p.to}`}
            </small>
          </button>
        )
      })}
    </div>
  )
}
