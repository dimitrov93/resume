import type { Car, WebPhoto } from './types'

type Meta = { value?: string }
type Page = {
  index?: number
  title: string
  imageinfo?: { thumburl?: string; width: number; height: number; descriptionurl: string; extmetadata?: { Artist?: Meta; LicenseShortName?: Meta } }[]
}

/** Photos of a part of the car, or of something else with the same name. */
const NOT_THE_CAR = /interior|engine|motor\b|cockpit|dashboard|logo|badge|wheel|seat|innenraum|heck\b|rear|back|model car|toy|crash|police|polizei|\bRS ?\d|racing|DTM/i

/** "Audi A6, 2012, C7" -> "Audi A6 C7", "Audi A6 2012", then "Audi A6". Words like "quattro" find nothing, so only the generation is used. */
export function photoSearches(info: string) {
  const [model = '', ...rest] = info.split(',').map((s) => s.trim())
  const year = rest.find((s) => /^\d{4}$/.test(s))
  const generation = rest.find((s) => /^(?=.*\d)[A-Z\d]{2,4}$|^[IVX]+$/.test(s) && s !== year)
  return model ? [generation, year, ''].flatMap((s) => (s === undefined ? [] : [`${model} ${s}`.trim()])) : []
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

/** The photos in the order the AI gave, by numbers from 1; what it left out is dropped. */
export const inOrder = <T>(photos: T[], best: number[]) => [...new Set(best)].flatMap((n) => photos[n - 1] ?? [])

export type PhotoCar = Pick<Car, 'info' | 'paint'>
export const photoKey = (car: PhotoCar) => `${car.info}|${car.paint}`
/** Whether the app has to pick a photo: there is none, or the one it picked is for another model or colour. */
export const needsPhoto = ({ photo, ...car }: PhotoCar & Pick<Car, 'photo'>) => !photo || ('url' in photo && !photo.mine && photo.for !== photoKey(car))
