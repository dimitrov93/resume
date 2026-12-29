import { askAi } from './ai'
import { inOrder, photoKey, photoSearches, toPhotos, type PhotoCar } from './carPhotos'
import type { WebPhoto } from './types'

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

/** Small copies are enough to look at; 330 is one of the widths that Commons keeps ready. */
async function small(photo: WebPhoto): Promise<Blob | null> {
  try {
    const res = await fetch(photo.url.replace(/\/960px-/, '/330px-'))
    const blob = await res.blob()
    return res.ok && blob.type === 'image/jpeg' ? blob : null
  } catch {
    return null
  }
}

/** The good photos, the best one first; null when the AI did not answer. */
async function sorted(photos: WebPhoto[], car: PhotoCar): Promise<WebPhoto[] | null> {
  const loaded = await Promise.all(photos.map(async (photo) => ({ photo, blob: await small(photo) })))
  const seen = loaded.filter((p): p is { photo: WebPhoto; blob: Blob } => p.blob !== null)
  if (!seen.length) return null
  const body = new FormData()
  body.append('car', car.info)
  body.append('paint', car.paint)
  for (const { blob } of seen) body.append('photo', blob, 'photo.jpg')
  const answer = await askAi<{ best: number[] }>('sort-photos', body, '')
  return typeof answer === 'string' ? null : inOrder(seen.map((p) => p.photo), answer.best)
}

async function find(car: PhotoCar) {
  const found: WebPhoto[] = []
  for (const text of photoSearches(car.info)) {
    found.push(...(await search(text)).filter((p) => !found.some((f) => f.url === p.url)))
    if (found.length >= 16) break
  }
  const photos = found.slice(0, 16)
  const best = photos.length ? await sorted(photos, car) : []
  return { photos: best?.length ? best : photos.slice(0, 12), looked: best !== null }
}

const asked = new Map<string, ReturnType<typeof find>>()
/** Free photos of this model, the nicest first; `looked` is false when nobody has looked at them. Null when they can't be asked for now. */
export async function findCarPhotos(car: PhotoCar) {
  const key = photoKey(car)
  const search = asked.get(key) ?? find(car)
  asked.set(key, search)
  const found = await search.catch(() => null)
  // Only a whole answer is kept until the app is closed.
  if (!found?.looked) asked.delete(key)
  return found
}
