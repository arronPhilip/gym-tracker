import { useCallback, useEffect, useRef, useState } from 'react'
import { Brand, Icon } from './components'
import { Load } from './Load'
import { BAR_KG, describePlates, PLATES } from './load'
import { request, setCsrfToken, setAccountId } from './lib'

function GoogleButton({ clientId, onCredential, onError }) {
  const element = useRef(null)
  const handler = useRef(onCredential)
  useEffect(() => { handler.current = onCredential }, [onCredential])
  useEffect(() => {
    let active = true
    function render() {
      if (!active || !element.current || !window.google?.accounts?.id) return
      window.google.accounts.id.initialize({ client_id: clientId, callback: response => handler.current(response.credential), auto_select: false })
      window.google.accounts.id.renderButton(element.current, { theme: window.matchMedia('(prefers-color-scheme: dark)').matches ? 'filled_blue' : 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', width: Math.min(280, Math.max(200, Math.floor(element.current.clientWidth))) })
    }
    let script = document.querySelector('script[data-gymtrack-google]')
    if (!script) { script = document.createElement('script'); script.src = 'https://accounts.google.com/gsi/client'; script.async = true; script.defer = true; script.dataset.gymtrackGoogle = 'true'; document.head.appendChild(script) }
    const failed = () => { if (active) onError('Google sign-in could not load. Check your connection or browser blocking settings.') }
    if (window.google?.accounts?.id) render()
    else script.addEventListener('load', render)
    script.addEventListener('error', failed)
    return () => { active = false; script.removeEventListener('load', render); script.removeEventListener('error', failed) }
  }, [clientId, onError])
  return <div className="google-button" ref={element} />
}
export function PrivacyPage() {
  return <main className="privacy"><Brand /><section><a href="/">Back to GymTrack</a><h1>Privacy at GymTrack</h1><p>GymTrack uses Google sign-in to identify your account. It stores your Google account identifier, verified email, display name and the workout, routine and bodyweight information you choose to save.</p><h2>Your training stays private</h2><p>Saved data is stored in MongoDB. Other GymTrack users cannot access your workouts, routines, bodyweight or exports. An unfinished draft is encrypted and stored in this browser, separately for each account. It is not a cloud backup.</p><h2>Cookies and providers</h2><p>Essential secure session and anti-forgery cookies keep you signed in and protect writes. Google handles sign-in; Render hosts the website and MongoDB Atlas stores saved data. These providers process service data under their own policies. GymTrack does not store your Google password or request Gmail, Calendar or Drive access.</p><h2>Exercise videos</h2><p>Exercise pictures and videos come from YouTube. Opening the exercise library loads pictures from YouTube, and choosing a video plays it in YouTube’s player with its privacy-enhanced mode. For exercises with no 3D mannequin, the video plays as soon as you open them. The mannequin itself is part of GymTrack and contacts nobody else. YouTube then receives your IP address and browser details under Google’s privacy policy. GymTrack does not send it your workouts.</p><h2>Your controls</h2><p>You can export your data, edit or delete saved entries, and discard an unfinished draft. Earlier personal logs remain read-only. Automated account deletion is not yet available. Contact the project owner through the repository if you need assistance, but do not post passwords, identity tokens or private workout details in public issues.</p><p>This is an early personal project, not medical advice or a clinical record system. Free hosting can pause or become temporarily unavailable. Do not rely on it as your only backup.</p><a href="https://github.com/arronPhilip/gym-tracker">Project repository</a></section></main>
}
export function AuthBoundary({ children }) {
  const [auth, setAuth] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    try { const value = await request('auth/session'); setCsrfToken(value.csrfToken); setAccountId(value.user?.id); setAuth(value); setError('') }
    catch (err) { setCsrfToken(''); setAccountId(''); setError(err.message); setAuth({ user: null, ready: false }) }
  }, [])
  useEffect(() => { const timer = setTimeout(() => { void load() }, 0); const expired = () => { setCsrfToken(''); setAccountId(''); setAuth(previous => ({ ...previous, user: null })); setError('Your session ended. Sign in again to access your training data.') }; window.addEventListener('gymtrack:expired', expired); const changed = event => { if (event.key === 'gymtrack.auth.change') { setAuth(null); void load() } }; window.addEventListener('storage', changed); return () => { clearTimeout(timer); window.removeEventListener('gymtrack:expired', expired); window.removeEventListener('storage', changed) } }, [load])
  async function login(credential) { setBusy(true); setError(''); try { const value = await request('auth/google', { method: 'POST', body: JSON.stringify({ credential }) }); setCsrfToken(value.csrfToken); setAccountId(value.user.id); setAuth(previous => ({ ...previous, user: value.user })); try { localStorage.setItem('gymtrack.auth.change', crypto.randomUUID()) } catch { /* Storage broadcasts are optional. API account headers still prevent stale-tab writes. */ } } catch (err) { setError(err.message) } finally { setBusy(false) } }
  async function logout() { await request('auth/logout', { method: 'POST', body: '{}' }); setCsrfToken(''); setAccountId(''); setAuth(previous => ({ ...previous, user: null })); try { localStorage.setItem('gymtrack.auth.change', crypto.randomUUID()) } catch { /* Optional cross-tab broadcast. */ } await load() }
  if (window.location.pathname === '/privacy') return <PrivacyPage />
  if (auth?.user) return children(auth.user, logout)
  return <main className="welcome">
    <header><Brand /><a href="/privacy">Privacy information</a></header>
    <section className="welcome-copy">
      <h1>Keep a record of every set you lift.</h1>
      <div>
        <p>Log workouts, reuse routines and see how each lift changes. Your training is private to your account.</p>
        {error && <div className="banner error" role="alert">{error}</div>}
        {!auth ? <p role="status">Connecting…</p> : auth.ready ? <><GoogleButton clientId={auth.clientId} onCredential={login} onError={setError} />{busy && <p role="status">Verifying your sign-in…</p>}</> : <div className="banner">Google sign-in is not set up yet. Workout data stays locked until it is.</div>}
        {(error || (auth && !auth.ready)) && <button className="button quiet small" disabled={busy} onClick={load}>Retry connection</button>}
      </div>
    </section>
    <PlateDemo />
  </main>
}
const MAX_PLATES = 7
function PlateDemo() {
  const [plates, setPlates] = useState([25, 15, 5])
  const total = BAR_KG + 2 * plates.reduce((sum, plate) => sum + plate, 0)
  return <section className="plate-demo" aria-label="Load a bar">
    <div className="platform"><Load plates={plates} labels /></div>
    <div className="plate-controls">
      <p aria-live="polite"><strong>{total} kg</strong><span>{plates.length ? `${describePlates(plates)} per side on a ${BAR_KG} kg bar` : `Empty ${BAR_KG} kg bar`}</span></p>
      <div className="plate-buttons">{PLATES.map((plate) => <button key={plate} style={{ '--plate': `var(--plate-${String(plate).replace('.', '-')})` }} className={plate === 15 || plate === 5 || plate === 1.25 ? 'on-light' : ''} disabled={plates.length >= MAX_PLATES} aria-label={`Add a ${plate} kg plate to each side`} onClick={() => setPlates([...plates, plate].sort((a, b) => b - a))}>{plate}</button>)}</div>
      <button className="button quiet" disabled={!plates.length} onClick={() => setPlates([])}><Icon name="close" size={16} /> Clear the bar</button>
    </div>
  </section>
}
