import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { Plus, Search, Trash2, X } from 'lucide-react'

type Food={id:string;name:string;brand:string|null;serving_basis:'100g'|'100ml';energy_kcal:number|null;carbohydrates_g:number;sugars_g:number;fiber_g:number;protein_g:number;fat_g:number}
type Line={food:Food;amount:string}
const mealTypes=[['breakfast','Frühstück'],['lunch','Mittagessen'],['dinner','Abendessen'],['snack','Snack']] as const
const fmt=(n:number)=>new Intl.NumberFormat('de-DE',{maximumFractionDigits:1}).format(n)
export default function MealComposer({supabase,userId,initialFood,onClose,onSaved}:{supabase:SupabaseClient;userId:string;initialFood?:Food|null;onClose:()=>void;onSaved:()=>void}){
 const [foods,setFoods]=useState<Food[]>([]),[query,setQuery]=useState(''),[selected,setSelected]=useState<Line[]>([]),[title,setTitle]=useState(''),[type,setType]=useState('snack'),[eatenAt,setEatenAt]=useState(()=>new Date().toISOString().slice(0,16)),[busy,setBusy]=useState(false),[error,setError]=useState('')
 useEffect(()=>{supabase.from('foods').select('id,name,brand,serving_basis,energy_kcal,carbohydrates_g,sugars_g,fiber_g,protein_g,fat_g').order('name').then(({data})=>setFoods((data??[]) as Food[]))},[supabase])
 useEffect(()=>{if(initialFood){setSelected([{food:initialFood,amount:''}]);setTitle(initialFood.name)}},[initialFood])
 const filtered=useMemo(()=>foods.filter(f=>(f.name+' '+(f.brand??'')).toLowerCase().includes(query.toLowerCase())).slice(0,8),[foods,query])
 const totals=useMemo(()=>selected.reduce((acc,line)=>{const amount=Number(line.amount.replace(',','.'));const factor=Number.isFinite(amount)&&amount>0?amount/100:0;acc.kcal+=(line.food.energy_kcal??0)*factor;acc.carbohydrates+=line.food.carbohydrates_g*factor;acc.sugar+=line.food.sugars_g*factor;acc.fiber+=line.food.fiber_g*factor;acc.protein+=line.food.protein_g*factor;acc.fat+=line.food.fat_g*factor;return acc},{kcal:0,carbohydrates:0,sugar:0,fiber:0,protein:0,fat:0}),[selected])
 function add(food:Food){if(selected.some(l=>l.food.id===food.id))return;setSelected([...selected,{food,amount:''}]);setTitle(t=>t||food.name);setQuery('')}
 function updateAmount(i:number,amount:string){setSelected(lines=>lines.map((l,n)=>n===i?{...l,amount}:l))}
 async function save(e:FormEvent){e.preventDefault();setError('');if(!selected.length){setError('Bitte füge mindestens ein Lebensmittel hinzu.');return}if(selected.some(l=>!Number.isFinite(Number(l.amount.replace(',','.')))||Number(l.amount.replace(',','.'))<=0)){setError('Bitte gib für jedes Lebensmittel eine Menge größer als 0 ein.');return}
 setBusy(true)
 const {data:meal,error:mealError}=await supabase.from('meals').insert({owner_id:userId,meal_type:type,title:title.trim()||selected.map(l=>l.food.name).join(', '),eaten_at:new Date(eatenAt).toISOString()}).select('id').single()
 if(mealError||!meal){setBusy(false);setError('Mahlzeit konnte nicht gespeichert werden: '+(mealError?.message??'Unbekannter Fehler'));return}
 const entries=selected.map(line=>{const amount=Number(line.amount.replace(',','.'));const factor=amount/100;return{owner_id:userId,meal_id:meal.id,food_id:line.food.id,food_name_snapshot:line.food.name,amount_g:amount,amount_value:amount,amount_unit:line.food.serving_basis==='100ml'?'ml':'g',energy_kcal_snapshot:line.food.energy_kcal==null?null:line.food.energy_kcal*factor,carbohydrates_g_snapshot:line.food.carbohydrates_g*factor,sugars_g_snapshot:line.food.sugars_g*factor,fiber_g_snapshot:line.food.fiber_g*factor,protein_g_snapshot:line.food.protein_g*factor,fat_g_snapshot:line.food.fat_g*factor}})
 const {error:entryError}=await supabase.from('meal_entries').insert(entries)
 if(entryError){await supabase.from('meals').delete().eq('id',meal.id).eq('owner_id',userId);setBusy(false);setError('Lebensmittel konnten nicht zur Mahlzeit gespeichert werden: '+entryError.message);return}
 setBusy(false);onSaved();onClose()
 }
 return <div className="modal-backdrop" onClick={onClose}><div className="modal meal-composer" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={onClose}><X/></button><div className="eyebrow">TAGEBUCH</div><h2>Mahlzeit erfassen</h2><p>Wähle Lebensmittel aus und trage die verzehrte Menge ein. Die Nährwerte werden automatisch berechnet.</p>
 <form onSubmit={save}>
 <label>Bezeichnung der Mahlzeit</label><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="z. B. Frühstück am Wochenende"/>
 <div className="meal-form-grid"><div><label>Mahlzeit</label><select value={type} onChange={e=>setType(e.target.value)}>{mealTypes.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div><div><label>Datum und Uhrzeit</label><input type="datetime-local" value={eatenAt} onChange={e=>setEatenAt(e.target.value)} required/></div></div>
 <label>Lebensmittel hinzufügen</label><div className="food-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Lebensmittel suchen …"/></div>
 {query&&<div className="food-suggestions">{filtered.map(food=><button type="button" key={food.id} onClick={()=>add(food)}><span><strong>{food.name}</strong><small>{food.brand||'Eigenes Lebensmittel'} · {food.energy_kcal??'–'} kcal / 100 {food.serving_basis==='100ml'?'ml':'g'}</small></span><Plus size={16}/></button>)}{filtered.length===0&&<p>Kein passendes Lebensmittel gefunden. Lege es zuerst im Bereich „Lebensmittel“ an.</p>}</div>}
 <div className="selected-foods"><strong>Ausgewählte Lebensmittel ({selected.length})</strong>{selected.length===0?<div className="empty compact-empty">Noch keine Lebensmittel ausgewählt.</div>:selected.map((line,i)=><div className="selected-food" key={line.food.id}><div className="selected-food-name"><strong>{line.food.name}</strong><small>{line.food.energy_kcal??'–'} kcal / 100 {line.food.serving_basis==='100ml'?'ml':'g'}</small></div><input aria-label={'Menge von '+line.food.name} type="number" min="0.1" step="any" value={line.amount} onChange={e=>updateAmount(i,e.target.value)} placeholder={line.food.serving_basis==='100ml'?'ml':'g'}/><button type="button" className="icon-btn danger" onClick={()=>setSelected(lines=>lines.filter((_,n)=>n!==i))}><Trash2 size={15}/></button></div>)}</div>
 <div className="meal-total"><strong>Berechnete Nährwerte</strong><div className="meal-total-grid"><span>Energie <b>{fmt(totals.kcal)} kcal</b></span><span>Kohlenhydrate <b>{fmt(totals.carbohydrates)} g</b></span><span>Zucker <b>{fmt(totals.sugar)} g</b></span><span>Ballaststoffe <b>{fmt(totals.fiber)} g</b></span><span>Eiweiß <b>{fmt(totals.protein)} g</b></span><span>Fett <b>{fmt(totals.fat)} g</b></span></div></div>
 {error&&<div className="form-error">{error}</div>}<div className="modal-actions"><button type="button" className="secondary-btn" onClick={onClose}>Abbrechen</button><button className="primary-btn" disabled={busy||selected.length===0}>{busy?'Wird gespeichert …':'Mahlzeit speichern'}</button></div>
 </form></div></div>
}
