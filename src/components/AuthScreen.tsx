import { useState } from 'react'
import type { FormEvent } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { Leaf, Eye, EyeOff, Mail, Lock, Check, X } from 'lucide-react'

const rules = [
  { label: 'Mindestens 8 Zeichen', test: (v: string) => v.length >= 8 },
  { label: 'Mindestens ein Kleinbuchstabe', test: (v: string) => /[a-z]/.test(v) },
  { label: 'Mindestens ein Großbuchstabe', test: (v: string) => /[A-Z]/.test(v) },
  { label: 'Mindestens eine Zahl', test: (v: string) => /[0-9]/.test(v) },
]

export default function AuthScreen({ supabase }: { supabase: SupabaseClient }) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login')
  const [email, setEmail] = useState(() => {
    try { return localStorage.getItem('nutribalance_saved_email') ?? '' } catch { return '' }
  })
  const [rememberEmail, setRememberEmail] = useState(() => {
    try { return Boolean(localStorage.getItem('nutribalance_saved_email')) } catch { return false }
  })
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const validPassword = rules.every(rule => rule.test(password))

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(''); setMessage('')
    if (mode === 'register' && !validPassword) return setError('Bitte erfülle zuerst alle Passwortanforderungen.')
    if (mode === 'register' && password !== confirm) return setError('Die beiden Passwörter stimmen nicht überein.')
    setBusy(true)
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
        try {
          if (rememberEmail) localStorage.setItem('nutribalance_saved_email', email.trim())
          else localStorage.removeItem('nutribalance_saved_email')
        } catch { /* Optional email remembering may be unavailable in private browsing. */ }
      } else if (mode === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(), password,
          options: { emailRedirectTo: window.location.origin },
        })
        if (error) throw error
        if (!data.session) setMessage('Fast geschafft! Bitte bestätige deine E-Mail-Adresse über den Link in deinem Postfach.')
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin })
        if (error) throw error
        setMessage('Wir haben dir einen Link zum Zurücksetzen deines Passworts geschickt, sofern die Adresse registriert ist.')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Das hat leider nicht funktioniert. Bitte versuche es erneut.')
    } finally { setBusy(false) }
  }

  return <main className="auth-page">
    <div className="auth-card">
      <div className="auth-brand"><div className="brand-mark"><Leaf size={23}/></div><div><strong>NutriBalance</strong><small>Ernährung im Blick</small></div></div>
      <div className="auth-eyebrow">{mode === 'register' ? 'DEIN PERSÖNLICHER BEREICH' : mode === 'forgot' ? 'ZUGANG WIEDERHERSTELLEN' : 'WILLKOMMEN ZURÜCK'}</div>
      <h1>{mode === 'register' ? 'Konto erstellen' : mode === 'forgot' ? 'Passwort vergessen?' : 'Schön, dass du da bist!'}</h1>
      <p className="auth-subtitle">{mode === 'register' ? 'Erstelle dein Konto, um deine Ernährung sicher zu dokumentieren.' : mode === 'forgot' ? 'Wir senden dir einen Link, mit dem du ein neues Passwort festlegen kannst.' : 'Melde dich an und behalte deine persönliche Übersicht.'}</p>
      <form onSubmit={submit} className="auth-form">
        <label htmlFor="auth-email">E-Mail-Adresse</label>
        <div className="auth-input"><Mail size={17}/><input id="auth-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="name@beispiel.de"/></div>
        {mode === 'login' && <label className="remember-email"><input type="checkbox" checked={rememberEmail} onChange={e => {
          const checked = e.target.checked
          setRememberEmail(checked)
          if (!checked) {
            try { localStorage.removeItem('nutribalance_saved_email') } catch { /* Optional browser storage. */ }
          }
        }}/><span>E-Mail speichern</span></label>}
        {mode !== 'forgot' && <>
          <label htmlFor="auth-password">Passwort</label>
          <div className="auth-input"><Lock size={17}/><input id="auth-password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'register' ? 'new-password' : 'off'} required value={password} onChange={e => setPassword(e.target.value)} placeholder="Dein Passwort"/><button type="button" className="password-eye" onClick={() => setShowPassword(!showPassword)} aria-label="Passwort anzeigen"><>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</></button></div>
        </>}
        {mode === 'register' && <>
          <div className="password-rules"><strong>Dein Passwort muss enthalten:</strong>{rules.map(rule => <div key={rule.label} className={rule.test(password) ? 'rule valid' : 'rule'}>{rule.test(password) ? <Check size={14}/> : <span className="rule-empty"/>}{rule.label}</div>)}</div>
          <label htmlFor="auth-confirm">Passwort wiederholen</label>
          <div className="auth-input"><Lock size={17}/><input id="auth-confirm" type="password" autoComplete="new-password" required value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Passwort erneut eingeben"/>{confirm && <span className={password === confirm ? 'match-ok' : 'match-no'}>{password === confirm ? <Check size={16}/> : <X size={16}/>}</span>}</div>
        </>}
        {error && <div className="form-error">{error}</div>}
        {message && <div className="form-success">{message}</div>}
        <button className="primary-btn auth-submit" disabled={busy || (mode === 'register' && (!validPassword || password !== confirm))}>{busy ? 'Einen Moment …' : mode === 'register' ? 'Konto erstellen' : mode === 'forgot' ? 'Link senden' : 'Anmelden'}</button>
      </form>
      {mode === 'login' && <button className="auth-link forgot-link" onClick={() => {setMode('forgot');setError('');setMessage('')}}>Passwort vergessen?</button>}
      <div className="auth-switch">{mode === 'register' ? <>Du hast bereits ein Konto? <button onClick={() => setMode('login')}>Anmelden</button></> : mode === 'forgot' ? <>Passwort doch bekannt? <button onClick={() => setMode('login')}>Zurück zur Anmeldung</button></> : <>Noch kein Konto? <button onClick={() => {setMode('register');setError('');setMessage('')}}>Jetzt registrieren</button></>}</div>
    </div>
    <p className="auth-footnote">Deine persönlichen Einträge bleiben deinem Konto zugeordnet.</p>
  </main>
}
