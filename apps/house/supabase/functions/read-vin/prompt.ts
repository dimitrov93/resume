/** The app has the same shape as `VinReading` in src/lib/vin.ts. */
export const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['make', 'model', 'generation', 'engines'],
  properties: {
    make: { type: ['string', 'null'], description: 'Such as "Audi"' },
    model: { type: ['string', 'null'], description: 'Such as "A6"' },
    generation: { type: ['string', 'null'], description: 'Such as "C7"' },
    engines: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'power_hp'],
        properties: {
          name: { type: 'string', description: 'Such as "3.0 TDI"' },
          power_hp: { type: 'number', description: 'Metric horsepower (PS)' },
        },
      },
    },
  },
}

/** `start`: the first 11 characters of the VIN; `year`: what its tenth one says, or null; `car`: the model, when the app knows its code. */
export const promptFor = (start: string, year: number | null, car: string) => `The VIN of a car in Europe starts with ${start} (the rest, its serial number, is left out).${year ? ` Its model year is ${year}.` : ''}${car ? ` It is ${car}.` : ''}

- make: from the first three characters.
- model and generation: from the model code of this maker inside the VIN. Audi, Volkswagen, Skoda and Seat have it in characters 7 and 8 ("4G" is Audi A6 C7), other makers in characters 4 to 8. If you are not sure which model the code means, use null; never guess the most popular one.
- engines: every engine this model was sold with in Europe${year ? ` in ${year}` : ''}, each power on its own row, diesel first, then by power. Only ones you are sure of, without the sport models that have a name of their own (RS, M, AMG). Leave it empty when the model is null.`
