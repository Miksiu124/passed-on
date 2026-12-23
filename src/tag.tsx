import { useState } from 'preact/hooks'
import qrcode from 'qrcode-generator'
import { memory } from './api'
import { ThingArt } from './art'
import { isThing, Waiting } from './parts'
import { useThing } from './use'

function Qr({ text }: { text: string }) {
  const q = qrcode(0, 'M'); q.addData(text); q.make()
  const n = q.getModuleCount(); let d = ''
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`
  return <svg class="qr" viewBox={`-3 -3 ${n + 6} ${n + 6}`} shape-rendering="crispEdges" role="img" aria-label={`QR code for ${text}`}><rect x="-3" y="-3" width={n + 6} height={n + 6} fill="#fff" /><path d={d} fill="#000" /></svg>
}
export function Tag({ code }: { code: string }) {
  const { thing, load } = useThing(code)
  const [copied, setCopied] = useState(false)
  if (!isThing(thing)) return <Waiting thing={thing} retry={load} />
  const key = memory().tags[code]?.key, link = `${location.origin}/t/${code}`, keep = `${location.origin}/keep/${code}#${key}`
  const copy = async () => { try { await navigator.clipboard.writeText(keep); setCopied(true) } catch { setCopied(false) } }
  return <main class="tagpage">
    <div class="paper">
      <div class="hole" />
      <h1>{thing.name}</h1>
      <p>has a story, and you’re in it now.</p>
      <Qr text={link} />
      <p class="scan">Scan to read it and add your part, or type the code at {location.host}</p>
      <p class="code">{code.slice(0, 4)} {code.slice(4)}</p>
      {thing.wish && <p class="w">{thing.wish}</p>}
    </div>
    <div class="next">
      <svg viewBox="0 0 400 400" width="120" aria-hidden="true"><ThingArt thing={thing} /></svg>
      <h2>The tag is ready</h2>
      <p>Print it on stiff paper, cut it out, punch the hole and tie it on. No printer? Copy the code onto any luggage label by hand.</p>
      <p class="actions"><button onClick={() => print()}>Print the tag</button> <a href={`/t/${code}/add`}>Write the first stop</a></p>
      {key && <div class="keep"><h3>Your keeper link</h3><p>With it you can hide a rude stop or end the story. It’s the only way in, so save it somewhere, and don’t put it on the tag.</p>
        <input readOnly value={keep} aria-label="Keeper link" onFocus={e => e.currentTarget.select()} /><button onClick={copy}>{copied ? 'Copied' : 'Copy the link'}</button></div>}
    </div>
  </main>
}
