import type { Aisle, ListId } from './types'

const startsAny = (text: string, stems: string[]) => {
  const words = text.toLowerCase().split(/[^а-яa-z0-9]+/)
  return stems.some((s) => words.some((w) => w.startsWith(s)))
}

export function guessList(title: string): ListId {
  if (startsAny(title, ['масло', 'гуми', 'винетк', 'кола', 'колата', 'сервиз', 'audi', 'ауди', 'a6', 'а6', 'накладк', 'гражданск'])) return 'cars'
  if (startsAny(title, ['пране', 'чист', 'пазар', 'подред', 'изхвър', 'плащан', 'плати', 'боклук', 'глад', 'списък'])) return 'home'
  return 'house'
}

export function guessAisle(name: string): Aisle {
  if (startsAny(name, ['домат', 'лимон', 'краставиц', 'ябълк', 'банан', 'картоф', 'лук', 'чушк', 'морков', 'салат', 'портокал', 'чесън', 'мандарин', 'гъби'])) return 'produce'
  if (startsAny(name, ['мляко', 'кисело', 'прясно', 'сирене', 'кашкавал', 'яйца', 'масло', 'месо', 'пиле', 'кайма', 'шунка', 'риба', 'йогурт', 'салам', 'извара'])) return 'fridge'
  if (startsAny(name, ['кафе', 'хляб', 'ориз', 'захар', 'брашно', 'олио', 'сол', 'паста', 'макарон', 'вода', 'чай', 'леща', 'боб', 'оцет', 'зехтин'])) return 'pantry'
  if (startsAny(name, ['крушк', 'таблетк', 'препарат', 'салфетк', 'хартия', 'прах', 'омекотител', 'сапун', 'торби', 'батерии', 'шампоан', 'гъба'])) return 'home'
  return 'other'
}
