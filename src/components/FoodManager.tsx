import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { Apple, Edit2, Plus, Search, Trash2, X } from 'lucide-react'

type Food = {
  id: string; name: string; brand: string | null; serving_basis: '100g' | '100ml'
  energy_kcal: number | null; carbohydrates_g: number; sugars_g: number; fiber_g: number
  protein_g: number; fat_g: number; saturated_fat_g: number | null; salt_g: number | null
}
const blank = { name:'', brand:'', serving_basis:'100g' as '100g'|'100ml', energy_kcal:'', carbohydrates_g:'0', sugars_g:'0', fiber_g:'0', protein_g:'0', fat_g:'0', saturated_fat_g:'', salt_g:'' }
const fields = [
  ['energy_kcal','Energie','kcal'], ['carbohydrates_g','Kohlenhydrate','g'], ['sugars_g','davon Zucker','g'],
  ['fiber_g','Ballaststoffe','g'], ['protein_g','Eiweiß','g'], ['fat_g','Fett','g'],
  ['saturated_fat_g','davon gesättigte Fettsäuren','g'], ['salt_g','Salz','g'],
] as const

export default function FoodManager({ supabase, userId, onAddToMeal }: { supabase: SupabaseClient; userId: string; onAddToMeal: (food: Food) => void }) {
  const [foods,setFoods] = useState<Food[]>([])
  const [loading,setLoading] = useState(true)
  const [search,setSearch] = useState('')
  const [showForm,setShowForm] = useState(false)
  const [editing,setEditing] = useState<Food|null>(null)
  const [form,setForm] = useState(blank)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')

  async function load() {
    setLoading(true); setError('')
    const {data,error} = await supabase.from('foods').select('id,name,brand,serving_basis,energy_kcal,carbohydrates_g,sugars_g,fiber_g,protein_g,fat_g,saturated_fat_g,salt_g').order('name')
    if(error) setError('Lebensmittel konnten nicht geladen werden: '+error.message)
    else setFoods((data ?? []) as Food[])
    setLoading(false)
  }
  useEffect(()=>{ load() },[supabase])

  const filtered = useMemo(()=>foods.filter(f => (f.name+' '+(f.brand??'')).toLocaleLowerCase().includes(search.toLocaleLowerCase())),[foods,search])
  function openNew(){setEditing(null);setForm(blank);setError('');setShowForm(true)}
  function openEdit(food:Food){
    setEditing(food);setForm({name:food.name,brand:food.brand??'',serving_basis:food.serving_basis,energy_kcal:food.energy_kcal==null?'':String(food.energy_kcal),carbohydrates_g:String(food.carbohydrates_g),sugars_g:String(food.sugars_g),fiber_g:String(food.fiber_g),protein_g:String(food.protein_g),fat_g:String(food.fat_g),saturated_fat_g:food.saturated_fat_g==null?'':String(food.saturated_fat_g),salt_g:food.salt_g==null?'':String(food.salt_g)});setError('');setShowForm(true)
  }
  async function save(e:FormEvent){
    e.preventDefault();setError('');setNotice('')
    if(!form.name.trim()){setError('Bitte gib einen Lebensmittel-Namen ein.');return}
    const numeric = (v:string) => v.trim()===''?null:Number(v.replace(',','.'))
    const vals = fields.map(([key])=>[key,numeric(form[key as keyof typeof form] as string)] as const)
    if(vals.some(([,v])=>v!==null&&(!Number.isFinite(v)||v<0))){setError('Bitte prüfe die Nährwerte. Sie müssen Zahlen ab 0 sein.');return}
    const payload:any={owner_id:userId,name:form.name.trim(),brand:form.brand.trim()||null,source:'manual',serving_basis:form.serving_basis}
    for(const [key,value] of vals) payload[key]=value
    setBusy(true)
    const result = editing
      ? await supabase.from('foods').update(payload).eq('id',editing.id).eq('owner_id',userId)
      : await supabase.from('foods').insert(payload)
    setBusy(false)
    if(result.error){setError('Speichern fehlgeschlagen: '+result.error.message);return}
    setShowForm(false);setNotice(editing?'Lebensmittel aktualisiert.':'Lebensmittel gespeichert.');await load()
  }
  async function remove(food:Food){
    if(!window.confirm('Dieses Lebensmittel wirklich löschen? Bereits gespeicherte Mahlzeiten behalten ihre Nährwert-Snapshots.')) return
    const {error}=await supabase.from('foods').delete().eq('id',food.id).eq('owner_id',userId)
    if(error)setError('Löschen fehlgeschlagen: '+error.message);else{setNotice('Lebensmittel gelöscht.');await load()}
  }
  return <div className="food-manager">
    <div className="food-toolbar"><div className="food-search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Lebensmittel oder Marke suchen …"/></div><button className="primary-btn" onClick={openNew}><Plus size={17}/> Lebensmittel anlegen</button></div>
    {error&&<div className="form-error">{error}</div>}{notice&&<div className="form-success">{notice}</div>}
    {loading?<div className="panel empty">Lebensmittel werden geladen …</div>:filtered.length===0?<div className="panel food-empty"><div className="placeholder-icon"><Apple/></div><h2>{search?'Nichts gefunden':'Noch keine eigenen Lebensmittel'}</h2><p>{search?'Versuche einen anderen Suchbegriff.':'Lege dein erstes Lebensmittel mit den Nährwerten pro 100 g bzw. 100 ml an.'}</p><button className="primary-btn" onClick={openNew}><Plus size={16}/> Lebensmittel anlegen</button></div>:
      <div className="food-list">{filtered.map(food=><article className="panel food-card" key={food.id}><div className="food-card-main"><div className="food-symbol"><Apple size={19}/></div><div className="food-card-title"><strong>{food.name}</strong><small>{food.brand||'Eigenes Lebensmittel'} · pro {food.serving_basis==='100ml'?'100 ml':'100 g'}</small><div className="food-nutrients"><span>{food.energy_kcal??'–'} kcal</span><span>KH {food.carbohydrates_g} g</span><span>Zucker {food.sugars_g} g</span><span>Ballaststoffe {food.fiber_g} g</span><span>Eiweiß {food.protein_g} g</span><span>Fett {food.fat_g} g</span></div></div></div><div className="food-card-actions"><button className="secondary-btn" onClick={()=>onAddToMeal(food)}>Zur Mahlzeit</button><button className="icon-btn" onClick={()=>openEdit(food)} aria-label="Bearbeiten"><Edit2 size={16}/></button><button className="icon-btn danger" onClick={()=>remove(food)} aria-label="Löschen"><Trash2 size={16}/></button></div></article>)}</div>}
    {showForm&&<div className="modal-backdrop" onClick={()=>setShowForm(false)}><div className="modal food-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setShowForm(false)}><X/></button><div className="eyebrow">LEBENSMITTEL</div><h2>{editing?'Lebensmittel bearbeiten':'Lebensmittel anlegen'}</h2><p>Trage die Angaben vom Etikett ein. Nährwerte beziehen sich auf die gewählte Basis.</p><form onSubmit={save}>
      <label>Name</label><input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="z. B. Haferflocken"/>
      <label>Marke (optional)</label><input value={form.brand} onChange={e=>setForm({...form,brand:e.target.value})} placeholder="Hersteller oder Marke"/>
      <label>Angaben beziehen sich auf</label><select value={form.serving_basis} onChange={e=>setForm({...form,serving_basis:e.target.value as '100g'|'100ml'})}><option value="100g">100 g</option><option value="100ml">100 ml</option></select>
      <div className="food-field-grid">{fields.map(([key,label,unit])=><div key={key}><label>{label} ({unit})</label><input type="number" min="0" step="any" value={form[key as keyof typeof form] as string} onChange={e=>setForm({...form,[key]:e.target.value})} placeholder="0"/></div>)}</div>
      {error&&<div className="form-error">{error}</div>}
      <div className="modal-actions"><button type="button" className="secondary-btn" onClick={()=>setShowForm(false)}>Abbrechen</button><button className="primary-btn" disabled={busy}>{busy?'Wird gespeichert …':'Speichern'}</button></div>
    </form></div></div>}
  </div>
}
