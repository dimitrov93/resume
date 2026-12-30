import type { PetPlace } from '@/lib/pets'

function Yard() {
  return (
    <svg aria-hidden viewBox="0 0 390 300" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full">
      <path d="M-60-60h510v360H-60z" fill="#c3dcf0" />
      <circle cx="318" cy="112" r="27" fill="#f5b82e" />
      <path className="nap-cloud" d="M52 150a15 15 0 0 1 4-30 23 23 0 0 1 43-3 17 17 0 0 1 8 33z" fill="#fff" />
      <path d="M-60 214c70-52 150-46 232-20 76-40 190-42 290 6v110H-60z" fill="#6cc3a1" />
      <g fill="#fff">
        <path d="M-60 196h510v9H-60zM-60 222h510v9H-60z" />
        {Array.from({ length: 17 }, (_, i) => <path key={i} d={`M${-52 + i * 30} 186l8-9 8 9v60h-16z`} />)}
      </g>
      <path d="M-60 238c120-16 330-16 510 0v70H-60z" fill="#1d9a70" />
      <path d="M36 262l4-12 4 12M330 268l4-12 4 12M296 254l3-9 3 9" stroke="#116848" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  )
}

function Room() {
  return (
    <svg aria-hidden viewBox="0 0 390 300" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full">
      <path d="M-60 0h510v300H-60z" fill="#ffd98a" />
      <rect x="30" y="106" width="112" height="104" rx="14" fill="#c3dcf0" stroke="#fff" strokeWidth="9" />
      <path d="M34 190c30-22 70-22 104-4v20H34z" fill="#6cc3a1" />
      <path d="M86 106v104" stroke="#fff" strokeWidth="7" />
      <path d="M-60 246h510v60H-60z" fill="#c46f1a" />
      <path d="M-60 240h510v9H-60z" fill="#fff3dc" />
      <ellipse cx="195" cy="272" rx="136" ry="20" fill="#e5533d" />
      <ellipse cx="195" cy="271" rx="112" ry="14" fill="#ffe1db" />
      <path d="M320 214c-3-30-6-46-2-68M318 190c-22-2-30-16-30-32 19 0 30 13 30 32zM319 172c18-2 27-16 26-34-18 2-27 16-26 34z" fill="#116848" stroke="#116848" strokeWidth="4" strokeLinejoin="round" />
      <path d="M298 210h44l-6 40h-32z" fill="#0f5c4c" />
    </svg>
  )
}

function Aquarium() {
  return (
    <svg aria-hidden viewBox="0 0 390 300" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full">
      <path d="M-60-60h510v360H-60z" fill="#5bb4dc" />
      <path d="M60-60h60L20 300h-90zM210-60h40l-30 360h-90zM330-60h70l60 360h-80z" fill="#fff" opacity=".13" />
      <path className="pet-weed" d="M34 262c-14-39 14-65 0-130" fill="none" stroke="#1d9a70" strokeWidth="11" strokeLinecap="round" />
      <path className="pet-weed" d="M60 262c-14-25.2 14-42 0-84" fill="none" stroke="#1d9a70" strokeWidth="11" strokeLinecap="round" />
      <path className="pet-weed" d="M346 262c-14-33 14-55 0-110" fill="none" stroke="#1d9a70" strokeWidth="11" strokeLinecap="round" />
      <path className="pet-weed" d="M372 262c-14-45 14-75 0-150" fill="none" stroke="#1d9a70" strokeWidth="11" strokeLinecap="round" />
      <path d="M300 258c-8-34 8-40 8-62 0 22 14 18 12 62zM282 258c-4-20 2-26 2-38 2 14 10 16 8 38z" fill="#e5533d" />
      <path d="M-60 258c110-18 390-16 510 0v60H-60z" fill="#f2d394" />
      <ellipse cx="104" cy="264" rx="22" ry="12" fill="#a3aeb4" />
      <ellipse cx="128" cy="268" rx="13" ry="8" fill="#6d7a82" />
    </svg>
  )
}

function Pond() {
  return (
    <svg aria-hidden viewBox="0 0 390 300" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full">
      <path d="M-60-60h510v360H-60z" fill="#c3dcf0" />
      <circle cx="318" cy="92" r="27" fill="#f5b82e" />
      <path className="nap-cloud" d="M52 130a15 15 0 0 1 4-30 23 23 0 0 1 43-3 17 17 0 0 1 8 33z" fill="#fff" />
      <path d="M-60 200c90-36 170-30 250-14 80-22 170-22 270 10v60H-60z" fill="#1d9a70" />
      <path d="M-60 214c120-14 390-14 510 0v90H-60z" fill="#5bb4dc" />
      <path d="M30 236h46M300 230h56M20 264h30M330 262h34" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".6" />
      <path d="M48 226v-60M62 228v-44M352 224v-56" stroke="#116848" strokeWidth="5" strokeLinecap="round" />
      <path d="M48 176v-22M62 190v-18M352 176v-22" stroke="#64402a" strokeWidth="11" strokeLinecap="round" />
      <ellipse cx="195" cy="282" rx="104" ry="13" fill="#fff" opacity=".35" />
    </svg>
  )
}

function Desert() {
  return (
    <svg aria-hidden viewBox="0 0 390 300" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full">
      <path d="M-60-60h510v360H-60z" fill="#ffc98f" />
      <circle cx="306" cy="100" r="34" fill="#fff3dc" />
      <path d="M-60 206c60-40 130-44 200-14 70-34 200-40 310 10v100H-60z" fill="#e9a05c" />
      <path d="M-60 236c120-18 390-18 510 0v70H-60z" fill="#f2d394" />
      <path d="M54 246v-96M54 210H34a10 10 0 0 1-10-10v-20M54 194h18a10 10 0 0 0 10-10v-16" stroke="#1d9a70" strokeWidth="17" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M356 246v-52M356 226h-14v-14" stroke="#1d9a70" strokeWidth="13" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M296 250c4-18 34-20 40 0z" fill="#b98a4b" />
    </svg>
  )
}

const PLACES: Record<PetPlace, () => React.ReactNode> = { yard: Yard, room: Room, aquarium: Aquarium, pond: Pond, desert: Desert }
/** Fills its box with the place where a drawn pet lives. */
export function Place({ of }: { of: PetPlace }) {
  const Drawn = PLACES[of]
  return <Drawn />
}
