import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { Target } from 'lucide-react'

type Goal = { energy_kcal: string; carbohydrates_pct: string; fat_pct: string; protein_pct: string }
const empty: Goal = { energy_kcal: '', carbohydrates_pct: '40', fat_pct: '35', protein_pct: '25' }

export default function NutritionGoals({ supabase, userId }: { supabase: SupabaseClient; userId: string }) {
  const [goal, setGoal] = useState<Goal>(empty)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const sum = Number(goal.carbohydrates_pct) + Number(goal.fat_pct) + Number(goal.protein_pct)
  const valid = Number(goal.energy_kcal) > 0 && [goal.carbohydrates_pct, goal.fat_pct, goal.protein_pct].every(v => v !== '' && Number(v) >= 0 && Number(v) <= 100) && sum === 100

  useEffect(() => {
    let active = true
    supabase.from('nutrition_goals').select('energy_kcal,carbohydrates_pct,fat_pct,protein_pct').eq('user_id', userId).maybeSingle().then(({ data, error }) => {
      if (!active) return
      if (error) setError('Ziele konnten nicht geladen werden: ' + error.message)
      else if (data) setGoal({ energy_kcal: String(data.energy_kcal), carbohydrates_pct: String(data.carbohydrates_pct), fat_pct: String(data.fat_pct), protein_pct: String(data.protein_pct) })
      setLoading(false)
    })
    return () => { active = false }
  }, [supabase, userId])

  async function save(event: FormEvent) {
    event.preventDefault(); setError(''); setSuccess('')
    if (!valid) { setError('Bitte prüfe deine Angaben. Die drei Makronährstoff-Anteile müssen zusammen genau 100 % ergeben.'); return }
    setBusy(true)
    const { error } = await supabase.from('nutrition_goals').upsert({
      user_id: userId, energy_kcal: Number(goal.energy_kcal),
      carbohydrates_pct: Number(goal.carbohydrates_pct), fat_pct: Number(goal.fat_pct),
      protein_pct: Number(goal.protein_pct), updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' })
    setBusy(false)
    if (error) setError('Ziele konnten nicht gespeichert werden: ' + error.message)
    else setSuccess('Deine persönlichen Orientierungsziele wurden gespeichert.')
  }

  return <section className="panel settings-panel nutrition-goals-panel">
    <div className="settings-title"><div className="settings-icon"><Target/></div><div><h2>Persönliche Ernährungsziele</h2><p>Eigene Orientierungswerte für dein Dashboard</p></div></div>
    {loading ? <p className="goal-help">Ziele werden geladen …</p> : <form className="goal-form" onSubmit={save}>
      <label htmlFor="goal-energy">Energieziel pro Tag (kcal)</label>
      <input id="goal-energy" type="number" min="1" step="1" value={goal.energy_kcal} onChange={e => setGoal(g => ({ ...g, energy_kcal: e.target.value }))} placeholder="z. B. 2000" required/>
      <div className="goal-form-heading"><strong>Makronährstoffverteilung</strong><span className={sum === 100 ? 'goal-sum valid' : 'goal-sum'}>{Number.isFinite(sum) ? sum : 0} / 100 %</span></div>
      <div className="goal-fields">
        <label>Kohlenhydrate (%)<input type="number" min="0" max="100" step="1" value={goal.carbohydrates_pct} onChange={e => setGoal(g => ({ ...g, carbohydrates_pct: e.target.value }))}/></label>
        <label>Fett (%)<input type="number" min="0" max="100" step="1" value={goal.fat_pct} onChange={e => setGoal(g => ({ ...g, fat_pct: e.target.value }))}/></label>
        <label>Eiweiß (%)<input type="number" min="0" max="100" step="1" value={goal.protein_pct} onChange={e => setGoal(g => ({ ...g, protein_pct: e.target.value }))}/></label>
      </div>
      <p className="goal-help">Die Prozentanteile müssen zusammen genau 100 % ergeben. Daraus berechnet die App die jeweiligen Gramm-Orientierungswerte.</p>
      {error && <div className="form-error">{error}</div>}{success && <div className="form-success">{success}</div>}
      <button className="primary-btn" disabled={busy || !valid}>{busy ? 'Wird gespeichert …' : 'Ziele speichern'}</button>
    </form>}
  </section>
}
