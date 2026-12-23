import type { Thing } from './api'
export function Waiting({ thing, retry }: { thing: null | undefined | string; retry: () => void }) {
  if (thing === undefined) return <main class="narrow"><p class="quiet" role="status">Looking for the tag…</p></main>
  return <main class="narrow"><div class="label">
    {thing === null
      ? <><h1>No tag has this code</h1><p>Codes have eight letters and digits, and never a 0, 1, i, l, o, u or v. The person who made the tag may also have ended the story.</p><p><a class="button" href="/">Type the code again</a></p></>
      : <><h1>That didn’t work</h1><p>{thing}</p><p><button onClick={retry}>Try again</button></p></>}
  </div></main>
}
export const isThing = (t: unknown): t is Thing => !!t && typeof t === 'object'
