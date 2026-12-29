import { showPlate } from '@/lib/plate'

/** The number of the car, drawn as the plate on it. */
export const Plate = ({ plate }: { plate: string }) => (
  <span className="inline-flex h-10 shrink-0 overflow-hidden rounded-[9px] border-2 border-ink bg-white">
    <span aria-hidden className="grid w-6 place-items-end justify-center bg-[#1f4e9e] pb-1 text-[11px] leading-none font-black text-white">BG</span>
    <span className="px-2.5 text-[20px] leading-9 font-black tracking-wide whitespace-nowrap">{showPlate(plate)}</span>
  </span>
)
