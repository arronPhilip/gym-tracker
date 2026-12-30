import { useState } from 'react'
import { Icon, Modal } from './components'
import { LIBRARY, MUSCLES } from './exercises'
import { formatDate, formatLoad } from './lib'
import { muscles } from './works'
import { Mannequin } from './mannequin/Mannequin'
import { hasMannequin, MANNEQUIN_NAMES } from './mannequin/poses'

const USES = { bar: 'Barbell', dumbbell: 'Dumbbells or kettlebell', stack: 'Machine or cable', body: 'Bodyweight', none: 'Bodyweight' }

function Picture({ exercise }) {
  const [failed, setFailed] = useState(false)
  return <span className="picture">{!failed && <img src={`https://i.ytimg.com/vi/${exercise.video}/mqdefault.jpg`} alt="" width="320" height="180" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} />}<i><Icon name="play" size={20} /></i></span>
}

function useLibraryFilter(initialSearch = '') {
  const [search, setSearch] = useState(initialSearch); const [muscle, setMuscle] = useState(''); const [only3d, setOnly3d] = useState(false)
  const words = search.toLowerCase().split(/[\s-]+/).filter(Boolean)
  const results = LIBRARY.filter((e) => { const text = `${e.name} ${e.muscle} ${USES[e.equipment]} ${muscles(e.name).main.join(' ')}`.toLowerCase(); return (!muscle || e.muscle === muscle) && (!only3d || hasMannequin(e.name)) && words.every((word) => text.includes(word)) })
  const controls = <div className="library-controls">
    <label className="search"><Icon name="search" /><input type="search" aria-label="Search exercises" placeholder="Search by name or muscle" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
    <div className="lift-tabs" role="group" aria-label="Muscle group">{['', ...MUSCLES].map((name) => <button type="button" key={name} aria-pressed={muscle === name} onClick={() => setMuscle(name)}>{name || 'All'}</button>)}</div>
    <label className="only-3d"><input type="checkbox" checked={only3d} onChange={(e) => setOnly3d(e.target.checked)} />Only show exercises with a 3D mannequin</label>
  </div>
  return { search: search.trim(), results, controls }
}

export function Exercises({ onOpen, initialSearch }) {
  const { results, controls } = useLibraryFilter(initialSearch)
  return <>
    <div className="page-head"><div><h1>Exercises</h1><p>{LIBRARY.length} exercises, each with a short video. {MANNEQUIN_NAMES.length} also have a 3D mannequin you can turn around. You can also log any other exercise by typing its name.</p></div></div>
    {controls}
    <p className="sr-only" role="status">{results.length} exercises shown</p>
    {!results.length && <p className="quiet-text">No exercise matches. Try a shorter word or another muscle group.</p>}
    {MUSCLES.map((muscle) => { const items = results.filter((e) => e.muscle === muscle); return items.length > 0 && <section className="muscle" key={muscle}><h2>{muscle}</h2><ul className="library">{items.map((e) => <li key={e.name}><button aria-label={`${e.name}, watch demo`} onClick={() => onOpen(e)}><Picture exercise={e} /><strong>{e.name}</strong><small>{USES[e.equipment]}{hasMannequin(e.name) && ', 3D'}</small></button></li>)}</ul></section> })}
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
        <button type="button" className="picker-name" aria-label={`Choose ${e.name}`} onClick={() => onPick(e.name)}><span><strong>{e.name}</strong><small>{e.muscle}, {USES[e.equipment].toLowerCase()}</small></span><Icon name="plus" /></button>
      </li>)}
    </ul>
    {!exact && <button type="button" className="button quiet picker-custom" onClick={() => onPick(search.slice(0, 100))}>{search ? `Use “${search.slice(0, 100)}”` : 'Type my own name'}</button>}
  </Modal>
}

export function ExerciseVideo({ exercise, best, action, onClose }) {
  const id = exercise.video; const has3d = hasMannequin(exercise.name); const [view, setView] = useState(has3d ? 'mannequin' : 'video')
  return <Modal title={exercise.name} wide onClose={onClose}>
    {has3d && <div className="lift-tabs demo-tabs" role="group" aria-label="Demonstration">{[['mannequin', '3D mannequin'], ['video', 'Video']].map(([value, label]) => <button type="button" key={value} aria-pressed={view === value} onClick={() => setView(value)}>{label}</button>)}</div>}
    {/* YouTube refuses to play without a referrer, and the site's own policy sends none. */}
    {view === 'mannequin' ? <Mannequin name={exercise.name} /> : <iframe className="video" title={`${exercise.name} demonstration`} src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&playsinline=1&rel=0`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />}
    <p className="video-facts">{exercise.muscle}, {USES[exercise.equipment].toLowerCase()}{best && <strong>Your best set: {formatLoad(best.weight)} × {best.reps}, {formatDate(best.date)}</strong>}</p>
    <div className="modal-actions"><a className="link" href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noreferrer">Open on YouTube</a>{action}</div>
  </Modal>
}
