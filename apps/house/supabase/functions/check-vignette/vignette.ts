export type Vignette = { found: true; until: string } | { found: false }
type Answer = { ok?: boolean; vignette?: Record<string, unknown> | null; status?: { message?: string } } | null

/** The day in Bulgaria of a moment, as YYYY-MM-DD. */
const dayInSofia = (at: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Sofia', year: 'numeric', month: '2-digit', day: '2-digit' }).format(at)

function readDay(value: unknown): string | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  // Only a time with a zone has to be moved to Bulgarian time; "2027-03-01 23:59:59" is already in it.
  const day = typeof value === 'string' && !/T.*(Z|[+-]\d\d:?\d\d)$/.test(value) ? value.match(/^\d{4}-\d\d-\d\d/)?.[0] : null
  if (day) return day
  const at = new Date(value)
  return Number.isNaN(at.getTime()) ? null : dayInSofia(at)
}

/** Reads the answer of check.bgtoll.bg. Null when it is not clear, so that a change there is never taken for "no vignette". */
export function readVignette(answer: Answer): Vignette | null {
  if (answer?.vignette) {
    const until = readDay(answer.vignette.validityDateToFormated) ?? readDay(answer.vignette.validityDateTo)
    return until ? { found: true, until } : null
  }
  return answer?.status?.message?.endsWith('noVignette') ? { found: false } : null
}

/** Asks for the vignette of a Bulgarian plate, written in Latin letters. */
export async function askVignette(plate: string): Promise<Vignette | null> {
  const res = await fetch(`https://check.bgtoll.bg/check/vignette/plate/BG/${encodeURIComponent(plate)}`, { signal: AbortSignal.timeout(15_000) })
  const body = await res.json()
  const vignette = readVignette(body)
  // The names of the fields only: the values are about the car.
  if (!vignette) console.error('unclear answer', res.status, Object.keys(body?.vignette ?? body ?? {}))
  return vignette
}
