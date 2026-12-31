import { useState } from 'react'
import { Icon, Modal } from './components'
import { FREE, KITS, LIBRARY, MUSCLES, pictureOf, usesOf } from './exercises'
import { amount, formatDate, formatLoad } from './lib'
import { muscles, otherNames } from './works'
import { Mannequin } from './mannequin/Mannequin'

/** Words for its equipment that an exercise can be found by. "Pull-up bar" is left out, because it would match a search for pull-ups. */
const kitWords = (exercise) => ({ none: `${usesOf(exercise)} bodyweight home`, body: 'bodyweight', band: 'resistance band home' })[exercise.equipment] || usesOf(exercise)

/** A still of the mannequin, made from the app's own 3D scene. */
function Picture({ exercise }) {
  const [failed, setFailed] = useState(false)
  return <span className="picture">{!failed && <img src={pictureOf(exercise.name)} alt="" width="480" height="270" loading="lazy" decoding="async" onError={() => setFailed(true)} />}<i><Icon name="play" size={20} /></i></span>
}

function useLibraryFilter(initialSearch = '') {
  const [search, setSearch] = useState(initialSearch); const [muscle, setMuscle] = useState(''); const [kit, setKit] = useState(KITS[0][0])
  const words = search.toLowerCase().split(/[\s-]+/).filter(Boolean)
  const fits = KITS.find(([name]) => name === kit)[1]
  const matching = (part) => LIBRARY.filter((e) => { const text = `${e.name} ${otherNames(e.name).join(' ')} ${e.muscle} ${kitWords(e)} ${muscles(e.name)[part].join(' ')}`.toLowerCase().replaceAll('-', ' '); return (!muscle || e.muscle === muscle) && fits(e) && words.every((word) => text.includes(word)) })
  // "Hamstrings row" finds nothing among the main muscles, so look at the helping ones next and the steady ones last.
  const results = ['main', 'helping', 'steady'].reduce((found, part) => found.length ? found : matching(part), [])
  const controls = <div className="library-controls">
    <label className="search"><Icon name="search" /><input type="search" aria-label="Search exercises" placeholder="Search by name or muscle" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
    <div className="lift-tabs" role="group" aria-label="Muscle group">{['', ...MUSCLES].map((name) => <button type="button" key={name} aria-pressed={muscle === name} onClick={() => setMuscle(name)}>{name || 'All muscles'}</button>)}</div>
    <div className="lift-tabs" role="group" aria-label="Equipment">{KITS.map(([name]) => <button type="button" key={name} aria-pressed={kit === name} onClick={() => setKit(name)}>{name}</button>)}</div>
  </div>
  return { search: search.trim(), results, controls }
}

export function Exercises({ onOpen, initialSearch }) {
  const { results, controls } = useLibraryFilter(initialSearch)
  return <>
    <div className="page-head"><div><h1>Exercises</h1><p>{LIBRARY.length} exercises, each shown on a 3D mannequin you can turn around and in a short video. {FREE} of them need no equipment at all. You can also log any other exercise by typing its name.</p></div></div>
    {controls}
    <p className="sr-only" role="status">{results.length} exercises shown</p>
    {!results.length && <p className="quiet-text">No exercise matches. Try a shorter word, another muscle group or other equipment.</p>}
    {MUSCLES.map((muscle) => { const items = results.filter((e) => e.muscle === muscle); return items.length > 0 && <section className="muscle" key={muscle}><h2>{muscle}</h2><ul className="library">{items.map((e) => <li key={e.name}><button aria-label={`${e.name}, watch demo`} onClick={() => onOpen(e)}><Picture exercise={e} /><strong>{e.name}</strong><small>{usesOf(e)}</small></button></li>)}</ul></section> })}
  </>
}

export function ExercisePicker({ onPick, onVideo, onClose }) {
  const { search, results, controls } = useLibraryFilter()
  const exact = results.some((e) => e.name.toLowerCase() === search.toLowerCase())
  return <Modal title="Choose an exercise" wide onClose={onClose}>
    {controls}
    <ul className="picker">
      {results.map((e) => <li key={e.name}>
        <button type="button" className="picker-video" aria-label={`Watch ${e.name} demo`} onClick={() => onVideo(e)}><Picture exercise={e} /></button>
        <button type="button" className="picker-name" aria-label={`Choose ${e.name}`} onClick={() => onPick(e.name)}><span><strong>{e.name}</strong><small>{e.muscle}, {usesOf(e).toLowerCase()}</small></span><Icon name="plus" /></button>
      </li>)}
    </ul>
    {!exact && <button type="button" className="button quiet picker-custom" onClick={() => onPick(search.slice(0, 100))}>{search ? `Use “${search.slice(0, 100)}”` : 'Type my own name'}</button>}
  </Modal>
}

export function ExerciseVideo({ exercise, best, action, onClose }) {
  const id = exercise.video; const [view, setView] = useState('mannequin')
  return <Modal title={exercise.name} wide onClose={onClose}>
    <div className="lift-tabs demo-tabs" role="group" aria-label="Demonstration">{[['mannequin', '3D mannequin'], ['video', 'Video']].map(([value, label]) => <button type="button" key={value} aria-pressed={view === value} onClick={() => setView(value)}>{label}</button>)}</div>
    {/* YouTube refuses to play without a referrer, and the site's own policy sends none. */}
    {view === 'mannequin' ? <Mannequin name={exercise.name} /> : <iframe className="video" title={`${exercise.name} demonstration`} src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&playsinline=1&rel=0`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />}
    <p className="video-facts">{exercise.muscle}, {usesOf(exercise).toLowerCase()}{best && <strong>Your best set: {formatLoad(best.weight)} × {amount(exercise.name, best.reps)}, {formatDate(best.date)}</strong>}</p>
    <div className="modal-actions"><a className="link" href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noreferrer">Open on YouTube</a>{action}</div>
  </Modal>
}
