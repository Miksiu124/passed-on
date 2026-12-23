import { useState } from 'preact/hooks'
import { createThing, memory } from './api'
import { FABRIC, FABRIC_NAME, SHAPES, ThingArt } from './art'
import { go } from './main'
import { isThing } from './parts'
import { useThing } from './use'

export function Home({ lost, ended }: { lost: boolean; ended: boolean }) {
  const { thing: guitar } = useThing('oldguitar')
  const [name, setName] = useState(''), [kind, setKind] = useState('book'), [colour, setColour] = useState(3), [wish, setWish] = useState('')
  const [code, setCode] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const mine = Object.entries(memory().tags)
  const make = async (e: Event) => {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const { code, key } = await createThing({ name, kind, colour, wish })
      memory(m => { m.tags[code] = { key, name: name.trim() } })
      go(`/tag/${code}`)
    } catch (x) { setError((x as Error).message); setBusy(false) }
  }
  return <main>
    {ended && <p class="notice" role="status">The story is gone, with every stop and patch. You can take the tag off now.</p>}
    {lost && <p class="notice" role="status">That page doesn’t exist, so here is the front page.</p>}
    <section class="hero">
      <div>
        <h1>Give a thing its life story</h1>
        <p class="lead">Tie a paper tag to something you’re giving away. Whoever holds it next scans the tag, adds a line and sews on a patch. Then they pass it on, and so does the story.</p>
        <p class="actions"><a class="button" href="#make">Make a tag</a> <a href="/t/oldguitar">Read the guitar’s story</a></p>
        <form class="find" onSubmit={e => { e.preventDefault(); const c = code.toLowerCase().replace(/[^a-z0-9]/g, ''); if (c) go(`/t/${c}`) }}>
          <label for="code">Found a tag? Type its code</label>
          <div><input id="code" value={code} onInput={e => setCode(e.currentTarget.value)} autocomplete="off" autocapitalize="none" spellcheck={false} maxLength={12} required /><button>Open</button></div>
        </form>
      </div>
      <a class="show" href="/t/oldguitar">
        <svg viewBox="60 0 280 392" aria-hidden="true"><ThingArt thing={isThing(guitar) ? guitar : { kind: 'guitar', colour: 0, stops: [] }} /></svg>
        <span>The loud blue guitar, six owners. An invented example.</span>
      </a>
    </section>
    <section class="label wide" id="make">
      <h2>Make a tag</h2>
      <form onSubmit={make} class="maker">
        <div class="preview"><svg viewBox="0 0 400 400" role="img" aria-label={`${SHAPES[kind].label} in ${FABRIC_NAME[colour]}`}><ThingArt thing={{ kind, colour, stops: [] }} /></svg></div>
        <div>
          <label for="name">What is it?</label>
          <input id="name" value={name} onInput={e => setName(e.currentTarget.value)} placeholder="Grandad’s bread knife" minLength={2} maxLength={60} required />
          <fieldset><legend>It looks most like</legend><div class="chips">{Object.entries(SHAPES).map(([k, s]) =>
            <label class="chip"><input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} />{s.label}</label>)}</div></fieldset>
          <fieldset><legend>Colour</legend><div class="swatches">{FABRIC.map((f, i) =>
            <label title={FABRIC_NAME[i]}><input type="radio" name="colour" checked={colour === i} onChange={() => setColour(i)} aria-label={FABRIC_NAME[i]} /><span style={{ background: f }} /></label>)}</div></fieldset>
          <label for="wish">A wish for it <em>optional, printed on the tag</em></label>
          <input id="wish" value={wish} onInput={e => setWish(e.currentTarget.value)} placeholder="Bake one loaf before you pass it on" maxLength={160} />
          {error && <p class="error" role="alert">{error}</p>}
          <button disabled={busy}>{busy ? 'Making the tag…' : 'Make the tag'}</button>
        </div>
      </form>
    </section>
    {mine.length > 0 && <section class="mine"><h2>Tags made on this device</h2><ul>{mine.map(([c, t]) => <li><a href={`/t/${c}`}>{t.name}</a> <a class="small" href={`/tag/${c}`}>print the tag</a> <a class="small" href={`/keep/${c}#${t.key}`}>look after it</a></li>)}</ul></section>}
  </main>
}
