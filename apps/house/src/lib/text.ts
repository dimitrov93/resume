export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** "1 продукт", "5 продукта" */
export const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`
export const products = (n: number) => many(n, 'продукт', 'продукта')
export const tasks = (n: number) => many(n, 'задача', 'задачи')

/** The keys of a table of labels, with their type. */
export const keysOf = <T extends string>(labels: Record<T, unknown>) => Object.keys(labels) as T[]
/** A table of labels as the choices of `Chips` or `Segmented`. */
export const optionsOf = <T extends string>(labels: Record<T, string>) => keysOf(labels).map((value) => ({ value, label: labels[value] }))
