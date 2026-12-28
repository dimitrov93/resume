/** The cat from the tasks, listening. `level` is how loud the person is, from 0 to 1; its ears go up with it. */
export function TalkingCat({ level = 0, thinking = false }: { level?: number; thinking?: boolean }) {
  const lift = `translateY(${-9 * level}px)`
  return (
    <svg aria-hidden viewBox="0 0 220 150" className={`till mx-auto w-full max-w-[220px] ${thinking ? 'ai-think' : ''}`}>
      <ellipse cx="110" cy="141" rx="88" ry="7" fill="#d3e0dc" />
      <path className="ai-tail" d="M172 132c26 0 32-22 22-38" fill="none" stroke="#c46f1a" strokeWidth="13" strokeLinecap="round" />
      <path d="M46 140c-3-34 20-58 64-58s67 24 64 58z" fill="#f0a03c" />
      <path d="M60 116l15 4M160 116l-15 4" stroke="#c46f1a" strokeWidth="6" strokeLinecap="round" />
      <g style={{ transform: lift, transition: 'transform 0.09s linear' }}>
        <path d="M62 44l-4-36 31 20z" fill="#f0a03c" stroke="#f0a03c" strokeWidth="6" strokeLinejoin="round" />
        <path d="M68 36l-2-16 14 10z" fill="#ffe1db" />
        <path className="till-ear" d="M131 28l31-20-4 36z" fill="#f0a03c" stroke="#f0a03c" strokeWidth="6" strokeLinejoin="round" />
      </g>
      <ellipse cx="110" cy="66" rx="58" ry="44" fill="#f0a03c" />
      <path d="M110 25v14M94 28l3 10M126 28l-3 10" stroke="#c46f1a" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="110" cy="86" rx="26" ry="17" fill="#fff3dc" />
      <g className="till-eyes">
        <ellipse cx="86" cy="66" rx="7" ry="9" fill="#12302b" />
        <ellipse cx="134" cy="66" rx="7" ry="9" fill="#12302b" />
        <circle cx="88.5" cy="62.5" r="2.5" fill="#fff" />
        <circle cx="136.5" cy="62.5" r="2.5" fill="#fff" />
      </g>
      <path d="M104 77h12l-6 7z" fill="#a93520" stroke="#a93520" strokeWidth="2" strokeLinejoin="round" />
      <path d="M110 85c-1 7-9 7-12 1M110 85c1 7 9 7 12 1" fill="none" stroke="#12302b" strokeWidth="3" strokeLinecap="round" />
      <path d="M74 138c0-12 6-17 14-17s14 5 14 17zM118 138c0-12 6-17 14-17s14 5 14 17z" fill="#fff3dc" stroke="#c46f1a" strokeWidth="3" />
    </svg>
  )
}
