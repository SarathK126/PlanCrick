import { useRef } from 'react'
import useStore from '../store/useStore'

/** A text box that edits the plan. Everything typed in one visit to the box is one undo step. */
export default function PlanText({ as = 'input', update, ...props }) {
  const Tag = as
  const change = useStore((s) => s.change)
  const typed = useRef(false)
  return (
    <Tag {...props}
      onFocus={() => { typed.current = false }}
      onChange={(e) => {
        const { value } = e.target
        change((plan) => update(plan, value), typed.current)
        typed.current = true
      }} />
  )
}
