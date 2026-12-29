const maybe = (type: string, description?: string) => ({ type: [type, 'null'], ...(description && { description }) })

/** The app has the same shape as `CarReading` in src/lib/carPaper.ts. */
export const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['is_car_paper', 'make', 'model', 'first_registered', 'plate', 'vin', 'engine_cc', 'power_kw', 'fuel', 'paint', 'insurance_until', 'inspection_until'],
  properties: {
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
    insurance_until: maybe('string', 'YYYY-MM-DD'),
    inspection_until: maybe('string', 'YYYY-MM-DD'),
  },
}

export const PROMPT = `These are photos of the papers of one car in Bulgaria: a registration certificate ("свидетелство за регистрация", "талон"), a compulsory liability insurance ("Гражданска отговорност") or a yearly technical inspection ("технически преглед").

Copy only what is printed about the car. When something is missing or can't be read, use null; never fill it in from what you know about such cars. Never repeat names, addresses, personal numbers or anything else about people. If the photos show no such paper, set is_car_paper to false and everything else to null.

The registration certificate has the EU codes:
- A: plate. In Latin letters, without spaces.
- B: first_registered. Bulgarian papers print day, month, year.
- D.1: make, written the usual way ("Audi", "BMW", "Skoda"). D.3: model, only the model ("A6"), in Latin letters.
- E: vin, exactly 17 characters. It never has the letters I, O and Q.
- P.1: engine_cc. P.2: power_kw, in kilowatts. P.3: fuel.
- R: the colour. paint: light = white, silver, beige, light grey; dark = black, grey, brown, green; red; blue; amber = yellow, orange, gold.

insurance_until is the last day of the insurance, inspection_until the day until which the inspection is valid. Take them only from the paper they are about.`
