import { useEffect, useRef } from 'react'
import useStore from '../store/useStore'

export default function Toast() {
  const { toastMessage, closeToast } = useStore()
  const box = useRef(null)

  // A popover sits above an open dialog. Showing it again for each message puts it back on top.
  useEffect(() => {
    if (!toastMessage) return undefined
    const el = box.current
    el.showPopover?.()
    return () => el.hidePopover?.()
  }, [toastMessage])

  return (
    <div className="toast" role="status" popover="manual" ref={box}>
      <span>{toastMessage?.text}</span>
      {toastMessage?.action && (
        <button onClick={() => { closeToast(); toastMessage.action.run() }}>{toastMessage.action.label}</button>
      )}
    </div>
  )
}
