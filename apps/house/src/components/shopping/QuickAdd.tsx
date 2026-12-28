import { Icon } from '@/components/Icon'
import { Loading } from '@/components/ui'
import { unitOf } from '@/lib/catalog'
import { useCounts, type Target } from '@/lib/useCounts'
import { useOften } from '@/lib/useOften'
import { useProductSettings } from '@/lib/useProductSettings'
import { more } from '@/lib/units'

/** What the household buys most, one tap each. */
export function QuickAdd({ target, center = false }: { target: Target; center?: boolean }) {
  const often = useOften()
  const { rowOf, setAmount } = useCounts(target)
  const { settle } = useProductSettings()
  if (!often) return <Loading className={center ? 'h-[208px]' : 'h-[154px]'} />
  return (
    <div className={`flex flex-wrap gap-2 ${center ? 'justify-center' : ''}`}>
      {often.map(({ product, aisle }) => {
        const on = !!rowOf(product.key)
        const { unit } = settle(product.key, unitOf(product), null)
        return (
          <button key={product.key} aria-pressed={on} onClick={() => setAmount(product, on ? 0 : more(0, unit), aisle, unit, null)} className="press flex min-h-[46px] max-w-full items-center gap-1.5 rounded-2xl bg-white py-1.5 pr-4 pl-3 text-left text-[16px] leading-5 font-extrabold aria-pressed:bg-pine aria-pressed:text-white">
            <Icon name={on ? 'check' : 'plus'} size={18} weight={3} className={`shrink-0 ${on ? 'pop' : 'text-pine'}`} />
            <span className="min-w-0 break-words">{product.title}</span>
          </button>
        )
      })}
    </div>
  )
}
