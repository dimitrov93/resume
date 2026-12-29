/** The commit this was built from; written into the code by next.config.ts. */
export const VERSION = process.env.NEXT_PUBLIC_VERSION ?? ''

/** Pages that hold something not saved yet, such as a receipt that is being looked over. */
const BUSY = ['/pazar/belezhka', '/pazar/ai', '/zadachi/ai']

/** A new version can be loaded without anybody losing anything: no open sheet, nothing being written. */
export const canReload = (path: string, open: { sheet: boolean; typing: boolean }) => !open.sheet && !open.typing && !BUSY.some((p) => path.startsWith(p))
