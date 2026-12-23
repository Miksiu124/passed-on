export type Patch = { f: number; p: number; s: number; d: number[][] }
export type Stop = { n: number; who: string; place: string; note: string; year: number; patch: Patch; at: string; hidden?: boolean; reports?: number }
export type Thing = { code: string; name: string; kind: string; colour: number; wish: string; example: boolean; since: string; stops: Stop[] }

// Nobody signs in here, so the page calls the Data API directly instead of loading the SDK and its session checks.
const API = `${import.meta.env.AMPLIFY_BACKEND_URL}/rest/rpc/`, KEY: string = import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY

const SAY: Record<string, string> = {
  NO_LINKS: 'Please leave web addresses out. The story is about the thing and its people.',
  NO_CONTACTS: 'Please leave out phone numbers and e-mail addresses. Anyone who finds the tag can read this.',
  BAD_LENGTH: 'Something is missing or a little too long. Check the name and the note.',
  BAD_YEAR: 'That year doesn’t look right.',
  BAD_PATCH: 'This patch is too detailed to sew. Undo a few lines and try again.',
  NO_THING: 'No tag has this code. Check it once more, letter by letter.',
  TOO_SOON: 'Someone added a stop seconds ago. Wait a moment, then try again.',
  FULL: 'This story is full: 400 people have held this thing.',
  BUSY: 'Too many tags are being made right now. Try again in a little while.',
  NOT_KEEPER: 'This keeper link doesn’t open this tag.',
}
async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  let said = ''
  try {
    const r = await fetch(API + fn, { method: 'POST', headers: { 'content-type': 'application/json', apikey: KEY }, body: JSON.stringify(args) })
    const text = await r.text()
    const data = text ? JSON.parse(text) : null
    if (r.ok) return data as T
    said = data?.message
  } catch { /* offline, or the firewall, whose refusal is a web page the browser may not even let us read */ }
  throw new Error(SAY[said] ?? `That didn’t get through. Check your connection and try again.${/^(create|add)_/.test(fn) ? ' If it keeps happening, take out symbols such as < and >: the site’s safety filter can refuse them.' : ''}`)
}
export const createThing = (t: { name: string; kind: string; colour: number; wish: string }) =>
  call<{ code: string; key: string }>('create_thing', { p_name: t.name, p_kind: t.kind, p_colour: t.colour, p_wish: t.wish })
export const readThing = (code: string) => call<Thing | null>('read_thing', { p_code: code })
export const addStop = (code: string, s: { who: string; place: string; note: string; year: number; patch: Patch }) =>
  call<{ n: number; key: string }>('add_stop', { p_code: code, p_who: s.who, p_place: s.place, p_note: s.note, p_year: s.year, p_patch: s.patch })
export const reportStop = (code: string, n: number) => call<void>('report_stop', { p_code: code, p_n: n })
export const takeBack = (code: string, n: number, key: string) => call<boolean>('take_back_stop', { p_code: code, p_n: n, p_key: key })
export const keeperRead = (code: string, key: string) => call<Thing>('keeper_read', { p_code: code, p_key: key })
export const keeperHide = (code: string, key: string, n: number, hidden: boolean) => call<void>('keeper_hide', { p_code: code, p_key: key, p_n: n, p_hidden: hidden })
export const keeperDelete = (code: string, key: string) => call<void>('keeper_delete', { p_code: code, p_key: key })

// what this browser remembers: keys of tags made here and of stops written here
type Memory = { tags: Record<string, { key: string; name: string }>; stops: Record<string, string>; reported: Record<string, 1> }
export function memory(change?: (m: Memory) => void): Memory {
  let m: Memory = { tags: {}, stops: {}, reported: {} }
  try { m = { ...m, ...JSON.parse(localStorage.getItem('passed-on') ?? '{}') } } catch { /* private window: nothing remembered */ }
  if (change) { change(m); try { localStorage.setItem('passed-on', JSON.stringify(m)) } catch { /* same */ } }
  return m
}
