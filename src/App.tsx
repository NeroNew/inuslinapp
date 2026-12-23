import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { LucideIcon } from 'lucide-react'
import {
  Activity, Apple, BookOpen, CalendarDays, ChevronDown, CircleHelp,
  ClipboardList, Droplets, LayoutDashboard, Leaf, Plus,
  Search, Settings, Sparkles, Utensils, X, Moon, Sun,
} from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import AuthScreen from './components/AuthScreen'
import AccountSettings from './components/AccountSettings'
import FoodManager from './components/FoodManager'
import MealComposer from './components/MealComposer'
import Recipes from './components/Recipes'
import ConfirmDialog from './components/ConfirmDialog'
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
  const [page, setPage] = useState<Page>(() => { try { const saved = sessionStorage.getItem('nutribalance-current-page') as Page | null; return saved && nav.some(item => item.label === saved) ? saved : 'Übersicht' } catch { return 'Übersicht' } })
  const [darkMode, setDarkMode] = useState(() => { try { return localStorage.getItem('nutribalance-theme') === 'dark' } catch { return false } })
  const [meals, setMeals] = useState<Meal[]>([])
  const [diaryDate, setDiaryDate] = useState(() => { const today = new Date(); return `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}` })
  const [nutritionGoal, setNutritionGoal] = useState<{energy_kcal:number;carbohydrates_pct:number;fat_pct:number;protein_pct:number}|null>(null)
  const [showComposer, setShowComposer] = useState(false)
  const [editingMeal, setEditingMeal] = useState<Meal | null>(null)
  const [quickAddFood, setQuickAddFood] = useState<any>(null)
  const [quickAddPortionGrams, setQuickAddPortionGrams] = useState<number|undefined>(undefined)
  const [composerInstance, setComposerInstance] = useState(0)
  const [mealError, setMealError] = useState('')
  const [deleteMeal, setDeleteMeal] = useState<Meal|null>(null)
  const [search, setSearch] = useState('')
  const [mealsLoading, setMealsLoading] = useState(false)
  const [mealRefresh, setMealRefresh] = useState(0)
  const [mobileNav, setMobileNav] = useState(false)
  const [session, setSession] = useState<Session | null>(null)
  const [recoveryMode, setRecoveryMode] = useState(false)
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured)
  const total = (key: keyof Meal['nutrition']) => sum(meals, key)

  useEffect(() => {
    try { sessionStorage.setItem('nutribalance-current-page', page) } catch { /* session storage may be unavailable */ }
  }, [page])

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light'
    try { localStorage.setItem('nutribalance-theme', darkMode ? 'dark' : 'light') } catch { /* storage may be unavailable */ }
  }, [darkMode])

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
      const start = page === 'Tagebuch' ? new Date(`${diaryDate}T00:00:00`) : new Date()
      start.setHours(0, 0, 0, 0)
      if (page === 'Auswertungen') start.setDate(start.getDate() - 6)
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
  }, [session, page, mealRefresh, diaryDate])

  useEffect(() => {
    if (!supabase || !session) { setNutritionGoal(null); return }
    let active = true
    supabase.from('nutrition_goals').select('energy_kcal,carbohydrates_pct,fat_pct,protein_pct').eq('user_id', session.user.id).maybeSingle().then(({ data }) => {
      if (active) setNutritionGoal(data ? { energy_kcal:Number(data.energy_kcal), carbohydrates_pct:Number(data.carbohydrates_pct), fat_pct:Number(data.fat_pct), protein_pct:Number(data.protein_pct) } : null)
    })
    return () => { active = false }
  }, [session, page, mealRefresh])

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
      <header className="topbar"><button className="hamburger" onClick={() => setMobileNav(true)}>☰</button><div className="breadcrumb">Mein Bereich <span>/</span> <strong>{page}</strong></div><div className="top-actions"><span className="today"><CalendarDays size={16}/> Heute</span><button className="theme-toggle" type="button" onClick={() => setDarkMode(v => !v)} aria-label={darkMode ? "Zum hellen Design wechseln" : "Zum dunklen Design wechseln"} title={darkMode ? "Helles Design" : "Dunkles Design"}>{darkMode ? <Sun size={18}/> : <Moon size={18}/>}</button><div className="avatar">N</div></div></header>
      <div className="page-content">
        <div className="welcome-row"><div><div className="eyebrow">DEIN ERNÄHRUNGSÜBERBLICK</div><h1>{page === 'Übersicht' ? 'Guten Tag!' : page}</h1><p className="subtitle">{page === 'Übersicht' ? 'Hier ist dein Überblick über den heutigen Tag.' : page === 'Tagebuch' ? 'Alle Mahlzeiten und Einträge auf einen Blick.' : page === 'Lebensmittel' ? 'Deine Lebensmittel und ihre Nährwerte.' : page === 'Rezepte' ? 'Deine Rezepte und Zutaten.' : page === 'Einstellungen' ? 'Verwalte dein Konto und deine Sicherheit.' : 'Entwicklungen und Muster besser verstehen.'}</p></div>{(page === 'Übersicht' || page === 'Tagebuch') && <button className="primary-btn" onClick={() => {setQuickAddFood(null);setShowComposer(true)}}><Plus size={18}/> Mahlzeit hinzufügen</button>}</div>
        {mealError && page !== 'Einstellungen' && <div className="form-error meal-error">{mealError}</div>}{page === 'Lebensmittel' && supabase && session ? <FoodManager supabase={supabase} userId={session.user.id} onAddToMeal={food=>{setQuickAddFood(food);setShowComposer(true)}}/> : page === 'Rezepte' && supabase && session ? <Recipes supabase={supabase} userId={session.user.id} onAddToMeal={(food,portionGrams)=>{setEditingMeal(null);setQuickAddFood(null);setQuickAddPortionGrams(undefined);setQuickAddFood(food);setQuickAddPortionGrams(portionGrams);setComposerInstance(v=>v+1);setShowComposer(true)}}/> : page === 'Einstellungen' && supabase && session ? <AccountSettings supabase={supabase} email={session.user.email ?? ''} userId={session.user.id} recoveryMode={recoveryMode}/> : <>
        {!isSupabaseConfigured && <div className="notice"><span className="notice-dot"/> <span><strong>Lokaler Vorschaumodus</strong> – Beispieldaten werden nur in dieser Sitzung gehalten. Supabase ist noch nicht verbunden.</span></div>}
        {page === 'Übersicht' || page === 'Tagebuch' ? <>
          {page === 'Tagebuch' && <section className="panel diary-heading"><div className="panel-heading"><div><h2>Tagebuch</h2><p>Wähle einen Tag, um dessen Mahlzeiten und Nährwerte anzusehen.</p></div><span className="soft-tag">Tagesansicht</span></div><div className="diary-date-control"><label htmlFor="diary-date">Angezeigter Tag</label><input id="diary-date" type="date" value={diaryDate} onChange={e=>setDiaryDate(e.target.value)}/><button type="button" className="secondary-btn" onClick={()=>{const today=new Date();setDiaryDate(`${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`)}}>Heute</button></div></section>}
          <section className="stats-grid">
            <Stat icon={Utensils} label="Energie" value={fmt(total('kcal'))} unit="kcal" note={page === 'Tagebuch' ? 'am ausgewählten Tag' : 'heute erfasst'} tint="mint"/>
            <Stat icon={ClipboardList} label="Kohlenhydrate" value={fmt(total('carbohydrates'))} unit="g" note={page === 'Tagebuch' ? 'am ausgewählten Tag' : 'heute erfasst'} tint="blue"/>
            <Stat icon={Droplets} label="Davon Zucker" value={fmt(total('sugar'))} unit="g" note={page === 'Tagebuch' ? 'am ausgewählten Tag' : 'heute erfasst'} tint="peach"/>
            <Stat icon={Leaf} label="Ballaststoffe" value={fmt(total('fiber'))} unit="g" note={page === 'Tagebuch' ? 'am ausgewählten Tag' : 'heute erfasst'} tint="lilac"/>
          </section>
          <div className="content-grid"><section className="panel meals-panel"><div className="panel-heading"><div><h2>Deine Mahlzeiten</h2><p>{page === 'Tagebuch' ? `Einträge vom ${new Date(diaryDate+'T00:00:00').toLocaleDateString('de-DE')}` : 'Was heute auf deinem Teller war'}</p></div><button className="text-btn" onClick={() => setPage('Tagebuch')}>Alle ansehen →</button></div>
            {mealsLoading ? <div className="empty">Mahlzeiten werden geladen …</div> : meals.length ? (['Frühstück','Mittagessen','Abendessen','Snack'] as const).map((group) => {
              const groupMeals = meals.filter(m => m.type === group).sort((a,b) => (a.eatenAt ?? '').localeCompare(b.eatenAt ?? ''))
              return <details className="meal-group" key={group} open>
                <summary className="meal-group-heading"><span>{group}</span><span className="meal-group-meta">{groupMeals.length} {groupMeals.length === 1 ? 'Mahlzeit' : 'Mahlzeiten'} <ChevronDown size={16}/></span></summary>
                {groupMeals.length ? groupMeals.map(m => <details className="meal-entry" key={m.id}>
                  <summary className="meal-entry-summary"><strong>{m.name}</strong><span>{fmt(m.nutrition.kcal)} kcal</span><ChevronDown className="meal-entry-chevron" size={17}/></summary>
                  <div className="meal-entry-details">
                    <small>{page === 'Tagebuch' && m.eatenAt ? new Date(m.eatenAt).toLocaleDateString('de-DE')+' · ' : ''}{m.time}</small>
                    {m.items?.length ? <p className="meal-items">{m.items.map(item => `${item.name} (${fmt(item.amount)} ${item.unit})`).join(' · ')}</p> : null}
                    <div className="meal-entry-nutrients"><span>{fmt(m.nutrition.carbohydrates)} g Kohlenhydrate</span><span>{fmt(m.nutrition.sugar)} g Zucker</span><span>{fmt(m.nutrition.fiber)} g Ballaststoffe</span><span>{fmt(m.nutrition.protein)} g Eiweiß</span><span>{fmt(m.nutrition.fat)} g Fett</span></div>
                    <div className="meal-row-actions"><button className="icon-btn" title="Mahlzeit bearbeiten" onClick={() => {setEditingMeal(m);setShowComposer(true)}}><span>✎</span></button><button className="icon-btn danger" title="Mahlzeit löschen" onClick={() => setDeleteMeal(m)}><span>×</span></button></div>
                  </div>
                </details>) : <p className="meal-group-empty">Noch keine Mahlzeiten.</p>}
              </details>
            }) : <div className="empty">{page === 'Tagebuch' ? 'Für diesen Tag sind noch keine Mahlzeiten eingetragen.' : 'Noch keine Mahlzeiten eingetragen.'}</div>}
            <button className="add-dashed" onClick={() => {setQuickAddFood(null);setShowComposer(true)}}><Plus size={17}/> Weitere Mahlzeit eintragen</button>
          </section>
          <section className="panel nutrition-panel"><div className="panel-heading"><div><h2>Nährstoffübersicht</h2><p>{page === 'Tagebuch' ? 'Aufnahme am ausgewählten Tag' : 'Aufnahme heute'}</p></div><span className="soft-tag">{page === 'Tagebuch' ? 'Ausgewählter Tag' : 'Heute'}</span></div>
            {nutritionGoal ? <>
              <GoalNutrient label="Kohlenhydrate" value={total('carbohydrates')} target={nutritionGoal.energy_kcal*nutritionGoal.carbohydrates_pct/100/4} unit="g" percent={nutritionGoal.carbohydrates_pct} color="blue"/>
              <GoalNutrient label="Fett" value={total('fat')} target={nutritionGoal.energy_kcal*nutritionGoal.fat_pct/100/9} unit="g" percent={nutritionGoal.fat_pct} color="orange"/>
              <GoalNutrient label="Eiweiß" value={total('protein')} target={nutritionGoal.energy_kcal*nutritionGoal.protein_pct/100/4} unit="g" percent={nutritionGoal.protein_pct} color="teal"/>
              <GoalNutrient label="Energie" value={total('kcal')} target={nutritionGoal.energy_kcal} unit="kcal" color="purple"/>
            </> : <>
              <Nutrient label="Protein" value={total('protein')} unit="g" color="teal"/><Nutrient label="Fett" value={total('fat')} unit="g" color="orange"/><Nutrient label="Ballaststoffe" value={total('fiber')} unit="g" color="purple"/><Nutrient label="Zucker" value={total('sugar')} unit="g" color="blue"/>
              <div className="neutral-note">Du kannst in den Einstellungen eigene Orientierungsziele festlegen. Es sind keine pauschalen Grenzwerte hinterlegt.</div>
            </>}
          </section></div>
          <section className="insight-strip"><div className="insight-icon"><Sparkles/></div><div><strong>Dein Überblick, ohne starre Vorgaben</strong><p>Die Werte zeigen, was du eingetragen hast. Eigene Orientierungsziele kannst du jederzeit in den Einstellungen festlegen. Sie sind persönliche Tracking-Werte und keine medizinischen Vorgaben.</p></div></section>
        </> : page === 'Auswertungen' ? <section className="panel weekly-panel">
          <div className="panel-heading"><div><h2>Wochenübersicht</h2><p>Erfasste Nährwerte der letzten sieben Tage</p></div><span className="soft-tag">7 Tage</span></div>
          <div className="weekly-table-wrap"><table className="weekly-table"><thead><tr><th>Tag</th><th>Energie</th><th>Kohlenhydrate</th><th>Fett</th><th>Eiweiß</th><th>Zucker</th><th>Ballaststoffe</th></tr></thead><tbody>
            {Array.from({length:7},(_,i)=>{const day=new Date();day.setHours(0,0,0,0);day.setDate(day.getDate()-6+i);const key=day.toDateString();const daily=meals.filter(m=>m.eatenAt&&new Date(m.eatenAt).toDateString()===key);return <tr key={key}><td>{day.toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit'})}</td><td>{fmt(daily.reduce((n,m)=>n+m.nutrition.kcal,0))} kcal</td><td>{fmt(daily.reduce((n,m)=>n+m.nutrition.carbohydrates,0))} g</td><td>{fmt(daily.reduce((n,m)=>n+m.nutrition.fat,0))} g</td><td>{fmt(daily.reduce((n,m)=>n+m.nutrition.protein,0))} g</td><td>{fmt(daily.reduce((n,m)=>n+m.nutrition.sugar,0))} g</td><td>{fmt(daily.reduce((n,m)=>n+m.nutrition.fiber,0))} g</td></tr>})}
            <tr className="weekly-total"><td>Woche gesamt</td><td>{fmt(total('kcal'))} kcal</td><td>{fmt(total('carbohydrates'))} g</td><td>{fmt(total('fat'))} g</td><td>{fmt(total('protein'))} g</td><td>{fmt(total('sugar'))} g</td><td>{fmt(total('fiber'))} g</td></tr>
          </tbody></table></div>
          <p className="goal-help">Die Übersicht zeigt die Summe der erfassten Einträge. Tage ohne Einträge werden mit 0 angezeigt.</p>
        </section> : page !== 'Einstellungen' ? <section className="panel placeholder-panel"><div className="placeholder-icon">{page === 'Lebensmittel' ? <Apple/> : page === 'Rezepte' ? <BookOpen/> : <Activity/>}</div><h2>{page} wird vorbereitet</h2><p>Dieser Bereich bekommt in den nächsten Entwicklungsschritten seine Funktionen.</p>{page === 'Lebensmittel' && <div className="search-box"><Search size={18}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Lebensmittel suchen …"/></div>}</section> : null}
        </>}
      </div>
      {deleteMeal&&<ConfirmDialog message={'„'+deleteMeal.name+'“ wirklich löschen?'} onCancel={()=>setDeleteMeal(null)} onConfirm={async()=>{const {error}=await supabase!.from('meals').delete().eq('id',deleteMeal.id).eq('owner_id',session!.user.id);if(error)setMealError('Mahlzeit konnte nicht gelöscht werden: '+error.message);else setMeals(current=>current.filter(item=>item.id!==deleteMeal.id));setDeleteMeal(null)}}/>}
    </main>
    {showComposer && supabase && session && <MealComposer key={composerInstance} supabase={supabase} userId={session.user.id} initialFood={editingMeal ? null : quickAddFood} initialMeal={editingMeal ? {id:editingMeal.id,title:editingMeal.name,meal_type:editingMeal.mealType??'snack',eaten_at:editingMeal.eatenAt??new Date().toISOString()} : null} portionGrams={quickAddPortionGrams} onClose={()=>{setShowComposer(false);setQuickAddFood(null);setEditingMeal(null)}} onSaved={()=>{setMealError('');setMealRefresh(v=>v+1);setEditingMeal(null);}}/>}

  </div>
}

function Stat({icon: Icon,label,value,unit,note,tint}:{icon:LucideIcon;label:string;value:string;unit:string;note:string;tint:string}) {return <div className="stat-card"><div className={'stat-icon '+tint}><Icon size={19}/></div><div className="stat-label">{label}</div><div className="stat-value">{value}<span>{unit}</span></div><div className="stat-note">{note}</div></div>}
function GoalNutrient({label,value,target,unit,percent,color}:{label:string;value:number;target:number;unit:string;percent?:number;color:string}) { const progress=target>0?Math.min(value/target*100,100):0; return <div className="nutrient goal-nutrient"><div><span>{label}{percent!==undefined?` · ${fmt(percent)} %`:''}</span><strong>{fmt(value)} / {fmt(target)} {unit}</strong></div><div className="bar-track"><div className={'bar-fill '+color} style={{width:progress+'%'}}/></div></div>}
function Nutrient({label,value,unit,color}:{label:string;value:number;unit:string;color:string}) {return <div className="nutrient"><div><span>{label}</span><strong>{fmt(value)} {unit}</strong></div><div className="bar-track"><div className={'bar-fill '+color} style={{width: Math.min(value / Math.max(value + 15, 30) * 100, 100)+'%'}}/></div></div>}
export default App
