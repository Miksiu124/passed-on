import { useEffect, useState } from 'preact/hooks'
import { readThing, type Thing } from './api'

/** undefined: loading, null: no such tag, string: what went wrong */
export function useThing(code: string) {
  const [thing, setThing] = useState<Thing | null | undefined | string>(undefined)
  const load = () => readThing(code).then(setThing, e => setThing((e as Error).message))
  useEffect(() => { load() }, [code])
  return { thing, load }
}
export const count = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`
