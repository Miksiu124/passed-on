import { useRef, useState } from 'preact/hooks'
import { addStop, memory, type Patch } from './api'
import { FABRIC, FABRIC_NAME, PATTERN_NAME, PatchArt, PatchIcon, STAMP_NAME } from './art'
import { go } from './main'
import { isThing, Waiting } from './parts'
import { useThing } from './use'

const start = (): Patch => ({ f: Math.floor(Math.random() * 8), p: Math.floor(Math.random() * 6), s: 0, d: [] })
// a firewall in front of the backend may refuse large requests, so a drawing stays small
const long = (p: Patch) => JSON.stringify(p.d).length > 6500, full = (p: Patch) => p.d.length >= 60 || long(p)
const PENS = [7, 2, 1, 5, 3, 4]
export function AddStop({ code }: { code: string }) {
  const { thing, load } = useThing(code)
  const [patch, setPatch] = useState<Patch>(start), [pen, setPen] = useState(7), [width, setWidth] = useState(5)
  const [who, setWho] = useState(''), [place, setPlace] = useState(''), [note, setNote] = useState(''), [year, setYear] = useState(new Date().getFullYear())
  const [busy, setBusy] = useState(false), [error, setError] = useState('')
  const pad = useRef<SVGSVGElement>(null), drawing = useRef(-1)
  if (!isThing(thing)) return <Waiting thing={thing} retry={load} />
  const spot = (e: PointerEvent) => { const b = pad.current!.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height].map(v => Math.round(Math.max(0, Math.min(1, v)) * 1000) / 10) }
  const down = (e: PointerEvent) => {
    if (drawing.current !== -1 || e.button || full(patch)) return
    e.preventDefault(); drawing.current = e.pointerId; pad.current!.setPointerCapture(e.pointerId)
    setPatch(p => ({ ...p, d: [...p.d, [pen, width, ...spot(e)]] }))
  }
  const move = (e: PointerEvent) => {
    if (drawing.current !== e.pointerId) return
    const [x, y] = spot(e)
    setPatch(p => {
      const l = p.d[p.d.length - 1], dx = x - l[l.length - 2], dy = y - l[l.length - 1]
      return dx * dx + dy * dy < 4 || long(p) ? p : { ...p, d: [...p.d.slice(0, -1), [...l, x, y]] }
    })
  }
  const up = (e: PointerEvent) => { if (drawing.current === e.pointerId) drawing.current = -1 }
  const send = async (e: Event) => {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const { n, key } = await addStop(code, { who, place, note, year, patch })
      memory(m => { m.stops[`${code}/${n}`] = key })
      go(`/t/${code}#${n}`)
    } catch (x) { setError((x as Error).message); setBusy(false) }
  }
  if (thing.example) return <main class="narrow"><div class="label"><h1>This guitar is only an example</h1><p>Nobody can add to it. Make a tag for something of your own instead.</p><p><a class="button" href="/">Make a tag</a></p></div></main>
  return <main>
    <form class="label wide sewing" onSubmit={send} onInput={() => setError('')}>
      <div class="bench">
        <h1>Sew your patch</h1>
        <p>It goes on <b>{thing.name}</b> and stays there. Draw on it, or pick a shape.</p>
        <svg ref={pad} class="pad" viewBox="0 0 100 100" role="img" aria-label={`Your patch: ${FABRIC_NAME[patch.f]}, ${PATTERN_NAME[patch.p]}, ${STAMP_NAME[patch.s]}, ${patch.d.length} drawn lines`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><PatchArt patch={patch} /></svg>
        <div class="pens" role="group" aria-label="Thread">
          {[...PENS, 8].map(i => <button type="button" aria-pressed={pen === i} aria-label={i === 8 ? 'ink thread' : `${FABRIC_NAME[i]} thread`} style={{ background: FABRIC[i] ?? '#28345a' }} onClick={() => setPen(i)} />)}
          <button type="button" class="text" aria-pressed={width === 11} onClick={() => setWidth(width === 11 ? 5 : 11)}>Thick</button>
          <button type="button" class="text" disabled={!patch.d.length} onClick={() => setPatch({ ...patch, d: patch.d.slice(0, -1) })}>Undo</button>
        </div>
        {full(patch) && <p class="small" role="status">The patch is full of thread. Undo a line to draw more.</p>}
      </div>
      <div>
        <fieldset><legend>Fabric</legend><div class="swatches">{FABRIC.map((f, i) => <label title={FABRIC_NAME[i]}><input type="radio" name="fabric" checked={patch.f === i} onChange={() => setPatch({ ...patch, f: i })} aria-label={FABRIC_NAME[i]} /><span style={{ background: f }} /></label>)}</div></fieldset>
        <fieldset><legend>Pattern</legend><div class="swatches">{PATTERN_NAME.map((n, i) => <label title={n}><input type="radio" name="pattern" checked={patch.p === i} onChange={() => setPatch({ ...patch, p: i })} aria-label={n} /><PatchIcon patch={{ f: patch.f, p: i, s: 0, d: [] }} size={40} /></label>)}</div></fieldset>
        <fieldset><legend>Shape</legend><div class="swatches">{STAMP_NAME.map((n, i) => <label title={n}><input type="radio" name="stamp" checked={patch.s === i} onChange={() => setPatch({ ...patch, s: i })} aria-label={n} /><PatchIcon patch={{ f: patch.f, p: 0, s: i, d: [] }} size={40} /></label>)}</div></fieldset>
        <label for="who">Your first name or nickname</label>
        <input id="who" value={who} onInput={e => setWho(e.currentTarget.value)} maxLength={40} required autocomplete="off" />
        <div class="two">
          <div><label for="place">Town <em>optional</em></label><input id="place" value={place} onInput={e => setPlace(e.currentTarget.value)} maxLength={60} autocomplete="off" /></div>
          <div><label for="year">Year you got it</label><input id="year" type="number" value={year} onInput={e => setYear(Number(e.currentTarget.value))} min={1850} max={new Date().getFullYear() + 1} required /></div>
        </div>
        <label for="note">What happened while it was yours? <em>{280 - note.length} left</em></label>
        <textarea id="note" value={note} onInput={e => setNote(e.currentTarget.value)} maxLength={280} rows={4} placeholder={stopsHint(thing.stops.length)} />
        {error && <p class="error" role="alert">{error}</p>}
        <button disabled={busy}>{busy ? 'Sewing…' : 'Sew it on'}</button>
        <p class="small after">Anyone with the tag can read this. You can take it back later on this device.</p>
      </div>
    </form>
  </main>
}
const stopsHint = (n: number) => n ? 'It came to me from a neighbour, and the first thing I did was…' : 'I found it at a flea market, and since then it has…'
