import { useEffect } from 'react'
import useStore, { isDirty } from './store/useStore'
import Field from './components/Field'
import Gate from './components/Gate'
import PhaseTabs from './components/PhaseTabs'
import Plans from './components/Plans'
import SidePanel from './components/SidePanel'
import Squad from './components/Squad'
import Toast from './components/Toast'
import TopBar from './components/TopBar'

export default function App() {
  const { status, tab, setTab, load, undoChange, redoChange } = useStore()

  useEffect(() => { load() }, [load])

  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || /INPUT|TEXTAREA/.test(e.target.tagName)) return
      e.preventDefault()
      if (e.shiftKey) redoChange()
      else undoChange()
    }
    const onLeave = (e) => { if (isDirty(useStore.getState())) e.preventDefault() }
    window.addEventListener('keydown', onKey)
    window.addEventListener('beforeunload', onLeave)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('beforeunload', onLeave)
    }
  }, [undoChange, redoChange])

  if (status !== 'ready') return <Gate />

  // On a wide screen the field always shows, so its tab is hidden and Squad takes its place.
  return (
    <main className={`app tab-${tab}`}>
      <TopBar />
      <nav>
        {['field', 'squad', 'plans'].map((t) => (
          <button key={t} className={`to-${t}`} aria-pressed={tab === t} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>
        ))}
      </nav>
      <PhaseTabs />
      <Field />
      <aside className="left">{tab === 'plans' ? <Plans /> : <Squad />}</aside>
      <SidePanel />
      <Toast />
    </main>
  )
}
