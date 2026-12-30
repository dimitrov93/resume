import { bigMoney, isIn, isYear, monthTitle, type Period } from '@/lib/bills'

const HEIGHT = 132
const SHORT = ['яну', 'фев', 'мар', 'апр', 'май', 'юн', 'юл', 'авг', 'сеп', 'окт', 'ное', 'дек']

type Props = { months: { month: string; sum: number; partial: boolean }[]; picked: Period; onPick: (month: string) => void }

/** The twelve months of a year, all in sight. */
export function BillBars({ months, picked, onPick }: Props) {
  const top = Math.max(...months.map((m) => m.sum), 1)
  return (
    <div role="group" aria-label="Месеци" className="mt-2 grid grid-cols-12">
      {months.map(({ month, sum, partial }, i) => {
        const on = !isYear(picked) && isIn(picked, month)
        const [bar, line] = partial ? (on ? ['#c98a14', '#f5b82e'] : ['#eab64a', '#ffebc0']) : []
        return (
          <button key={month} aria-pressed={on} aria-label={`${monthTitle(month)}, ${sum ? bigMoney(sum) : 'няма'}`} onClick={() => onPick(month)} className={`flex h-[166px] min-w-0 flex-col items-center justify-end rounded-lg text-[13px] leading-[26px] ${on ? 'font-black' : 'text-soft'}`}>
            <span
              className={`mb-[3px] w-[72%] max-w-6 transition-[height] duration-300 ease-out motion-reduce:transition-none ${sum ? `rounded-t-[7px] rounded-b-[3px] ${on ? 'bg-pine' : 'bg-leaf/40'}` : `rounded-[7px] border-2 border-dashed ${on ? 'border-pine' : 'border-line'}`}`}
              style={{ height: sum ? Math.max(8, (sum / top) * HEIGHT) : 12, ...(sum && bar && { background: `repeating-linear-gradient(135deg, ${bar} 0 4px, ${line} 4px 8px)` }) }}
            />
            {SHORT[i]}
          </button>
        )
      })}
    </div>
  )
}
