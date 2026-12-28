import type { Chain } from '@/lib/catalog'

/** The picture of a store; its name is always written next to it. */
export const StoreLogo = ({ chain, size }: { chain: Chain; size: number }) => (
  // eslint-disable-next-line @next/next/no-img-element -- a small file of our own, already the right size
  <img src={`/stores/${chain}.webp`} alt="" width={size} height={size} className="shrink-0 border border-line" style={{ borderRadius: size * 0.29 }} />
)
