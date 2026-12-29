const CYRILLIC = 'АВЕКМНОРСТУХ'
const LATIN = 'ABEKMHOPCTYX'

/** "св 1234 ав" -> "CB1234AB": Bulgarian plates use only letters that look the same in both alphabets. */
export const cleanPlate = (text: string) =>
  [...text.toUpperCase()].map((c) => LATIN[CYRILLIC.indexOf(c)] ?? c).join('').replace(/[^A-Z0-9]/g, '').slice(0, 12)

/** "CB1234AB" -> "CB 1234 AB", as on the car; other kinds of plates stay as they are. */
export const showPlate = (plate: string) => plate.replace(/^([A-Z]{1,2})(\d{4})([A-Z]{1,2})$/, '$1 $2 $3')

/** A VIN has 17 characters, without I, O and Q. */
export const isVin = (vin: string) => /^[A-HJ-NPR-Z0-9]{17}$/.test(vin)
export const cleanVin = (text: string) => text.toUpperCase().replace(/[^A-Z0-9]/g, '')
