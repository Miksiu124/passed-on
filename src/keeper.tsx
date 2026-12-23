import { useEffect, useState } from 'preact/hooks'
import { keeperDelete, keeperHide, keeperRead, memory, type Thing } from './api'
import { PatchIcon } from './art'
import { go } from './main'
import { isThing, Waiting } from './parts'
import { count } from './use'

export function Keeper({ code }: { code: string }) {
  const key = location.hash.slice(1)
  const [thing, setThing] = useState<Thing | undefined | string>(undefined), [sure, setSure] = useState(false), [error, setError] = useState('')
  const load = () => keeperRead(code, key).then(t => { memory(m => { m.tags[code] = { key, name: t.name } }); setThing(t) }, e => setThing((e as Error).message))
  useEffect(() => { load() }, [])
  if (!isThing(thing)) return <Waiting thing={thing} retry={load} />
  const act = (f: () => Promise<unknown>) => f().then(() => { setError(''); return load() }, e => setError((e as Error).message))
  const end = () => keeperDelete(code, key).then(() => { memory(m => { delete m.tags[code] }); go('/ended') }, e => setError((e as Error).message))
  return <main class="narrow">
    <div class="label"><h1>Looking after {thing.name}</h1>
      <p>{count(thing.stops.length, 'stop')} so far. <a href={`/t/${code}`}>Read the story</a> or <a href={`/tag/${code}`}>print the tag again</a>.</p>
      {error && <p class="error" role="alert">{error}</p>}
      <ul class="tend">{thing.stops.map(s => <li class={s.hidden ? 'off' : undefined}>
        <PatchIcon patch={s.patch} size={64} />
        <div><b>{s.who}</b>{s.reports ? <span class="small"> reported {count(s.reports, 'time')}</span> : null}<br />{s.note}</div>
        <button class="plain" onClick={() => act(() => keeperHide(code, key, s.n, !s.hidden))}>{s.hidden ? 'Show it again' : 'Hide'}</button>
      </li>)}</ul>
      <h2>End the story</h2>
      <p>This removes the tag’s page with every stop and patch. It can’t be undone, and the printed code stops working.</p>
      {sure ? <p class="actions"><button class="danger" onClick={end}>Yes, remove all of it</button> <button class="plain" onClick={() => setSure(false)}>Keep it</button></p> : <button class="plain" onClick={() => setSure(true)}>End the story…</button>}
    </div>
  </main>
}
