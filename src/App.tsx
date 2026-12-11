import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { LucideIcon } from 'lucide-react'
import {
  Activity, Apple, BookOpen, CalendarDays, ChevronDown, CircleHelp,
  ClipboardList, Coffee, Droplets, LayoutDashboard, Leaf, Plus,
  Search, Settings, Sparkles, Utensils, X,
} from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import AuthScreen from './components/AuthScreen'
import AccountSettings from './components/AccountSettings'
import type { Meal } from './types/nutrition'

type Page = 'Übersicht' | 'Tagebuch' | 'Lebensmittel' | 'Rezepte' | 'Auswertungen' | 'Einstellungen'
const initialMeals: Meal[] = [
  { id: '1', name: 'Haferflocken mit Beeren', time: '08:15', type: 'Frühstück', nutrition: { kcal: 342, carbohydrates: 48, sugar: 11, fiber: 9, protein: 14, fat: 10 } },
  { id: '2', name: 'Bunte Gemüse-Bowl', time: '12:40', type: 'Mittagessen', nutrition: { kcal: 486, carbohydrates: 52, sugar: 8, fiber: 13, protein: 24, fat: 18 } },
  { id: '3', name: 'Naturjoghurt mit Nüssen', time: '15:20', type: 'Snack', nutrition: { kcal: 218, carbohydrates: 12, sugar: 7, fiber: 3, protein: 12, fat: 15 } },
]
const nav: { label: Page; icon: typeof LayoutDashboard }[] = [
  { label: 'Übersicht', icon: LayoutDashboard }, { label: 'Tagebuch', icon: CalendarDays },
  { label: 'Lebensmittel', icon: Apple }, { label: 'Rezepte', icon: BookOpen },
  { label: 'Auswertungen', icon: Activity }, { label: 'Einstellungen', icon: Settings },
]
const sum = (meals: Meal[], key: keyof Meal['nutrition']) => meals.reduce((n, m) => n + m.nutrition[key], 0)
const fmt = (n: number) => new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(n)

function App() {
  const [page, setPage] = useState<Page>('Übersicht')
  const [meals, setMeals] = useState(initialMeals)
  const [showAdd, setShowAdd] = useState(false)
  const [foodName, setFoodName] = useState('')
  const [search, setSearch] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [session, setSession] = useState<Session | null>(null)
  const [recoveryMode, setRecoveryMode] = useState(false)
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured)
  const total = (key: keyof Meal['nutrition']) => sum(meals, key)

  useEffect(() => {
    if (!supabase) { setAuthLoading(false); return }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setAuthLoading(false) })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession)
      if (event === 'PASSWORD_RECOVERY') { setRecoveryMode(true); setPage('Einstellungen') }
    })
    return () => subscription.unsubscribe()
  }, [])

  if (authLoading) return <div className="auth-loading">NutriBalance wird geladen …</div>
  if (isSupabaseConfigured && supabase && !session) return <AuthScreen supabase={supabase}/>

  function addMeal() {
    if (!foodName.trim()) return
    setMeals([...meals, { id: String(Date.now()), name: foodName.trim(), time: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }), type: 'Snack', nutrition: { kcal: 0, carbohydrates: 0, sugar: 0, fiber: 0, protein: 0, fat: 0 } }])
    setFoodName(''); setShowAdd(false)
  }

  return <div className="app-shell">
    <aside className={mobileNav ? 'sidebar open' : 'sidebar'}>
      <div className="brand"><div className="brand-mark"><Leaf size={22}/></div><div><strong>NutriBalance</strong><small>Ernährung im Blick</small></div><button className="mobile-close" onClick={() => setMobileNav(false)}><X/></button></div>
      <div className="nav-caption">MENÜ</div>
      <nav>{nav.map(item => <button key={item.label} className={page === item.label ? 'nav-item active' : 'nav-item'} onClick={() => {setPage(item.label);setMobileNav(false)}}><item.icon size={19}/><span>{item.label}</span>{item.label === 'Tagebuch' && <span className="nav-count">{meals.length}</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="tip-card"><div className="tip-icon"><Sparkles size={17}/></div><strong>Kleine Schritte zählen</strong><p>Ein bewusster Blick auf deine Mahlzeiten kann neue Erkenntnisse bringen.</p></div><button className="nav-item" onClick={() => setPage('Einstellungen')}><Settings size={19}/><span>Einstellungen</span></button><button className="nav-item"><CircleHelp size={19}/><span>Hilfe & Info</span></button><div className="profile"><div className="avatar">N</div><div><strong>Mein Bereich</strong><small>{session?.user.email ?? 'Lokale Vorschau'}</small></div><ChevronDown size={16}/></div></div>
    </aside>
    {mobileNav && <button className="scrim" onClick={() => setMobileNav(false)} aria-label="Menü schließen"/>}
    <main className="main-area">
      <header className="topbar"><button className="hamburger" onClick={() => setMobileNav(true)}>☰</button><div className="breadcrumb">Mein Bereich <span>/</span> <strong>{page}</strong></div><div className="top-actions"><span className="today"><CalendarDays size={16}/> Heute</span><div className="avatar">N</div></div></header>
      <div className="page-content">
        <div className="welcome-row"><div><div className="eyebrow">DEIN ERNÄHRUNGSÜBERBLICK</div><h1>{page === 'Übersicht' ? 'Guten Tag!' : page}</h1><p className="subtitle">{page === 'Übersicht' ? 'Hier ist dein Überblick über den heutigen Tag.' : page === 'Tagebuch' ? 'Alle Mahlzeiten und Einträge auf einen Blick.' : page === 'Lebensmittel' ? 'Deine Lebensmittel und ihre Nährwerte.' : page === 'Rezepte' ? 'Deine Rezepte und Zutaten.' : page === 'Einstellungen' ? 'Verwalte dein Konto und deine Sicherheit.' : 'Entwicklungen und Muster besser verstehen.'}</p></div>{page !== 'Einstellungen' && <button className="primary-btn" onClick={() => setShowAdd(true)}><Plus size={18}/> Mahlzeit hinzufügen</button>}</div>
        {page === 'Einstellungen' && supabase && session ? <AccountSettings supabase={supabase} email={session.user.email ?? ''} recoveryMode={recoveryMode}/> : <>
        {!isSupabaseConfigured && <div className="notice"><span className="notice-dot"/> <span><strong>Lokaler Vorschaumodus</strong> – Beispieldaten werden nur in dieser Sitzung gehalten. Supabase ist noch nicht verbunden.</span></div>}
        {page === 'Übersicht' || page === 'Tagebuch' ? <>
          <section className="stats-grid">
            <Stat icon={Utensils} label="Energie" value={fmt(total('kcal'))} unit="kcal" note="heute erfasst" tint="mint"/>
            <Stat icon={ClipboardList} label="Kohlenhydrate" value={fmt(total('carbohydrates'))} unit="g" note="heute erfasst" tint="blue"/>
            <Stat icon={Droplets} label="Davon Zucker" value={fmt(total('sugar'))} unit="g" note="heute erfasst" tint="peach"/>
            <Stat icon={Leaf} label="Ballaststoffe" value={fmt(total('fiber'))} unit="g" note="heute erfasst" tint="lilac"/>
          </section>
          <div className="content-grid"><section className="panel meals-panel"><div className="panel-heading"><div><h2>Deine Mahlzeiten</h2><p>Was heute auf deinem Teller war</p></div><button className="text-btn" onClick={() => setPage('Tagebuch')}>Alle ansehen →</button></div>
            {meals.length ? meals.map(m => <div className="meal-row" key={m.id}><div className="meal-symbol">{m.type === 'Frühstück' ? <Coffee/> : m.type === 'Mittagessen' ? <Utensils/> : <Apple/>}</div><div className="meal-info"><strong>{m.name}</strong><small>{m.type} · {m.time}</small></div><div className="meal-kcal"><strong>{m.nutrition.kcal} kcal</strong><small>{m.nutrition.carbohydrates} g Kohlenhydrate</small></div></div>) : <div className="empty">Noch keine Mahlzeiten eingetragen.</div>}
            <button className="add-dashed" onClick={() => setShowAdd(true)}><Plus size={17}/> Weitere Mahlzeit eintragen</button>
          </section>
          <section className="panel nutrition-panel"><div className="panel-heading"><div><h2>Nährstoffübersicht</h2><p>Aufnahme heute</p></div><span className="soft-tag">Heute</span></div>
            <Nutrient label="Protein" value={total('protein')} unit="g" color="teal"/><Nutrient label="Fett" value={total('fat')} unit="g" color="orange"/><Nutrient label="Ballaststoffe" value={total('fiber')} unit="g" color="purple"/><Nutrient label="Zucker" value={total('sugar')} unit="g" color="blue"/>
            <div className="neutral-note">Es ist kein allgemeines Tageslimit hinterlegt. Eigene Orientierungswerte kannst du später optional festlegen.</div>
          </section></div>
          <section className="insight-strip"><div className="insight-icon"><Sparkles/></div><div><strong>Dein Überblick, ohne starre Vorgaben</strong><p>Die Werte zeigen, was du eingetragen hast. Individuelle Ziele können später ergänzt werden – sie ersetzen keine medizinische Beratung.</p></div></section>
        </> : page !== 'Einstellungen' ? <section className="panel placeholder-panel"><div className="placeholder-icon">{page === 'Lebensmittel' ? <Apple/> : page === 'Rezepte' ? <BookOpen/> : <Activity/>}</div><h2>{page} wird vorbereitet</h2><p>Dieser Bereich bekommt in den nächsten Entwicklungsschritten seine Funktionen.</p>{page === 'Lebensmittel' && <div className="search-box"><Search size={18}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Lebensmittel suchen …"/></div>}</section> : null}
        </>}
      </div>
    </main>
    {showAdd && <div className="modal-backdrop" onClick={() => setShowAdd(false)}><div className="modal" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setShowAdd(false)}><X/></button><div className="eyebrow">TAGEBUCH</div><h2>Mahlzeit hinzufügen</h2><p>Trage zunächst den Namen ein. Mengen und Nährwerte ergänzen wir im nächsten Schritt.</p><label htmlFor="food-name">Bezeichnung</label><input id="food-name" autoFocus value={foodName} onChange={e => setFoodName(e.target.value)} onKeyDown={e => e.key === 'Enter' && addMeal()} placeholder="z. B. Vollkornbrot mit Avocado"/><div className="modal-actions"><button className="secondary-btn" onClick={() => setShowAdd(false)}>Abbrechen</button><button className="primary-btn" onClick={addMeal} disabled={!foodName.trim()}>Eintragen</button></div></div></div>}
  </div>
}

function Stat({icon: Icon,label,value,unit,note,tint}:{icon:LucideIcon;label:string;value:string;unit:string;note:string;tint:string}) {return <div className="stat-card"><div className={'stat-icon '+tint}><Icon size={19}/></div><div className="stat-label">{label}</div><div className="stat-value">{value}<span>{unit}</span></div><div className="stat-note">{note}</div></div>}
function Nutrient({label,value,unit,color}:{label:string;value:number;unit:string;color:string}) {return <div className="nutrient"><div><span>{label}</span><strong>{fmt(value)} {unit}</strong></div><div className="bar-track"><div className={'bar-fill '+color} style={{width: Math.min(value / Math.max(value + 15, 30) * 100, 100)+'%'}}/></div></div>}
export default App
