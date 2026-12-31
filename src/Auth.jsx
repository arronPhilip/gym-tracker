import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Brand } from './components'
import { request, setCsrfToken, setAccountId } from './lib'

// Signed-in people never download the welcome page. If it can't be downloaded, signing in still works.
const Welcome = lazy(() => import('./Welcome').catch(() => ({ default: PlainWelcome })))
function PlainWelcome({ signIn }) { return <main className="splash"><Brand stacked /><h1>Log the set. See the muscles.</h1><div>{signIn}</div><a href="/privacy">Privacy information</a></main> }
/** This browser has signed in or out before, so its owner is probably signed in now. */
function signedInBefore() { try { return localStorage.getItem('gymtrack.auth.change') !== null } catch { return false } }

function GoogleButton({ clientId, onCredential, onError }) {
  const element = useRef(null)
  const handler = useRef(onCredential)
  useEffect(() => { handler.current = onCredential }, [onCredential])
  useEffect(() => {
    let active = true
    function render() {
      if (!active || !element.current || !window.google?.accounts?.id) return
      window.google.accounts.id.initialize({ client_id: clientId, callback: response => handler.current(response.credential), auto_select: false })
      window.google.accounts.id.renderButton(element.current, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: Math.min(320, Math.max(200, Math.floor(element.current.clientWidth))) })
    }
    let script = document.querySelector('script[data-gymtrack-google]')
    if (!script) { script = document.createElement('script'); script.src = 'https://accounts.google.com/gsi/client'; script.async = true; script.defer = true; script.dataset.gymtrackGoogle = 'true'; document.head.appendChild(script) }
    const failed = () => { script.remove(); if (active) onError('Google sign-in could not load. Check your connection or browser blocking settings.') }
    if (window.google?.accounts?.id) render()
    else script.addEventListener('load', render)
    script.addEventListener('error', failed)
    return () => { active = false; script.removeEventListener('load', render); script.removeEventListener('error', failed) }
  }, [clientId, onError])
  return <div className="google-button" ref={element} />
}
export function PrivacyPage() {
  return <main className="privacy"><Brand /><section><a href="/">Back to Torsa</a><h1>Privacy at Torsa</h1><p>Torsa uses Google sign-in to identify your account. It stores your Google account identifier, verified email, display name and the workout, routine and bodyweight information you choose to save.</p><h2>Your training stays private</h2><p>Saved data is stored in MongoDB. Other Torsa users cannot access your workouts, routines, bodyweight or exports. An unfinished draft is encrypted and stored in this browser, separately for each account. It is not a cloud backup. What you enter in the calorie calculator is kept the same way and never leaves your browser.</p><h2>Cookies and providers</h2><p>Essential secure session and anti-forgery cookies keep you signed in and protect writes. Google handles sign-in; Render hosts the website and MongoDB Atlas stores saved data. These providers process service data under their own policies. Torsa does not store your Google password or request Gmail, Calendar or Drive access.</p><h2>Exercise videos</h2><p>The exercise pictures and the 3D mannequin are part of Torsa and contact nobody else. Videos come from YouTube. Choosing Video for an exercise plays it in YouTube’s player with its privacy-enhanced mode. YouTube then receives your IP address and browser details under Google’s privacy policy. Torsa does not send it your workouts.</p><h2>Your controls</h2><p>You can export your data, edit or delete saved entries, and discard an unfinished draft. Earlier personal logs remain read-only. Automated account deletion is not yet available. Contact the project owner through the repository if you need assistance, but do not post passwords, identity tokens or private workout details in public issues.</p><p>This is an early personal project, not medical advice or a clinical record system. Free hosting can pause or become temporarily unavailable. Do not rely on it as your only backup.</p><a href="https://github.com/arronPhilip/gym-tracker">Project repository</a></section></main>
}
export function AuthBoundary({ children }) {
  const [auth, setAuth] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false); const [attempt, setAttempt] = useState(0)
  const [returning] = useState(signedInBefore)
  const load = useCallback(async () => {
    try { const value = await request('auth/session'); setCsrfToken(value.csrfToken); setAccountId(value.user?.id); setAuth(value); setError('') }
    catch (err) { setCsrfToken(''); setAccountId(''); setError(err.message); setAuth({ user: null, ready: false }) }
  }, [])
  useEffect(() => { const timer = setTimeout(() => { void load() }, 0); const expired = () => { setCsrfToken(''); setAccountId(''); setAuth(previous => ({ ...previous, user: null })); setError('Your session ended. Sign in again to access your training data.') }; window.addEventListener('gymtrack:expired', expired); const changed = event => { if (event.key === 'gymtrack.auth.change') { setAuth(null); void load() } }; window.addEventListener('storage', changed); return () => { clearTimeout(timer); window.removeEventListener('gymtrack:expired', expired); window.removeEventListener('storage', changed) } }, [load])
  async function login(credential) { setBusy(true); setError(''); try { const value = await request('auth/google', { method: 'POST', body: JSON.stringify({ credential }) }); setCsrfToken(value.csrfToken); setAccountId(value.user.id); setAuth(previous => ({ ...previous, user: value.user })); try { localStorage.setItem('gymtrack.auth.change', crypto.randomUUID()) } catch { /* Storage broadcasts are optional. API account headers still prevent stale-tab writes. */ } } catch (err) { setError(err.message) } finally { setBusy(false) } }
  async function logout() { await request('auth/logout', { method: 'POST', body: '{}' }); setCsrfToken(''); setAccountId(''); setAuth(previous => ({ ...previous, user: null })); try { localStorage.setItem('gymtrack.auth.change', crypto.randomUUID()) } catch { /* Optional cross-tab broadcast. */ } await load() }
  if (window.location.pathname === '/privacy') return <PrivacyPage />
  if (auth?.user) return children(auth.user, logout)
  const waiting = <main className="splash"><Brand stacked /><p role="status">Connecting…</p></main>
  if (!auth && returning) return waiting
  const signIn = <>
    {error && <div className="banner error" role="alert">{error}</div>}
    {!auth ? <p role="status">Connecting…</p> : auth.ready ? <><GoogleButton key={attempt} clientId={auth.clientId} onCredential={login} onError={setError} />{busy && <p role="status">Verifying your sign-in…</p>}</> : <div className="banner">Google sign-in is not set up yet. Workout data stays locked until it is.</div>}
    {(error || (auth && !auth.ready)) && <button className="button quiet small" disabled={busy} onClick={() => { void load().then(() => setAttempt((count) => count + 1)) }}>Retry connection</button>}
  </>
  return <Suspense fallback={waiting}><Welcome signIn={signIn} /></Suspense>
}
