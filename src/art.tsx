import type { ComponentChildren } from 'preact'
import type { Patch, Thing } from './api'

export const FABRIC = ['#3f64a3', '#d8473f', '#e9ae3a', '#5c8a58', '#7f4c7d', '#8fbfd6', '#eba596', '#f1eee6']
export const FABRIC_NAME = ['denim', 'tomato', 'mustard', 'moss', 'plum', 'sky', 'blush', 'linen']
export const PATTERN_NAME = ['plain', 'stripes', 'dots', 'check', 'zigzag', 'crosses']
export const STAMP_NAME = ['nothing', 'heart', 'star', 'moon', 'fish', 'leaf', 'key', 'house', 'bird', 'sun', 'note', 'cup', 'paw']
const DARK = [1, 1, 0, 1, 1, 0, 0, 0] // fabrics that need light thread

const mix = (hex: string, k: number) => '#' + [1, 3, 5].map(i => Math.round(Math.max(0, Math.min(255, parseInt(hex.slice(i, i + 2), 16) * (k < 0 ? 1 + k : 1) + (k > 0 ? (255 - parseInt(hex.slice(i, i + 2), 16)) * k : 0)))).toString(16).padStart(2, '0')).join('')

const star = (r: number, q: number, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n - Math.PI / 2, k = i % 2 ? q : r; return `${(50 + Math.cos(a) * k).toFixed(1)} ${(50 + Math.sin(a) * k).toFixed(1)}` }).join('L')
const STAMP: ComponentChildren[] = [null,
  <path d="M50 76C22 56 20 42 26 33c7-10 20-7 24 4 4-11 17-14 24-4 6 9 4 23-24 43z" />,
  <path d={`M${star(29, 12.5)}Z`} />,
  <path d="M60 22a29 29 0 1 0 16 41 24 24 0 0 1-16-41z" />,
  <path fill-rule="evenodd" d="M18 50c10-18 32-22 48-6l14-12v36L66 56c-16 16-38 12-48-6zm14-6a4 4 0 1 0 .1 0z" />,
  <path d="M24 76C20 40 40 22 78 22c0 36-16 54-44 48l24-28-28 26z" />,
  <path fill-rule="evenodd" d="M34 26a16 16 0 1 0 14 24h10v10h9V50h13V40H48a16 16 0 0 0-14-14zm-1 10a6 6 0 1 1-.1 0z" />,
  <path fill-rule="evenodd" d="M50 20 80 46h-8v32H28V46h-8zm-7 36v22h14V56z" />,
  <path d="M20 46c10 2 16-2 22-10 6-9 18-10 24-2l14 2-12 8c0 18-12 28-28 26l-6 10-4-12c-8-4-12-12-10-22z" />,
  <path d={`M${star(31, 19, 9)}Z`} />,
  <path d="M42 24 72 18v38a10 9 0 1 1-7-9V32l-16 3v29a10 9 0 1 1-7-9z" />,
  <path fill-rule="evenodd" d="M26 34h40v6c16-2 18 22-3 23-3 8-8 11-17 11-14 0-20-10-20-40zm40 13v9c8-1 7-10 0-9z" />,
  <><ellipse cx="50" cy="62" rx="17" ry="14" /><ellipse cx="28" cy="46" rx="7" ry="9" /><ellipse cx="42" cy="32" rx="7" ry="9.5" /><ellipse cx="59" cy="32" rx="7" ry="9.5" /><ellipse cx="73" cy="46" rx="7" ry="9" /></>,
]
function Pattern({ p, c }: { p: number; c: string }) {
  const out: ComponentChildren[] = []
  if (p === 1) for (let i = 4; i < 100; i += 16) out.push(<rect x={i} y="0" width="6" height="100" />)
  if (p === 2) for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) out.push(<circle cx={x * 17 + (y % 2 ? 8 : 0)} cy={y * 16 + 3} r="3.4" />)
  if (p === 3) for (let i = 6; i < 100; i += 22) out.push(<rect x={i} y="0" width="10" height="100" opacity=".6" />, <rect y={i} x="0" height="10" width="100" opacity=".6" />)
  if (p === 4) for (let y = 4; y < 112; y += 17) out.push(<path fill="none" stroke={c} stroke-width="4" d={'M-2 ' + y + 'l10-9 10 9'.repeat(1) + 'l10-9 10 9l10-9 10 9l10-9 10 9l10-9 10 9l10-9 10 9'} />)
  if (p === 5) for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) out.push(<path stroke={c} stroke-width="3" d={`M${x * 22 + 3 + (y % 2) * 9} ${y * 22 + 4}l7 7m0-7-7 7`} />)
  return <g fill={c} opacity=".5">{out}</g>
}
let uid = 0
/** One patch in a 100 by 100 box. All values come from the database as numbers. */
export function PatchArt({ patch, stitched = true }: { patch: Patch; stitched?: boolean }) {
  const f = FABRIC[patch.f] ?? FABRIC[0], light = DARK[patch.f], thread = light ? '#fff8ea' : '#28345a', id = `c${uid++}`
  return <g>
    <clipPath id={id}><path d="M3 5Q50 1 96 4 99 50 97 96 50 99 4 97 1 50 3 5z" /></clipPath>
    <g clip-path={`url(#${id})`}>
      <rect width="100" height="100" fill={f} />
      <Pattern p={patch.p} c={light ? mix(f, .38) : mix(f, -.18)} />
      <g fill={thread}>{STAMP[patch.s]}</g>
      {patch.d.map(l => <polyline fill="none" stroke={FABRIC[l[0]] ?? '#28345a'} stroke-width={l[1]} stroke-linecap="round" stroke-linejoin="round" points={(l.length === 4 ? [l[2], l[3], l[2] + .1, l[3]] : l.slice(2)).join(' ')} />)}
    </g>
    {stitched && <path d="M8 9.5Q50 6 91.5 9 94.500 50 92 91.500 50 94 9 92 6 50 8 9.500z" fill="none" stroke={thread} stroke-width="2.200" stroke-dasharray="6 4.500" stroke-linecap="round" opacity=".9" />}
  </g>
}
export const PatchIcon = ({ patch, size, label }: { patch: Patch; size?: number; label?: string }) =>
  <svg viewBox="0 0 100 100" width={size} height={size} role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label}><PatchArt patch={patch} /></svg>

// ---------- the things: a body that patches are sewn to, parts behind and in front, places for patches ----------
type Shape = { label: string; body: string; back?: (c: string) => ComponentChildren; front?: (c: string) => ComponentChildren; at: [number, number, number, number][] }
const line = (d: string, c: string, w: number) => <path d={d} fill="none" stroke={c} stroke-width={w} stroke-linecap="round" stroke-linejoin="round" />
export const SHAPES: Record<string, Shape> = {
  book: { label: 'a book', body: 'M92 52H306Q318 52 318 64V330Q318 342 306 342H92Q76 342 76 326V68Q76 52 92 52z',
    back: () => <path d="M88 330h236v26H92q-16 0-16-18z" fill="#fff8ea" stroke="#c9c4b4" stroke-width="3" />, front: c => <><path d="M76 68q0-16 16-16h14v290H92q-16 0-16-16z" fill={mix(c, -.28)} /></>,
    at: [[122, 74, -4, 82], [214, 84, 5, 84], [118, 164, 3, 86], [212, 178, -5, 88], [124, 254, -3, 78], [216, 262, 4, 74], [168, 130, 9, 66]] },
  umbrella: { label: 'an umbrella', body: 'M24 220C30 100 116 52 200 50C284 52 370 100 376 220Q332 196 288 220Q244 196 200 220Q156 196 112 220Q68 196 24 220z',
    back: () => <>{line('M200 40V340q0 30-28 30-24 0-24-24', '#c98b52', 11)}{line('M200 32v20', '#c98b52', 8)}</>, front: c => <>{line('M200 50Q128 100 112 218M200 50Q272 100 288 218M200 50V218', mix(c, -.25), 3)}</>,
    at: [[122, 122, -8, 74], [212, 108, 6, 76], [48, 150, -16, 64], [292, 144, 15, 68], [168, 66, 3, 56], [200, 176, 2, 52], [112, 70, -18, 50]] },
  coat: { label: 'something to wear', body: 'M146 48L200 74 254 48 322 88 372 226 322 246 292 176 296 356H104L108 176 78 246 28 226 78 88z',
    back: c => <path d="M150 48q50-24 100 0l-50 40z" fill={mix(c, -.4)} />, front: c => <>{line('M200 84V356M146 48l54 60 54-60', mix(c, -.28), 5)}{[150, 200, 250, 300].map(y => <circle cx="212" cy={y} r="6" fill="#fff8ea" />)}</>,
    at: [[116, 122, -5, 76], [226, 130, 6, 66], [112, 212, 3, 78], [224, 218, -5, 70], [116, 294, -3, 62], [230, 298, 4, 58], [54, 140, 20, 54]] },
  bear: { label: 'a toy', body: 'M200 40C236 40 262 56 274 78A34 34 0 1 1 284 134C282 158 268 176 250 186 300 204 322 250 316 300 312 344 268 366 200 366S88 344 84 300C78 250 100 204 150 186 132 176 118 158 116 134A34 34 0 1 1 126 78C138 56 164 40 200 40z',
    front: () => <><circle cx="172" cy="108" r="8" fill="#28345a" /><circle cx="228" cy="108" r="8" fill="#28345a" /><ellipse cx="200" cy="134" rx="13" ry="9" fill="#28345a" />{line('M200 143v10q-12 14-24 4M200 153q12 14 24 4', '#28345a', 5)}</>,
    at: [[160, 214, -4, 82], [240, 236, 10, 66], [98, 240, -12, 66], [164, 296, 3, 66], [228, 298, -6, 56], [180, 46, 8, 42], [112, 304, 6, 50]] },
  cup: { label: 'a cup or pot', body: 'M80 104H290Q296 104 296 112C296 230 280 300 252 340H118C90 300 74 230 74 112Q74 104 80 104z',
    back: c => <>{line('M288 146c80-10 84 108-18 112', mix(c, -.2), 26)}</>, front: c => <><ellipse cx="185" cy="108" rx="110" ry="17" fill={mix(c, -.4)} />{line('M140 70q-12-18 0-34M190 64q-12-18 0-34M238 70q-12-18 0-34', '#ffffff66', 7)}</>,
    at: [[92, 142, -5, 80], [190, 146, 5, 80], [106, 230, 4, 78], [194, 236, -5, 70], [150, 184, 9, 60], [150, 290, 2, 50], [232, 200, -9, 50]] },
  guitar: { label: 'an instrument', body: 'M200 150C232 150 262 158 264 188 266 212 248 220 256 242 268 262 298 276 298 316 298 360 252 384 200 384S102 360 102 316C102 276 132 262 144 242 152 220 134 212 136 188 138 158 168 150 200 150z',
    back: () => <><path d="M184 44h32v150h-32z" fill="#7d4c35" /><path d="M176 8h48l-6 44h-36z" fill="#5d3628" />{[18, 32].map(y => <><circle cx="170" cy={y} r="5" fill="#fff8ea" /><circle cx="230" cy={y} r="5" fill="#fff8ea" /></>)}</>,
    front: () => <><circle cx="200" cy="246" r="24" fill="#26304f" /><circle cx="200" cy="246" r="29" fill="none" stroke="#fff8ea" stroke-width="3" /><rect x="166" y="326" width="68" height="10" rx="4" fill="#5d3628" />{[190, 197, 204, 211].map(x => <path d={`M${x} 46V330`} stroke="#fff8ea" stroke-width="1.800" />)}</>,
    at: [[106, 284, -7, 68], [228, 282, 8, 68], [142, 164, -5, 52], [206, 164, 7, 54], [134, 330, 4, 52], [210, 336, -4, 48], [176, 280, 3, 48]] },
  bag: { label: 'a bag', body: 'M112 112Q200 84 288 112Q322 124 326 190L332 336Q332 362 306 362H94Q68 362 68 336L74 190Q78 124 112 112z',
    back: c => <>{line('M156 110V76q0-30 44-30t44 30v34', mix(c, -.35), 14)}</>, front: c => <>{line('M74 206Q200 236 326 206', mix(c, -.28), 6)}<rect x="184" y="206" width="32" height="34" rx="5" fill="#e9ae3a" /></>,
    at: [[92, 246, -5, 84], [222, 250, 5, 84], [106, 122, -6, 72], [220, 124, 7, 70], [162, 274, 2, 72], [164, 130, 3, 56], [276, 200, 9, 48]] },
  box: { label: 'something else', body: 'M66 130L200 84 334 130V306L200 360 66 306z',
    front: c => <>{line('M66 130L200 180 334 130M200 180V360', mix(c, -.28), 5)}<path d="M126 108l134 48v40l-22-8v-26L104 116z" fill="#fff8ea" opacity=".85" /></>,
    at: [[82, 176, 14, 78], [234, 178, -14, 76], [104, 262, 16, 64], [220, 266, -16, 62], [150, 216, 18, 48], [288, 246, -14, 44], [154, 96, 2, 44]] },
}
/** The thing itself, wearing the patches of the people who held it (the latest seven). */
export function ThingArt({ thing, sew }: { thing: Pick<Thing, 'kind' | 'colour' | 'stops'>; sew?: number }) {
  const s = SHAPES[thing.kind] ?? SHAPES.box, c = FABRIC[thing.colour] ?? FABRIC[0], id = `b${uid++}`, worn = thing.stops.slice(-s.at.length)
  const first = thing.stops.length - worn.length
  return <>
    <clipPath id={id}><path d={s.body} /></clipPath>
    {s.back?.(c)}
    <path d={s.body} fill={c} />
    <g clip-path={`url(#${id})`}>
      <path d={s.body} fill="none" stroke={mix(c, -.22)} stroke-width="16" />
      {worn.map((p, i) => { const [x, y, r, k] = s.at[(first + i) % s.at.length]; return <g transform={`translate(${x} ${y}) rotate(${r} ${k / 2} ${k / 2}) scale(${k / 100})`}><g class={p.n === sew ? 'sew' : undefined}><PatchArt patch={p.patch} /></g></g> })}
    </g>
    {s.front?.(c)}
  </>
}
