/** The cat from the tasks, awake and holding a receipt that is being printed. With `big` the receipt says that instead of prices. */
export function ReceiptCat({ big }: { big?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 340 250" className="till mx-auto w-full max-w-[360px]">
      <ellipse cx="170" cy="238" rx="118" ry="9" fill="#d3e0dc" />
      <path d="M86 236c-6-62 30-106 84-106s90 44 84 106z" fill="#f0a03c" />
      <path d="M100 176l20 5M240 176l-20 5M94 200l20 3M246 200l-20 3" stroke="#c46f1a" strokeWidth="7" strokeLinecap="round" />
      <g className="till-paper">
        <path d="M118 112h104v116l-13-9-13 9-13-9-13 9-13-9-13 9-13-9-13 9z" fill="#fff" stroke="#d3e0dc" strokeWidth="3" strokeLinejoin="round" />
        <path d="M144 132h52" stroke="#0f5c4c" strokeWidth="7" strokeLinecap="round" />
        {big && <text className="till-row" x="170" y="190" textAnchor="middle" fontSize={big.length > 3 ? 32 : 42} fontWeight="900" fill="#12302b">{big}</text>}
        {!big && [0, 1, 2].map((i) => (
          <path key={i} className="till-row" style={{ animationDelay: `${i * 0.35}s` }} d={`M132 ${152 + i * 15}h${[42, 30, 48][i]}M196 ${152 + i * 15}h12`} stroke="#6b827c" strokeWidth="5" strokeLinecap="round" />
        ))}
        <path className="till-row" style={{ animationDelay: big ? '0.35s' : '1.05s' }} d="M132 202h24M184 202h24" stroke="#1d9a70" strokeWidth="8" strokeLinecap="round" />
      </g>
      <path d="M122 60l-2-34 29 19z" fill="#f0a03c" stroke="#f0a03c" strokeWidth="6" strokeLinejoin="round" />
      <path className="till-ear" d="M191 45l29-19-2 34z" fill="#f0a03c" stroke="#f0a03c" strokeWidth="6" strokeLinejoin="round" />
      <ellipse cx="170" cy="78" rx="52" ry="40" fill="#f0a03c" />
      <path d="M170 41v13M155 44l2 9M185 44l-2 9" stroke="#c46f1a" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="170" cy="96" rx="24" ry="16" fill="#fff3dc" />
      <g className="till-eyes">
        <ellipse cx="149" cy="78" rx="6" ry="8" fill="#12302b" />
        <ellipse cx="191" cy="78" rx="6" ry="8" fill="#12302b" />
        <circle cx="151" cy="75" r="2" fill="#fff" />
        <circle cx="193" cy="75" r="2" fill="#fff" />
      </g>
      <path d="M165 88h10l-5 6z" fill="#a93520" stroke="#a93520" strokeWidth="2" strokeLinejoin="round" />
      <path d="M170 95c-1 6-8 6-10 1M170 95c1 6 8 6 10 1" fill="none" stroke="#12302b" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M106 128c0-11 6-16 14-16s14 5 14 16-6 14-14 14-14-3-14-14zM206 128c0-11 6-16 14-16s14 5 14 16-6 14-14 14-14-3-14-14z" fill="#fff3dc" stroke="#c46f1a" strokeWidth="3" />
    </svg>
  )
}
