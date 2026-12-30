/** Where the drawn pets sit: dogs and rabbits in the yard, the rest in the room. */
export function Yard() {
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

export function Room() {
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
