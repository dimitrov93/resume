'use client'

import { useRef, useState } from 'react'
import type { Due } from '@/lib/cars'

/** Everything written on the pictures is made up. */
const DATE = '14.05.2031'
const MONTHS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

const Lines = ({ at }: { at: [y: number, width: number][] }) => at.map(([y, w]) => <rect key={y} x="14" y={y} width={w} height="4" rx="2" fill="#c3d1cc" />)

/** The small card that comes with the policy; its holes are real, so what is behind it is seen through them. */
function Slip() {
  const cell = (key: string, x: number, y: number, w: number, h: number, text: string, fill: string, ink: string) => (
    <g key={key}><rect x={x} y={y} width={w} height={h} fill={fill} stroke="#fff" strokeWidth=".8" /><text x={x + w / 2} y={y + h / 2 + 3.6} textAnchor="middle" fontSize="10" fontWeight="800" fill={ink}>{text}</text></g>
  )
  return (
    <svg viewBox="0 0 264 164" className="gd-face">
      <defs>
        <linearGradient id="gd-slip" x1="0" x2="1" y2=".3"><stop stopColor="#8fd3b0" /><stop offset=".4" stopColor="#e3dc3c" /><stop offset="1" stopColor="#e2603a" /></linearGradient>
        <mask id="gd-holes"><rect width="264" height="164" rx="7" fill="#fff" /><circle cx="222" cy="13" r="8.5" /><circle cx="14" cy="46" r="8.5" /><circle cx="14" cy="138" r="8.5" /></mask>
      </defs>
      <g mask="url(#gd-holes)">
        <rect width="264" height="164" fill="url(#gd-slip)" />
        {Array.from({ length: 16 }, (_, i) => cell(`a${i}`, 14 + i * 15.4, 4, 15.4, 18, String(i + 1), '#f3b14a', '#4a2c00'))}
        {Array.from({ length: 15 }, (_, i) => cell(`b${i}`, 26 + i * 14.2, 142, 14.2, 18, String(i + 17), '#f3b14a', '#4a2c00'))}
        {['30', '31', '32'].map((y, i) => cell(y, 4, 24 + i * 15, 20, 15, y, '#a5dbc9', '#0f4236'))}
        {MONTHS.map((m, i) => cell(m, i < 6 ? 4 : 240, i < 6 ? 71 + i * 15 : 146 - (i - 6) * 15, 20, 15, m, '#1f4e9a', '#fff'))}
        <text x="36" y="44" fontSize="13" fontWeight="900" fill="#26331f">Гражданска отговорност</text>
        <text x="36" y="64" fontSize="13" fontWeight="900" fill="#1f4e9a">КОНТРОЛЕН ТАЛОН</text>
        <rect x="36" y="80" width="186" height="17" rx="3" fill="#fff" opacity=".75" /><text x="42" y="93" fontSize="11" fontWeight="800" fill="#26331f">СВ 0000 АВ</text>
        <rect x="36" y="104" width="186" height="17" rx="3" fill="#fff" opacity=".75" /><text x="42" y="117" fontSize="11" fontWeight="800" fill="#26331f">Полица № 00 000 000</text>
      </g>
      {[[222, 13], [14, 46], [14, 138]].map(([x, y], i) => <circle key={y} className="gd-ring" style={{ animationDelay: `${1.5 + i * 0.25}s` }} cx={x} cy={y} r="12" fill="none" stroke="#12302b" strokeWidth="3" />)}
    </svg>
  )
}

function Sticker() {
  return (
    <svg viewBox="0 0 150 150" className="gd-face">
      <defs>
        <linearGradient id="gd-holo" x2="1" y2="1"><stop stopColor="#b9e6dd" /><stop offset=".35" stopColor="#d9d3f2" /><stop offset=".65" stopColor="#f6dcd2" /><stop offset="1" stopColor="#bfe0f2" /></linearGradient>
        <mask id="gd-punched"><rect width="150" height="150" rx="12" fill="#fff" /><circle cx="14" cy="80" r="8.5" /><circle cx="18" cy="124" r="8.5" /><circle cx="131" cy="124" r="8.5" /></mask>
      </defs>
      <g mask="url(#gd-punched)" fontWeight="800" textAnchor="middle" fill="#33525f">
        <rect width="150" height="150" fill="url(#gd-holo)" />
        <path d="M28 0v104M122 0v104M0 104h150M38 104v46M112 104v46" stroke="#fff" strokeWidth="1.5" />
        {MONTHS.map((m, i) => <text key={m} x={i < 6 ? 14 : 136} y={i < 6 ? 16 + i * 17 : 101 - (i - 6) * 17} fontSize="9">{m}</text>)}
        <text x="75" y="22" fontSize="12.5" fontWeight="900">ЗАСТРАХОВКА</text>
        <text x="75" y="33" fontSize="7">Гражданска отговорност</text>
        <text x="75" y="80" fontSize="36" fontWeight="900" fill="#5f8f96">BG</text>
        {['2030', '2031', '2032'].map((y, i) => <text key={y} x="19" y={114 + i * 14} fontSize="9">{y}</text>)}
        {['1-10', '11-20', '21-31'].map((d, i) => <text key={d} x="131" y={114 + i * 14} fontSize="9">{d}</text>)}
        <text x="75" y="141" fontSize="10">000000000</text>
        <path d="M62 110h26v20H62z" fill="#33525f" opacity=".25" />
      </g>
      {[[14, 80], [18, 124], [131, 124]].map(([x, y], i) => <circle key={x} className="gd-ring" style={{ animationDelay: `${1.5 + i * 0.25}s` }} cx={x} cy={y} r="12" fill="none" stroke="#12302b" strokeWidth="3" />)}
      <rect className="gd-shine" x="-60" y="-20" width="34" height="190" fill="#fff" opacity=".5" />
    </svg>
  )
}

const TALON = {
  front: { tint: '#cfe5d8', rows: [['A', 'СВ 0000 АВ'], ['D.1', 'МАРКА МОДЕЛ'], ['E', 'WXX00000000000000'], ['R', 'СИН']] },
  back: { tint: '#e3ead0', rows: [['B', '01.01.2020'], ['P.1', '1998'], ['P.2', '110'], ['P.3', 'ДИЗЕЛ']] },
}
function Talon({ side }: { side: keyof typeof TALON }) {
  const { tint, rows } = TALON[side]
  return (
    <svg viewBox="0 0 250 160" className={`gd-face gd-${side}`}>
      <rect width="250" height="160" rx="10" fill={tint} />
      <rect x="1.5" y="1.5" width="247" height="157" rx="9" fill="none" stroke="#fff" strokeWidth="3" />
      <text x="16" y="28" fontSize="12" fontWeight="900" fill="#0f5c4c">{side === 'front' ? 'СВИДЕТЕЛСТВО ЗА РЕГИСТРАЦИЯ' : 'ТЕХНИЧЕСКИ ДАННИ'}</text>
      {rows.map(([code, text], i) => (
        <g key={code} fontWeight="800"><rect x="16" y={42 + i * 27} width="34" height="20" rx="5" fill="#0f5c4c" /><text x="33" y={56 + i * 27} textAnchor="middle" fontSize="11" fill="#fff">{code}</text><text x="60" y={57 + i * 27} fontSize="13" fill="#12302b">{text}</text></g>
      ))}
    </svg>
  )
}

/** A whole page; the rows that matter are marked. */
function Page({ title, tint, stamp, rows }: { title: string; tint: string; stamp?: boolean; rows: string[] }) {
  return (
    <svg viewBox="0 0 140 190" className="gd-face">
      <rect width="140" height="190" rx="5" fill="#fff" />
      <rect width="140" height="30" rx="5" fill={tint} /><rect y="22" width="140" height="8" fill={tint} />
      <text x="70" y="20" textAnchor="middle" fontSize="11" fontWeight="900" fill="#fff">{title}</text>
      <Lines at={[[42, 100], [52, 76], [118, 108], [128, 96], [138, 104], [148, 60]]} />
      {rows.map((row, i) => (
        <g key={row}><rect className="gd-mark" style={{ animationDelay: `${1.4 + i * 0.3}s` }} x="9" y={64 + i * 24} width="122" height="19" rx="5" fill="#ffd98a" /><text x="15" y={77 + i * 24} fontSize="10" fontWeight="800" fill="#12302b">{row}</text></g>
      ))}
      {stamp && <g transform="rotate(-14 104 162)" fill="none" stroke="#1f4e9a" strokeWidth="2"><circle cx="104" cy="162" r="17" /><circle cx="104" cy="162" r="11.5" /><path d="M98 162l4.500 5 8-9" /></g>}
    </svg>
  )
}

const Folder = () => (
  <>
    <svg viewBox="0 0 350 90" className="gd-place gd-folder-back"><path d="M52 90V22a10 10 0 0 1 10-10h70l14 14h142a10 10 0 0 1 10 10v54z" fill="#0b4639" /></svg>
    <svg viewBox="0 0 350 90" className="gd-place gd-folder"><path d="M40 90l8-46a9 9 0 0 1 9-8h236a9 9 0 0 1 9 8l8 46z" fill="#1d7a64" /><path d="M58 48h234" stroke="#fff" strokeOpacity=".35" strokeWidth="2" strokeDasharray="6 5" /></svg>
  </>
)
/** The front of a car seen from outside, with the sticker low in the corner of the windscreen. */
const Windscreen = () => (
  <svg viewBox="0 0 350 224" preserveAspectRatio="xMidYMid slice" className="gd-glass">
    <path d="M72 26q103-20 206 0l44 108H28z" fill="#1d7a64" />
    <path d="M84 36q91-15 182 0l36 92q-127-14-254 0z" fill="#a9cfe0" />
    <path d="M120 31l-34 94M150 29l-26 93" stroke="#fff" strokeOpacity=".55" strokeWidth="7" />
    <path d="M12 134q163-26 326 0l12 40v50H0v-50z" fill="#0f5c4c" />
    <path d="M60 142q115-14 230 0" fill="none" stroke="#2f8a73" strokeWidth="3" />
    <path d="M22 176h64l-10 26H26zM328 176h-64l10 26h50z" fill="#ffebc0" />
    <rect x="262" y="104" width="17" height="17" rx="3" fill="#fff" />
    <circle className="gd-spot" cx="270.500" cy="112.500" r="17" fill="none" stroke="#f5b82e" strokeWidth="4" />
  </svg>
)

const SLIDES = {
  slip: { title: 'Контролният талон', where: 'Малкото цветно картонче към полицата.', how: `Дупките по ръба са датата, тук ${DATE}. Да се виждат и четирите страни.`, size: 'gd-card', place: <Folder />, face: <Slip /> },
  sticker: { title: 'Стикерът на стъклото', where: 'Долу в ъгъла на предното стъкло.', how: 'Снимай го отвън и отблизо, без отблясъци. Денят е само на картончето, затова то е по-добре.', size: 'gd-square', place: <Windscreen />, face: <Sticker /> },
  policy: { title: 'Полицата', where: 'Страницата с номера и срока.', how: 'Да се четат номерът, застрахователят и „валидна до“.', size: 'gd-page', place: <Folder />, face: <Page title="ГРАЖДАНСКА" tint="#0f5c4c" rows={['Полица № 0000', `До ${DATE}`]} /> },
  talon: { title: 'Малкият талон', where: 'Ламинираната карта, с която караш.', how: 'Снимай и двете страни: на едната са номерът и VIN, на другата двигателят.', size: 'gd-card gd-turns', place: <Folder />, face: <><Talon side="front" /><Talon side="back" /></> },
  casco: { title: 'Каското', where: 'Първата страница на полицата.', how: 'Да се четат застрахователят, номерът и срокът.', size: 'gd-page', place: <Folder />, face: <Page title="КАСКО" tint="#1f4e79" rows={['Полица № 0000', `До ${DATE}`]} /> },
  inspection: { title: 'Техническият преглед', where: 'Удостоверението от прегледа.', how: 'Да се виждат срокът и километрите.', size: 'gd-page', place: <Folder />, face: <Page title="ПРЕГЛЕД" tint="#7a4700" stamp rows={[`До ${DATE}`, '180 000 км']} /> },
}
const FOR: Record<Due | 'all', (keyof typeof SLIDES)[]> = {
  insurance_due: ['slip', 'sticker', 'policy'],
  casco_due: ['casco'],
  inspection_due: ['inspection'],
  all: ['talon', 'slip', 'sticker', 'policy', 'casco', 'inspection'],
}

/** What to photograph and where it is, in 3D (`gd-` in globals.css); one picture for each paper, moved with a finger. */
export function ScanGuide({ about }: { about?: Due }) {
  const row = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)
  const slides = FOR[about ?? 'all']
  return (
    <div>
      <div ref={row} role="group" aria-label="Какво да снимаш" tabIndex={0} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} className="gd-row -mx-5 flex snap-x snap-mandatory overflow-x-auto">
        {slides.map((key, n) => {
          const { title, where, how, size, place, face } = SLIDES[key]
          return (
            <section key={key} data-on={n === at || undefined} className="gd-slide w-full shrink-0 snap-center px-5">
              <div aria-hidden className="gd-stage">
                {place}
                <div className={`gd-item ${size}`}><div className="gd-float">{face}</div></div>
                <div className={`gd-frame ${size}`}><i /><i /><i /><i /><b /></div>
              </div>
              <h3 className="mt-3 text-[19px] leading-6 font-black">{title}</h3>
              <p className="mt-0.5 font-extrabold text-pine">{where}</p>
              <p className="note mt-0.5">{how}</p>
            </section>
          )
        })}
      </div>
      {slides.length > 1 && (
        <div className="mt-1 flex justify-center">
          {slides.map((key, n) => (
            <button key={key} type="button" aria-label={SLIDES[key].title} aria-current={n === at || undefined} onClick={() => row.current?.scrollTo({ left: n * row.current.clientWidth, behavior: 'smooth' })} className="group grid h-11 w-9 place-items-center">
              <span className="h-2.5 w-2.5 rounded-full bg-edge/50 transition-all duration-300 group-aria-[current]:w-6 group-aria-[current]:bg-pine" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
