import useStore from '../store/useStore'

/** What people see before the planner: loading, asking for the key, or an error. */
export default function Gate() {
  const { status, error, load, unlock } = useStore()
  return (
    <main className="gate">
      <h1>PlanCrick</h1>
      {status === 'loading' && <p role="status">Loading your squad and plans…</p>}
      {status === 'error' && <><p role="alert">{error}</p><button className="primary" onClick={load}>Try again</button></>}
      {status === 'locked' && (
        <form onSubmit={(e) => { e.preventDefault(); unlock(new FormData(e.currentTarget).get('key').trim()) }}>
          <label>Team access key<input name="key" type="password" autoComplete="current-password" required autoFocus /></label>
          <button className="primary">Open planner</button>
          <small>Ask whoever set up PlanCrick for your team. If you entered a key, check it and try again.</small>
        </form>
      )}
    </main>
  )
}
