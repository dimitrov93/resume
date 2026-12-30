import { COATS } from '@/lib/pets'
import type { Pet } from '@/lib/types'

const INK = '#12302b'
const CREAM = '#fff3dc'
const PINK = '#f2b8a6'

/** The drawing of a pet in its colour, sitting and moving a little (`pet-` in globals.css). */
export function PetPicture({ kind, coat, className }: Pick<Pet, 'kind' | 'coat'> & { className: string }) {
  const { hex, dark } = COATS[coat]
  if (kind === 'other')
    return (
      <svg aria-hidden viewBox="0 -24 200 244" className={className}>
        <g fill={hex}>
          <ellipse cx="100" cy="150" rx="48" ry="40" />
          <ellipse cx="46" cy="98" rx="17" ry="24" transform="rotate(-24 46 98)" />
          <ellipse cx="82" cy="72" rx="18" ry="27" />
          <ellipse cx="120" cy="72" rx="18" ry="27" />
          <ellipse cx="154" cy="98" rx="17" ry="24" transform="rotate(24 154 98)" />
        </g>
      </svg>
    )
  const dog = kind === 'dog'
  return (
    <svg aria-hidden viewBox="0 -24 200 244" className={`pet pet-${kind} ${className}`}>
      <ellipse cx="102" cy="213" rx="66" ry="7" fill={INK} opacity="0.18" />
      {dog && <path className="pet-tail" d="M138 196c30 0 42-22 38-52" fill="none" stroke={hex} strokeWidth="17" strokeLinecap="round" />}
      {kind === 'cat' && <path className="pet-tail" d="M138 200c34 4 48-18 36-42-8-16 4-30 14-26" fill="none" stroke={hex} strokeWidth="15" strokeLinecap="round" />}
      {kind === 'bunny' && <circle cx="146" cy="192" r="16" fill={CREAM} />}
      <path d="M52 212c-6-52 10-96 48-96s54 44 48 96z" fill={hex} />
      <path d="M132 126c14 18 20 50 16 86h-18c4-30 6-60 2-86z" fill={dark} opacity="0.45" />
      <path d="M100 124c18 0 24 22 20 46-4 16-36 16-40 0-4-24 2-46 20-46z" fill={CREAM} />
      <rect x="68" y="160" width="25" height="52" rx="12" fill={hex} />
      <rect x="107" y="160" width="25" height="52" rx="12" fill={hex} />
      <ellipse cx="80" cy="207" rx="16" ry="8" fill={CREAM} />
      <ellipse cx="120" cy="207" rx="16" ry="8" fill={CREAM} />
      <g className="pet-head">
        <path d="M70 116c18 12 42 12 60 0l2 11c-20 12-44 12-64 0z" fill="#e5533d" />
        <circle cx="100" cy="133" r="8" fill="#f5b82e" />
        {dog && (
          <>
            <path d="M66 46C36 36 22 70 32 104c6 16 26 12 32-14z" fill={dark} />
            <path className="pet-ear" d="M134 46c30-10 44 24 34 58-6 16-26 12-32-14z" fill={dark} />
          </>
        )}
        {kind === 'cat' && (
          <>
            <path d="M60 66 56 20 94 42z" fill={hex} stroke={hex} strokeWidth="7" strokeLinejoin="round" />
            <path d="M66 52 64 32 82 43z" fill={PINK} />
            <path className="pet-ear" d="M140 66l4-46-38 22z" fill={hex} stroke={hex} strokeWidth="7" strokeLinejoin="round" />
            <path d="M134 52l2-20-18 11z" fill={PINK} />
          </>
        )}
        {kind === 'bunny' && (
          <>
            <ellipse cx="78" cy="22" rx="14" ry="42" fill={hex} transform="rotate(-8 78 22)" />
            <ellipse cx="78" cy="24" rx="6" ry="29" fill={PINK} transform="rotate(-8 78 24)" />
            <g className="pet-ear">
              <ellipse cx="122" cy="22" rx="14" ry="42" fill={hex} transform="rotate(8 122 22)" />
              <ellipse cx="122" cy="24" rx="6" ry="29" fill={PINK} transform="rotate(8 122 24)" />
            </g>
          </>
        )}
        <ellipse cx="100" cy="80" rx={dog ? 45 : 49} ry="42" fill={hex} />
        {dog && <path d="M100 36c-10 12-8 30-6 44h12c2-14 4-32-6-44z" fill={CREAM} />}
        {kind === 'cat' && (
          <>
            <path d="M100 40v14M87 43l2 11M113 43l-2 11" stroke={dark} strokeWidth="6" strokeLinecap="round" />
            <path d="M50 92l-22-5M50 100l-22 3M150 92l22-5M150 100l22 3" stroke={INK} strokeWidth="2" strokeLinecap="round" opacity="0.55" />
          </>
        )}
        <g className="pet-eyes">
          {[79, 121].map((x) => <circle key={x} cx={x} cy="77" r="9" fill="#fff" />)}
          {[80, 120].map((x) => <circle key={x} cx={x} cy="78" r="6.5" fill={INK} />)}
          {[82.5, 122.5].map((x) => <circle key={x} cx={x} cy="75.5" r="2.2" fill="#fff" />)}
        </g>
        {dog && <path d="M91 108h18v8a9 9 0 0 1-18 0z" fill="#e5533d" />}
        <ellipse cx="100" cy="100" rx={dog ? 25 : 19} ry={dog ? 16 : 12} fill={CREAM} />
        <path d="M100 98v5c-2 7-11 7-14 2M100 103c2 7 11 7 14 2" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        <path d={dog ? 'M89 88h22c2 8-7 13-11 13s-13-5-11-13z' : 'M94 92h12l-6 7z'} fill={dog ? INK : '#a93520'} stroke={dog ? INK : '#a93520'} strokeWidth="2" strokeLinejoin="round" />
      </g>
    </svg>
  )
}
