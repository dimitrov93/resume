import Link from 'next/link'
import { Icon } from '@/components/Icon'
import { Tile, TwoLines } from '@/components/ui'

export const ReceiptLink = () => (
  <Link href="/pazar/belezhka" className="press mt-4 flex min-h-[76px] items-center gap-3 rounded-[24px] bg-honey px-3 py-2">
    <Tile icon="camera" tint="bg-white text-honey-ink" />
    <TwoLines title="Снимай касова бележка" note={<span className="text-honey-ink">Чета продуктите, цените и датата</span>} />
    <Icon name="down" size={20} weight={2.6} className="-rotate-90 text-honey-ink" />
  </Link>
)
