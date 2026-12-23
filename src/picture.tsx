import { render } from 'preact'
import type { Thing } from './api'
import { ThingArt } from './art'

/** Draws the thing with its patches and its people as a square picture and downloads it. Nothing leaves the browser. */
export async function savePicture(thing: Thing) {
  const box = document.createElement('div'), names = thing.stops.map(s => s.who)
  const shown = names.length > 4 ? [names[0], `${names.length - 2} others`, names[names.length - 1]] : names
  render(<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080" width="1080" height="1080">
    <rect width="1080" height="1080" fill="#22345c" />
    <g transform="translate(200 60) scale(1.7)"><ThingArt thing={thing} /></g>
  </svg>, box)
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(box.firstElementChild!)], { type: 'image/svg+xml' }))
  const img = new Image(); img.src = url; await img.decode(); URL.revokeObjectURL(url)
  const c = document.createElement('canvas'); c.width = c.height = 1080
  const g = c.getContext('2d')!; g.drawImage(img, 0, 0); g.textAlign = 'center'; g.fillStyle = '#fff'
  const fit = (text: string, size: number, weight: number, y: number) => { do g.font = `${weight} ${size}px "Bricolage Grotesque Variable", sans-serif`; while (g.measureText(text).width > 980 && --size > 18); g.fillText(text, 540, y) }
  fit(thing.name, 68, 700, 860); g.fillStyle = '#ffd98a'; fit(shown.join(' → '), 36, 500, 925); g.fillStyle = '#c3cfeb'; fit(`${names.length > 1 ? `${names.length} people, one thing. ` : ''}${location.host}`, 28, 400, 1000)
  const a = document.createElement('a'); a.download = `${thing.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')}.png`; a.href = c.toDataURL('image/png'); a.click()
}
