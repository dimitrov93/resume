import type { CarFacts } from './carFacts'
import type { CarPapers } from './carPaper'
import type { Chain } from './catalog'
import type { RowProduct } from './taskRows'
import type { PriceUpdate } from './summary'
import { many } from './text.ts'
import type { Unit } from './units'

export type ListId = 'house' | 'home' | 'cars'
export type Repeat = 'week' | 'month' | 'quarter' | 'half' | 'year'
export type Aisle = 'produce' | 'fridge' | 'pantry' | 'home' | 'other'
export type Shelf = 'sizes' | 'people'
export type Trade = 'cars' | 'heating' | 'plumbing' | 'electric' | 'cooling' | 'appliances' | 'repairs' | 'roof' | 'windows' | 'furniture' | 'locks' | 'garden' | 'computers' | 'other'
export type Paint = 'light' | 'red' | 'blue' | 'dark' | 'amber'

export type Member = { user_id: string; household_id: string; name: string; avatar_url: string; /** An owner invites and removes people. */ role: 'owner' | 'member' }
export type Task = {
  id: string
  title: string
  note: string
  list: ListId
  due: string | null
  assignee: string | null
  repeat: Repeat | null
  /** Hours of the day it is due, as "18:00" or "18:00:00". */
  remind: string[]
  last_done: string | null
  done_at: string | null
}
/** One row of a task that is a list. */
export type TaskRow = {
  id: string
  task_id: string
  title: string
  position: number
  done: boolean
  /** The product in Пазар; null for plain text and for what was taken out of there. */
  shopping_id: string | null
  product: RowProduct | null
  /** The next time of a list that repeats: its products go in Пазар the day before. */
  waiting: boolean
}
/** What a person chooses about a task. */
export type TaskFields = Omit<Task, 'id' | 'last_done' | 'done_at'>
/** A product with an amount, on a shopping list or in a recipe. */
export type Item = {
  id: string
  name: string
  qty: string
  aisle: Aisle
  amount: number
  unit: Unit
  /** For 1 piece, 1 kg or 1 l; null when not known. */
  price: number | null
  /** Where the price is from, see source.ts. */
  price_from?: string | null
  product_key: string | null
  chains: string[]
}
export type ShoppingItem = Item & { /** Where it will be bought; null = anywhere. */ store?: Chain | null; in_cart: boolean; bought_at: string | null; list_id: string | null; trip_id: string | null; /** For the whole row, from a receipt. */ paid?: number | null }
export type RecipeItem = Item & { recipe_id: string }
export type Recipe = { id: string; name: string; servings: number; notes: string; meal: Meal | null }
/** A recipe is saved from the first moment, so products can be added at once; the name can come later. */
export const UNNAMED = 'Нова рецепта'
export const portions = (n: number) => many(n, 'порция', 'порции')
export type Meal = 'breakfast' | 'lunch' | 'snack' | 'dinner'
/** One finished shopping. */
export type Trip = { id: string; name: string; finished_at: string; items: number; total: number | null; /** Paths of the photos of the receipt, when it came from one. */ receipt: string[] }
export type ShoppingList = { id: string; name: string }
type ProductSetting = { id: string; product_key: string; unit: Unit; price: number | null }
/** A free photo from Wikimedia Commons; `by` has the author and the license, which have to be shown. */
export type WebPhoto = { url: string; page: string; by: string }
/** `path` is the household's own photo, `drawn` is the drawing. */
export type CarPhoto = WebPhoto | { path: string } | { drawn: true }
export type Car = {
  id: string
  name: string
  info: string
  paint: Paint
  km: number | null
  oil_due_km: number | null
  oil_interval_km: number
  vignette_due: string | null
  insurance_due: string | null
  inspection_due: string | null
  /** The full insurance; most cars have none. */
  casco_due: string | null
  tires: string
  oil_spec: string
  spare_tires: string
  plate: string
  vin: string
  engine: string
  power_hp: number | null
  /** The drawing is shown while a person has not chosen one. */
  photo: CarPhoto | null
  /** What the official check said last; null when it was not asked. */
  vignette_found: boolean | null
  vignette_checked_at: string | null
  /** The technical data of the model; null until it is asked for. */
  facts: CarFacts | null
  /** What was read from its papers. */
  papers: CarPapers
  position: number
}
export type PetKind = 'dog' | 'cat' | 'bunny' | 'hamster' | 'guinea' | 'ferret' | 'parrot' | 'canary' | 'fish' | 'turtle' | 'lizard' | 'snake' | 'hedgehog' | 'chicken' | 'duck' | 'goat' | 'horse' | 'other'
export type Coat = 'ginger' | 'brown' | 'black' | 'white' | 'grey' | 'sand' | 'green' | 'blue' | 'red' | 'yellow' | 'orange' | 'olive'
export type CareKind = 'vaccine' | 'drops' | 'pill' | 'visit' | 'grooming'
export type Pet = {
  id: string
  name: string
  kind: PetKind
  coat: Coat
  breed: string
  born: string | null
  chip: string
  food: string
  allergy: string
  vet: string
  vet_phone: string
  /** The household's own photo; null is the drawing. */
  photo: { path: string } | null
  position: number
}
/** What a pet needs, with the day it is needed again; `due` is null when it is not. */
export type PetCare = { id: string; pet_id: string; kind: CareKind; name: string; note: string; last_on: string; every_months: number; due: string | null }
/** A medicine, `times` a day from `starts_on` to `ends_on`. */
export type PetCourse = { id: string; pet_id: string; name: string; dose: string; times: number; starts_on: string; ends_on: string }
/** One given dose; `slot` is which one of the day, from 0. */
export type PetDose = { id: string; course_id: string; day: string; slot: number; given_by: string | null; given_at: string }
/** What was done; a weighing has `kg`. */
export type PetLog = { id: string; pet_id: string; happened_on: string; what: string; kg: number | null; done_by: string | null }
/** Food that was bought: `price` in euro and `kg` are for all of it, null when not known. */
export type PetFood = { id: string; pet_id: string; name: string; bought_on: string; kg: number | null; price: number | null }
export type KidCut = 'tails' | 'short' | 'long' | 'curly'
export type KidHair = 'brown' | 'black' | 'blond' | 'red'
export type KidSkin = 'light' | 'tan' | 'dark'
export type KidShirt = 'coral' | 'sky' | 'leaf' | 'plum'
export type Allergy = { name: string; /** What happens. */ signs: string; /** What the family does then. */ help: string }
export type Kid = {
  id: string
  name: string
  born: string | null
  /** The kindergarten or the class. */
  place: string
  cut: KidCut
  hair: KidHair
  skin: KidSkin
  shirt: KidShirt
  blood: string
  allergies: Allergy[]
  sizes: { clothes?: string; shoes?: string; hat?: string }
  bag: { name: string; packed: boolean }[]
  /** The day of every given vaccine by its key in kids.ts; "" when the day is not known. */
  vaccines: Record<string, string>
  position: number
}
export type Activity = 'swim' | 'ball' | 'dance' | 'lang' | 'music' | 'art' | 'lesson' | 'other'
export type MemoryKind = 'word' | 'steps' | 'tooth' | 'lost' | 'funny' | 'other'
export type KidRole = 'doctor' | 'teacher' | 'coach' | 'tutor' | 'sitter' | 'family' | 'other'
/** One day of an activity that is not like the others. */
export type PlanChange = { off?: boolean; who?: string; back?: string }
/** What is written for a child; what each kind uses is in 0035_kids.sql. */
export type KidItem = {
  id: string
  /** Null is for all children. */
  kid_id: string | null
  kind: 'plan' | 'visit' | 'event' | 'course' | 'measure' | 'fee' | 'memory' | 'person'
  title: string
  note: string
  day: string | null
  at: string | null
  until: string | null
  days: number[]
  hours: string[]
  remind: number | null
  who: string
  done: boolean
  data: {
    activity?: Activity
    ends?: string
    place?: string
    /** Who brings the child back. */
    back?: string
    changes?: Record<string, PlanChange>
    why?: string
    phone?: string
    questions?: { text: string; asked: boolean }[]
    cm?: number | null
    kg?: number | null
    amount?: number
    memory?: MemoryKind
    photo?: { path: string } | null
    role?: KidRole
  }
}
export type KidDose = { id: string; item_id: string; day: string; slot: number; given_by: string | null; given_at: string }
export type RulePaper = 'insurance_due' | 'casco_due' | 'inspection_due' | 'vignette_due'
/** When to say that something runs out: for everything (`all`) or for one paper of a car. */
export type ReminderRule = { id: string; car_id: string | null; what: RulePaper | 'all'; days: number[]; hour: number; again: boolean; member: string | null }
export type CarLog = { id: string; car_id: string; happened_on: string; what: string; km: number | null }
export type Note = { id: string; shelf: Shelf; title: string; value: string; phone: string; /** What a repairer does. */ trade?: Trade | null }
/** One payment: `month` is the first day of the month it is for. */
/** A bill that is the same every month; the database writes its payments up to `filled_to` (0028_monthly_bills.sql). */
export type MonthlyBill = { id: string; name: string; subscription: boolean; amount: number; filled_to: string }
export type Bill = { id: string; name: string; subscription: boolean; month: string; amount: number }
export type Doc = {
  id: string
  household_id: string
  title: string
  path: string
  mime: string
  size: number
  expires_on: string | null
}

export type Tables = {
  members: Member
  tasks: Task
  task_rows: TaskRow
  shopping: ShoppingItem
  shopping_lists: ShoppingList
  product_settings: ProductSetting
  shopping_trips: Trip
  recipes: Recipe
  recipe_items: RecipeItem
  price_updates: PriceUpdate
  cars: Car
  car_log: CarLog
  reminder_rules: ReminderRule
  pets: Pet
  pet_care: PetCare
  pet_courses: PetCourse
  pet_doses: PetDose
  pet_log: PetLog
  pet_food: PetFood
  kids: Kid
  kid_items: KidItem
  kid_doses: KidDose
  notes: Note
  bills: Bill
  monthly_bills: MonthlyBill
  documents: Doc
}
export type TableName = keyof Tables

export const LISTS: Record<ListId, string> = { house: 'Къща', home: 'Домакинство', cars: 'Гараж' }
export const MEALS: Record<Meal, string> = { breakfast: 'Закуска', lunch: 'Обяд', snack: 'Следобедна', dinner: 'Вечеря' }
export const REPEATS: Record<Repeat, string> = {
  week: 'Седмица',
  month: 'Месец',
  quarter: '3 месеца',
  half: '6 месеца',
  year: 'Година',
}
export const AISLES: Record<Aisle, string> = {
  produce: 'Плод и зеленчук',
  fridge: 'Хладилник',
  pantry: 'Шкаф',
  home: 'За къщата',
  other: 'Друго',
}
