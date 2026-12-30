/** What the AI sees on the slip or the sticker of the insurance: the edges as they are printed and the punched year. */
export type Edges = { edges: string | null; year: number | null }

const MONTHS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']
const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1))
const PARTS = ['1-10', '11-20', '21-31']

/** The place of the only value that is not printed; null when nothing or more than one is missing. */
function missing(all: string[], seen: Set<string>) {
  const gone = all.filter((v) => !seen.has(v))
  return gone.length === 1 ? all.indexOf(gone[0]) + 1 : null
}

/** Only what the copied edges prove: on a bad photo the small model makes up a day, and asking the person is better than a wrong one. */
export function punched({ edges, year }: Edges) {
  const seen = new Set((edges ?? '').toUpperCase().replace(/\s*[-–]\s*/g, '-').split(/[\s,;|]+/))
  return { year, month: missing(MONTHS, seen), day: missing(DAYS, seen), decade: missing(PARTS, seen) }
}
