const maybe = (type: string, description?: string) => ({ type: [type, 'null'], ...(description && { description }) })

const properties = {
  is_car_paper: { type: 'boolean' },
  make: maybe('string', 'Such as "Audi"'),
  model: maybe('string', 'Such as "A6"'),
  first_registered: maybe('string', 'YYYY-MM-DD'),
  plate: maybe('string'),
  vin: maybe('string', '17 characters'),
  engine_cc: maybe('number'),
  power_kw: maybe('number'),
  fuel: { type: ['string', 'null'], enum: ['diesel', 'petrol', 'lpg', 'cng', 'hybrid', 'electric', null] },
  paint: { type: ['string', 'null'], enum: ['light', 'dark', 'red', 'blue', 'amber', null] },
  color: maybe('string', 'The colour in Bulgarian, small letters'),
  euro: maybe('string', 'Such as "Euro 5"'),
  seats: maybe('number', 'All seats, with the one of the driver'),
  weight_kg: maybe('number'),
  max_weight_kg: maybe('number'),
  reg_number: maybe('string', 'Number of the registration certificate'),
  insurance_until: maybe('string', 'YYYY-MM-DD, only when it is printed or written'),
  has_insurance: { type: 'boolean', description: 'A photo shows the policy, the control slip or the sticker of the compulsory insurance' },
  insurer: maybe('string', 'The company of the compulsory insurance'),
  policy_number: maybe('string', 'Number of the compulsory insurance policy'),
  sticker_number: maybe('string', 'Printed number of its sticker'),
  casco_until: maybe('string', 'YYYY-MM-DD'),
  casco_insurer: maybe('string'),
  casco_number: maybe('string'),
  inspection_until: maybe('string', 'YYYY-MM-DD'),
  inspection_km: maybe('number', 'The kilometres written at the inspection'),
}
/** With `insurance_holes` from HOLES the app has the same shape as `CarReading` in src/lib/carPaper.ts. */
export const SCHEMA = { type: 'object', additionalProperties: false, required: Object.keys(properties), properties }

export const PROMPT = `These are photos of the papers of one car in Bulgaria, one or more of:
- a registration certificate ("свидетелство за регистрация", "малък талон", "голям талон"); the small one has two sides;
- the compulsory liability insurance ("Гражданска отговорност"): the policy, its control slip ("контролен талон") or the sticker from the windscreen ("Застраховка Гражданска отговорност", with a map and "BG");
- a full insurance ("Каско");
- a yearly technical inspection ("технически преглед", "удостоверение за техническа изправност").

Copy only what is on the papers about the car. When something is missing, is only stars (***) or can't be read, use null; never fill it in from what you know about such cars. Never repeat names, addresses, personal numbers or anything else about people. Another paper can be seen in part behind the one that is photographed; use from it only what is whole and clear. The control slip of a driving licence is not a paper of the car. If the photos show no paper of a car, set is_car_paper to false and everything else to null.

The registration certificate has the EU codes:
- A: plate. In Latin letters, without spaces. E: vin, exactly 17 characters. It never has the letters I, O and Q.
- B: first_registered. Bulgarian papers print day, month, year. (I) is the date of this certificate; do not use it.
- D.1: make, often together with the model ("AUDI A 6" is make "Audi", model "A6"). D.3: the model, when it is there. Only the model, in Latin letters.
- P.1: engine_cc. P.2: power_kw, in kilowatts. P.3: fuel.
- R: color. paint is its nearest group: light = white, silver, beige, light grey; dark = black, grey, brown, green; red; blue; amber = yellow, orange, gold.
- V.9: euro. S.1: seats ("4+1" is 5). G: weight_kg. F.1: max_weight_kg. "№": reg_number.

The compulsory insurance:
- insurance_until is the last day of the insurance, only when it is printed or written as a date. A date of issue or of the beginning is not it.
- The control slip and the sticker have holes instead of a date; leave them out here.
- policy_number can be written by hand on the slip, one digit in each box. sticker_number is the printed one, the same on the slip and the sticker.

inspection_until is the day until which the inspection is valid or of the next one.`

/** Asked on its own: among all the other fields the holes were not read. holes.ts takes the edges and the year; the rest only makes the AI check its copy. */
export const HOLES_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['edges', 'year', 'month', 'day', 'decade'],
  properties: {
    edges: maybe('string', 'Everything printed on the four edges, one after another, with HOLE for each hole'),
    year: maybe('number', 'The punched year, four digits'),
    month: maybe('number', 'The punched month, 1 to 12'),
    day: maybe('number', 'The punched day, 1 to 31, only from the control slip'),
    decade: maybe('number', 'Only from the sticker: 1 for "1-10", 2 for "11-20", 3 for "21-31"'),
  },
}

export const HOLES_PROMPT = `The photos show papers of the Bulgarian compulsory car insurance. Its last day is punched out with three round holes on the edges: one for the year, one for the month and one for the day. A hole takes the place of a printed value.

First copy the edges into "edges", cell by cell, separated with spaces, with the word HOLE where a cell is punched out. Copy only what you see printed; never write the value that a hole took away.
- The control slip ("контролен талон", a small card): the top edge from left to right (days 1 to 16), the left edge from top to bottom (three years with two digits, then the months I to VI), the right edge from top to bottom (XII down to VII), the bottom edge from left to right (days 17 to 31).
- The sticker (square, with a map and "BG"): the left edge from top to bottom (I to VI, then three years), the right edge from top to bottom (XII down to VII, then the parts of the month 1-10, 11-20, 21-31, written without spaces inside).
With both in the photos copy only the control slip.

Then give the values that the holes took away; each is the one that comes between its neighbours in the row. Use null for what can't be seen; do not guess.`
