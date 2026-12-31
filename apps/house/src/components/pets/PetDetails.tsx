'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { CARE_LOOK, MEDICINE_LOOK } from '@/components/pets/care'
import { CareSheet, MedicineSheet, NewCareSheet, PickEntry, StopSheet, WeightSheet, type NewEntry } from '@/components/pets/CareSheets'
import { FoodCard, FoodSheet } from '@/components/pets/FoodCard'
import { FoodHistory } from '@/components/pets/FoodHistory'
import { PassportSheet } from '@/components/pets/PassportSheet'
import { PetPhotoSheet } from '@/components/pets/PetPhotoSheet'
import { PetSheet } from '@/components/pets/PetSheet'
import { PetView } from '@/components/pets/PetView'
import { Weights } from '@/components/pets/Weights'
import { BackLink, Tile, TwoLines, confirmDelete } from '@/components/ui'
import { clock, shortDate } from '@/lib/dates'
import { PETS, aboutPet, careOf, courseDay, doseOf, dueTone, isRunning, kilos, notWritten, showChip, slotsOf, weightsOf, whenDue } from '@/lib/pets'
import { useStore } from '@/lib/store'
import type { Pet } from '@/lib/types'
import { usePets } from '@/lib/usePets'

const TONES = { late: 'bg-coral-tint text-coral-ink', soon: 'bg-honey', ok: 'bg-chip' }
const SHOWN = 8
type Open = 'pick' | 'edit' | 'photo' | 'passport' | NewEntry | { care: string } | { course: string } | { food: string }

/** Everything about one pet. */
export function PetDetails({ pet }: { pet: Pet }) {
  const { data, me, remove } = useStore()
  const { giveDose } = usePets()
  const [sheet, setSheet] = useState<Open | null>(null)
  const [all, setAll] = useState(false)
  const [allFood, setAllFood] = useState(false)
  const close = () => setSheet(null)
  const who = (id: string | null) => (id === me ? 'аз' : (data.members.find((m) => m.user_id === id)?.name ?? ''))

  const care = careOf(data, pet.id)
  const missingCare = notWritten(data, pet)
  const courses = data.pet_courses.filter((c) => c.pet_id === pet.id && isRunning(c))
  const weights = weightsOf(data, pet.id)
  const log = data.pet_log.filter((l) => l.pet_id === pet.id)
  const fish = pet.kind === 'fish'
  const facts = [['Роден ден', pet.born && shortDate(pet.born)], ['Чип', showChip(pet.chip)], ['Хранене', pet.food], ['Алергии', pet.allergy], ['Ветеринар', pet.vet || pet.vet_phone]] as const
  const missing = facts.filter(([k, v]) => !v && !(fish && k === 'Чип')).map(([k]) => k.toLowerCase())
  const known = facts.slice(0, 4).filter(([, v]) => v)
  const phone = pet.vet_phone.replace(/[^\d+]/g, '')
  const openCare = sheet && typeof sheet === 'object' && 'care' in sheet && care.find((c) => c.id === sheet.care)
  const openCourse = sheet && typeof sheet === 'object' && 'course' in sheet && courses.find((c) => c.id === sheet.course)
  const openFood = sheet && typeof sheet === 'object' && 'food' in sheet && data.pet_food.find((f) => f.id === sheet.food)

  return (
    <main className="page pt-0!">
      <div className="relative -mx-[18px] h-[300px] overflow-hidden bg-mist">
        <PetView pet={pet} petting drawingClass="bottom-7 h-[185px]" />
        {/* Keeps the name readable on any photo. */}
        {pet.photo && <div aria-hidden className="absolute inset-x-0 top-0 h-[170px] bg-linear-to-b from-ink/90 via-ink/60 to-transparent" />}
        <div className="absolute inset-x-[18px] flex items-start gap-3" style={{ top: 'calc(env(safe-area-inset-top) + 20px)' }}>
          <BackLink href="/dom/lyubimtsi" />
          <div className={`min-w-0 flex-1 ${pet.photo ? 'text-white' : ''}`}>
            <h1 className="truncate">{pet.name}</h1>
            <p className="text-[16px] leading-5 font-extrabold">{aboutPet(pet)}</p>
          </div>
          <button aria-label="Промени данните" onClick={() => setSheet('edit')} className="press grid size-12 shrink-0 place-items-center rounded-[18px] bg-white text-pine"><Icon name="pencil" /></button>
        </div>
        <button aria-label="Смени снимката" onClick={() => setSheet('photo')} className="press absolute right-[18px] bottom-9 grid size-11 place-items-center rounded-[16px] bg-white text-pine"><Icon name="camera" size={22} /></button>
      </div>

      <div className="relative -mx-[18px] -mt-6 grid grid-cols-[minmax(0,1fr)] gap-3 rounded-t-[28px] bg-ground px-[18px] pt-4">
        {courses.map((c) => (
          <section key={c.id} className="card p-4">
            <div className="flex items-center gap-3">
              <Tile {...MEDICINE_LOOK} />
              <TwoLines title={c.name} note={[c.dose, courseDay(c)].filter(Boolean).join(', ')} />
              <button aria-label={`Още за ${c.name}`} onClick={() => setSheet({ course: c.id })} className="press -mr-2 grid size-11 shrink-0 place-items-center"><Icon name="dots" weight={3.4} /></button>
            </div>
            <div className={`mt-3 grid gap-2.5 ${c.times === 2 ? 'grid-cols-2' : ''}`}>
              {slotsOf(c).map((label, slot) => {
                const given = doseOf(data.pet_doses, c.id, slot)
                return (
                  <button key={label} aria-pressed={!!given} onClick={() => void giveDose(c, slot)} className={`press flex min-h-[60px] items-center gap-2.5 rounded-[18px] px-3.5 py-2 text-left font-black ${given ? 'bg-leaf-tint text-leaf-ink' : 'bg-honey-tint text-honey-ink'}`}>
                    <span className={`grid size-[26px] shrink-0 place-items-center rounded-full border-[2.5px] ${given ? 'border-leaf-ink bg-leaf-ink text-white' : 'border-current'}`}>{given && <Icon name="check" size={16} weight={3.6} className="pop" />}</span>
                    <span className="min-w-0">{label}<span className="block truncate text-[14px] leading-[18px] font-semibold">{given ? [who(given.given_by), clock(given.given_at)].filter(Boolean).join(', ') : 'още не'}</span></span>
                  </button>
                )
              })}
            </div>
          </section>
        ))}

        {!pet.chip && PETS[pet.kind].passport && (
          <button onClick={() => setSheet('passport')} className="press flex w-full items-center gap-3 rounded-[24px] bg-mist p-3.5 text-left text-pine">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white"><Icon name="camera" size={24} /></span>
            <TwoLines title="Снимай паспорта" note="Ваксините, датите и чипът се попълват сами." />
          </button>
        )}

        {care.length || missingCare.length ? (
          <section className="card px-4 pt-4 pb-1.5">
            <h2>{missingCare.length ? 'Ваксини и капки' : 'Предстои'}</h2>
            <ul className="mt-1 divide-y-2 divide-ground">
              {care.map((c) => (
                <li key={c.id}>
                  <button onClick={() => setSheet({ care: c.id })} className="press flex min-h-16 w-full items-center gap-3 py-2 text-left">
                    <Tile {...CARE_LOOK[c.kind]} />
                    <TwoLines title={c.name} note={shortDate(c.due)} />
                    <span className={`max-w-[42%] shrink-0 rounded-[13px] px-3 py-1.5 text-center text-[15px] leading-5 font-extrabold ${TONES[dueTone(c.due)]}`}>{whenDue(c.due)}</span>
                  </button>
                </li>
              ))}
              {missingCare.map(({ kind, title }) => (
                <li key={kind}>
                  <button onClick={() => setSheet(kind)} className="press flex min-h-16 w-full items-center gap-3 py-2 text-left">
                    <Tile {...CARE_LOOK[kind]} />
                    <TwoLines title={title} note="Кога беше последно?" />
                    <span className="shrink-0 rounded-[13px] bg-mist px-3 py-1.5 text-[15px] leading-5 font-extrabold text-pine">Добави</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <p className="card p-4 text-soft">Няма предстоящи срокове. Запиши последния преглед, капки или хапче и ще напомня за следващите.</p>
        )}

        {!fish && (
          <section className="card p-4">
            <div className="flex items-end justify-between gap-3">
              <div><h2>Килограми</h2>{weights.length > 0 && <p><b className="text-[34px] leading-[38px] font-black tabular-nums">{kilos(weights.at(-1)!.kg)}</b> кг</p>}</div>
              <button onClick={() => setSheet('weight')} className="soft-btn h-11 px-4 text-[16px]">Премери</button>
            </div>
            {weights.length > 1 ? <Weights weights={weights} /> : <p className="note mt-1.5">След второто мерене тук има графика.</p>}
          </section>
        )}

        <FoodCard pet={pet} onNew={() => setSheet('food')} onOpen={(food) => setSheet({ food })} onAll={() => setAllFood(true)} />

        {(pet.vet || phone) && (
          <div className="card flex min-h-[76px] items-center gap-3 px-4 py-2">
            <Tile {...CARE_LOOK.visit} />
            <TwoLines title={pet.vet || 'Ветеринар'} note={pet.vet_phone} />
            {phone && <a href={`tel:${phone}`} className="soft-btn grid h-11 shrink-0 place-items-center px-4 text-[15px]">Обади се</a>}
          </div>
        )}

        <section className="card p-4">
          <h2>За {pet.name}</h2>
          <dl>
            {known.map(([k, v]) => <div key={k} className="flex min-h-10 items-center justify-between gap-4"><dt className="shrink-0 text-soft">{k}</dt><dd className="min-w-0 text-right font-extrabold break-words select-text">{v}</dd></div>)}
          </dl>
          {missing.length > 0 && <button onClick={() => setSheet('edit')} className="mt-1 min-h-11 text-left font-extrabold text-pine">Допиши {missing.join(', ')}</button>}
          {pet.chip && <button onClick={() => setSheet('passport')} className="flex min-h-11 items-center gap-2 text-left font-extrabold text-pine"><Icon name="camera" size={20} />Прочети пак от паспорта</button>}
        </section>

        <section className="card p-4">
          <h2>Какво е правено</h2>
          {log.length ? (
            <ul>
              {(all ? log : log.slice(0, SHOWN)).map((l) => (
                <li key={l.id} className="flex min-h-14 items-center gap-3.5 py-1.5">
                  <span className="w-[84px] shrink-0 text-soft">{shortDate(l.happened_on)}</span>
                  <TwoLines title={l.what} note={who(l.done_by)} />
                  <button aria-label={`Изтрий: ${l.what}, ${shortDate(l.happened_on)}`} onClick={() => confirmDelete('Да го махна ли от историята?') && void remove('pet_log', l.id)} className="press -mr-2 grid size-11 shrink-0 place-items-center text-soft"><Icon name="close" size={18} /></button>
                </li>
              ))}
            </ul>
          ) : <p className="mt-1 text-soft">Записаното остава тук.</p>}
          {!all && log.length > SHOWN && <button onClick={() => setAll(true)} className="min-h-11 font-extrabold text-pine">Още {log.length - SHOWN}</button>}
        </section>
      </div>

      <div className="foot"><button className="main-btn" onClick={() => setSheet('pick')}>Запиши</button></div>

      {sheet === 'pick' && <PickEntry pet={pet} onPick={setSheet} onClose={close} />}
      {sheet === 'edit' && <PetSheet pet={pet} onClose={close} />}
      {sheet === 'photo' && <PetPhotoSheet pet={pet} onClose={close} />}
      {sheet === 'passport' && <PassportSheet pet={pet} onClose={close} />}
      {sheet === 'medicine' && <MedicineSheet pet={pet} onClose={close} />}
      {/* Before the sheets that open over it. */}
      {allFood && <FoodHistory pet={pet} onNew={() => setSheet('food')} onOpen={(food) => setSheet({ food })} onClose={() => setAllFood(false)} />}
      {sheet === 'food' && <FoodSheet pet={pet} onClose={close} />}
      {openFood && <FoodSheet key={openFood.id} pet={pet} food={openFood} onClose={close} />}
      {sheet === 'weight' && <WeightSheet pet={pet} onClose={close} />}
      {(sheet === 'vaccine' || sheet === 'drops' || sheet === 'pill' || sheet === 'visit' || sheet === 'grooming') && <NewCareSheet pet={pet} kind={sheet} onClose={close} />}
      {openCare && <CareSheet key={openCare.id} care={openCare} onClose={close} />}
      {openCourse && <StopSheet course={openCourse} onClose={close} />}
    </main>
  )
}
