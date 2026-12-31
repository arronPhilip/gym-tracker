import { useState } from 'react'
import { Body } from './BodyMap'
import { Modal } from './components'
import { amount, completedSets, formatLoad, formatNumber, listWords, newBest, sentence, volume } from './lib'
import { BODY, levelsFor, muscleSets } from './works'

/** Five sets in one workout is shown as full red here. */
const FULL = 5
/** What a finished workout did: the muscles on the body, the totals and any new best sets. */
export function Summary({ session, records, onClose }) {
  const totals = muscleSets([session]); const worked = BODY.filter((muscle) => totals[muscle] > 0).sort((a, b) => totals[b] - totals[a])
  const beaten = session.exercises.map((exercise) => ({ name: exercise.name, set: newBest(exercise.sets, records.get(exercise.name.trim().toLocaleLowerCase())) })).filter((item) => item.set)
  const [levels] = useState(() => levelsFor(totals, FULL)); const sets = completedSets(session).length
  return <Modal title={`${session.name} saved`} wide onClose={onClose}><div className="summary">
    {worked.length > 0 && <><Body levels={levels} label={`Front and back of the body with the muscles you worked: ${listWords(worked)}`} /><p>{sentence(listWords(worked.slice(0, 3)))} did the most work.</p></>}
    <dl className="summary-numbers"><div><dt>Sets</dt><dd>{sets}</dd></div>{volume(session) > 0 && <div><dt>Volume</dt><dd>{formatNumber(volume(session))} kg</dd></div>}{session.duration > 0 && <div><dt>Time</dt><dd>{session.duration} min</dd></div>}</dl>
    {beaten.length > 0 && <ul className="summary-records" aria-label="New best sets">{beaten.map(({ name, set }) => <li key={name}><span>New best set, {name}</span><strong>{formatLoad(set.weight)} × {amount(name, set.reps)}</strong></li>)}</ul>}
    <div className="modal-actions"><button className="button primary" onClick={onClose}>Done</button></div>
  </div></Modal>
}
