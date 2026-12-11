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
import FoodManager from './components/FoodManager'
import MealComposer from './components/MealComposer'
import type { Meal } from './types/nutrition'

type Page = 'Übersicht' | 'Tagebuch' | 'Lebensmittel' | 'Rezepte' | 'Auswertungen' | 'Einstellungen'
const nav: { label: Page; icon: typeof LayoutDashboard }[] = [
  { label: 'Übersicht', icon: LayoutDashboard }, { label: 'Tagebuch', icon: CalendarDays },
  { label: 'Lebensmittel', icon: Apple }, { label: 'Rezepte', icon: BookOpen },
  { label: 'Auswertungen', icon: Activity }, { label: 'Einstellungen', icon: Settings },
]
const sum = (meals: Meal[], key: keyof Meal['nutrition']) => meals.reduce((n, m) => n + m.nutrition[key], 0)
const fmt = (n: number) => new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(n)

function App() {
  const [page, setPage] = useState<Page>('Übersicht')
  const [meals, setMeals] = useState<Meal[]>([])
  const [showComposer, setShowComposer] = useState(false)
  const [editingMeal, setEditingMeal] = useState<Meal | null>(null)
  const [quickAddFood, setQuickAddFood] = useState<any>(null)
  const [mealError, setMealError] = useState('')
  const [search, setSearch] = useState('')
  const [mealsLoading, setMealsLoading] = useState(false)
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

  useEffect(() => {
    if (!supabase || !session) { setMeals([]); return }
    let cancelled = false
    async function loadMeals() {
      setMealsLoading(true)
      setMealError('')
      const start = new Date()
      start.setHours(0, 0, 0, 0)
      const end = new Date(start)
      end.setDate(end.getDate() + 1)
      let query = supabase!
        .from('meals')
        .select('id,title,meal_type,eaten_at,meal_entries(food_name_snapshot,amount_g,amount_value,amount_unit,energy_kcal_snapshot,carbohydrates_g_snapshot,sugars_g_snapshot,fiber_g_snapshot,protein_g_snapshot,fat_g_snapshot)')
        .eq('owner_id', session!.user.id)
      if (page !== 'Tagebuch') query = query.gte('eaten_at', start.toISOString()).lt('eaten_at', end.toISOString())
      const { data, error } = await query.order('eaten_at', { ascending: page === 'Tagebuch' ? false : true })
      if (cancelled) return
      if (error) {
        setMealError('Mahlzeiten konnten nicht geladen werden: ' + error.message)
      } else {
        const labels: Record<string, Meal['type']> = { breakfast: 'Frühstück', lunch: 'Mittagessen', dinner: 'Abendessen', snack: 'Snack', other: 'Snack' }
        const mapped: Meal[] = (data ?? []).map((row: any) => {
          const entries = row.meal_entries ?? []
          const total = (key: string) => entries.reduce((sum: number, entry: any) => sum + Number(entry[key] ?? 0), 0)
          return {
            id: row.id,
            name: row.title || 'Mahlzeit',
            eatenAt: row.eaten_at,
            mealType: row.meal_type,
            time: new Date(row.eaten_at).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }),
            type: labels[row.meal_type] ?? 'Snack',
            items: entries.map((entry: any) => ({ name: entry.food_name_snapshot, amount: Number(entry.amount_value ?? entry.amount_g ?? 0), unit: entry.amount_unit === 'ml' ? 'ml' as const : 'g' as const })),
            nutrition: {
              kcal: total('energy_kcal_snapshot'),
              carbohydrates: total('carbohydrates_g_snapshot'),
              sugar: total('sugars_g_snapshot'),
              fiber: total('fiber_g_snapshot'),
              protein: total('protein_g_snapshot'),
              fat: total('fat_g_snapshot'),
            },
          }
        })
        setMeals(mapped)
      }
      setMealsLoading(false)
    }
    loadMeals()
    return () => { cancelled = true }
  }, [session, page])

  if (authLoading) return <div className="auth-loading">NutriBalance wird geladen …</div>
  if (isSupabaseConfigured && supabase && !session) return <AuthScreen supabase={supabase}/>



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
        <div className="welcome-row"><div><div className="eyebrow">DEIN ERNÄHRUNGSÜBERBLICK</div><h1>{page === 'Übersicht' ? 'Guten Tag!' : page}</h1><p className="subtitle">{page === 'Übersicht' ? 'Hier ist dein Überblick über den heutigen Tag.' : page === 'Tagebuch' ? 'Alle Mahlzeiten und Einträge auf einen Blick.' : page === 'Lebensmittel' ? 'Deine Lebensmittel und ihre Nährwerte.' : page === 'Rezepte' ? 'Deine Rezepte und Zutaten.' : page === 'Einstellungen' ? 'Verwalte dein Konto und deine Sicherheit.' : 'Entwicklungen und Muster besser verstehen.'}</p></div>{(page === 'Übersicht' || page === 'Tagebuch') && <button className="primary-btn" onClick={() => {setQuickAddFood(null);setShowComposer(true)}}><Plus size={18}/> Mahlzeit hinzufügen</button>}</div>
        {mealError && page !== 'Einstellungen' && <div className="form-error meal-error">{mealError}</div>}{page === 'Lebensmittel' && supabase && session ? <FoodManager supabase={supabase} userId={session.user.id} onAddToMeal={food=>{setQuickAddFood(food);setShowComposer(true)}}/> : page === 'Einstellungen' && supabase && session ? <AccountSettings supabase={supabase} email={session.user.email ?? ''} recoveryMode={recoveryMode}/> : <>
        {!isSupabaseConfigured && <div className="notice"><span className="notice-dot"/> <span><strong>Lokaler Vorschaumodus</strong> – Beispieldaten werden nur in dieser Sitzung gehalten. Supabase ist noch nicht verbunden.</span></div>}
        {page === 'Übersicht' || page === 'Tagebuch' ? <>
          {page === 'Tagebuch' && <section className="panel diary-heading"><div className="panel-heading"><div><h2>Alle gespeicherten Mahlzeiten</h2><p>Neueste Einträge zuerst</p></div><span className="soft-tag">Tagebuch</span></div></section>}
          <section className="stats-grid">
            <Stat icon={Utensils} label="Energie" value={fmt(total('kcal'))} unit="kcal" note="heute erfasst" tint="mint"/>
            <Stat icon={ClipboardList} label="Kohlenhydrate" value={fmt(total('carbohydrates'))} unit="g" note="heute erfasst" tint="blue"/>
            <Stat icon={Droplets} label="Davon Zucker" value={fmt(total('sugar'))} unit="g" note="heute erfasst" tint="peach"/>
            <Stat icon={Leaf} label="Ballaststoffe" value={fmt(total('fiber'))} unit="g" note="heute erfasst" tint="lilac"/>
          </section>
          <div className="content-grid"><section className="panel meals-panel"><div className="panel-heading"><div><h2>Deine Mahlzeiten</h2><p>Was heute auf deinem Teller war</p></div><button className="text-btn" onClick={() => setPage('Tagebuch')}>Alle ansehen →</button></div>
            {mealsLoading ? <div className="empty">Mahlzeiten werden geladen …</div> : meals.length ? meals.map(m => <div className="meal-row" key={m.id}><div className="meal-symbol">{m.type === 'Frühstück' ? <Coffee/> : m.type === 'Mittagessen' ? <Utensils/> : <Apple/>}</div><div className="meal-info"><strong>{m.name}</strong><small>{m.type} · {m.time}</small>{m.items?.length ? <small className="meal-items">{m.items.map(item => `${item.name} (${fmt(item.amount)} ${item.unit})`).join(' · ')}</small> : null}</div><div className="meal-kcal"><strong>{fmt(m.nutrition.kcal)} kcal</strong><small>{fmt(m.nutrition.carbohydrates)} g Kohlenhydrate</small></div><div className="meal-row-actions"><button className="icon-btn" title="Mahlzeit bearbeiten" onClick={() => {setEditingMeal(m);setShowComposer(true)}}><span>✎</span></button><button className="icon-btn danger" title="Mahlzeit löschen" onClick={async () => {if(!window.confirm('Diese Mahlzeit wirklich löschen?'))return;const {error}=await supabase!.from('meals').delete().eq('id',m.id).eq('owner_id',session!.user.id);if(error)setMealError('Mahlzeit konnte nicht gelöscht werden: '+error.message);else setMeals(current=>current.filter(item=>item.id!==m.id))}}><span>×</span></button></div></div>) : <div className="empty">Noch keine Mahlzeiten eingetragen.</div>}
            <button className="add-dashed" onClick={() => {setQuickAddFood(null);setShowComposer(true)}}><Plus size={17}/> Weitere Mahlzeit eintragen</button>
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
    {showComposer && supabase && session && <MealComposer supabase={supabase} userId={session.user.id} initialFood={editingMeal ? null : quickAddFood} initialMeal={editingMeal ? {id:editingMeal.id,title:editingMeal.name,meal_type:editingMeal.mealType??'snack',eaten_at:editingMeal.eatenAt??new Date().toISOString()} : null} onClose={()=>{setShowComposer(false);setQuickAddFood(null);setEditingMeal(null)}} onSaved={()=>{setMealError('');setMealsLoading(true);const start=new Date();start.setHours(0,0,0,0);const end=new Date(start);end.setDate(end.getDate()+1);supabase!.from('meals').select('id,title,meal_type,eaten_at,meal_entries(food_name_snapshot,amount_g,amount_value,amount_unit,energy_kcal_snapshot,carbohydrates_g_snapshot,sugars_g_snapshot,fiber_g_snapshot,protein_g_snapshot,fat_g_snapshot)').eq('owner_id',session.user.id).gte('eaten_at',start.toISOString()).lt('eaten_at',end.toISOString()).order('eaten_at',{ascending:true}).then(({data,error})=>{if(error)setMealError('Mahlzeiten konnten nicht aktualisiert werden: '+error.message);else{const labels:Record<string,Meal['type']>={breakfast:'Frühstück',lunch:'Mittagessen',dinner:'Abendessen',snack:'Snack',other:'Snack'};setMeals((data??[]).map((row:any)=>{const entries=row.meal_entries??[];const total=(key:string)=>entries.reduce((sum:number,e:any)=>sum+Number(e[key]??0),0);return{id:row.id,name:row.title||'Mahlzeit',time:new Date(row.eaten_at).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}),type:labels[row.meal_type]??'Snack',items:entries.map((entry:any)=>({name:entry.food_name_snapshot,amount:Number(entry.amount_value??entry.amount_g??0),unit:entry.amount_unit==='ml'?'ml' as const:'g' as const})),nutrition:{kcal:total('energy_kcal_snapshot'),carbohydrates:total('carbohydrates_g_snapshot'),sugar:total('sugars_g_snapshot'),fiber:total('fiber_g_snapshot'),protein:total('protein_g_snapshot'),fat:total('fat_g_snapshot')}}}))}setMealsLoading(false)})}}/>}

  </div>
}

function Stat({icon: Icon,label,value,unit,note,tint}:{icon:LucideIcon;label:string;value:string;unit:string;note:string;tint:string}) {return <div className="stat-card"><div className={'stat-icon '+tint}><Icon size={19}/></div><div className="stat-label">{label}</div><div className="stat-value">{value}<span>{unit}</span></div><div className="stat-note">{note}</div></div>}
function Nutrient({label,value,unit,color}:{label:string;value:number;unit:string;color:string}) {return <div className="nutrient"><div><span>{label}</span><strong>{fmt(value)} {unit}</strong></div><div className="bar-track"><div className={'bar-fill '+color} style={{width: Math.min(value / Math.max(value + 15, 30) * 100, 100)+'%'}}/></div></div>}
export default App
