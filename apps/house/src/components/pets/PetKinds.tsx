import { PetPicture } from '@/components/pets/PetPicture'
import { PETS } from '@/lib/pets'
import { keysOf } from '@/lib/text'
import type { PetKind } from '@/lib/types'

/** All the kinds as drawings to touch. Those out of sight stand still (`content-visibility`). */
export function PetKinds({ onPick }: { onPick: (kind: PetKind) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2.5">
      {keysOf(PETS).map((kind, i) => {
        const { label, coats, tile } = PETS[kind]
        return (
          <button key={kind} type="button" onClick={() => onPick(kind)} style={{ background: tile, animationDelay: `${i * 22}ms` }} className="pet-tile press relative h-[124px] overflow-hidden rounded-[22px]">
            <PetPicture tile kind={kind} coat={coats[0]} late={i * 0.37} className="absolute inset-x-0.5 top-[9px] w-[calc(100%-4px)]" />
            <span className="absolute inset-x-[5px] bottom-[5px] rounded-[17px] bg-white px-px py-1.5 text-[clamp(13px,3.8vw,15px)] leading-[18px] font-extrabold">{label}</span>
          </button>
        )
      })}
    </div>
  )
}
