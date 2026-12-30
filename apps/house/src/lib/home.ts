/** Says which household a request is for; the database checks that the person is in it (0033_households.sql). */
export const HOME_HEADER = 'x-household'

let open = ''
/** The id of the household that is open now, or '' on the screens before one is chosen. */
export const openHome = () => open
export const setOpenHome = (id: string) => void (open = id)

/** A value kept in memory for each household, so what one has never shows in another. */
export function perHome<T>(empty: T) {
  const all = new Map<string, T>()
  return {
    get: () => all.get(open) ?? empty,
    /** `home` is the one that was open when the answer was asked for. */
    keep: (home: string, value: T) => void all.set(home, value),
  }
}
