type Holes = { year: number | null; month: number | null; day: number | null; decade: number | null }

const MONTHS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']
const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1))
const PARTS = ['1-10', '11-20', '21-31']

/** The place of the only value that is not printed; null when nothing or more than one is missing. */
function missing(all: string[], seen: Set<string>) {
  const gone = all.filter((v) => !seen.has(v))
  return gone.length === 1 ? all.indexOf(gone[0]) + 1 : null
}

/** Three years follow one another; with a hole in the middle one the other two tell it, wherever the AI put the hole. */
function yearOf(cells: string[]) {
  const from = cells.indexOf('16')
  const to = cells.indexOf('I')
  const long = cells.filter((c) => /^20\d\d$/.test(c))
  // On the slip they stand between the first days and the months, with two digits.
  const years = (long.length ? long : from >= 0 && to > from ? cells.slice(from + 1, to).filter((c) => /^\d\d$/.test(c)) : []).map((y) => Number(y) % 100)
  if (years.length !== 2) return null
  const [a, b] = years
  if (b - a === 2) return 2001 + a
  // The first or the last one: only where the hole stands says which.
  const run = cells.map((c) => (/^(20)?\d\d$/.test(c) ? Number(c) % 100 : c))
  const at = run.findIndex((c, i) => c === a && run[i + 1] === b && (run[i - 1] === 'HOLE' || run[i + 2] === 'HOLE'))
  return b - a === 1 && at >= 0 ? 2000 + (run[at - 1] === 'HOLE' ? a - 1 : b + 1) : null
}

/** What the edges of the slip or the sticker, copied by the AI, prove to be punched out. */
export function punched(edges: string | null): Holes {
  const cells = (edges ?? '').toUpperCase().replace(/\s*[-–]\s*/g, '-').split(/[\s,;|]+/)
  const seen = new Set(cells)
  return { year: yearOf(cells), month: missing(MONTHS, seen), day: missing(DAYS, seen), decade: missing(PARTS, seen) }
}

/** One copy can be wrong by a cell, so a value counts only when at least two copies agree on it. */
export function agreed(copies: Holes[]): Holes {
  const pick = (key: keyof Holes) => {
    const votes = new Map<number, number>()
    for (const { [key]: v } of copies) if (v !== null) votes.set(v, (votes.get(v) ?? 0) + 1)
    const [first, second] = [...votes].sort((a, b) => b[1] - a[1])
    return first && first[1] > 1 && first[1] !== second?.[1] ? first[0] : null
  }
  return { year: pick('year'), month: pick('month'), day: pick('day'), decade: pick('decade') }
}
