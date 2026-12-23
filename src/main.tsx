import '@fontsource-variable/bricolage-grotesque'
import './style.css'
import { render } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { Home } from './home'
import { Story } from './story'
import { AddStop } from './add'
import { Tag } from './tag'
import { Keeper } from './keeper'

export const go = (path: string) => { history.pushState(null, '', path); dispatchEvent(new PopStateEvent('popstate')); scrollTo(0, 0) }

function App() {
  const [at, setAt] = useState(location.pathname + location.hash)
  useEffect(() => {
    const move = () => setAt(location.pathname + location.hash)
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest('a')
      if (!a || a.origin !== location.origin || a.target || e.ctrlKey || e.metaKey || e.shiftKey || e.button || a.getAttribute('href')!.startsWith('#')) return
      e.preventDefault(); go(a.pathname + a.hash)
    }
    addEventListener('popstate', move); addEventListener('click', click)
    return () => { removeEventListener('popstate', move); removeEventListener('click', click) }
  }, [])
  const [, page, code = '', sub] = at.split('#')[0].split('/')
  const c = decodeURIComponent(code).toLowerCase().replace(/[^a-z0-9]/g, '')
  return <>
    <header><a class="brand" href="/"><img src="/icon.svg" alt="" width="34" height="34" />Passed On</a></header>
    {page === 't' && c ? (sub === 'add' ? <AddStop key={c} code={c} /> : <Story key={c} code={c} />)
      : page === 'tag' && c ? <Tag key={c} code={c} />
      : page === 'keep' && c ? <Keeper key={at} code={c} />
      : <Home lost={page !== '' && page !== 'ended'} ended={page === 'ended'} />}
    <footer>
      <p>No accounts, no tracking, no ads. A story can be read by anyone who has the tag’s code, so keep addresses and surnames out of it.</p>
      <p>Made by Sorted Studio with Claude, on AWS Amplify.</p>
    </footer>
  </>
}
render(<App />, document.getElementById('app')!)
