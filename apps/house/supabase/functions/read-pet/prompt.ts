const maybe = (type: string, description?: string) => ({ type: [type, 'null'], ...(description && { description }) })

const properties = {
  is_pet_paper: { type: 'boolean' },
  kind: { type: ['string', 'null'], enum: ['dog', 'cat', 'bunny', 'other', null] },
  breed: maybe('string', 'In Bulgarian, small letters'),
  born: maybe('string', 'YYYY-MM-DD'),
  chip: maybe('string', '15 digits'),
  given: {
    type: 'array',
    items: {
      type: 'object',
      additionalProperties: false,
      required: ['what', 'product', 'on', 'until'],
      properties: {
        what: { type: 'string', enum: ['rabies', 'combined', 'other_vaccine', 'worms', 'ticks_drops', 'ticks_pill'] },
        product: maybe('string', 'The name on the sticker'),
        on: maybe('string', 'YYYY-MM-DD, the day it was given'),
        until: maybe('string', 'YYYY-MM-DD, "valid until", only when it is written'),
      },
    },
  },
}
/** The app has the same shape as `PetReading` in src/lib/petPaper.ts. */
export const SCHEMA = { type: 'object', additionalProperties: false, required: Object.keys(properties), properties }

export const PROMPT = `These are photos of pages of the passport or the vaccination booklet of one pet in Bulgaria. The labels are in Bulgarian and English; the rows are filled with stickers of the products, stamps and handwriting.

Copy only what is on the pages about the animal. When something is missing or can't be read, use null; never guess a date. Never repeat names, addresses, phones or anything else about people, neither of the owner nor of the vet. If the photos show no such paper, set is_pet_paper to false, given to an empty list and everything else to null.

- kind: dog, cat, bunny (a rabbit) or other. breed: as written; "смесена порода" for a mix.
- chip: the number of the microchip (transponder), exactly 15 digits, also when it is only on a sticker with a barcode.
- given: one entry for every filled row, also the old ones. Skip empty rows.
  - Bulgarian dates are day, month, year. A row can have the day it was given, "valid from" and "valid until": on is the first, until is the last one. A date of manufacture or expiry of the product (EXP) on the sticker is neither.
  - rabies: the pages "Vaccination against rabies", "Ваксинация срещу бяс". combined: distemper, parvovirus, hepatitis, leptospirosis, cat flu and the like, one or more together. other_vaccine: any other, such as kennel cough or leukaemia alone.
  - worms: treatment against Echinococcus or other worms. ticks_drops: a spot-on, spray or collar against ticks and fleas. ticks_pill: a tablet against ticks and fleas.`
