import Link from 'next/link'

const TABS = [
  { href: '/pazar', label: 'Списъци' },
  { href: '/pazar/recepti', label: 'Рецепти' },
  { href: '/pazar/istoriya', label: 'История' },
]

export function PazarTabs({ at }: { at: string }) {
  return (
    <nav aria-label="Пазар" className="mt-1 flex h-12 rounded-[18px] bg-line p-1">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.href === at ? 'page' : undefined} className="grid min-w-0 flex-1 place-items-center rounded-[14px] text-[16px] font-extrabold aria-[current=page]:bg-white">
          {t.label}
        </Link>
      ))}
    </nav>
  )
}
