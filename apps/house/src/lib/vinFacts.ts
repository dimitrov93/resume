import { knownCar, vinYear, wholeVin } from './vin.ts'

const DE = 'Германия'
/** The first three characters: who made the car and in which country the maker is registered. */
const MAKERS: Record<string, [string, string]> = {
  WAU: ['Audi', DE], WUA: ['Audi Sport', DE], WA1: ['Audi', DE], TRU: ['Audi', 'Унгария'],
  WVW: ['Volkswagen', DE], WVG: ['Volkswagen', DE], WV1: ['Volkswagen, лекотоварни', DE], WV2: ['Volkswagen, лекотоварни', DE],
  TMB: ['Skoda', 'Чехия'], WP0: ['Porsche', DE], WP1: ['Porsche', DE],
  WBY: ['BMW', DE], WDB: ['Mercedes-Benz', DE], WDD: ['Mercedes-Benz', DE], WDC: ['Mercedes-Benz', DE], W1K: ['Mercedes-Benz', DE], W1N: ['Mercedes-Benz', DE], WME: ['smart', DE],
  W0L: ['Opel', DE], W0V: ['Opel', DE], WF0: ['Ford', DE],
  VF1: ['Renault', 'Франция'], VF3: ['Peugeot', 'Франция'], VR3: ['Peugeot', 'Франция'], VF7: ['Citroën', 'Франция'], VR7: ['Citroën', 'Франция'], VR1: ['DS', 'Франция'], UU1: ['Dacia', 'Румъния'],
  ZFA: ['Fiat', 'Италия'], ZAR: ['Alfa Romeo', 'Италия'], ZLA: ['Lancia', 'Италия'],
  YV1: ['Volvo', 'Швеция'], YS3: ['Saab', 'Швеция'], SAL: ['Land Rover', 'Великобритания'], SAJ: ['Jaguar', 'Великобритания'],
  VNK: ['Toyota', 'Франция'], SB1: ['Toyota', 'Великобритания'], NMT: ['Toyota', 'Турция'], JTD: ['Toyota', 'Япония'], JTM: ['Toyota', 'Япония'], JTH: ['Lexus', 'Япония'],
  JMZ: ['Mazda', 'Япония'], JN1: ['Nissan', 'Япония'], SJN: ['Nissan', 'Великобритания'], VSK: ['Nissan', 'Испания'], JHM: ['Honda', 'Япония'], SHH: ['Honda', 'Великобритания'],
  JF1: ['Subaru', 'Япония'], JS2: ['Suzuki', 'Япония'], TSM: ['Suzuki', 'Унгария'], JMB: ['Mitsubishi', 'Япония'],
  TMA: ['Hyundai', 'Чехия'], KMH: ['Hyundai', 'Южна Корея'], U5Y: ['Kia', 'Словакия'], KNA: ['Kia', 'Южна Корея'], KNE: ['Kia', 'Южна Корея'],
  '5YJ': ['Tesla', 'САЩ'], LRW: ['Tesla', 'Китай'], XP7: ['Tesla', DE],
}

/** The eleventh character, only of the makers that all use this list. Letters that mean two plants are left out. */
const WITH_PLANT = /^(WAU|WUA|TRU|WVW|WVG|WV1|WV2)/
const PLANTS: Record<string, string> = {
  A: 'Инголщат, Германия', B: 'Брюксел, Белгия', D: 'Братислава, Словакия', E: 'Емден, Германия', H: 'Хановер, Германия', K: 'Оснабрюк, Германия',
  M: 'Пуебла, Мексико', N: 'Некарсулм, Германия', R: 'Марторел, Испания', U: 'Уитенхаге, Южна Африка', W: 'Волфсбург, Германия',
  X: 'Познан, Полша', Y: 'Памплона, Испания', 1: 'Гьор, Унгария',
}

/** Everything that is written in the VIN itself, without asking anybody. */
export function vinFacts(text: string): [string, string][] {
  const vin = wholeVin(text)
  if (!vin) return []
  const maker = MAKERS[vin.slice(0, 3)]
  const car = knownCar(vin)
  const rows: [string, string | number | null | undefined][] = [
    ['Производител', maker?.join(', ')],
    ['Модел', car && [car.model, car.generation].filter(Boolean).join(' ')],
    ['Код на модела', car && vin.slice(6, 8)],
    ['Моделна година', vinYear(vin)],
    ['Завод', WITH_PLANT.test(vin) ? PLANTS[vin[10]] : null],
    ['Сериен номер', vin.slice(11)],
  ]
  return rows.flatMap(([k, v]) => (v ? [[k, String(v)] as [string, string]] : []))
}
