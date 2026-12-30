const PATHS = {
  home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM10 20v-5h4v5',
  tasks: 'M4 7l2 2 3-4M4 16l2 2 3-4M13 7h7M13 17h7',
  basket: 'M4 10h16l-1.5 9h-13zM8 10l3-6M16 10l-3-6',
  car: 'M4 17v-5l2-5h12l2 5v5zM4 12h16M7 17v2M17 17v2M7.5 14.5h.1M16.5 14.5h.1',
  shelf: 'M5 4h14v16H5zM5 12h14M10 8h4M10 16h4',
  broom: 'M12 3v9M7 12h10l2 8H5zM10 16v4M14 16v4',
  bolt: 'M13 3L5 14h6l-1 7 8-11h-6z',
  ruler: 'M3 15L15 3l6 6L9 21zM8 10l2 2M11 7l2 2',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  phone: 'M6 3h4l2 5-2.5 1.5a11 11 0 0 0 5 5L16 12l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z',
  plus: 'M12 5v14M5 12h14',
  receipt: 'M6 3v18l2-1.5 2 1.5 2-1.5 2 1.5 2-1.5 2 1.5V3zM9.5 8h5M9.5 12h5',
  camera: 'M4 8h3.5L9 5h6l1.5 3H20v11H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z',
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16.5 16.5 21 21',
  minus: 'M5 12h14',
  trash: 'M5 7h14M9.5 7V4h5v3M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5',
  back: 'M15 5l-7 7 7 7',
  share: 'M8 10H6v10h12V10h-2M12 15V3M8.5 6.5 12 3l3.5 3.5',
  dots: 'M6 12h.1M12 12h.1M18 12h.1',
  'add-box': 'M5 4h14v16H5zM12 8v8M8 12h8',
  menu: 'M4 7h16M4 12h16M10 17h10',
  trend: 'M4 5v15h16M8 9h4v3h3v4h4',
  pot: 'M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM3 10h18M9 6c0-1.5 1-1.5 1-3M14 6c0-1.5 1-1.5 1-3',
  close: 'M6 6l12 12M18 6L6 18',
  bell: 'M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4',
  check: 'M5 12.5l5 5L19 7.5',
  down: 'M6 9l6 6 6-6',
  wifi: 'M3 9.5a13 13 0 0 1 18 0M6.5 13.3a8 8 0 0 1 11 0M12 18h.01',
  shield: 'M12 3l7.5 3v5.5c0 4.5-3 8-7.5 9.5-4.5-1.5-7.5-5-7.5-9.5V6z',
  cup: 'M5 9h11v6a4.5 4.5 0 0 1-4.5 4.5h-2A4.5 4.5 0 0 1 5 15zM16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3v2.5M12.5 3v2.5',
  bank: 'M3.5 9.5 12 4l8.5 5.5zM6 10v7M10 10v7M14 10v7M18 10v7M3.5 20h17',
  play: 'M4 5.5h16v13H4zM10.5 9.5l4 2.5-4 2.5z',
  pencil: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  flame: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.5 2-4.5.5 1.5 1.5 2 2 2 0-3 .5-6 2-8.5Z',
  drop: 'M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11ZM9.5 14.5a2.5 2.5 0 0 0 2.5 2.5',
  snow: 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5',
  washer: 'M5 3h14v18H5zM12 9a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM8 6h.1M11 6h.1',
  roller: 'M4 4h13v5H4zM17 6.5h3V12h-8v3M10.5 15h3v6h-3z',
  roof: 'M3 12l9-8 9 8M6 10v10h12V10M16 7.5V4h2v5.3',
  window: 'M5 3h14v18H5zM12 3v18M5 12h14',
  sofa: 'M6 11V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4M3 11h3v4h12v-4h3v7H3zM6 18v2M18 18v2',
  key: 'M8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM11 12l8-8M16 7l3 3',
  leaf: 'M5 19C4 10 9 4 20 4c0 11-6 16-15 15ZM5 19 14 10',
  calendar: 'M5 5.5h14a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1zM4 10h16M8 3v4M16 3v4M8 14h.1M12 14h.1M16 14h.1M8 17h.1M12 17h.1',
  laptop: 'M5 5h14v10H5zM3 19h18',
} as const
export type IconName = keyof typeof PATHS

export function Icon({ name, size = 24, weight = 2.2, className }: { name: IconName; size?: number; weight?: number; className?: string }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={PATHS[name]} />
    </svg>
  )
}
