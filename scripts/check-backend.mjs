// Tries the backend the way a stranger with the public key would. Usage:
//   AMPLIFY_BACKEND_URL=... AMPLIFY_BACKEND_PUBLISHABLE_KEY=... npm run test:backend -- [--slow]
// Creates one thing and deletes it again. Run it on the local stack or on preview, not on production.
const { AMPLIFY_BACKEND_URL: url, AMPLIFY_BACKEND_PUBLISHABLE_KEY: apikey } = process.env
const ask = async (path, args) => {
  const r = await fetch(`${url}/rest/${path}`, { method: args ? 'POST' : 'GET', headers: { apikey, 'content-type': 'application/json' }, body: args && JSON.stringify(args) })
  const text = await r.text()
  let body = null
  try { body = text ? JSON.parse(text) : null } catch { /* the firewall in front of a deployed backend answers in HTML */ }
  return r.ok ? { data: body } : { err: body?.message ?? `status ${r.status}`, code: body?.code }
}
let failed = 0
const check = (name, ok, extra) => {
  console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : JSON.stringify(extra))
  if (!ok) failed++
}
const rpc = (fn, args) => ask(`rpc/${fn}`, args)
const sleep = ms => new Promise(r => setTimeout(r, ms))
const patch = { f: 1, p: 2, s: 0, d: [[3, 4, 10, 10, 50, 50]] }

for (const t of ['things', 'stops']) {
  const r = await ask(`${t}?select=*`)
  check(`${t} can't be listed`, r.code === '42501', r)
}
for (const fn of ['new_key', 'keeper', 'story']) check(`private.${fn} is not served`, !!(await rpc(fn, {})).err)

const made = await rpc('create_thing', { p_name: '  Test   kettle ', p_kind: 'cup', p_colour: 2, p_wish: 'Make tea' })
check('create', /^[2-9a-z]{8}$/.test(made.data?.code) && made.data.key.length === 64, made)
const { code, key } = made.data
const stop = (o = {}) => rpc('add_stop', { p_code: code, p_who: 'Ada', p_place: 'Leeds', p_note: 'Hello', p_year: 1999, p_patch: patch, ...o })
const read = async () => (await rpc('read_thing', { p_code: code })).data
check('name is tidied', (await read()).name === 'Test kettle')
check('codes ignore case and spaces', (await rpc('read_thing', { p_code: ` ${code.toUpperCase()} ` })).data?.code === code)
check('unknown code is empty', (await rpc('read_thing', { p_code: 'zzzzzzzz' })).data === null)

for (const [name, o, want] of [
  ['a link', { p_note: 'see https://x.y' }, 'NO_LINKS'],
  ['a bare domain', { p_note: 'go to cheap-shoes.com now' }, 'NO_LINKS'],
  ['an e-mail address', { p_note: 'me@home.example' }, 'NO_CONTACTS'],
  ['a phone number', { p_note: 'call +48 600 100 200' }, 'NO_CONTACTS'],
  ['a long note', { p_note: 'x'.repeat(281) }, 'BAD_LENGTH'],
  ['an empty name', { p_who: '  ' }, 'BAD_LENGTH'],
  ['a year in the future', { p_year: 3000 }, 'BAD_YEAR'],
  ['a patch without parts', { p_patch: { f: 1 } }, 'BAD_PATCH'],
  ['text inside a patch', { p_patch: { ...patch, d: [['<script>', 1, 2, 3]] } }, 'BAD_PATCH'],
  ['an extra key in a patch', { p_patch: { ...patch, x: 1 } }, 'BAD_PATCH'],
  ['a fabric that does not exist', { p_patch: { ...patch, f: 9 } }, 'BAD_PATCH'],
  ['no patch', { p_patch: null }, 'BAD_PATCH'],
  ['too many lines', { p_patch: { ...patch, d: Array(61).fill([1, 1, 1, 1]) } }, 'BAD_PATCH'],
  ['an unknown thing', { p_code: 'zzzzzzzz' }, 'NO_THING'],
]) {
  const r = await stop(o)
  // a deployed backend's firewall may refuse a script tag before the database sees it
  check(`refuses ${name}`, r.err === want || (name === 'text inside a patch' && r.err === 'status 403'), r)
}

// the busiest drawing the page allows, to be sure nothing in front of the database refuses it
const busy = { ...patch, d: Array.from({ length: 10 }, (_, i) => [i % 9, 5, ...Array.from({ length: 130 }, (_, j) => (i * 37 + j * 13) % 1000 / 10)]) }
const first = await stop({ p_note: 'Bought in 1999. Still works, 100%!', p_patch: busy })
check(`add a stop with a busy drawing (${JSON.stringify(busy.d).length} characters)`, first.data?.n === 1, first)
const seen = JSON.stringify(await read())
check('no secrets in a story', !seen.includes('hash') && !seen.includes(key) && !seen.includes(first.data.key))
check('second stop too soon', (await stop()).err === 'TOO_SOON')
check('a stranger cannot take it back', (await rpc('take_back_stop', { p_code: code, p_n: 1, p_key: 'nope' })).data === false)
await rpc('report_stop', { p_code: code, p_n: 1 })
await rpc('report_stop', { p_code: code, p_n: 1 })
check('two reports: still visible', (await read()).stops.length === 1)
await rpc('report_stop', { p_code: code, p_n: 1 })
check('three reports: hidden', (await read()).stops.length === 0)
check('a wrong keeper key', (await rpc('keeper_read', { p_code: code, p_key: 'x' })).err === 'NOT_KEEPER')
check('an author key is no keeper key', (await rpc('keeper_read', { p_code: code, p_key: first.data.key })).err === 'NOT_KEEPER')
check('the keeper sees it', (await rpc('keeper_read', { p_code: code, p_key: key })).data?.stops[0].hidden === true)
await rpc('keeper_hide', { p_code: code, p_key: key, p_n: 1, p_hidden: false })
check('the keeper restores it', (await read()).stops.length === 1)
if (process.argv.includes('--slow')) {
  await sleep(15500)
  const both = await Promise.all([stop(), stop()])
  check('two at once: one wins', both.filter(x => x.data).length === 1, both)
}
check('the author takes it back', (await rpc('take_back_stop', { p_code: code, p_n: 1, p_key: first.data.key })).data === true)
check('a wrong key cannot end the story', (await rpc('keeper_delete', { p_code: code, p_key: 'x' })).err === 'NOT_KEEPER')
await rpc('keeper_delete', { p_code: code, p_key: key })
check('the keeper ends the story', (await read()) === null)
console.log(failed ? `${failed} failed` : 'all good')
process.exitCode = failed ? 1 : 0
