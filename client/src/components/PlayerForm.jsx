import { useEffect, useRef, useState } from 'react'
import useStore from '../store/useStore'
import { ROLES } from '../lib/cricket'

export default function PlayerForm({ player, onClose }) {
  const { teams, team, savePlayer, deletePlayer, busy } = useStore()
  const dialog = useRef(null)
  const [confirming, setConfirming] = useState(false)
  const isNew = !player.id

  useEffect(() => {
    const el = dialog.current
    if (!el.open) el.showModal()
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const ok = await savePlayer(player.id, {
      name: f.get('name').trim(), shirtNumber: Number(f.get('shirtNumber')), role: f.get('role'),
      bowlingStyle: f.get('bowlingStyle').trim(), handedness: f.get('handedness'), teamName: f.get('teamName'),
    })
    if (ok) onClose()
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-label={isNew ? 'Add player' : 'Edit player'}>
      <form onSubmit={submit}>
        <h2>{isNew ? 'Add player' : 'Edit player'}</h2>
        <label>Name<input name="name" required maxLength={40} pattern=".*\S.*" defaultValue={player.name} /></label>
        <div className="two">
          <label>Shirt number<input name="shirtNumber" type="number" min="0" max="999" required defaultValue={player.shirtNumber} /></label>
          <label>Role<select name="role" defaultValue={player.role ?? 'Batter'}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></label>
        </div>
        <label>Bowling style<input name="bowlingStyle" maxLength={40} defaultValue={player.bowlingStyle} placeholder="Leave blank if they don't bowl" /></label>
        <div className="two">
          <label>Bats<select name="handedness" defaultValue={player.handedness || 'Right'}><option value="Right">Right-handed</option><option value="Left">Left-handed</option></select></label>
          <label>Team<select name="teamName" defaultValue={player.teamName ?? team}>{teams.map((t) => <option key={t}>{t}</option>)}</select></label>
        </div>
        {confirming ? (
          <>
            <p>This takes {player.name} out of the squad and every saved plan. You can't undo it.</p>
            <div className="two">
              <button type="button" onClick={() => setConfirming(false)}>Keep player</button>
              <button type="button" className="primary" disabled={busy} onClick={async () => { if (await deletePlayer(player.id)) onClose() }}>Remove player</button>
            </div>
          </>
        ) : (
          <>
            <button className="primary" disabled={busy}>{isNew ? 'Add player' : 'Save player'}</button>
            <div className="two">
              <button type="button" onClick={onClose}>Cancel</button>
              {!isNew && <button type="button" onClick={() => setConfirming(true)}>Remove</button>}
            </div>
          </>
        )}
      </form>
    </dialog>
  )
}
