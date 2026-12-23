import { useEffect, useState } from 'preact/hooks'
import { memory, reportStop, takeBack } from './api'
import { PatchIcon, ThingArt } from './art'
import { go } from './main'
import { isThing, Waiting } from './parts'
import { savePicture } from './picture'
import { count, useThing } from './use'

export function Story({ code }: { code: string }) {
  const { thing, load } = useThing(code)
  const [say, setSay] = useState(''), fresh = Number(location.hash.slice(1)) || undefined
  useEffect(() => { if (isThing(thing)) document.title = `${thing.name}: its life story` ; return () => { document.title = 'Passed On: give a thing its life story' } }, [thing])
  if (!isThing(thing)) return <Waiting thing={thing} retry={load} />
  const { stops } = thing, mem = memory()
  const places = new Set(stops.map(s => s.place.toLowerCase()).filter(Boolean)).size
  const years = stops.length > 1 ? Math.max(...stops.map(s => s.year)) - Math.min(...stops.map(s => s.year)) : 0
  const facts = [count(stops.length, 'person', 'people'), places > 1 && count(places, 'place'), years > 0 && count(years, 'year')].filter(Boolean).join(', ')
  const report = async (n: number) => {
    try { await reportStop(code, n); memory(m => { m.reported[`${code}/${n}`] = 1 }); setSay('Thank you. The stop is reported. It disappears after three reports, until the keeper has looked at it.'); load() } catch (e) { setSay((e as Error).message) }
  }
  const undo = async (n: number) => {
    try { await takeBack(code, n, mem.stops[`${code}/${n}`]); memory(m => { delete m.stops[`${code}/${n}`] }); setSay('Your stop is gone, words and drawing included.'); load() } catch (e) { setSay((e as Error).message) }
  }
  return <main class="story">
    <aside>
      <svg class="thing" viewBox="0 0 400 400" role="img" aria-label={`${thing.name}, wearing ${count(stops.length, 'patch', 'patches')}`}><ThingArt thing={thing} sew={fresh} /></svg>
      <h1>{thing.name}</h1>
      {stops.length > 0 && <p class="lead">{facts}</p>}
      {thing.wish && <p class="wish">Its wish: {thing.wish}</p>}
      {thing.example
        ? <p class="actions"><span class="tagline">An invented story, to show how it works.</span><a class="button" href="/#make" onClick={e => { e.preventDefault(); go('/'); setTimeout(() => document.getElementById('make')?.scrollIntoView(), 60) }}>Start a real one</a></p>
        : <p class="actions"><a class="button" href={`/t/${code}/add`}>It’s with me now</a></p>}
      {stops.length > 0 && <p><button class="plain" onClick={() => savePicture(thing)}>Save as a picture</button></p>}
    </aside>
    <section aria-label="Everyone who had it">
      {say && <p class="notice" role="status">{say}</p>}
      {stops.length === 0 && <div class="label"><h2>Nobody has written yet</h2><p>The first stop is yours: where did it come from, and what has it seen with you?</p></div>}
      <ol class="thread">{stops.map(s => <li class={s.n === fresh ? 'fresh' : undefined}>
        <PatchIcon patch={s.patch} size={112} label={`Patch by ${s.who}`} />
        <div>
          <h2>{s.who}</h2>
          <p class="where">{[s.place, s.year].filter(Boolean).join(', ')}</p>
          {s.note && <p class="note">{s.note}</p>}
          {!thing.example && (mem.stops[`${code}/${s.n}`] ? <button class="plain" onClick={() => undo(s.n)}>Take my stop back</button>
            : mem.reported[`${code}/${s.n}`] ? <span class="small">Reported</span>
            : <button class="plain" onClick={() => report(s.n)} aria-label={`Report the stop by ${s.who}`}>Report</button>)}
        </div>
      </li>)}</ol>
    </section>
  </main>
}
