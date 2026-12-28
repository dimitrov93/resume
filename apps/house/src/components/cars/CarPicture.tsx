import { PAINTS } from '@/lib/cars'
import type { Paint } from '@/lib/types'

export const CarPicture = ({ paint }: { paint: Paint }) => (
  <svg aria-hidden viewBox="0 0 306 110" className="pop absolute top-[148px] left-1/2 w-[306px] -translate-x-1/2">
    <path d="M10 88C8 70 14 60 34 56l52-8c24-22 48-30 86-30 34 0 52 9 74 26l36 7c12 3 16 14 14 37z" fill={PAINTS[paint].hex} />
    <path d="M98 48c16-15 36-20 62-20v20zM170 28c28 0 44 6 62 19l-62 1z" fill="#12302b" />
    <path d="M14 68h16M278 62h16" stroke="#f5b82e" strokeWidth="7" strokeLinecap="round" />
    <path d="M126 60h14M184 60h14" stroke="#12302b" strokeWidth="3" strokeLinecap="round" />
    {[68, 238].map((x) => (
      <g key={x}>
        <circle cx={x} cy="88" r="21" fill="#0a1d1a" />
        <circle cx={x} cy="88" r="10" fill="#e3eeea" />
      </g>
    ))}
  </svg>
)
