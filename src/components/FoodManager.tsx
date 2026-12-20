import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { Apple, Edit2, Plus, Search, Trash2, X } from 'lucide-react'
import OpenFoodFacts, { type ImportedFood } from './OpenFoodFacts'
import ConfirmDialog from './ConfirmDialog'
import { Download, Upload } from 'lucide-react'

type Food = {
  id: string; name: string; brand: string | null; serving_basis: '100g' | '100ml'
  energy_kcal: number | null; carbohydrates_g: number; sugars_g: number; fiber_g: number
  protein_g: number; fat_g: number; saturated_fat_g: number | null; salt_g: number | null
  notes?: string | null; source?: string; source_product_url?: string | null; ingredients_text?: string | null; image_url?: string | null
}
const blank = { name:'', brand:'', notes:'', serving_basis:'100g' as '100g'|'100ml', energy_kcal:'', carbohydrates_g:'0', sugars_g:'0', fiber_g:'0', protein_g:'0', fat_g:'0', saturated_fat_g:'', salt_g:'' }
const fields = [
  ['energy_kcal','Energie','kcal'], ['fat_g','Fett','g'], ['saturated_fat_g','davon gesättigte Fettsäuren','g'],
  ['carbohydrates_g','Kohlenhydrate','g'], ['sugars_g','davon Zucker','g'], ['fiber_g','Ballaststoffe','g'],
  ['protein_g','Eiweiß','g'], ['salt_g','Salz','g'],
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
  const [pendingImport,setPendingImport] = useState<ImportedFood|null>(null)
  const [deleteTarget,setDeleteTarget] = useState<Food|null>(null)
  const [importBusy,setImportBusy] = useState(false)

  async function load() {
    setLoading(true); setError('')
    const {data,error} = await supabase.from('foods').select('id,name,brand,notes,serving_basis,energy_kcal,carbohydrates_g,sugars_g,fiber_g,protein_g,fat_g,saturated_fat_g,salt_g,source,source_product_url,ingredients_text,image_url').order('name')
    if(error) setError('Lebensmittel konnten nicht geladen werden: '+error.message)
    else setFoods((data ?? []) as Food[])
    setLoading(false)
  }
  useEffect(()=>{ load() },[supabase])

  const filtered = useMemo(()=>foods.filter(f => (f.name+' '+(f.brand??'')).toLocaleLowerCase().includes(search.toLocaleLowerCase())),[foods,search])
  function openNew(){setEditing(null);setPendingImport(null);setForm(blank);setError('');setShowForm(true)}
  async function importFood(product:ImportedFood){
    setError('');setNotice('');
    const {data:existing,error:lookupError}=await supabase.from('food_barcodes').select('food_id').eq('barcode',product.barcode).maybeSingle();
    if(lookupError){setError('Barcode konnte nicht geprüft werden: '+lookupError.message);return}
    if(existing){setError('Dieser Barcode ist bereits in deiner Lebensmitteldatenbank hinterlegt. Suche das Lebensmittel in deiner Liste.');return}
    setEditing(null);setPendingImport(product);setForm({name:product.name,brand:product.brand,notes:'',serving_basis:product.serving_basis,energy_kcal:product.energy_kcal==null?'':String(product.energy_kcal),fat_g:String(product.fat_g),saturated_fat_g:product.saturated_fat_g==null?'':String(product.saturated_fat_g),carbohydrates_g:String(product.carbohydrates_g),sugars_g:String(product.sugars_g),fiber_g:String(product.fiber_g),protein_g:String(product.protein_g),salt_g:product.salt_g==null?'':String(product.salt_g)});setShowForm(true)
  }
  function openEdit(food:Food){
    setEditing(food);setForm({name:food.name,brand:food.brand??'',notes:food.notes??'',serving_basis:food.serving_basis,energy_kcal:food.energy_kcal==null?'':String(food.energy_kcal),carbohydrates_g:String(food.carbohydrates_g),sugars_g:String(food.sugars_g),fiber_g:String(food.fiber_g),protein_g:String(food.protein_g),fat_g:String(food.fat_g),saturated_fat_g:food.saturated_fat_g==null?'':String(food.saturated_fat_g),salt_g:food.salt_g==null?'':String(food.salt_g)});setError('');setShowForm(true)
  }
  async function save(e:FormEvent){
    e.preventDefault();setError('');setNotice('')
    if(!form.name.trim()){setError('Bitte gib einen Lebensmittel-Namen ein.');return}
    const numeric = (v:string) => v.trim()===''?null:Number(v.replace(',','.'))
    const vals = fields.map(([key])=>[key,numeric(form[key as keyof typeof form] as string)] as const)
    if(vals.some(([,v])=>v!==null&&(!Number.isFinite(v)||v<0))){setError('Bitte prüfe die Nährwerte. Sie müssen Zahlen ab 0 sein.');return}
    const payload:any={owner_id:userId,name:form.name.trim(),brand:form.brand.trim()||null,source:pendingImport?'open_food_facts':editing?.source??'manual',notes:form.notes.trim()||null,serving_basis:form.serving_basis,ingredients_text:pendingImport?.ingredients_text??editing?.ingredients_text??null,image_url:pendingImport?.image_url??editing?.image_url??null,source_product_url:pendingImport?.source_product_url??editing?.source_product_url??null}
    for(const [key,value] of vals) payload[key]=value
    setBusy(true)
    let savedFoodId:string|undefined
    if(editing){const result=await supabase.from('foods').update(payload).eq('id',editing.id).eq('owner_id',userId);if(result.error){setBusy(false);setError('Speichern fehlgeschlagen: '+result.error.message);return}savedFoodId=editing.id}
    else{const result=await supabase.from('foods').insert(payload).select('id').single();if(result.error||!result.data){setBusy(false);setError('Speichern fehlgeschlagen: '+(result.error?.message??'Keine ID zurückgegeben'));return}savedFoodId=result.data.id}
    if(pendingImport&&savedFoodId){const {error:barcodeError}=await supabase.from('food_barcodes').insert({food_id:savedFoodId,barcode:pendingImport.barcode});if(barcodeError){if(!editing)await supabase.from('foods').delete().eq('id',savedFoodId).eq('owner_id',userId);setBusy(false);setError('Das Lebensmittel konnte gespeichert, aber der Barcode nicht zugeordnet werden: '+barcodeError.message);return}}
    setBusy(false);setShowForm(false);setNotice(editing?'Lebensmittel aktualisiert.':pendingImport?'Open-Food-Facts-Produkt geprüft und gespeichert.':'Lebensmittel gespeichert.');setPendingImport(null);await load()
  }
  async function remove(food:Food){
    const {error}=await supabase.from('foods').delete().eq('id',food.id).eq('owner_id',userId)
    if(error)setError('Löschen fehlgeschlagen: '+error.message);else{setNotice('Lebensmittel gelöscht.');await load()}
    setDeleteTarget(null)
  }
  function exportFoods(){const payload={format:'NutriBalance-FoodLibrary',version:1,exportedAt:new Date().toISOString(),foods};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='nutribalance-lebensmittel.json';a.click();URL.revokeObjectURL(url)}
  async function importFoods(file:File){setError('');setNotice('');setImportBusy(true);try{const parsed=JSON.parse(await file.text());const rows=Array.isArray(parsed)?parsed:parsed.foods;if(!Array.isArray(rows))throw new Error('Die Datei enthält keine gültige Lebensmittelliste.');const existingKeys=new Set(foods.map(f=>(f.name+'|'+(f.brand??'')).toLowerCase()));const valid=rows.filter((f:any)=>f&&typeof f.name==='string'&&f.name.trim()&&['100g','100ml'].includes(f.serving_basis)&&!existingKeys.has((f.name+'|'+(f.brand??'')).toLowerCase()));if(!valid.length){setNotice('Keine neuen Lebensmittel zum Importieren gefunden.');return}const payload=valid.map((f:any)=>({owner_id:userId,name:f.name.trim(),brand:f.brand??null,serving_basis:f.serving_basis,notes:typeof f.notes==='string'?f.notes:null,energy_kcal:f.energy_kcal==null?null:Number(f.energy_kcal),carbohydrates_g:Number(f.carbohydrates_g??0),sugars_g:Number(f.sugars_g??0),fiber_g:Number(f.fiber_g??0),protein_g:Number(f.protein_g??0),fat_g:Number(f.fat_g??0),saturated_fat_g:f.saturated_fat_g==null?null:Number(f.saturated_fat_g),salt_g:f.salt_g==null?null:Number(f.salt_g),source:'manual'}));if(payload.some((f:any)=>Object.values(f).some(v=>typeof v==='number'&&(!Number.isFinite(v)||v<0))))throw new Error('Die Datei enthält ungültige Nährwerte.');const {error}=await supabase.from('foods').insert(payload);if(error)throw new Error(error.message);setNotice(valid.length+' Lebensmittel importiert. Bereits vorhandene Namen/Marken wurden übersprungen.');await load()}catch(e){setError('Import fehlgeschlagen: '+(e instanceof Error?e.message:'Ungültige Datei'))}finally{setImportBusy(false)}}
  return <div className="food-manager">
    <OpenFoodFacts onSelect={importFood} />
    <div className="food-toolbar"><div className="food-search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Lebensmittel oder Marke suchen …"/></div><div className="food-library-actions"><button className="secondary-btn" onClick={exportFoods} disabled={!foods.length}><Download size={15}/> Exportieren</button><label className="secondary-btn import-file-btn"><Upload size={15}/> Importieren<input type="file" accept="application/json,.json" onChange={e=>{const f=e.target.files?.[0];if(f)importFoods(f);e.currentTarget.value=''}} disabled={importBusy}/></label><button className="primary-btn" onClick={openNew}><Plus size={17}/> Lebensmittel anlegen</button></div></div>
    {error&&<div className="form-error">{error}</div>}{notice&&<div className="form-success">{notice}</div>}
    {loading?<div className="panel empty">Lebensmittel werden geladen …</div>:filtered.length===0?<div className="panel food-empty"><div className="placeholder-icon"><Apple/></div><h2>{search?'Nichts gefunden':'Noch keine eigenen Lebensmittel'}</h2><p>{search?'Versuche einen anderen Suchbegriff.':'Lege dein erstes Lebensmittel mit den Nährwerten pro 100 g bzw. 100 ml an.'}</p><button className="primary-btn" onClick={openNew}><Plus size={16}/> Lebensmittel anlegen</button></div>:
      <div className="food-list">{filtered.map(food=><article className="panel food-card" key={food.id}><div className="food-card-main"><div className="food-symbol"><Apple size={19}/></div><div className="food-card-title"><strong>{food.name}</strong><small>{food.brand||'Eigenes Lebensmittel'} · pro {food.serving_basis==='100ml'?'100 ml':'100 g'}</small>{food.notes&&<small className="food-note">{food.notes}</small>}<div className="food-nutrients"><span>{food.energy_kcal??'–'} kcal</span><span>KH {food.carbohydrates_g} g</span><span>Zucker {food.sugars_g} g</span><span>Ballaststoffe {food.fiber_g} g</span><span>Eiweiß {food.protein_g} g</span><span>Fett {food.fat_g} g</span></div></div></div><div className="food-card-actions"><button className="secondary-btn" onClick={()=>onAddToMeal(food)}>Zur Mahlzeit</button><button className="icon-btn" onClick={()=>openEdit(food)} aria-label="Bearbeiten"><Edit2 size={16}/></button><button className="icon-btn danger" onClick={()=>setDeleteTarget(food)} aria-label="Löschen"><Trash2 size={16}/></button></div></article>)}</div>}
    {showForm&&<div className="modal-backdrop" onClick={()=>{setShowForm(false);setPendingImport(null)}}><div className="modal food-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>{setShowForm(false);setPendingImport(null)}}><X/></button><div className="eyebrow">LEBENSMITTEL</div><h2>{editing?'Lebensmittel bearbeiten':pendingImport?'Produktdaten prüfen':'Lebensmittel anlegen'}</h2><p>{pendingImport?'Die Werte stammen aus Open Food Facts. Bitte prüfe sie anhand der Verpackung, bevor du sie speicherst.':'Trage die Angaben vom Etikett ein. Nährwerte beziehen sich auf die gewählte Basis.'}</p>{pendingImport?.image_url&&<img className="import-preview" src={pendingImport.image_url} alt="Produktverpackung"/>}{pendingImport&&<div className="off-source-note">Quelle: Open Food Facts · Barcode {pendingImport.barcode}</div>}<form onSubmit={save}>
      <label>Name</label><input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="z. B. Haferflocken"/>
      <label>Marke (optional)</label><input value={form.brand} onChange={e=>setForm({...form,brand:e.target.value})} placeholder="Hersteller oder Marke"/><label>Notiz (optional)</label><textarea rows={2} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="z. B. 1 Zehe ≈ 7 g"/>
      <label>Angaben beziehen sich auf</label><select value={form.serving_basis} onChange={e=>setForm({...form,serving_basis:e.target.value as '100g'|'100ml'})}><option value="100g">100 g</option><option value="100ml">100 ml</option></select>
      <div className="food-field-grid">{fields.map(([key,label,unit])=><div key={key}><label>{label} ({unit})</label><input type="number" min="0" step="any" value={form[key as keyof typeof form] as string} onChange={e=>setForm({...form,[key]:e.target.value})} placeholder="0"/></div>)}</div>
      {error&&<div className="form-error">{error}</div>}
      <div className="modal-actions"><button type="button" className="secondary-btn" onClick={()=>{setShowForm(false);setPendingImport(null)}}>Abbrechen</button><button className="primary-btn" disabled={busy}>{busy?'Wird gespeichert …':pendingImport?'Prüfen und speichern':'Speichern'}</button></div>
    </form></div></div>}
    {deleteTarget&&<ConfirmDialog message={'„'+deleteTarget.name+'“ wirklich löschen? Bereits gespeicherte Mahlzeiten behalten ihre Nährwert-Snapshots.'} onCancel={()=>setDeleteTarget(null)} onConfirm={()=>remove(deleteTarget)}/>}
  </div>
}
