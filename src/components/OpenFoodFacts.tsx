import { useEffect, useRef, useState } from 'react'
import { Barcode, Camera, Search, X } from 'lucide-react'

export type ImportedFood = {
  barcode: string
  name: string
  brand: string
  serving_basis: '100g' | '100ml'
  energy_kcal: number | null
  carbohydrates_g: number
  sugars_g: number
  fiber_g: number
  protein_g: number
  fat_g: number
  saturated_fat_g: number | null
  salt_g: number | null
  ingredients_text: string | null
  image_url: string | null
  source_product_url: string
}

type Props = { onSelect: (food: ImportedFood) => void }
type OFFProduct = { code?: string; product_name?: string; product_name_de?: string; brands?: string; quantity?: string; image_front_url?: string; image_url?: string; ingredients_text?: string; ingredients_text_de?: string; nutriments?: Record<string, number | string | undefined> }
const num = (...values: (number|string|undefined)[]) => { for (const value of values) { const n=Number(value); if(value!==undefined&&value!==''&&Number.isFinite(n)&&n>=0)return n } return null }
function mapProduct(p:OFFProduct, barcode:string):ImportedFood|null {
 const name=(p.product_name_de||p.product_name||'').trim()
 if(!name)return null
 const n=p.nutriments??{}
 const perMl=Boolean(n['energy-kcal_100ml']!==undefined||n['fat_100ml']!==undefined)
 const suffix=perMl?'100ml':'100g'
 return {barcode,name,brand:p.brands?.split(',')[0]?.trim()??'',serving_basis:perMl?'100ml':'100g',
  energy_kcal:num(n[`energy-kcal_${suffix}`],n[`energy-kcal_value_${suffix}`],n[`energy-kcal`]) ?? (num(n[`energy_${suffix}`],n[`energy_value_${suffix}`])===null?null:(num(n[`energy_${suffix}`],n[`energy_value_${suffix}`]) as number)/4.184),
  fat_g:num(n[`fat_${suffix}`],n[`fat_value_${suffix}`],n.fat)??0,saturated_fat_g:num(n[`saturated-fat_${suffix}`],n[`saturated-fat_value_${suffix}`]),
  carbohydrates_g:num(n[`carbohydrates_${suffix}`],n[`carbohydrates_value_${suffix}`],n.carbohydrates)??0,sugars_g:num(n[`sugars_${suffix}`],n[`sugars_value_${suffix}`],n.sugars)??0,
  fiber_g:num(n[`fiber_${suffix}`],n[`fiber_value_${suffix}`],n.fiber)??0,protein_g:num(n[`proteins_${suffix}`],n[`proteins_value_${suffix}`],n.proteins)??0,
  salt_g:num(n[`salt_${suffix}`])??(num(n[`sodium_${suffix}`])===null?null:(num(n[`sodium_${suffix}`]) as number)*2.5),ingredients_text:p.ingredients_text_de||p.ingredients_text||null,
  image_url:p.image_front_url||p.image_url||null,source_product_url:`https://world.openfoodfacts.org/product/${barcode}`}
}
export default function OpenFoodFacts({onSelect}:Props){
 const [query,setQuery]=useState(''),[barcode,setBarcode]=useState(''),[results,setResults]=useState<OFFProduct[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[cameraOpen,setCameraOpen]=useState(false),[cameraError,setCameraError]=useState('')
 const videoRef=useRef<HTMLVideoElement>(null),streamRef=useRef<MediaStream|null>(null),frameRef=useRef<number>(0),detectorRef=useRef<any>(null),scanLock=useRef(false)
 const OFF_FIELDS='code,product_name,product_name_de,brands,quantity,image_front_url,image_url,ingredients_text,ingredients_text_de,nutriments'
 async function fetchOffJson(url:string){
  const res=await fetch(url,{headers:{Accept:'application/json'}})
  const contentType=res.headers.get('content-type')??''
  const body=await res.text()
  if(!res.ok)throw new Error(`Open Food Facts antwortet mit HTTP ${res.status}.`)
  if(!contentType.toLowerCase().includes('json')||body.trimStart().startsWith('<'))throw new Error('Open Food Facts hat keine JSON-Daten geliefert. Bitte prüfe deine Internetverbindung und versuche es erneut.')
  try{return JSON.parse(body)}catch{throw new Error('Die Antwort von Open Food Facts war beschädigt und konnte nicht gelesen werden.')}
 }
 async function lookupCode(code:string){setBusy(true);setError('');setResults([]);try{const data=await fetchOffJson(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${OFF_FIELDS}`);if(data.status===0||!data.product)throw new Error('Kein Produkt zu diesem Barcode gefunden. Du kannst es weiterhin manuell anlegen.');const mapped=mapProduct(data.product,code);if(!mapped)throw new Error('Das Produkt enthält keinen verwertbaren Namen.');onSelect(mapped)}catch(e){setError(e instanceof Error?e.message:'Unbekannter Fehler')}finally{setBusy(false)}}
 async function searchProducts(){if(query.trim().length<2)return;setBusy(true);setError('');setResults([]);try{const params=new URLSearchParams({search_terms:query.trim(),search_simple:'1',action:'process',json:'1',page_size:'20',fields:OFF_FIELDS});const data=await fetchOffJson(`https://world.openfoodfacts.org/cgi/search.pl?${params.toString()}`);const products=(data.products??[]).filter((p:OFFProduct)=>p.code&&(p.product_name_de||p.product_name)).slice(0,20);setResults(products);if(!products.length)setError('Keine passenden Produkte gefunden.')}catch(e){setError(e instanceof Error?e.message:'Unbekannter Fehler')}finally{setBusy(false)}}
 function stopCamera(){if(frameRef.current)cancelAnimationFrame(frameRef.current);streamRef.current?.getTracks().forEach(t=>t.stop());streamRef.current=null;setCameraOpen(false)}
 async function startCamera(){setCameraError('');scanLock.current=false;if(!navigator.mediaDevices?.getUserMedia){setCameraError('Dein Browser unterstützt den Kamerazugriff nicht. Bitte gib den Barcode manuell ein.');return}const Detector=(window as any).BarcodeDetector;if(!Detector){setCameraError('Die automatische Barcode-Erkennung wird von diesem Browser nicht unterstützt. Bitte gib den Barcode manuell ein.');return}try{detectorRef.current=new Detector({formats:['ean_13','ean_8','upc_a','upc_e']});const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});streamRef.current=stream;setCameraOpen(true);requestAnimationFrame(()=>{if(videoRef.current){videoRef.current.srcObject=stream;videoRef.current.play().catch(()=>{})}const scan=async()=>{if(!streamRef.current||scanLock.current)return;const video=videoRef.current;if(video&&video.readyState>=2){try{const codes=await detectorRef.current.detect(video);if(codes.length&&codes[0].rawValue){scanLock.current=true;const code=String(codes[0].rawValue).replace(/\D/g,'');stopCamera();setBarcode(code);await lookupCode(code);return}}catch{}}frameRef.current=requestAnimationFrame(scan)};frameRef.current=requestAnimationFrame(scan)})}catch{setCameraError('Kamera konnte nicht gestartet werden. Prüfe bitte die Browser-Berechtigung oder gib den Barcode manuell ein.')}}
 useEffect(()=>()=>{if(frameRef.current)cancelAnimationFrame(frameRef.current);streamRef.current?.getTracks().forEach(t=>t.stop())},[])
 return <section className="panel off-panel"><div className="panel-heading"><div><h2>Open Food Facts</h2><p>Produkte suchen oder Barcode scannen</p></div><span className="soft-tag">Produktdatenbank</span></div>
  <div className="off-actions"><div className="off-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Produktname oder Marke suchen …"/><button type="button" className="secondary-btn" onClick={searchProducts} disabled={busy||query.trim().length<2}>Suchen</button></div><button type="button" className="primary-btn" onClick={startCamera} disabled={busy}><Camera size={17}/> Barcode scannen</button></div>
  <div className="off-barcode"><Barcode size={17}/><input inputMode="numeric" pattern="[0-9]{8,14}" value={barcode} onChange={e=>setBarcode(e.target.value.replace(/\D/g,''))} placeholder="Barcode manuell eingeben"/><button type="button" className="secondary-btn" onClick={()=>{if(barcode.trim())lookupCode(barcode.trim())}} disabled={busy||barcode.length<8}>Laden</button></div>
  {cameraError&&<div className="form-error">{cameraError}</div>}{cameraOpen&&<div className="off-camera"><video ref={videoRef} playsInline muted/><div className="off-camera-controls"><span>Barcode in den Rahmen halten</span><button type="button" className="secondary-btn" onClick={stopCamera}><X size={15}/> Kamera schließen</button></div></div>}
  {busy&&<div className="empty">Open-Food-Facts-Daten werden geladen …</div>}{error&&<div className="form-error">{error}</div>}
  {results.length>0&&<div className="off-results">{results.map((p,i)=><button type="button" key={p.code??i} className="off-result" onClick={()=>{const mapped=mapProduct(p,p.code??'');if(mapped)onSelect(mapped)}}>{p.image_front_url&&<img src={p.image_front_url} alt="" loading="lazy"/>}<span><strong>{p.product_name_de||p.product_name}</strong><small>{p.brands||'Marke nicht angegeben'} · Barcode {p.code}</small></span><span className="off-import">Übernehmen</span></button>)}</div>}
  <p className="off-attribution">Produktdaten: Open Food Facts · <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">Quelle öffnen</a></p>
 </section>
}
