import { useState } from 'react'
import type { FormEvent } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { Check, Lock, LogOut, ShieldCheck, X } from 'lucide-react'
import NutritionGoals from './NutritionGoals'

const checks = [
  { label: 'Mindestens 8 Zeichen', test: (v: string) => v.length >= 8 },
  { label: 'Mindestens ein Kleinbuchstabe', test: (v: string) => /[a-z]/.test(v) },
  { label: 'Mindestens ein Großbuchstabe', test: (v: string) => /[A-Z]/.test(v) },
  { label: 'Mindestens eine Zahl', test: (v: string) => /[0-9]/.test(v) },
]

export default function AccountSettings({ supabase, email, userId, recoveryMode = false }: { supabase: SupabaseClient; email: string; userId: string; recoveryMode?: boolean }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [nonce, setNonce] = useState('')
  const [awaitingNonce, setAwaitingNonce] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const valid = checks.every(rule => rule.test(next))

  async function changePassword(event: FormEvent) {
    event.preventDefault(); setError(''); setSuccess('')
    if (!recoveryMode && !current) return setError('Bitte gib dein aktuelles Passwort ein.')
    if (!valid) return setError('Das neue Passwort erfüllt noch nicht alle Anforderungen.')
    if (next !== confirm) return setError('Die neuen Passwörter stimmen nicht überein.')
    if (awaitingNonce && !nonce.trim()) return setError('Bitte gib den Sicherheitscode aus deiner E-Mail ein.')
    setBusy(true)
    try {
      const attributes: { password: string; currentPassword?: string; nonce?: string } = { password: next }
      if (!recoveryMode) attributes.currentPassword = current
      if (awaitingNonce) attributes.nonce = nonce.trim()
      const { error: updateError } = await supabase.auth.updateUser(attributes)
      if (updateError) {
        if (!recoveryMode && !awaitingNonce && updateError.code === 'reauthentication_needed') {
          const { error: reauthError } = await supabase.auth.reauthenticate()
          if (reauthError) throw reauthError
          setAwaitingNonce(true)
          setSuccess('Wir haben dir einen Sicherheitscode per E-Mail geschickt. Bitte gib ihn unten ein und bestätige erneut.')
          return
        }
        throw updateError
      }
      setCurrent(''); setNext(''); setConfirm(''); setNonce(''); setAwaitingNonce(false)
      setSuccess('Dein Passwort wurde erfolgreich geändert.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Das Passwort konnte nicht geändert werden.')
    } finally { setBusy(false) }
  }

  async function logout() {
    const { error } = await supabase.auth.signOut()
    if (error) setError(error.message)
  }

  return <div className="settings-stack">
    <NutritionGoals supabase={supabase} userId={userId}/>
    <section className="panel settings-panel"><div className="settings-title"><div className="settings-icon"><ShieldCheck/></div><div><h2>Kontosicherheit</h2><p>Deine Anmeldung und dein Passwort</p></div></div><div className="account-email"><span>Angemeldet als</span><strong>{email}</strong></div>
      <form onSubmit={changePassword} className="password-change-form">
        <h3>Passwort ändern</h3>
        {!recoveryMode && <><label htmlFor="current-password">Aktuelles Passwort</label><div className="auth-input"><Lock size={17}/><input id="current-password" type="password" autoComplete="current-password" required value={current} onChange={e => setCurrent(e.target.value)} placeholder="Aktuelles Passwort"/></div></>}
        <label htmlFor="new-password">Neues Passwort</label><div className="auth-input"><Lock size={17}/><input id="new-password" type="password" autoComplete="new-password" required value={next} onChange={e => setNext(e.target.value)} placeholder="Neues Passwort"/></div>
        <div className="password-rules"><strong>Das neue Passwort muss enthalten:</strong>{checks.map(rule => <div key={rule.label} className={rule.test(next) ? 'rule valid' : 'rule'}>{rule.test(next) ? <Check size={14}/> : <span className="rule-empty"/>}{rule.label}</div>)}</div>
        <label htmlFor="confirm-new-password">Neues Passwort wiederholen</label><div className="auth-input"><Lock size={17}/><input id="confirm-new-password" type="password" autoComplete="new-password" required value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Neues Passwort wiederholen"/>{confirm && <span className={next === confirm ? 'match-ok' : 'match-no'}>{next === confirm ? <Check size={16}/> : <X size={16}/>}</span>}</div>
        {recoveryMode && <div className="form-success">Du bist über den Wiederherstellungslink hier. Lege jetzt ein neues Passwort fest.</div>}{awaitingNonce && <><label htmlFor="reauth-code">Sicherheitscode aus deiner E-Mail</label><div className="auth-input"><Lock size={17}/><input id="reauth-code" inputMode="numeric" autoComplete="one-time-code" value={nonce} onChange={e => setNonce(e.target.value)} placeholder="Sicherheitscode"/></div></>}{error && <div className="form-error">{error}</div>}{success && <div className="form-success">{success}</div>}
        <button className="primary-btn" disabled={busy || (!recoveryMode && !current) || !valid || next !== confirm || (awaitingNonce && !nonce.trim())}>{busy ? 'Wird gespeichert …' : awaitingNonce ? 'Sicherheitscode bestätigen' : 'Passwort aktualisieren'}</button>
      </form>
    </section>
    <section className="panel logout-panel"><div><strong>Bei NutriBalance abmelden</strong><p>Deine Daten bleiben in deinem Konto gespeichert.</p></div><button className="secondary-btn" onClick={logout}><LogOut size={16}/> Abmelden</button></section>
  </div>
}
