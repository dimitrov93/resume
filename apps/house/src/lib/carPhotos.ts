import type { WebPhoto } from './types'

type Meta = { value?: string }
type Page = {
  index?: number
  title: string
  imageinfo?: { thumburl?: string; width: number; height: number; descriptionurl: string; extmetadata?: { Artist?: Meta; LicenseShortName?: Meta } }[]
}

/** Photos of a part of the car, or of something else with the same name. */
const NOT_THE_CAR = /interior|engine|motor\b|cockpit|dashboard|logo|badge|wheel|seat|innenraum|heck\b|rear|back|model car|toy|crash|police|polizei|\bRS ?\d|racing|DTM/i

/** "Audi A6, 2012, quattro" -> "Audi A6 2012", then "Audi A6": the model and the year, the rest finds nothing. */
export function photoSearches(info: string) {
  const [model = '', ...rest] = info.split(',').map((s) => s.trim())
  const year = rest.find((s) => /^\d{4}$/.test(s))
  return model ? [...(year ? [`${model} ${year}`] : []), model] : []
}

const plain = (html = '') => html.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&(quot|#0?39);/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()

/** The wide photos of whole cars from an answer of Wikimedia Commons, in its order. */
export const toPhotos = (pages: Page[]): WebPhoto[] =>
  [...pages]
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
    .flatMap(({ title, imageinfo }) => {
      const i = imageinfo?.[0]
      if (!i?.thumburl || i.width < 960 || i.width / i.height < 1.2 || i.width / i.height > 2.2 || NOT_THE_CAR.test(title)) return []
      const by = [plain(i.extmetadata?.Artist?.value).slice(0, 60), plain(i.extmetadata?.LicenseShortName?.value)].filter(Boolean).join(', ')
      return [{ url: i.thumburl, page: i.descriptionurl, by }]
    })

async function search(text: string): Promise<WebPhoto[]> {
  const query = new URLSearchParams({
    action: 'query', format: 'json', origin: '*',
    generator: 'search', gsrnamespace: '6', gsrlimit: '30', gsrsearch: `${text} filetype:bitmap`,
    prop: 'imageinfo', iiprop: 'url|size|extmetadata', iiurlwidth: '960', iiextmetadatafilter: 'Artist|LicenseShortName',
  })
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${query}`)
  if (!res.ok) throw new Error(`Commons ${res.status}`)
  return toPhotos(Object.values((await res.json()).query?.pages ?? {}))
}

/** Free photos of this model. Null when they can't be asked for now. */
export async function findCarPhotos(info: string): Promise<WebPhoto[] | null> {
  try {
    const found: WebPhoto[] = []
    for (const text of photoSearches(info)) {
      found.push(...(await search(text)).filter((p) => !found.some((f) => f.url === p.url)))
      if (found.length >= 6) break
    }
    return found.slice(0, 12)
  } catch {
    return null
  }
}
